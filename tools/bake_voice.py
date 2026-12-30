# Bakes every spoken line into src/audio/zh-CN/<key>.mp3 with a neural child
# voice, so the island stops depending on whatever robotic reader a tablet
# happens to ship.
#
# The game already prefers a recording over the device reader (src/clips.js),
# so baking needs no runtime change: a line with an mp3 plays from the file, a
# line without one still falls back to the device voice and then to the cue
# tone. That is why the bake can run in batches without breaking a build.
#
# Why a build step rather than a live API call: a voice service needs a key,
# and a key inside a browser game is a key every visitor can copy. Baking
# offline keeps the key on this machine, ships plain mp3 files, and lets the
# game keep working with no network at all.
#
# Setup:
#   python -m pip install edge-tts
#
# Usage:
#   python tools/bake_voice.py                 bake everything still missing
#   python tools/bake_voice.py --dry           list what would be baked
#   python tools/bake_voice.py --force         re-bake every line
#   python tools/bake_voice.py --voice boy     use the boy voice for new clips
#   python tools/bake_voice.py --limit 20      bake only the first 20 missing
#
#   # Doubao (Volcengine) child voice instead of the free one:
#   set DOUBAO_APPID=...  &  set DOUBAO_TOKEN=...
#   python tools/bake_voice.py --provider doubao --voice doubao-girl --force
#
# The clip name is the FNV-1a hash of the line, identical to clipKey() in
# src/clips.js, so a re-recording never renumbers an existing file.
import argparse
import asyncio
import hashlib
import json
import os
import re
import subprocess
import sys
import uuid
from pathlib import Path

try:
    import edge_tts
except ImportError:
    edge_tts = None

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'src' / 'audio' / 'zh-CN'
MANIFEST = ROOT / 'tools' / 'narration.manifest.json'

# XiaoyiNeural is the liveliest female voice in the set and reads children's
# material; YunxiaNeural is the only voice Microsoft labels as a boy.
#
# Both are adult speakers, so the pitch has to be lifted to land as a child --
# but by how much was a guess until it was measured (tools/measure_pitch.py).
# The first bake used +18 Hz and produced a median F0 of 355 Hz, which is above
# the 250-320 Hz a five-to-seven-year-old speaks at: the narrator sounded
# pinched and synthetic, which is exactly the "robotic" complaint a recording is
# supposed to fix. XiaoyiNeural already sits at 314 Hz on its own, so the lift
# has to be negative.
#
# -15 Hz lands the median at 282 Hz, the middle of the child range. The rate is
# only slowed 4%: at -8% the words drag, and a dragging child voice reads as
# uncanny rather than young.
VOICES = {
    'girl': {'provider': 'edge', 'name': 'zh-CN-XiaoyiNeural', 'rate': '-4%', 'pitch': '-15Hz'},
    'boy': {'provider': 'edge', 'name': 'zh-CN-YunxiaNeural', 'rate': '-4%', 'pitch': '-10Hz'},
    # Doubao voices are already children, so they take no pitch lift at all.
    # The IDs are the official ones from the Volcengine voice list; "天才童声"
    # is the boy, "儿童绘本" the girl, both in the 2.0 set.
    'doubao-girl': {'provider': 'doubao', 'name': 'zh_female_xiaoxue_uranus_bigtts', 'speed': 0.92},
    'doubao-boy': {'provider': 'doubao', 'name': 'zh_male_tiancaitongsheng_uranus_bigtts', 'speed': 0.92},
}

# Doubao is the paid, much more natural option: the child voices are recorded,
# not pitch-shifted, so they do not carry the synthetic edge an adult voice
# takes on when it is pushed upward. It needs a key, and a key must never reach
# the browser, so it is read from the environment at bake time only.
DOUBAO_ENDPOINT = 'https://openspeech.bytedance.com/api/v1/tts'
DOUBAO_CLUSTER = 'volcano_tts'


def clip_key(text: str) -> str:
    """FNV-1a over the line, matching clipKey() in src/clips.js."""
    value = 0x811C9DC5
    for char in text:
        value ^= ord(char)
        value = (value * 0x01000193) & 0xFFFFFFFF
    return format(value, '08x')


def manifest_lines() -> list[str]:
    """Every whole line the project says it can speak."""
    report = json.loads(MANIFEST.read_text(encoding='utf-8'))
    return [line for line in report.get('lines', []) if line.strip()]


