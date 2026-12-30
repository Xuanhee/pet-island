# Bakes every spoken English line into src/audio/en/<key>.mp3.
#
# Why this exists: the island prefers a recording over the device reader
# (src/clips.js). Chinese shipped 420 recordings, English shipped none, so every
# English tap fell through to speechSynthesis -- and the reader only accepts a
# *local* voice, while on most tablets the English voice is a network voice.
# The result was a cue tone instead of a word: "tapping things in English is
# silent". Recording the lines removes the dependency entirely.
#
# The clip name is the FNV-1a hash of the line, identical to clipKey() in
# src/clips.js, so a re-recording never renumbers an existing file.
#
# Setup:
#   python -m pip install edge-tts
#
# Usage:
#   python tools/bake_voice_en.py              bake everything still missing
#   python tools/bake_voice_en.py --dry        list what would be baked
#   python tools/bake_voice_en.py --force      re-bake every line
#   python tools/bake_voice_en.py --limit 20   bake only the first 20 missing
#
# Which lines: exactly the ones the game can reach through say()/speakSeq() --
# the translated narration table, the word cards, the sentence frames filled
# with every word, and the arithmetic questions. UI labels are written on a
# panel, never spoken, so they are left out on purpose.
import argparse
import asyncio
import json
import subprocess
import sys
from pathlib import Path

try:
    import edge_tts
except ImportError:
    edge_tts = None

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'src' / 'audio' / 'en'

# AnaNeural is the only Microsoft voice that is actually a child. Like the
# Chinese voices it is an adult-adjacent sample, so nothing is pitch-shifted:
# a lift on an already-young voice reads as a cartoon, not a child.
VOICE = {'name': 'en-US-AnaNeural', 'rate': '-5%', 'pitch': '+0Hz'}


def clip_key(text: str) -> str:
    """FNV-1a over the line, matching clipKey() in src/clips.js."""
    value = 0x811C9DC5
    for char in text:
        value ^= ord(char)
        value = (value * 0x01000193) & 0xFFFFFFFF
    return format(value, '08x')


# Every line is collected by running the game's own modules under Node, rather
# than by parsing the tables here. The spoken form is not always the written
# one ("a clam" vs "clam"), and only the lexicon and the frames know how to
# resolve that. Reading them through Node also means this list cannot drift
# from what the game actually says.
COLLECT = r'''
// The translation table reads the language from the page address, and there is
// no page under Node. Without this the table answers in Chinese and every
// English line below would be baked in the wrong language.
globalThis.location = { search: '?lang=en' };
const load = async f => (await import(f)).default;
const tables = [
  ...(await load('./src/en/common.js')),
  ...(await load('./src/en/panels.js')),
  ...(await load('./src/en/scenes.js')),
  ...(await load('./src/en/dive.js')),
  ...(await load('./src/en/deep.js')),
  ...(await load('./src/en/starBank.js')),
  ...(await load('./src/en/kingdom.js')),
];
const { wordIds, wordSay } = await import('./src/lexicon.js');
const { phrase } = await import('./src/phrases.js');
const { readQuestion } = await import('./src/math.js');

const out = new Set();
const add = value => {
  const text = String(value ?? '').trim();
  // A line with a slot marker or a digit placeholder was never fully resolved,
  // so it cannot be recorded: the frame pass below covers its real wordings.
  if (!text || /[{}]/.test(text)) return;
  // A bare punctuation fragment ("?") is a piece of a panel sentence, never a
  // line of its own: a reader has nothing to say and the service returns no
  // audio at all, which would keep the bake reporting a failure forever.
  if (!/[A-Za-z0-9]/.test(text)) return;
  out.add(text);
};

// 1. The translated narration table: the lines say() is called with.
for (const [, english] of tables) add(english);

// 2. Word cards: what a tap on a thing pronounces.
for (const id of wordIds) add(wordSay(id, 'en'));

// 3. Sentence frames filled with every word, in both counting forms, because
//    "one clam" and "two clams" are different recordings.
for (const id of wordIds) {
  for (const key of ['name', 'isA', 'found', 'doAction', 'goTo']) add(phrase(key, { id }, 'en'));
  for (const n of [1, 2, 3, 10]) add(phrase('count', { id, n }, 'en'));
  for (const n of [1, 3]) add(phrase('earn', { id, n }, 'en'));
}

// 4. Arithmetic: every answer the level can reach, as a whole sentence.
for (let n = 0; n <= 100; n++) {
  add(readQuestion({ a: n, b: 1, op: '+' }, 'en'));
  add(readQuestion({ a: n, b: 1, op: '-' }, 'en'));
}

// 5. The pieces a question is cut into. A real round is "twelve plus seven,
//    equals what?" -- two numbers the whole-sentence pass above never sees,
//    because it only walks "n plus one". Without these the question cannot be
//    assembled from recordings and falls through to the device reader, which
//    is the same silence the recordings exist to remove. The tail is baked as
//    one piece so the cut in clips.js finds it whole.
const { spoken } = await import('./src/math.js');
for (let n = 0; n <= 100; n++) add(spoken(n, 'en'));
for (const word of ['plus', 'minus', ', equals what?']) add(word);

// 6. The star-flower multiplication garden ("星辉城堡"). Its prompts are built
//    from numbers at runtime -- "2 flowers, 3 stars in each." -- and were never
//    part of any table, so every English tap there fell through to the device
//    reader and the garden was silent. The lines are enumerated by the puzzle
//    itself, then translated through the same table the panel uses, so the
//    recording can never disagree with the text on screen.
const { bloomLines } = await import('./src/bloomPuzzle.js');
const { translate } = await import('./src/i18n.js');
for (const line of bloomLines()) add(translate(line));
for (const groups of [1, 2, 3, 4]) {
  for (const each of [1, 2, 3]) {
    // The prompts are parameterised by group count and stars per flower, so the
    // whole 1-4 x 1-3 grid is walked instead of only the shapes the levels use.
    add(translate(`${groups} 个 ${each}，用乘法怎么写？`));
    add(translate(`${groups} 朵花，每朵 ${each} 颗。`));
    add(translate(`${groups} 朵花，一共有几颗星？`));
    add(translate(`点花补星，每朵 ${each} 颗。`));
    add(translate(`每朵写一个 ${each}，写 ${groups} 次。`));
    add(translate(`${each} 颗一组，跟着亮光数。`));
    add(translate(`一共 ${groups * each} 颗星！`));
    add(translate(`${groups} × ${each} = ？`));
    for (let i = 1; i <= 4; i++) {
      add(translate(`第${i}朵花，${each}颗星`));
      add(translate(`第${i}朵花，${each}颗星，点一下补一颗`));
    }
  }
}

process.stdout.write(JSON.stringify([...out]));
'''


