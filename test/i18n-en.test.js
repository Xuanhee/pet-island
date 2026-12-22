import test from 'node:test'
import assert from 'node:assert/strict'
import {parse, serialize, textOf} from './helpers/dom.js'

// One language per process, because locale.js reads the flag at import time.
// A second file covers the Chinese session; this one is the English island.
globalThis.location = {search: '?lang=en'}

const {locale} = await import('../src/locale.js')
const {translateTree, translate, remainingChinese} = await import('../src/i18n.js')

const CJK = /[\u3400-\u9fff]/

test('the query flag puts the island in English', () => {
  assert.equal(locale, 'en')
})

test('a sentence is rewritten whole, and its decoration survives', () => {
  const root = parse('<div>喂给豆豆<span class="switch"></span></div>')
  translateTree(root)
  assert.equal(textOf(root), 'Feed Doudou')
  assert.equal(root.childNodes[0].childNodes.some(n => n.tagName === 'SPAN'), true)
})

test('a sentence with numbers moves the numbers where English wants them', () => {
  const root = parse('<div>完成 <b>3</b> 题　·　一次答对 <b>2</b> 题　·　收菜 <b>5</b> 次</div>')
  translateTree(root)
  const text = textOf(root)
  assert.equal(CJK.test(text), false)
  assert.match(text, /3/)
  assert.match(text, /5/)
})

test('a runtime counter is translated by rule rather than by table', () => {
  assert.equal(translate('还剩 3 / 5'), '3 of 5 left')
  assert.equal(translate('第 2 关'), 'Level 2')
  assert.equal(translate('金币 +12'), 'Coins +12')
  assert.equal(translate('小鱼 17'), 'Fish 17')
})

test('translating twice changes nothing, so a redraw is safe', () => {
  const root = parse('<div>声音和朗读<span class="switch on"></span>背景音乐<span class="switch"></span></div>')
  translateTree(root)
  const once = serialize(root)
  translateTree(root)
  assert.equal(serialize(root), once)
})

test('the spoken line and the panel text are the same wording', () => {
  // The panel writes this string and sound.js passes the same string through
  // translate() before speaking it, so the two cannot disagree.
  const line = '饭做好啦！点一点，喂给伙伴吧！'
  assert.equal(translate(line), 'The meal is ready! Tap it to feed your friend.')
  assert.equal(CJK.test(translate(line)), false)
})

test('a panel the island actually renders has no Chinese left', async () => {
  const {newGame} = await import('../src/game.js')
  const {hud, makePanel} = await import('../src/views.js')
  const s = newGame()
  s.coins = 120
  s.level = 12
  for (const html of [hud(s), makePanel(s, 'settings', '', null, 0).html]) {
    const root = parse(html)
    translateTree(root)
    assert.deepEqual(remainingChinese(root), [])
  }
})

test('the reward panel reads clean English after a snack-only wish', async () => {
  // The prayer row can end the day at 0 of 0, a shape no other row produces,
  // so its wording is checked in English too rather than only in Chinese.
  const {newGame, login, pray} = await import('../src/game.js')
  const {makePanel} = await import('../src/views.js')
  const s = newGame()
  login(s)
  pray(s, () => 0.9)
  const root = parse(makePanel(s, 'rewards').html)
  translateTree(root)
  const text = textOf(root).replace(/\s+/g, ' ')
  assert.deepEqual(remainingChinese(root), [])
  assert.match(text, /Make a wish\s*0 \/ 0/)
  assert.match(text, /40 \/ 100/)
})

test('every table entry is a Chinese key and an English value', async () => {
  const common = (await import('../src/en/common.js')).default
  const panels = (await import('../src/en/panels.js')).default
  const scenes = (await import('../src/en/scenes.js')).default
  for (const [zh, en] of [...common, ...panels, ...scenes]) {
    assert.equal(typeof zh, 'string')
    assert.equal(typeof en, 'string')
    assert.equal(CJK.test(zh), true, 'a key must be the Chinese wording: ' + zh)
    assert.equal(CJK.test(en), false, 'a value must not keep Chinese: ' + en)
    assert.equal(translate(zh), en)
  }
})
test('a sentence the scene modules build at runtime is translated whole', () => {
  // These lines are assembled from a number and a fragment inside seaside.js,
  // confirm.js, reefView.js and mushroomPlay.js, so they never appear in the
  // table and must be caught by a rule.
  const lines = [
    '第 3 关，已通过', '第 4 关，未解锁', '选关，第 3 关', '3 关全过啦！',
    '确认花 5 枚', '花 5 金币请伙伴帮忙？', '我的金币 120', '免费 1 次',
    '挖蛤蜊要 20 点饱食度', '现在只有 5 点，回家喂点东西吧',
    '今天还剩 2 轮', '小沙坑 1', '冒泡的沙坑 2', '空沙坑 3', '挖到小螃蟹啦！',
    '珊瑚花园 · 开始解谜？', '珊瑚花园通过啦！', '开始第 3 关？',
    '收获胡萝卜 × 3 · 饱食 −20', '第 2 块地 · 答对提前 1 小时', '一起玩皮球？',
    '1 行 2 列 空格', '第 3 关通过啦！', '第 3 关 · 40 秒拿 8 分',
    '得了 5 分 · 第 3 关 · 40 秒拿 8 分', '小洞 1', '+5 秒',
    '蘑菇邀请券 3 / 10', '今天还剩 2 / 3 轮', '再集 3 张就能换啦',
    '今天还可收 3 次', '再得 20 经验升到 6 级', '6 级 · 120 经验',
    '我有 120 枚金币', '确认一下', '今天的免费提示已用完'
  ]
  for (const line of lines) {
    const english = translate(line)
    assert.equal(CJK.test(english), false, 'still Chinese: ' + line + ' => ' + english)
  }
})