# A string literal that is already a finished sentence: it ends in sentence
# punctuation, carries no markup, and does not start mid-clause. The audit
# manifest only records lines it can prove reach say(); this pass also catches
# the read= table in views.js, which is spoken through makePanel instead.
LITERAL = re.compile(r"""(['"`])((?:\\.|(?!\1)[^\\]){2,120})\1""")
SENTENCE_END = re.compile(r'[。！？!?]$')
LEADING_PUNCT = re.compile(r'^[，。！？、：；,.!?]')


def strip_comments(source: str) -> str:
    """Source with // and /* */ comments removed, string literals untouched.

    A quoted example inside a comment ("来在喷泉祈福吧！") is prose about the
    code, not a line the game says. Left in, it was picked up as a candidate and
    would have been recorded and shipped as narration that nothing plays.
    """
    out, i, n = [], 0, len(source)
    quote = ''
    while i < n:
        char = source[i]
        if quote:
            out.append(char)
            if char == '\\' and i + 1 < n:
                out.append(source[i + 1])
                i += 2
                continue
            if char == quote:
                quote = ''
            i += 1
            continue
        if char in '\'"`':
            quote = char
            out.append(char)
            i += 1
            continue
        if source.startswith('//', i):
            end = source.find('\n', i)
            i = n if end < 0 else end
            continue
        if source.startswith('/*', i):
            end = source.find('*/', i + 2)
            i = n if end < 0 else end + 2
            continue
        out.append(char)
        i += 1
    return ''.join(out)


def scanned_lines() -> list[str]:
    """Finished sentences found by reading the source, markup excluded."""
    out = set()
    for path in sorted((ROOT / 'src').glob('*.js')):
        for _, body in LITERAL.findall(strip_comments(path.read_text(encoding='utf-8'))):
            text = body.strip()
            if len(text) < 4 or len(text) > 120:
                continue
            if not any('\u3400' <= c <= '\u9fff' for c in text):
                continue
            # A tag means this literal is markup, not narration.
            if '<' in text or '>' in text:
                continue
            if '${' in text or '\\' in text:
                continue
            # A {slot} means this is a frame template from phrases.js, not a
            # finished line. The frames are expanded per word by frame_lines();
            # baking the template itself would record "{word}吧！" literally.
            if '{' in text or '}' in text:
                continue
            if not SENTENCE_END.search(text) or LEADING_PUNCT.search(text):
                continue
            out.add(text)
    return sorted(out)


def composed_lines() -> list[str]:
    """Pieces of lines that only exist once a number or a name is glued on.

    A question is "十二加上七，等于几？": number words plus a fixed tail. The
    whole sentence cannot be baked, but each piece can, and the clip queue in
    sound.js plays the pieces in order.
    """
    digits = '零一二三四五六七八九'

    def zh(n: int) -> str:
        if n < 10:
            return digits[n]
        if n == 100:
            return '一百'
        tens = n // 10
        return ('' if tens == 1 else digits[tens]) + '十' + (digits[n % 10] if n % 10 else '')

    lines = {zh(n) for n in range(101)}
    lines.update({'加上', '减去', '，等于几？', '找一找，哪条小鱼是答案？'})
    return sorted(lines)


def word_lines(lang: str = 'zh-CN') -> list[str]:
    """The spoken form of every word the island can name.

    Touch-to-hear is the most-used line in the game: a child taps a clam and
    hears "一只蛤蜊". Those lines were never in the audit manifest, because the
    manifest only tracks narration that reaches say(), while word cards go
    through speakSeq(). The result was that the most frequent speech in the game
    was the one thing still read by the device voice, which is exactly the
    robotic tone a recording is meant to remove.

    The lexicon is the single source of truth, so it is read through Node rather
    than parsed here: the spoken form is not always the written one ("一条小鱼"
    carries a measure word the spelling does not), and only the module knows how
    to resolve that. Reading it through Node also means this list cannot drift
    from what the game actually says.

    Only Chinese is baked. English words need an English voice, and the English
    word column ships as a reserved feature rather than a finished one, so
    adding a second voice here would be a decision the island has not made yet.
    """
    script = (
        'import("./src/lexicon.js").then(m=>{'
        'const out=[];'
        'for(const id of m.wordIds){const s=m.wordSay(id,' + json.dumps(lang) + ');if(s)out.push(s)}'
        'process.stdout.write(JSON.stringify([...new Set(out)]))'
        '})'
    )
    try:
        result = subprocess.run(
            ['node', '--input-type=module', '-e', script],
            cwd=ROOT, capture_output=True, text=True, timeout=60)
    except (OSError, subprocess.SubprocessError):
        return []
    if result.returncode != 0:
        print(f'  词卡读取失败：{result.stderr.strip()[:120]}', flush=True)
        return []
    try:
        return [line for line in json.loads(result.stdout) if line.strip()]
    except json.JSONDecodeError:
        return []