def wanted_lines() -> list[str]:
    try:
        result = subprocess.run(
            ['node', '--input-type=module', '-e', COLLECT],
            cwd=ROOT, capture_output=True, text=True, timeout=120)
    except (OSError, subprocess.SubprocessError) as error:
        print(f'  台词收集失败：{error}', flush=True)
        return []
    if result.returncode != 0:
        print(f'  台词收集失败：{result.stderr.strip()[:300]}', flush=True)
        return []
    try:
        lines = json.loads(result.stdout)
    except json.JSONDecodeError:
        return []
    # The length cap only guards against a stray whole-file capture, not
    # against long prose: a science fact or a settings explanation is spoken
    # as one line and needs its recording like any other. 160 cut off
    # "The clownfish lives in a sea anemone..." (165 chars), so that fact fell
    # through to the device voice and was silent on tablets without one.
    return [line for line in lines if line.strip() and len(line) <= 600]


async def bake_edge(text: str, voice: dict) -> bytes:
    speaker = edge_tts.Communicate(text, voice['name'], rate=voice['rate'], pitch=voice['pitch'])
    audio = bytearray()
    async for chunk in speaker.stream():
        if chunk['type'] == 'audio':
            audio.extend(chunk['data'])
    return bytes(audio)


async def bake(text: str, voice: dict, retries: int = 3) -> bytes | None:
    for attempt in range(1, retries + 1):
        try:
            audio = await bake_edge(text, voice)
            if len(audio) < 800:
                raise RuntimeError(f'音频过短（{len(audio)} 字节）')
            return audio
        except Exception as error:  # noqa: BLE001 - the service fails in many ways
            if attempt == retries:
                print(f'  FAIL {error} {text[:32]}', flush=True)
                return None
            await asyncio.sleep(1.2 * attempt)
    return None


# Same trim as the Chinese bake: a tail of silence between two recordings is
# what makes a sentence assembled from pieces sound like a list of words.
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
    return trimmed if len(trimmed) > len(audio) * 0.1 else audio


async def run(args) -> int:
    lines = wanted_lines()
    todo = []
    for text in lines:
        path = OUT / f'{clip_key(text)}.mp3'
        if not args.force and path.exists() and path.stat().st_size > 800:
            continue
        todo.append((text, path))

    print(f'音色      : {VOICE["name"]}  (edge)')
    print(f'语速/音高 : {VOICE["rate"]} / {VOICE["pitch"]}')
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
        print('未找到 ffmpeg，跳过静音裁剪。', flush=True)

    async def worker(index: int, text: str, path: Path):
        nonlocal done
        async with lock:
            audio = await bake(text, VOICE)
            if audio is None:
                return False
            if exe:
                audio = await asyncio.to_thread(trim, audio, exe)
            path.write_bytes(audio)
            done += 1
            if done % 20 == 0 or done == len(todo):
                print(f'[{done}/{len(todo)}] {text[:40]}', flush=True)
            return True

    results = await asyncio.gather(*(worker(i, text, path) for i, (text, path) in enumerate(todo)))
    failed = len([ok for ok in results if not ok])
    print(f'\n完成 {done} 条，失败 {failed} 条')
    return 1 if failed else 0


def main() -> int:
    parser = argparse.ArgumentParser(description='把英文台词烘焙成童声 mp3')
    parser.add_argument('--force', action='store_true', help='重新烘焙所有台词')
    parser.add_argument('--dry', action='store_true', help='只列出待烘焙台词')
    parser.add_argument('--jobs', type=int, default=4, help='并发连接数')
    parser.add_argument('--limit', type=int, default=0, help='本次最多烘焙几条')
    parser.add_argument('--no-trim', action='store_true', help='不裁剪首尾静音')
    return asyncio.run(run(parser.parse_args()))


if __name__ == '__main__':
    if edge_tts is None:
        print('缺少 edge-tts：python -m pip install edge-tts')
        sys.exit(1)
    sys.exit(main())