test('the parents panel keeps its digits in placeholders', () => {
  // views.js writes the number into a <b>, so the sentence reaches the table
  // as "今天已玩{0}" rather than "今天已玩 3".
  assert.equal(translate('今天已玩{0}'), 'Played today {0}')
  assert.equal(translate('今天还剩{0}'), '{0} left today')
})

test('a quiz reward keeps its coin count when it is read aloud', () => {
  // The line is assembled with a live number, so it cannot live in the table.
  assert.equal(translate('答对啦！得到3个金币。'), 'That is right! You get 3 coins.')
  assert.equal(translate('答对啦！得到12个金币。'), 'That is right! You get 12 coins.')
  assert.equal(translate('答对啦！得到一条小鱼。'), 'That is right! You got a fish!')
})

test('the arithmetic question is written in the language that reads it', async () => {
  // A sum cannot be translated word by word: English puts "plus" between the
  // numbers and asks "equals what", so the line is built per language instead.
  const {readQuestion} = await import('../src/math.js')
  assert.equal(readQuestion({a: 12, b: 7, op: '+'}, 'en'), 'twelve plus seven, equals what?')
  assert.equal(readQuestion({a: 30, b: 4, op: '-'}, 'en'), 'thirty minus four, equals what?')
  assert.equal(readQuestion({a: 3, b: 5, op: '+'}, 'zh-CN'), '三加上五，等于几？')
  // The fishing prompt wraps the question, so only its own sentence is swapped
  // and the question behind it must already be English.
  const line = '找一找，哪条小鱼是答案？' + readQuestion({a: 12, b: 7, op: '+'}, 'en')
  assert.equal(translate(line), 'Which fish has the answer? twelve plus seven, equals what?')
  assert.equal(CJK.test(translate(line)), false)
})

test('a tapped action is named as an action, not as the thing it uses', async () => {
  // The word book teaches what a tap on the pond does. Naming it "fish" would
  // teach the noun for the animal instead of the verb the child performed.
  const {wordText, wordSay, wordKind} = await import('../src/lexicon.js')
  assert.equal(wordKind('fishAction', 'en'), 'action')
  assert.equal(wordText('fishAction', 'en'), 'go fishing')
  assert.equal(wordSay('fishAction', 'en'), 'go fishing')
  // The animal keeps its own noun, so the two entries never share a spelling.
  assert.equal(wordText('fish', 'en'), 'fish')
  assert.notEqual(wordText('fish', 'en'), wordText('fishAction', 'en'))
})

test('no two words in the book are taught under the same English name', async () => {
  // A duplicate would make two cards teach the same word, which is exactly how
  // "钓鱼" came to be spelled "fish" next to the fish itself.
  const {wordIds, wordText} = await import('../src/lexicon.js')
  const seen = new Map()
  for (const id of wordIds) {
    const english = wordText(id, 'en').toLowerCase()
    assert.equal(seen.has(english), false,
      english + ' is taught twice: ' + seen.get(english) + ' and ' + id)
    seen.set(english, id)
  }
})

test('the phrases a child meets at runtime are already English', () => {
  // These are built by joining a name or a number onto a Chinese frame, so a
  // plain word list cannot cover them. Each one used to slip through in Chinese.
  const cases = [
    ['小狗罐头', 'Puppy food'],
    ['小猫罐头', 'Kitten food'],
    ['一罐小狗罐头', 'a can of Puppy food'],
    ['豆豆饿了', 'Doudou is hungry'],
    // The name tag under a pet joins the name and the state with a space, so the
    // same two states also arrive with one between them.
    ['豆豆 饿了', 'Doudou is hungry'],
    ['豆豆 想陪玩', 'Doudou wants to play'],
    ['陪豆豆玩', 'Play with Doudou'],
    ['玩具箱空空的', 'The toy box is empty'],
    ['豆豆的成长', 'Doudou\'s progress'],
    ['10 级 · 海底世界', 'Level 10 · Under the sea'],
    ['总经验 240', 'Total XP 240'],
    ['今天的经验 12 / 200', 'XP today 12 / 200'],
    ['你已经认识 5 个词啦。点一个，再听一遍。', 'You know 5 words. Tap one to hear it again.'],
    ['我有 20 枚金币 · 还差 9980 枚', 'I have 20 coins · 9980 to go'],
    ['收藏 3 件', '3 in the collection'],
    ['菜园，今天还可收 3 次', 'Garden, 3 more to harvest today'],
    ['2 行 3 列 贝壳', 'Row 2, column 3, Shell'],
    ['明天还有礼物。', 'Another gift tomorrow.'],
    ['和豆豆互动，点一下抚摸，双击选玩具', 'Tap Doudou once to pet, twice to pick a toy']
  ]
  for (const [chinese, english] of cases) {
    assert.equal(translate(chinese), english)
    assert.equal(CJK.test(translate(chinese)), false, chinese)
  }
})