def frame_lines(lang: str = 'zh-CN') -> list[str]:
    """Every sentence frame filled with every word.

    Touch-to-hear speaks a word two ways: the bare card ("一只蛤蜊") and, with
    the word book open, a sentence around it ("这是一只蛤蜊。"). Only the bare
    form was baked, so the sentence fell back to the device reader -- the exact
    robotic tone the recordings exist to remove. The frames live in
    src/phrases.js and are filled there rather than here, because the grammar
    (measure words, plurals, articles) is the module's knowledge, not this
    script's.

    The English bake already reads the frames; Chinese did not, which is why a
    Chinese build had 420 recordings and still read its sentences aloud in the
    device voice.
    """
    script = (
        'Promise.all([import("./src/lexicon.js"),import("./src/phrases.js")]).then(([lex,ph])=>{'
        'const out=new Set();'
        'for(const id of lex.wordIds){'
        'const kind=lex.wordKind(id,' + json.dumps(lang) + ');'
        # Only the frames that fit the word: filling "doAction" with a noun
        # produced "一只蛤蜊吧！", which nobody says, and baking it would ship a
        # recording the game never plays.
        'for(const key of ["name","isA","found"])'
        'out.add(ph.phrase(key,{id},' + json.dumps(lang) + '));'
        'if(kind==="action")out.add(ph.phrase("doAction",{id},' + json.dumps(lang) + '));'
        'if(kind==="place")out.add(ph.phrase("goTo",{id},' + json.dumps(lang) + '));'
        'for(const n of [1,2,3,10])out.add(ph.phrase("count",{id,n},' + json.dumps(lang) + '));'
        'for(const n of [1,3])out.add(ph.phrase("earn",{id,n},' + json.dumps(lang) + '));'
        '}'
        'process.stdout.write(JSON.stringify([...out].filter(Boolean)))'
        '})'
    )
    try:
        result = subprocess.run(
            ['node', '--input-type=module', '-e', script],
            cwd=ROOT, capture_output=True, text=True, timeout=60)
    except (OSError, subprocess.SubprocessError):
        return []
    if result.returncode != 0:
        print(f'  句式读取失败：{result.stderr.strip()[:120]}', flush=True)
        return []
    try:
        return [line for line in json.loads(result.stdout) if line.strip()]
    except json.JSONDecodeError:
        return []


def bloom_lines() -> list[str]:
    """The star-flower multiplication garden's own prompts.

    "2 朵花，每朵 3 颗。" is assembled from numbers at runtime, so the source
    scan never sees it as a finished sentence and the audit manifest only tracks
    lines that reach say() with a fixed string. Every prompt in that garden was
    therefore unrecorded: the whole multiplication screen fell through to the
    device reader, which most tablets do not have, so it was silent. The puzzle
    module already knows how to enumerate its own lines, so it is asked directly
    instead of the wording being copied here.
    """
    # The garden's own enumeration only reaches the shapes its ten levels happen
    # to use. The prompts are parameterised by group count and stars per flower,
    # and a child can meet any 1-4 x 1-3 pair while counting, so the full grid is
    # walked here rather than trusting the level list to stay exhaustive.
    script = (
        'import("./src/bloomPuzzle.js").then(m=>{'
        'const out=new Set(m.bloomLines());'
        'for(const g of [1,2,3,4])for(const e of [1,2,3]){'
        'out.add(`${g} 个 ${e}，用乘法怎么写？`);'
        'out.add(`${g} 朵花，每朵 ${e} 颗。`);'
        'out.add(`${g} 朵花，一共有几颗星？`);'
        'out.add(`点花补星，每朵 ${e} 颗。`);'
        'out.add(`每朵写一个 ${e}，写 ${g} 次。`);'
        'out.add(`${e} 颗一组，跟着亮光数。`);'
        'out.add(`一共 ${g*e} 颗星！`);'
        'out.add(`${g} × ${e} = ？`);'
        'for(let i=1;i<=4;i++){'
        'out.add(`第${i}朵花，${e}颗星`);'
        'out.add(`第${i}朵花，${e}颗星，点一下补一颗`);'
        '}}'
        'process.stdout.write(JSON.stringify([...out]))'
        '})'
    )
    try:
        result = subprocess.run(
            ['node', '--input-type=module', '-e', script],
            cwd=ROOT, capture_output=True, text=True, timeout=60)
    except (OSError, subprocess.SubprocessError):
        return []
    if result.returncode != 0:
        print(f'  星花台词读取失败：{result.stderr.strip()[:120]}', flush=True)
        return []
    try:
        return [line for line in json.loads(result.stdout) if line.strip()]
    except json.JSONDecodeError:
        return []


def wanted_lines() -> list[str]:
    seen, out = set(), []
    for line in (manifest_lines() + scanned_lines() + composed_lines()
                 + word_lines() + frame_lines() + bloom_lines()):
        text = line.strip()
        if not text or text in seen or len(text) > 120:
            continue
        if not any('\u3400' <= c <= '\u9fff' for c in text):
            continue
        seen.add(text)
        out.append(text)
    return out


async def bake_edge(text: str, voice: dict) -> bytes:
    speaker = edge_tts.Communicate(text, voice['name'], rate=voice['rate'], pitch=voice['pitch'])
    audio = bytearray()
    async for chunk in speaker.stream():
        if chunk['type'] == 'audio':
            audio.extend(chunk['data'])
    return bytes(audio)


async def bake_doubao(text: str, voice: dict) -> bytes:
    """One line through the Volcengine HTTP interface.

    The request shape is the documented v1 non-streaming one: app credentials in
    the body, the access token in the Authorization header, base64 audio back.
    A missing key is a hard error rather than a silent fallback, because quietly
    baking with the free voice would look like the paid one had been used.
    """
    import base64

    import aiohttp

    appid = os.environ.get('DOUBAO_APPID', '').strip()
    token = os.environ.get('DOUBAO_TOKEN', '').strip()
    if not appid or not token:
        raise RuntimeError('缺少 DOUBAO_APPID / DOUBAO_TOKEN 环境变量')
    payload = {
        'app': {'appid': appid, 'token': token, 'cluster': DOUBAO_CLUSTER},
        'user': {'uid': 'pet-island'},
        'audio': {
            'voice_type': voice['name'],
            'encoding': 'mp3',
            'rate': 24000,
            'speed_ratio': voice.get('speed', 1.0),
        },
        'request': {
            # A fresh id per call: the service rejects a repeated one.
            'reqid': str(uuid.uuid4()),
            'text': text,
            'text_type': 'plain',
            'operation': 'query',
        },
    }
    headers = {
        # The separator is a semicolon, not a space: "Bearer; <token>".
        'Authorization': f'Bearer;{token}',
        'Content-Type': 'application/json',
    }
    async with aiohttp.ClientSession() as session:
        async with session.post(DOUBAO_ENDPOINT, json=payload, headers=headers, timeout=60) as response:
            body = await response.json(content_type=None)
    # 3000 is the documented success code; the HTTP status alone is not enough,
    # because the service reports most failures in the body with a 200.
    if body.get('code') != 3000 or not body.get('data'):
        raise RuntimeError(f"豆包返回 {body.get('code')}: {body.get('message')}")
    return base64.b64decode(body['data'])


async def bake(text: str, voice: dict, retries: int = 3) -> bytes | None:
    for attempt in range(1, retries + 1):
        try:
            if voice.get('provider') == 'doubao':
                audio = await bake_doubao(text, voice)
            else:
                audio = await bake_edge(text, voice)
            if len(audio) < 800:
                raise RuntimeError(f'音频过短（{len(audio)} 字节）')
            return audio
        except Exception as error:  # noqa: BLE001 - the service fails in many ways
            if attempt == retries:
                print(f'  FAIL {error} {text[:24]}', flush=True)
                return None
            # The service throttles bursts, so back off instead of hammering it.
            await asyncio.sleep(1.2 * attempt)
    return None


# Every clip comes back with roughly a fifth of a second of silence at the head
# and up to a second at the tail. Left in, the tail is the real problem: a
# question assembled from four pieces ("十二" + "加上" + "七" + "，等于几？") would
# pause after every word. Trimming also drops the set from 5.9 MB to about
# 4.7 MB, which matters when the whole game ships as one file.
#
# The thresholds are deliberately loose: -50 dB is below breath and room tone,
# and the kept margins (80 ms head, 150 ms tail) leave the consonant attack
# untouched. A clip shorter than expected is rejected rather than trusted,
# because a clipped first syllable is worse than a little extra silence.
TRIM = ('silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.08,'
        'areverse,'
        'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.15,'
        'areverse')


def ffmpeg() -> str | None:
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:  # noqa: BLE001 - trimming is optional, baking is not
        return None


def trim(audio: bytes, exe: str) -> bytes:
    """Cut the silence off both ends of one clip, keeping the words intact.

    Piped rather than written to disk. A temporary file per clip meant hundreds
    of directory deletions in one bake, which tripped the sandbox's bulk-delete
    guard and killed the run halfway; pipes carry the same audio with no files
    to clean up, and they also remove the risk of two workers colliding on a
    shared path.
    """
    import subprocess

    result = subprocess.run(
        [exe, '-y', '-loglevel', 'error',
         '-f', 'mp3', '-i', 'pipe:0',
         '-af', TRIM,
         '-c:a', 'libmp3lame', '-b:a', '48k', '-ar', '24000', '-ac', '1',
         '-f', 'mp3', 'pipe:1'],
        input=audio, capture_output=True)
    if result.returncode != 0 or len(result.stdout) < 800:
        return audio
    trimmed = result.stdout
    # A tenth of the original is a cut, not a trim: keep the untouched clip.
    return trimmed if len(trimmed) > len(audio) * 0.1 else audio


async def run(args) -> int:
    voice = VOICES[args.voice]
    lines = wanted_lines()
    todo = []
    for text in lines:
        path = OUT / f'{clip_key(text)}.mp3'
        if not args.force and path.exists() and path.stat().st_size > 800:
            continue
        todo.append((text, path))

    print(f'音色      : {voice["name"]}  ({voice.get("provider", "edge")})')
    if voice.get('provider') == 'doubao':
        print(f'语速      : {voice.get("speed", 1.0)}')
    else:
        print(f'语速/音高 : {voice["rate"]} / {voice["pitch"]}')
    print(f'候选台词  : {len(lines)} 条，待烘焙 {len(todo)} 条，已有 {len(lines) - len(todo)} 条')
    if args.dry:
        for text, _ in todo[:40]:
            print('  ', text)
        if len(todo) > 40:
            print(f'   ... 另有 {len(todo) - 40} 条')
        return 0
    if args.limit:
        todo = todo[: args.limit]
    if not todo:
        print('没有需要烘焙的台词。')
        return 0

    OUT.mkdir(parents=True, exist_ok=True)
    lock = asyncio.Semaphore(args.jobs)
    done = 0
    exe = None if args.no_trim else ffmpeg()
    if exe is None and not args.no_trim:
        print('未找到 ffmpeg，跳过静音裁剪（音频会带首尾空白）。', flush=True)

    async def worker(index: int, text: str, path: Path):
        nonlocal done
        async with lock:
            audio = await bake(text, voice)
            if audio is None:
                return False
            if exe:
                # ffmpeg is a subprocess, so it runs off the event loop only if
                # the call is handed to a thread; otherwise the gathers serialise.
                audio = await asyncio.to_thread(trim, audio, exe)
            path.write_bytes(audio)
            done += 1
            print(f'[{done}/{len(todo)}] {len(audio) // 1024}KB  {text[:24]}', flush=True)
            return True

    results = await asyncio.gather(*(worker(i, text, path) for i, (text, path) in enumerate(todo)))
    failed = len([ok for ok in results if not ok])
    print(f'\n完成 {done} 条，失败 {failed} 条')
    return 1 if failed else 0


def main() -> int:
    parser = argparse.ArgumentParser(description='把台词烘焙成童声 mp3')
    parser.add_argument('--force', action='store_true', help='重新烘焙所有台词')
    parser.add_argument('--dry', action='store_true', help='只列出待烘焙台词')
    parser.add_argument('--voice', choices=sorted(VOICES), default='girl',
                        help='童声音色：girl/boy 免费，doubao-girl/doubao-boy 需密钥')
    parser.add_argument('--jobs', type=int, default=4, help='并发连接数')
    parser.add_argument('--limit', type=int, default=0, help='本次最多烘焙几条')
    parser.add_argument('--no-trim', action='store_true', help='不裁剪首尾静音')
    return asyncio.run(run(parser.parse_args()))


if __name__ == '__main__':
    sys.exit(main())


# ---- notes --------------------------------------------------------------
# The clip name must stay in step with clips.js. If clipKey() ever changes,
# every baked file becomes unreachable rather than wrong: the game simply
# falls back to the device reader, so the failure is silent and safe.
assert clip_key('') == '811c9dc5', 'clipKey 与 clips.js 不一致'