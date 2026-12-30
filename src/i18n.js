// English display and narration, layered on top of the Chinese source.
//
// The Chinese text in the source files stays exactly as it is. It is the key:
// every string the island writes is looked up in one table and swapped for its
// English wording, and when the island speaks Chinese the lookup is skipped
// entirely. That has three consequences worth stating, because they are the
// reason this is a layer rather than a rewrite:
//
//   Chinese is untouched. t() returns its argument unchanged unless the island
//     is in English, so a Chinese session renders byte-identical markup.
//   Display and speech cannot drift. The panel text and the spoken line are
//     produced from the same Chinese string, so they pass through the same
//     entry of the same table. A scene cannot show one wording and say another.
//   Game logic never learns about language. Nothing here reads a save, a rule
//     or a state: it only rewrites strings on their way to the screen or the
//     speaker.
//
// A sentence is often assembled from several pieces, because a number or an
// icon sits in the middle of it:
//
//   '完成 <b>' + n + '</b> 题　·　一次答对 <b>' + m + '</b> 题'
//
// Translating each text run on its own cannot work: "完成 " has no English
// equivalent without the "题" that follows it, and English puts the number in a
// different place anyway. So a run of adjacent text and inline elements is
// treated as one sentence, with each inline element standing in as {0}, {1}…
// The table is keyed by that shape, and the English entry may move the
// placeholders wherever English needs them:
//
//   '完成 {0} 题　·　一次答对 {1} 题' -> 'Done {0} questions · {1} right first try'
//
// Numbers with a unit ("还剩 3 / 5", "第 2 关") are translated by rule rather than
// by table, because they are assembled at runtime and there would be an entry
// for every value. The rules run only after the exact table misses, so a fixed
// sentence always wins over a pattern that happens to fit it.
import {locale} from './locale.js'
import common from './en/common.js'
import panels from './en/panels.js'
import scenes from './en/scenes.js'
import dive from './en/dive.js'
import deep from './en/deep.js'
import starBank from './en/starBank.js'
import kingdom from './en/kingdom.js'

// Anything the two languages write differently. The range covers the CJK
// ideographs plus the fullwidth punctuation the copy uses (，。！？), which an
// English line must not keep.
const CJK = /[\u3000-\u303f\u3400-\u9fff\uff00-\uffef]/

export function hasChinese(text) {
  return typeof text === 'string' && CJK.test(text)
}

// "1 star" against "2 stars": the counters below are the only place where a
// number and its noun meet, so the plural is decided once here.
const starCount = n => `${n} ${Number(n) === 1 ? 'star' : 'stars'}`

const TABLE = new Map()
for (const [zh, en] of [...common, ...panels, ...scenes, ...dive, ...deep, ...starBank, ...kingdom]) {
  // A duplicate key would silently shadow an earlier wording, so the tables are
  // checked here instead of at review time.
  if (!zh || !en) throw new Error('i18n: empty entry ' + JSON.stringify([zh, en]))
  if (TABLE.has(zh)) throw new Error('i18n: duplicate entry ' + JSON.stringify(zh))
  TABLE.set(zh, en)
}

// Runtime sentences. Each rule is anchored and applied to the trimmed text, and
// returns the English line or null to let the next rule try. Units are spelled
// out because "3 s" is not how a child reads a clock.
//
// A rule that carries a name or a noun in a capture group translates that group
// itself, so "喂给豆豆" becomes "Feed Doudou" from the same table entry that
// translates "豆豆" everywhere else. That is what keeps a name spelled one way
// across the HUD, the panel and the spoken line.
// A run of sentences the island joined with one separator ("。" between story
// lines, "，" between quiz options) is translated piece by piece, because the
// table holds each piece on its own. A piece the table does not know is left as
// it is, so a partly covered line still reads correctly.
function pieces(text, sep) {
  const glue = sep === '。' ? ' ' : ', '
  return text
    .split(sep)
    .map(part => part.trim().replace(/。$/, ''))
    .filter(Boolean)
    // The table keys a story line with its full stop and a quiz option without
    // one, so each piece is looked up in the shape the table holds it.
    .map(part => translate(sep === '。' ? part + sep : part).replace(/[。.]$/, ''))
    .join(glue)
    .replace(/\s+/g, ' ')
    .trim()
}

// The star time bank spells a handful of labels before a colon; the rule below
// keeps them in one place so a new label is added once.
const STAR_LABELS = {
  '去完成': 'Go do it',
  '已经做完': 'Already done',
  '朗读任务': 'Read the task',
  '朗读成就': 'Read the achievement',
  '确认今天': 'Confirm today',
  '确认完成': 'Confirm done',
  '正在完成星光任务': 'Star task in progress',
  '上次确认': 'Last confirmed',
  '今日游玩截止': "Today's play cutoff",
  '今日已兑换': 'Redeemed today'
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December']

const RULES = [
  // "还剩 3 / 5" — a remaining/limit pair, used by fishing, clams and the quiz.
  [/^还剩 (\d+) \/ (\d+)$/, m => `${m[1]} of ${m[2]} left`],
  // The brawl timer counts down in whole seconds: "还剩 12 秒".
  [/^还剩 (\d+) 秒$/, m => `${m[1]}s left`],
  // The balloon clown's spoken line counts the balloons still in his hand.
  [/^小丑手里还有 (\d+) 个气球，放飞是免费的哦。点一个颜色，再按放飞，气球就会飞上天。$/,
    m => `The clown has ${m[1]} balloons left, and releasing one is free. Pick a colour, then tap release, and the balloon floats up.`],
  // The balloon ride's price line, with and without enough coins.
  [/^热气球观光每次 (\d+) 金币，坐着热气球绕主村庄一圈，再稳稳落回原地。(.+)$/,
    (m, tail) => `A balloon ride costs ${m[1]} coins: one loop around the main village, then a gentle landing back here. ${translate(tail)}`],
  // The brawl dex's summary, whose three counts are live.
  [/^大乱斗图鉴。已遇见 (\d+) 种，共 (\d+) 种，已战胜 (\d+) 种。(.+)$/,
    (m, tail) => `Brawl dex. Met ${m[1]} of ${m[2]}, beaten ${m[3]}. ${translate(tail)}`],
  // "PK" stays as it is: it is the badge a child taps, not a word to translate.
  [/^和野生小动物 PK$/, () => 'PK a wild animal'],
  [/^开始 PK$/, () => 'Start the PK'],
  [/^点 PK 挑战吧$/, () => 'Tap PK to challenge it'],
  [/^结果来啦！$/, () => 'Here comes the result!'],
  // The clock chip's spoken label, which carries a mm:ss reading.
  [/^剩余 (\d+:\d+)$/, m => `Left ${m[1]}`],
  [/^今天剩余游玩时间 (\d+:\d+)$/, m => `Play time left today ${m[1]}`],
  [/^今天已玩 (\d+)$/, m => `Played today ${m[1]}`],
  [/^今天还剩 (\d+)$/, m => `${m[1]} left today`],
  [/^今天还能摘 (\d+)$/, m => `${m[1]} left to pick today`],
  [/^今天还能捡 (\d+)$/, m => `${m[1]} left to gather today`],
  [/^今天还能收 (\d+)$/, m => `${m[1]} left to harvest today`],
  // The clam limit, which the seaside builds by joining a number into a
  // sentence: "今天挖满 3 轮啦" and the line that explains it.
  [/^今天挖满 (\d+) 轮啦$/, m => `That is ${m[1]} rounds of clams today`],
  [/^今天已经挖了(\d+)轮蛤蜊，明天再来吧！$/, m => `You have dug ${m[1]} rounds of clams today. Come back tomorrow!`],
  [/^每天可以挖 (\d+) 轮蛤蜊$/, m => `You can dig ${m[1]} rounds of clams a day`],
  // "第 3 关" and its neighbours.
  [/^第 (\d+) 关$/, m => `Level ${m[1]}`],
  [/^第 (\d+) 题$/, m => `Question ${m[1]}`],
  [/^第 (\d+) 轮$/, m => `Round ${m[1]}`],
  [/^第 (\d+) 种$/, m => `Choice ${m[1]}`],
  // The star-flower garden in the castle builds every question from live
  // numbers -- "3 朵花，每朵 2 颗。" -- so each shape is a rule rather than a
  // table entry, which would need one row per sum. The level labels beside
  // them are built the same way ("第 2 关　数星星", "粉色星花，第 1–3 关").
  [/^第 (\d+) 关　(.+)$/, m => `Level ${m[1]} · ${translate(m[2])}`],
  [/^第 (\d+) 关，(.+)，已通过，可以重玩$/, m => `Level ${m[1]}, ${translate(m[2])}, cleared, play again`],
  [/^第 (\d+) 关，(.+)，推荐$/, m => `Level ${m[1]}, ${translate(m[2])}, recommended`],
  [/^第(\d+)朵花，(\d+)颗星，点一下补一颗$/, m => `Flower ${m[1]}, ${starCount(m[2])}, tap to add one`],
  [/^第(\d+)朵花，(\d+)颗星$/, m => `Flower ${m[1]}, ${starCount(m[2])}`],
  [/^(.+)色星花，第 (\d+–\d+) 关，再玩一次$/, m => `${translate(m[1])} star flowers, levels ${m[2]}, play again`],
  [/^(.+)色星花，第 (\d+–\d+) 关$/, m => `${translate(m[1])} star flowers, levels ${m[2]}`],
  [/^点花补星，每朵 (\d+) 颗。$/, m => `Tap the flowers to fill them in, ${m[1]} stars each.`],
  [/^(\d+) 个 (\d+)，用乘法怎么写？$/, m => `${m[1]} ${Number(m[1])===1?'group':'groups'} of ${m[2]}. How do you write that with times?`],
  [/^(\d+) 朵花，每朵 (\d+) 颗。$/, m => `${m[1]} ${Number(m[1])===1?'flower':'flowers'}, ${m[2]} stars in each.`],
  [/^(\d+) 朵花，一共有几颗星？$/, m => `${m[1]} ${Number(m[1])===1?'flower':'flowers'}. How many stars altogether?`],
  [/^(\d+) 颗一组，跟着亮光数。$/, m => `${Number(m[1])===1?'One star':'Groups of '+m[1]}, count along with the light.`],
  [/^每朵写一个 (\d+)，写 (\d+) 次。$/, m => `Write one ${m[1]} for each flower, ${m[2]} ${Number(m[2])===1?'time':'times'}.`],
  [/^一共 (\d+) 颗星！$/, m => `${m[1]} stars altogether!`],
  [/^找星星，已找到 (\d+) 颗$/, m => `Find the stars, ${m[1]} found`],
  [/^得到(.+)的宝珠！$/, m => `You earned ${translate(m[1])}'s pearl!`],
  [/^精灵宝珠 (\d+) 颗，共七颗$/, m => `Fairy pearls ${m[1]} of seven`],
  [/^星星 (\d+) \/ (\d+)$/, m => `Stars ${m[1]} / ${m[2]}`],
  [/^找([^，。！？\s]+)$/, m => {
    const name = translate(m[1])
    return name === m[1] ? null : `Find ${name}`
  }],
  // A number with a trailing unit, which every counter in the HUD produces.
  [/^(\d+) 秒$/, m => `${m[1]}s`],
  [/^(\d+) 分钟$/, m => `${m[1]} min`],
  // The parent panel's quick-add buttons carry a plus sign.
  [/^\+(\d+) 分钟$/, m => `+${m[1]} min`],
  [/^(\d+) 分$/, m => `${m[1]} min`],
  [/^(\d+) 次$/, m => `${m[1]} times`],
  [/^(\d+) 个$/, m => `${m[1]}`],
  [/^(\d+) 枚$/, m => `${m[1]}`],
  [/^(\d+) 根$/, m => `${m[1]}`],
  [/^(\d+) 件$/, m => `${m[1]}`],
  [/^(\d+) 张$/, m => `${m[1]}`],
  [/^(\d+) 题$/, m => `${m[1]} questions`],
  [/^(\d+) 轮$/, m => `${m[1]} rounds`],
  [/^(\d+) 关$/, m => `${m[1]} levels`],
  [/^(\d+) 级$/, m => `Level ${m[1]}`],
  // The HUD writes the level without a space, so it needs its own rule.
  [/^(\d+)级$/, m => `Level ${m[1]}`],
  [/^(\d+) 个金币$/, m => `${m[1]} coins`],
  // A price tag written as the amount followed by the noun: "12 金币".
  [/^(\d+) 金币$/, m => `${m[1]} coins`],
  // Reward and stat deltas, which are built as "label + amount".
  [/^经验 \+(\d+)$/, m => `XP +${m[1]}`],
  [/^金币 \+(\d+)$/, m => `Coins +${m[1]}`],
  [/^心情 \+(\d+)$/, m => `Mood +${m[1]}`],
  [/^饱食 \+(\d+)$/, m => `Fullness +${m[1]}`],
  [/^爱心 \+(\d+)$/, m => `Love +${m[1]}`],
  [/^贝壳 \+(\d+)$/, m => `Shell +${m[1]}`],
  [/^寻宝 \+(\d+)$/, m => `Treasure +${m[1]}`],
  [/^毛线 \+(\d+)$/, m => `Yarn +${m[1]}`],
  // A treasure find: the item is a table word, the count is a digit. When the
  // item is not a word the table knows, the rule steps aside instead of handing
  // back a half-turned line, so a narrower rule behind it still gets a turn.
  [/^(.+) \+(\d+)$/, m => {
    const item = translate(m[1])
    return item === m[1] ? null : `${item} +${m[2]}`
  }],
  [/^(\d+) \/ (\d+)$/, m => `${m[1]} / ${m[2]}`],
  [/^今日 (\d+) \/ (\d+)$/, m => `Today ${m[1]} / ${m[2]}`],
  // The star tasks' accessible name: a done/total pair inside a sentence.
  [/^今日星光任务，已完成 (\d+) \/ (\d+)$/, m => `Today's star tasks, ${m[1]} of ${m[2]} done`],
  // The rewards panel's shared-allowance note, whose coin figure is live.
  [/^宝箱和钓鱼共用答题额度，连连看、挖蛤蜊、折纸、对战和深海秘境共用每天 (\d+) 枚小游戏金币。$/,
    m => `The chest and fishing share the quiz allowance; matching, clams, paper folding, brawls and the deep sea share ${m[1]} mini-game coins a day.`],
  // A score out of a total, as the puzzle headers write it.
  [/^(\d+) 分 · (.+)$/, m => `${m[1]} pts · ${translate(m[2])}`],
  [/^(\d+) 关 · (.+)$/, m => `${m[1]} levels · ${translate(m[2])}`],
  // A numbered place in a list: "2 · 沉船", "1 · 珊瑚花园".
  [/^(\d+) · (.+)$/, m => `${m[1]} · ${translate(m[2])}`],
  // The fishing options are named after the number on the fish.
  [/^小鱼 (\d+)$/, m => `Fish ${m[1]}`],
  // A counter that starts with its noun: "金币 120，去答题".
  [/^金币 (\d+)，(.+)$/, (m, tail) => `${m[1]} coins, ${tail}`],
  // Selling: "卖出 1 件玉米吗？" and the exchange counter.
  [/^卖出 (\d+) 件(.+)吗？$/, m => `Sell ${m[1]} ${translate(m[2])}?`],
  [/^换 (\d+) 金币$/, m => `Trade for ${m[1]} coins`],
  [/^换邀请函 (\d+) \/ (\d+)$/, m => `Invitations ${m[1]} / ${m[2]}`],
  [/^(\d+) 件，每件 (\d+) 金币$/, m => `${m[1]} of them, ${m[2]} coins each`],
  // The cabinet summary: "共有 3 件　·　总价值 300 金币".
  [/^共有 (\S+) 件　·　总价值 (\S+) 金币$/, m => `${m[1]} in all · worth ${m[2]} coins`],
  // The garden counter: "菜园题 · 今天还剩 3 / 5".
  [/^菜园题 · 今天还剩 (\d+) \/ (\d+)$/, m => `Garden quiz · ${m[1]} of ${m[2]} left today`],
  // Day and night, with the clock time of the next change.
  [/^夜晚　(.+) 天亮$/, m => `Night · sunrise ${m[1]}`],
  [/^白天　(.+) 天黑$/, m => `Day · sunset ${m[1]}`],
  // A friend's line: "豆豆的家", "喂给豆豆", the rename pencil.
  [/^(.+)的家$/, m => `${translate(m[1])}'s home`],
  [/^喂给(.+)$/, m => `Feed ${translate(m[1])}`],
  [/^(.+) ✎$/, m => `${translate(m[1])} ✎`],
  // The same line while a friend is hungry or lonely: the state is a word the
  // table already knows, so it is translated on its own and appended.
  [/^和(.+)互动 ?(饿了|想陪玩)?，点一下抚摸，双击选玩具$/,
    m => `Tap ${translate(m[1])} once to pet, twice to pick a toy${m[2] ? ' · ' + translate(m[2]) : ''}`],
  [/^(.+)最爱吃(.+)。点食物，喂给它吧。$/, m => `${translate(m[1])} loves ${translate(m[2])}. Tap a food to feed it.`],
  // The pet card's accessible name: who it is, what it can do, how it feels.
  [/^(.+)的本领，(.+)，饱食度(\d+)，心情(\d+)$/,
    m => `${translate(m[1])}'s skill: ${translate(m[2])}, fullness ${m[3]}, mood ${m[4]}`],
  [/^(.+) (.+)，(在身边|在家|叫回家)，饱食(\d+)，心情(\d+)$/,
    m => `${translate(m[1])} ${translate(m[2])}, ${translate(m[3])}, fullness ${m[4]}, mood ${m[5]}`],
  // The HUD's accessible name: who the keeper is, their level, where it goes.
  [/^(.+)，(\d+)级，查看经验和新地区$/, m => `${translate(m[1])}, level ${m[2]}, see XP and new places`],
  // The tab title, which carries the keeper's name when they chose one.
  [/^(.+)的爪爪岛$/, m => `${translate(m[1])}'s Paw Island`],
  // An adoptable friend in the shop: "小橘猫 橘子，100 金币".
  [/^(.+) (.+)，(\d+) 金币$/, m => `${translate(m[1])} ${translate(m[2])}, ${m[3]} coins`],
  // A confirmation title that names a place: "珊瑚花园 · 开始解谜？".
  [/^(.+) · 开始解谜？$/, m => `${translate(m[1])} · start the puzzle?`],
  [/^(.+)通过啦！$/, m => `${translate(m[1])} solved!`],
  // The pool's level prompt and the mushroom level header.
  [/^开始第 (\d+) 关？$/, m => `Start level ${m[1]}?`],
  [/^第 (\d+) 关通过啦！$/, m => `Level ${m[1]} cleared!`],
  [/^第 (\d+) 关 · (\d+) 秒拿 (\d+) 分$/, m => `Level ${m[1]} · ${m[2]}s to reach ${m[3]}`],
  [/^得了 (\d+) 分 · (.+)$/, m => `${m[1]} pts · ${translate(m[2])}`],
  // The garden's confirmation lines, which join a crop name to a count.
  [/^收获(.+) × (\d+) · 饱食 −(\d+)$/, m => `Harvest ${translate(m[1])} × ${m[2]} · fullness −${m[3]}`],
  [/^收获(.+) × (\d+)？$/, m => `Harvest ${translate(m[1])} × ${m[2]}?`],
  [/^第 (\d+) 块地 · 答对提前 1 小时$/, m => `Plot ${m[1]} · right answer brings it an hour sooner`],
  [/^一起玩(.+)？$/, m => `Play with the ${translate(m[1])}?`],
  // A reef cell's accessible name: "1 行 2 列 空格".
  [/^(\d+) 行 (\d+) 列 (.+)$/, m => `Row ${m[1]}, column ${m[2]}, ${translate(m[3])}`],
  // A mushroom hole, and the parrot's extra time.
  [/^小洞 (\d+)$/, m => `Hole ${m[1]}`],
  [/^\+(\d+) 秒$/, m => `+${m[1]}s`],
  // The mushroom ticket counter, and the round counter with its limit.
  [/^蘑菇邀请券 (\d+) \/ (\d+)$/, m => `Mushroom tickets ${m[1]} / ${m[2]}`],
  [/^今天还剩 (\d+) \/ (\d+) 轮$/, m => `${m[1]} of ${m[2]} rounds left today`],
  // The XP line under a level: "再得 20 经验升到 6 级", "6 级 · 120 经验".
  [/^再得 (\d+) 经验升到 (\d+) 级$/, m => `${m[1]} more XP to reach level ${m[2]}`],
  [/^(\d+) 级 · (\d+) 经验$/, m => `Level ${m[1]} · ${m[2]} XP`],
  // The ship's price tag: "我有 120 枚金币".
  [/^我有 (\d+) 枚金币$/, m => `I have ${m[1]} coins`],
  // The pool's level picker: "第 3 关，已通过", "第 4 关，未解锁".
  [/^第 (\d+) 关，已通过$/, m => `Level ${m[1]}, cleared`],
  [/^第 (\d+) 关，未解锁$/, m => `Level ${m[1]}, locked`],
  [/^选关，第 (\d+) 关$/, m => `Pick a level, level ${m[1]}`],
  [/^(\d+) 关全过啦！$/, m => `All ${m[1]} levels cleared!`],
  // The paid hint, which names a price and then the child's purse.
  [/^确认花 (\d+) 枚$/, m => `Spend ${m[1]}`],
  [/^花 (\d+) 金币请伙伴帮忙？$/, m => `Spend ${m[1]} coins for a friend's help?`],
  [/^我的金币 (\d+)$/, m => `My coins: ${m[1]}`],
  // Digging: the fullness gate, the round counter and the sand holes.
  [/^挖蛤蜊要 (\d+) 点饱食度$/, m => `Digging clams takes ${m[1]} fullness`],
  [/^现在只有 (\d+) 点，回家喂点东西吧$/, m => `You have only ${m[1]} now. Go home and feed your friend!`],
  [/^今天还剩 (\d+) 轮$/, m => `${m[1]} rounds left today`],
  [/^小沙坑 (\d+)$/, m => `Small sand hole ${m[1]}`],
  [/^冒泡的沙坑$/, m => 'Bubbling sand hole'],
  [/^冒泡的沙坑 (\d+)$/, m => `Bubbling sand hole ${m[1]}`],
  [/^空沙坑$/, m => 'Empty sand hole'],
  [/^空沙坑 (\d+)$/, m => `Empty sand hole ${m[1]}`],
  [/^挖到(.+)啦！$/, m => `You found the ${translate(m[1])}!`],
  [/^没挖到$/, m => 'Nothing here'],
  // The pool's hint button and the confirmation panel's own heading.
  [/^免费 (\d+) 次$/, m => `${m[1]} free`],
  [/^提示确认$/, m => 'Hint'],
  [/^确认一下$/, m => 'Just checking'],
  [/^要向女神祈福吗？每天可以祈福一次哦。$/, m => 'Would you like to pray to the goddess? You may pray once a day.'],
  [/^今天的免费提示已用完$/, m => 'The free hint is used up for today'],
  // The parents' panel keeps its numbers in a <b>, so the sentence arrives with
  // a placeholder where the digit would be.
  [/^今天已玩\{\d+\}$/, () => 'Played today {0}'],
  [/^今天还剩\{\d+\}$/, () => '{0} left today'],
  // A quiz reward is assembled from a fixed sentence and a live coin count, so
  // the number is the only part that cannot live in the table.
  [/^答对啦！得到(\d+)个金币。$/, m => `That is right! You get ${m[1]} coins.`],
  [/^答对啦！得到一条小鱼。$/, () => 'That is right! You got a fish!'],
  // The fishing prompt wraps a question that is already written in the island's
  // language, so only the leading sentence is swapped.
  [/^找一找，哪条小鱼是答案？(.+)$/, m => 'Which fish has the answer? ' + translate(m[1])],
  // An answer button and a garden plot, both named by their number.
  [/^选 (\d+)$/, m => `Pick ${m[1]}`],
  [/^第 (\d+) 块地$/, m => `Plot ${m[1]}`],
  // The garden's own counter, which has no prefix of its own.
  [/^今天还剩 (\d+) \/ (\d+)$/, m => `${m[1]} of ${m[2]} left today`],
  // A shop row's accessible name: "小狗罐头，黑色小狗，10金币". The three parts
  // are a word, a species and a price, and only the first two are table words.
  [/^(.+)，(.+)，(\d+)金币$/, m => `${translate(m[1])}, ${translate(m[2])}, ${m[3]} coins`],
  [/^(.+)，(.+)，已拥有$/, m => `${translate(m[1])}, ${translate(m[2])}, already yours`],
  // A can counted as a unit: "一罐小狗罐头". The measure word becomes "a can of".
  [/^一罐(.+)$/, m => `a can of ${translate(m[1])}`],
  // The growth panel: its title carries the keeper's name, and each milestone
  // is a level plus the place it opens.
  [/^(.+)的成长$/, m => `${translate(m[1])}'s progress`],
  [/^总经验 (\d+)$/, m => `Total XP ${m[1]}`],
  [/^(\d+) 级 · (.+)$/, m => `Level ${m[1]} · ${translate(m[2])}`],
  [/^(\d+) 经验$/, m => `${m[1]} XP`],
  [/^今天的经验 (\d+) \/ (\d+)$/, m => `XP today ${m[1]} / ${m[2]}`],
  [/^喂伙伴，做算术，玩游戏，都能让(.+)升级！$/,
    m => `Feeding a friend, doing sums and playing games all help ${translate(m[1])} level up!`],
  // The ship's price tag: what the child has and what is still missing. It sits
  // above the generic "A · B" rule because both halves are counters, and the
  // generic rule would translate the left half and leave the right one Chinese.
  [/^我有 (\d+) 枚金币 · 还差 (\d+) 枚$/, m => `I have ${m[1]} coins · ${m[2]} to go`],
  [/^还差 (\d+) 枚$/, m => `${m[1]} to go`],
  // The diving lines that join two halves with a dot. They sit in front of the
  // generic "A · B" rule below, because that rule only needs one half to be a
  // known word: it would translate "5 分钟" and leave "最多 5 只" in Chinese.
  [/^(\d+) 分钟 · 最多 (\d+) 只$/, m => `${m[1]} min · up to ${m[2]}`],
  // The balloon clown's bunch and the ride's ticket join halves with a dot and
  // a live count on the left, so they must be ruled before the generic one.
  [/^手里还有 (\{\d+\}|\d+) 个气球 · 免费放飞$/, m => `${m[1]} balloons left · release for free`],
  [/^票价 (\{\d+\}|\d+) · 绕主村庄一圈 · 宠物在地面等你回来$/,
    m => `Ticket ${m[1]} · one loop around the village · your pets wait on the ground`],
  [/^(.+) · 连点收网$/, m => `${translate(m[1])} · tap to pull`],  // A skill row: "黑色小狗 · 寻宝". Kept late so the numbered forms above win,
  // and it stands aside when neither half is a word the table knows, so a
  // narrower rule behind it (the ship's price tag) still gets a turn.
  [/^(.+) · (.+)$/, m => {
    const left = translate(m[1])
    const right = translate(m[2])
    return left === m[1] && right === m[2] ? null : `${left} · ${right}`
  }],
  // A friend's card and the line it is read aloud with. The state in the middle
  // is a table word ("饿了", "想陪玩", "在身边").
  [/^(.+) (.+)，(.+)，饱食(\d+)，心情(\d+)$/,
    m => `${translate(m[1])} ${translate(m[2])}, ${translate(m[3])}, fullness ${m[4]}, mood ${m[5]}`],
  // Meeting an adoptable friend.
  [/^和(.+)打招呼$/, m => `Say hello to ${translate(m[1])}`],
  [/^带(.+)回家吗？$/, m => `Take ${translate(m[1])} home?`],
  [/^(\d+)　带回家$/, m => `${m[1]} · take me home`],
  [/^我是(.+)！花(\d+)个金币，带我回家吗？$/,
    m => `I am ${translate(m[1])}! I cost ${m[2]} coins. Will you take me home?`],
  // Buying: the panel's question, the effect line and the confirmation.
  [/^要买(.+)吗？$/, m => `Buy the ${translate(m[1])}?`],
  [/^(.+)经验 \+(\d+)$/, m => `${translate(m[1])} XP +${m[2]}`],
  [/^要花(\d+)个金币，买(.+)吗？$/, m => `Spend ${m[1]} coins on the ${translate(m[2])}?`],
  // The gem cabinet's summary and its per-stone value.
  [/^收藏 (\d+) 件$/, m => `${m[1]} in the collection`],
  [/^每件 (\d+) 金币$/, m => `${m[1]} coins each`],
  [/^(.+) (\d+) 件，每件 (\d+) 金币$/, m => `${translate(m[1])} × ${m[2]}, ${m[3]} coins each`],
  // A spoken line the panels punctuate themselves: "钻石。". The inner word is
  // looked up first, and a miss leaves the line alone rather than half-turning it.
  //
  // The inner part must be a single word, never a run of sentences. A spoken
  // summary joins several finished sentences, and the greedy capture here would
  // swallow all of them, translate only the head and append one full stop --
  // "…, 4 of them.." with the rest of the line gone. A line that carries an
  // inner sentence mark belongs to joinedTranslate, so this rule steps aside.
  [/^(.+)。$/, m => {
    if (/[。；！？]/.test(m[1])) return null
    const inner = translate(m[1])
    return inner === m[1] ? null : inner + '.'
  }],
  // Canned food is generated from the species, so its name is too.
  [/^(.+)罐头$/, m => {
    const who = translate(m[1])
    return who === m[1] ? null : `${who} food`
  }],
  // The HUD's nudge, which joins a verb to a name.
  [/^回家喂(.+)$/, m => `Go home and feed ${translate(m[1])}`],
  // A pet's name tag under the pet: the name, then the state as one word. The
  // builder joins them with a space, so the captured name carries a trailing one
  // and has to be trimmed before it is glued to the English sentence.
  [/^(.+?)\s*(饿了|想陪玩)$/, m => `${translate(m[1].trim())} ${m[2] === '饿了' ? 'is hungry' : 'wants to play'}`],
  // The word book's count, which grows as the child learns words.
  [/^你已经认识 (\d+) 个词啦。点一个，再听一遍。$/,
    m => `You know ${m[1]} ${m[1] === '1' ? 'word' : 'words'}. Tap one to hear it again.`],
  // The toy box: its empty state, its heading and the line a toy card is read
  // aloud with ("玩皮球，心情加30，小岛主经验加5").
  [/^玩具箱空空的$/, () => 'The toy box is empty'],
  [/^可以去宠物商店买玩具$/, () => 'You can buy toys at the pet shop'],
  [/^玩(.+)，心情加(\d+)，(.+)经验加(\d+)$/,
    m => `Play with the ${translate(m[1])}, mood +${m[2]}, ${translate(m[3])} XP +${m[4]}`],
  [/^玩(.+)，心情加(\d+)$/, m => `Play with the ${translate(m[1])}, mood +${m[2]}`],
  // The toy box's heading: "陪豆豆玩".
  [/^陪(.+)玩$/, m => `Play with ${translate(m[1])}`],
  // A cooking time, the XP bar under a level, and the trees' daily allowance.
  [/^需要 (\d+) 秒$/, m => `Takes ${m[1]}s`],
  [/^经验 (\d+) \/ (\d+)$/, m => `${m[1]} / ${m[2]} XP`],
  [/^今天还可收 (\d+) 次$/, m => `${m[1]} more to harvest today`],
  // The same allowance, appended to a gathering site's name: "菜园，今天还可收 3 次".
  [/^(.+)，今天还可收 (\d+) 次$/, m => `${translate(m[1])}, ${m[2]} more to harvest today`],
  // A reef grid cell's spoken label: "2 行 3 列 贝壳".
  [/^(\d+) 行 (\d+) 列 (.+)$/, m => `Row ${m[1]}, column ${m[2]}, ${translate(m[3])}`],
  // A reef door's state, which is appended to the name: "珊瑚花园，已通过".
  [/^(.+)，(已通过|未解锁)$/, m => `${translate(m[1])}, ${translate(m[2])}`],
  [/^已通过$/, () => 'cleared'],
  [/^未解锁$/, () => 'locked'],
  // A dex slot nobody has met yet: the copy is three fullwidth question marks,
  // which carry no ideograph, so it is a rule rather than a table entry.
  [/^\uFF1F+$/, () => '???'],
  [/^菜园题$/, () => 'Garden quiz'],
  // A skill button and the garden helper, both naming the friend first.
  [/^(.+)，帮我去掉一个错答案$/, m => `${translate(m[1])}, take away one wrong answer`],
  [/^(.+)，给所有种子浇水$/, m => `${translate(m[1])}, water all the seeds`],
  [/^(.+)，一起浇水$/, m => `${translate(m[1])}, water them together`],

  // --- diving: the counters Dave's panels build around a number --------------
  // "5 分钟 · 最多 5 只" and "小丑鱼 · 连点收网" are ruled above, ahead of the
  // generic two-part rule.
  // "答对 3 题换 1 瓶　0 / 3" — the quiz needs three right answers per tank.
  [/^答对 3 题换 1 瓶　(\d+) \/ 3$/, m => `3 right answers for 1 tank · ${m[1]} / 3`],
  [/^我的收获　(\d+) 只$/, m => `My catch · ${m[1]} fish`],
  [/^收获 (\d+) \/ 5$/, m => `Catch ${m[1]} / 5`],
  [/^朗读 (.+)$/, m => `Read ${m[1]}`],
  // The quiz's progress and the sold-fish confirmation's spoken label, both a
  // word count around a number.
  [/^单词 (\d+) \/ (\d+)$/, m => `Word ${m[1]} / ${m[2]}`],
  [/^出售一只(.+)，(\d+)金币$/, m => `Sell one ${translate(m[1])} for ${m[2]} coins`],
  [/^再答对 (\d+) 题，领 1 瓶氧气$/, m => `${m[1]} more right answers for 1 tank of air`],
  [/^卖出 1 只(.+)，得 (\d+) 金币？$/, m => `Sell one ${translate(m[1])} for ${m[2]} coins?`],
  [/^已放入食材篮　共值 (\d+)$/, m => `In the food basket · worth ${m[1]}`],
  [/^收网 (\d+) \/ (\d+)$/, m => `Pull ${m[1]} / ${m[2]}`],

  // --- the newer places: brawl, balloons, paper folding, the ocean dex ------
  // A zone list joined with a middle dot and no spaces ("森林·菜园·泳池").
  // The generic "A · B" rule needs spaces, so this shape needs its own, and the
  // three-part form has to be tried before the two-part one.
  //
  // The halves keep whatever spacing they were written with, and a half that is
  // not a known word comes back unchanged. Joining unconditionally would still
  // rewrite the line -- "a 题　·　b" gained a space on each visit -- and because
  // the observer re-reads every text it changes, one such line never settled:
  // the spaces grew on every pass and the panel repainted forever. So a join
  // that taught the line nothing new steps aside instead.
  [/^([^·]+)·([^·]+)·([^·]+)$/, m => {
    const parts = [m[1], m[2], m[3]].map(translate)
    if (parts.every((part, i) => part === m[i + 1])) return null
    return parts.map(part => part.trim()).join(' · ')
  }],
  [/^([^·]+)·([^·]+)$/, m => {
    const parts = [m[1], m[2]].map(translate)
    if (parts.every((part, i) => part === m[i + 1])) return null
    return parts.map(part => part.trim()).join(' · ')
  }],
  [/^喂食加 (\d+) 心情，双击 伙伴选玩具$/,
    m => `Feeding adds ${m[1]} mood; double-tap a friend to pick a toy`],
  [/^今天已找到 (\d+) \/ (\d+)$/, m => `Found ${m[1]} / ${m[2]} today`],
  [/^已遇见 (\d+) \/ (\d+)$/, m => `Met ${m[1]} / ${m[2]}`],
  [/^已战胜 (\d+) \/ (\d+)$/, m => `Beaten ${m[1]} / ${m[2]}`],
  [/^已认识 (\d+) \/ (\d+) 种$/, m => `Know ${m[1]} of ${m[2]} species`],
  [/^最高连对 (\d+) 题$/, m => `Best streak ${m[1]} questions`],
  // One balloon's own name. The bunch counter and the ride's ticket join two
  // halves with a dot and a live count, so they are ruled earlier still.
  [/^(.+)气球，点一下选它$/, m => `The ${translate(m[1])} balloon, tap to pick it`],
  [/^起飞！绕岛一圈$/, () => 'Take off! One loop around the island'],
  // Paper folding: the stock counters, a blueprint's two states and the shop.
  [/^卡纸 (\d+)$/, m => `Card stock ${m[1]}`],
  [/^贴纸 (\d+)$/, m => `Stickers ${m[1]}`],
  [/^背包里有 (\d+) 张$/, m => `${m[1]} in your bag`],
  [/^(.+)，需要卡纸 (\d+) 张、贴纸 (\d+) 张，材料还不够$/,
    m => `${translate(m[1])} needs ${m[2]} card stock and ${m[3]} stickers. You do not have enough yet.`],
  [/^(.+)，需要卡纸 (\d+) 张、贴纸 (\d+) 张，点一下开始折$/,
    m => `${translate(m[1])} needs ${m[2]} card stock and ${m[3]} stickers. Tap to start folding.`],
  [/^(.+)，还没解锁，需要 (\d+) 金币，点一下解锁$/,
    m => `${translate(m[1])} is locked and costs ${m[2]} coins. Tap to unlock.`],
  [/^(.+)，还没解锁，需要 (\d+) 金币，金币还不够$/,
    m => `${translate(m[1])} is locked and costs ${m[2]} coins. You do not have enough yet.`],
  [/^(.+)，还没折好，点一下去图纸桌$/,
    m => `${translate(m[1])} is not folded yet. Tap to go to the blueprint table.`],
  [/^(.+)，还没解锁，点一下去图纸桌$/,
    m => `${translate(m[1])} is locked. Tap to go to the blueprint table.`],
  [/^(.+)，折到第 (\d+) 折，共 (\d+) 折，点一下继续$/,
    m => `${translate(m[1])}, fold ${m[2]} of ${m[3]}. Tap to carry on.`],
  [/^还差 (\d+) 金币$/, m => `${m[1]} coins short`],
  [/^花 (\d+) 金币买一张(.+)$/, m => `Spend ${m[1]} coins on one ${translate(m[2])}`],
  [/^每天探索小岛，最多能找到 (\d+) 份材料。买来的材料另算。$/,
    m => `You can find up to ${m[1]} materials a day while exploring. Bought ones do not count.`],
  // The gem summon's allowance, and a basket cell that counts a catch.
  [/^每天 (\d+) 次，(\d+)% 机会召唤一颗宝石$/,
    m => `${m[1]} a day, a ${m[2]}% chance of a gem`],
  [/^× (\d+)　(\{\d+\})$/, m => `× ${m[1]} ${m[2]}`],
  // The same counters, but the figure sits in an inline element, so the key
  // arrives with a placeholder where the digit would be. Either half may be a
  // placeholder or a plain digit, so both forms are accepted.
  [/^已遇见 (\{\d+\}|\d+) \/ (\{\d+\}|\d+)$/, m => `Met ${m[1]} / ${m[2]}`],
  [/^已战胜 (\{\d+\}|\d+) \/ (\{\d+\}|\d+)$/, m => `Beaten ${m[1]} / ${m[2]}`],
  [/^已认识 (\{\d+\}|\d+) \/ (\{\d+\}|\d+) 种$/, m => `Know ${m[1]} of ${m[2]} species`],
  [/^最高连对 (\{\d+\}|\d+) 题$/, m => `Best streak ${m[1]} questions`],
  [/^背包里有 (\{\d+\}|\d+) 张$/, m => `${m[1]} in your bag`],
  // A friend you cannot adopt yet: "彩虹独角兽 彩虹，找精灵女王兑换".
  [/^(.+) (.+)，找精灵女王兑换$/, m => `${translate(m[1])} ${translate(m[2])}, trade with the fairy queen`],

  // --- the deep trench -----------------------------------------------------
  // Every line here carries the name of a sea friend, so the name is looked up
  // through the same table and stays spelled one way everywhere it appears.
  [/^去看看(.+)，(\d+)星$/, m => `Go and see the ${translate(m[1])}, ${m[2]} ${m[2] === '1' ? 'star' : 'stars'}`],
  [/^(.+)，(\d+)星，听它的科普小知识$/, m => `${translate(m[1])}, ${m[2]} ${m[2] === '1' ? 'star' : 'stars'}, hear a fact about it`],
  [/^抓到(.+)啦$/, m => `Caught the ${translate(m[1])}!`],
  [/^答对啦，抓到(.+)！$/, m => `Right! You caught the ${translate(m[1])}!`],
  [/^选项([A-Z])，(.+)$/, m => `Option ${m[1]}, ${translate(m[2])}`],
  // The dive counter and the streak put their number inside a bold element, so
  // the key arrives with a placeholder instead of a digit.
  [/^今日还能潜 (\{\d+\}|\d+) \/ (\d+) 次$/, m => `${m[1]} of ${m[2]} dives left today`],
  [/^连对 (\{\d+\}|\d+) 题$/, m => `Streak ${m[1]} questions`],
  [/^今日还剩 (\d+) 次$/, m => `${m[1]} dives left today`],
  [/^\+(\d+) 金币$/, m => `${m[1]} coins`],
  [/^挑战连续答对 (\d+) 题！答错可以再选，但连对会重新数哦。$/,
    m => `Answer ${m[1]} in a row! A wrong pick can be tried again, but the streak starts over.`],
  [/^读完绘本再答题，答对就能把(.+)请进图鉴哦！$/,
    m => `Read the story, then answer the question. Get it right and the ${translate(m[1])} joins your dex!`],
  [/^答对啦！(.+)游进了你的海洋图鉴！$/,
    m => `Right! The ${translate(m[1])} swims into your ocean dex!`],
  [/^答对啦！老朋友的(.+)又来拜访你啦！$/,
    m => `Right! Your old friend the ${translate(m[1])} has come to visit again!`],
  [/^你已经连续答对 (\d+) 题啦！$/, m => `You have answered ${m[1]} in a row!`],
  [/^哇，(\d+) 种海洋动物全部集齐啦！$/, m => `Wow, all ${m[1]} sea animals collected!`],
  [/^今天已经潜满 (\d+) 次啦[，！](.+)$/,
    (m, tail) => `That is all ${m[1]} dives for today! ${translate(tail)}`],
  [/^深海里有 (\d+) 只海洋朋友在等你！点一点它们，翻开绘本认识一下吧！$/,
    m => `${m[1]} sea friends are waiting in the deep! Tap one to open its storybook.`],
  // The picture-book spread and the option list are several sentences joined at
  // build time, so the tail is split back into its pieces before translating:
  // the table holds each story line and each option on its own.
  [/^《(.+)》的绘本。(.*)$/,
    (m, tail) => `The storybook of the ${translate(m[1])}. ${pieces(tail, '。')}`],
  [/^(.+) 选一选：(.*)$/,
    (m, tail) => `${translate(m[1])} Pick one: ${pieces(tail, '，')}`],
  [/^海洋图鉴。已经认识了 (\d+) 种海洋动物。点一只小动物，听它的科普小知识！$/,
    m => `Ocean dex. You have met ${m[1]} sea animals. Tap one to hear a little fact about it!`],
  [/^老朋友(.+)又来找你玩啦！$/, m => `Your old friend the ${translate(m[1])} has come to play again!`],

  // --- the star time bank --------------------------------------------------
  // The bank builds most of its lines as "label：value", where the label is one
  // of a handful of fixed words and the value is a task name, a time or a
  // count. Only these labels are treated as a pair, so a colon inside a task
  // name a parent typed is never mistaken for one.
  [/^(去完成|已经做完|朗读任务|朗读成就|确认今天|确认完成|正在完成星光任务|上次确认|今日游玩截止|今日已兑换)：(.+)$/,
    m => `${STAR_LABELS[m[1]]}: ${translate(m[2])}`],
  // "已经做完：读一首诗，请家长确认" — the tail is the same sentence everywhere.
  [/^(.+)，请家长确认$/, m => `${translate(m[1])}, ask a parent to confirm`],
  // The lock page's spoken greeting, alone and followed by a sentence.
  [/^加油呀！(.+)$/, m => `You can do it, ${translate(m[1])}!`],
  [/^加油呀！(.+)。(.+)$/, (m, tail) => `You can do it, ${translate(m[1])}! ${tail}`],
  // Reward tags, which are "label + amount + unit" assembled at build time.
  [/^完成可得 (\d+) 星光$/, m => `Earn ${m[1]} starlight`],
  [/^达成奖励 (\d+) 星光$/, m => `Reward ${m[1]} starlight`],
  [/^还差 (\d+) 颗$/, m => `${m[1]} short`],
  [/^还差 (\d+) 颗星光$/, m => `${m[1]} starlight short`],
  [/^(\d+) 星光$/, m => `${m[1]} starlight`],
  // A star rating, which the achievement medal and the deep-sea dex share.
  [/^(\d+) 星$/, m => `${m[1]} ${m[1] === '1' ? 'star' : 'stars'}`],
  // The wallet and the ledger, whose numbers sit inside a sentence.
  [/^星光余额 (\d+) 颗$/, m => `Starlight balance ${m[1]}`],
  [/^变更后余额 (\d+) 星光$/, m => `Balance after ${m[1]} starlight`],
  [/^余额 (\d+)$/, m => `Balance ${m[1]}`],
  [/^(增加|减少) (\d+) 星光$/, m => `${m[1] === '增加' ? 'Add' : 'Remove'} ${m[2]} starlight`],
  [/^共 (\d+) 条记录$/, m => `${m[1]} entries`],
  // Task progress, achievement progress and the streak counter.
  [/^已完成 (\d+) \/ (\d+)$/, m => `${m[1]} of ${m[2]} done`],
  [/^连续 (\d+) \/ (\d+) 天$/, m => `${m[1]} of ${m[2]} days`],
  [/^新一轮 (\d+) \/ (\d+) 天$/, m => `New round, ${m[1]} of ${m[2]} days`],
  [/^进度 (\d+) \/ (\d+)$/, m => `${m[1]} / ${m[2]}`],
  [/^已完成 ×(\d+)$/, m => `Done ×${m[1]}`],
  // The achievement header and its filter buttons, which count what is below.
  [/^共 (\{\d+\}|\d+) 个成就，已完成 (\{\d+\}|\d+) 个$/, m => `${m[1]} achievements, ${m[2]} done`],
  [/^全部成就 (\d+) 个$/, m => `All achievements, ${m[1]}`],
  [/^未完成成就 (\d+) 个$/, m => `Unfinished achievements, ${m[1]}`],
  [/^已完成成就 (\d+) 个$/, m => `Finished achievements, ${m[1]}`],
  // The redeem buttons: what a choice costs, and why it cannot be taken.
  [/^用 (\d+) 颗星光兑换 (\d+) 分钟游玩时间$/, m => `Spend ${m[1]} starlight for ${m[2]} minutes of play time`],
  [/^用 (\d+) 颗星光兑换 (\d+) 分钟游玩时间，(.+)$/,
    (m, tail) => `Spend ${m[1]} starlight for ${m[2]} minutes of play time, ${tail}`],
  [/^星光不足，还差 (\d+) 颗$/, m => `not enough starlight, ${m[1]} short`],
  [/^星光余额不足，还差 (\d+) 颗星光。完成任务就能赚星光啦！$/,
    m => `Not enough starlight yet; ${m[1]} short. Finish tasks to earn more!`],
  // The same sentence, but the spoken summary is cut at its full stops before
  // it reaches the rule above, so each half has to stand on its own as well.
  [/^星光余额不足，还差 (\d+) 颗星光。$/, m => `Not enough starlight yet; ${m[1]} short.`],
  [/^完成任务就能赚星光啦！$/, () => 'Finish tasks to earn more!'],
  [/^(\d+) 分钟游玩时间$/, m => `${m[1]} minutes of play time`],
  // A calendar day, as the ledger and the streak's last confirmation write it.
  [/^(\d+)月(\d+)日(.*)$/, m => `${MONTHS[Number(m[1]) - 1] || m[1]} ${m[2]}${m[3]}`],
  // The star bank's spoken summary, one rule per sentence it is built from.
  // The task and achievement names inside them are looked up in the table, so
  // a parent renaming a task keeps working without a new rule.
  [/^(.+?)，(\d+) 颗星光，(待完成|已做完)[。；]$/,
    m => `${translate(m[1])}, ${m[2]} starlight, ${translate(m[3])}`],
  [/^星光成就，共 (\d+) 个，已完成 (\d+) 个，未完成 (\d+) 个。$/,
    m => `Star achievements: ${m[1]} in all, ${m[2]} done, ${m[3]} to go.`],
  [/^当前筛选：(.+?)，(\d+) 个。$/,
    m => `Showing ${translate(m[1])}, ${m[2]} of them.`],
  // The list of achievement names, joined with a Chinese enumeration comma.
  // Each name is a table entry of its own, so the list is split and translated
  // name by name: a whole-string lookup would leave every name in Chinese.
  [/^包括：(.+)。$/, m => {
    const names = m[1].split('、').map(name => translate(name.trim()))
    if (names.some(name => hasChinese(name))) return null
    return `Including: ${names.join(', ')}.`
  }],
  [/^星光时间银行，兑换时间。$/, () => 'Star time bank, redeem time.'],
  [/^我的星光有 (\d+) 颗。$/, m => `I have ${m[1]} starlight.`],
  [/^1 颗星光换 1 分钟，每天只能兑换 1 次。$/,
    () => 'One starlight buys one minute, and it can be redeemed once a day.']
]

function applyRule(key) {
  for (const [pattern, build] of RULES) {
    const found = pattern.exec(key)
    if (!found) continue
    // The tail of a two-part rule is translated on its own, so "第 3 关 · 已通过"
    // does not leave a Chinese half behind.
    const tail = found[2] != null ? translate(found[2]) : undefined
    const english = build(found, tail)
    // A rule may look like it fits and then find that the part it captured is
    // not a word it knows ("钻石。" whose inner word is unknown). It returns
    // null and the next rule gets its turn, so a broad pattern never shields a
    // narrower one behind it.
    if (english != null) return english
  }
  // Decoration rides at the edge of a sentence, so the key a counter is looked
  // up by can carry a placeholder it does not care about: "还剩 10 / 10{0}" is
  // the same counter with an icon after it. The edge placeholders are peeled
  // off, the words in between are translated, and the placeholders go back.
  const edge = /^((?:\{\d+\})*)(.*?)((?:\{\d+\})*)$/.exec(key)
  if (edge && edge[2] && (edge[1] || edge[3])) {
    const middle = translate(edge[2])
    if (middle !== edge[2]) return edge[1] + middle + edge[3]
  }
  return null
}

// Some lines are two words run together with no separator, because the island
// built them from a species and a name: "小橘猫橘子" is the orange kitten called
// Tangerine, and both halves are already in the table. Nothing in the table can
// key on the pair, so the longest known head is taken and the rest is looked up
// on its own. Only a miss reaches here, and the answer is remembered, so the
// scan over the table happens once per unknown line rather than once per draw.
const SPLIT_KEYS = [...TABLE.keys()].sort((a, b) => b.length - a.length)
const splitCache = new Map()

function splitTranslate(text) {
  if (splitCache.has(text)) return splitCache.get(text)
  let english = null
  for (const head of SPLIT_KEYS) {
    if (head.length < 2 || head.length >= text.length) continue
    if (!text.startsWith(head)) continue
    const rest = text.slice(head.length)
    const tail = TABLE.get(rest) ?? applyRule(rest)
    if (tail == null || hasChinese(tail)) continue
    english = TABLE.get(head) + ' ' + tail
    break
  }
  splitCache.set(text, english)
  return english
}

// A spoken summary is often several finished sentences joined with a separator:
// the star bank reads "星光时间银行。今日星光任务，已完成 0 / 3。…" as one line so
// the whole page is described in one go. No table can key on the join, because
// the middle parts carry live counts, so the line is cut at its sentence marks
// and each part goes through the table on its own.
//
// Every part must come back English before the join is used. One unknown piece
// would leave Chinese inside an English line, which reads worse than the whole
// line staying Chinese and falling through to the table.
const SENTENCE_TAIL = /[^。；！？]+[。；！？]/g
function joinedTranslate(text) {
  if (text.length < 8 || !/[。；！？]/.test(text)) return null
  const parts = text.match(SENTENCE_TAIL)
  if (!parts || parts.length < 2) return null
  const english = parts.map(part => translate(part.trim()))
  if (english.some(line => hasChinese(line))) return null
  return english.join(' ')
}

// Swap one line. Whitespace around the text is preserved because the markup
// relies on it: "还剩 " and " / " are separate text runs and dropping a space
// would glue a number to the word before it.
export function t(text) {
  if (locale !== 'en' || typeof text !== 'string') return text
  const trimmed = text.trim()
  if (!trimmed || !CJK.test(trimmed)) return text
  const direct = TABLE.get(trimmed)
  const english = direct != null
    ? direct
    : applyRule(trimmed) ?? joinedTranslate(trimmed) ?? splitTranslate(trimmed)
  if (english == null) return text
  const lead = text.slice(0, text.indexOf(trimmed))
  const tail = text.slice(text.indexOf(trimmed) + trimmed.length)
  return lead + english + tail
}

// translate is the name the rest of the code reads better with: it says what it
// does to a sentence, while t() is what the tables are written against.
export const translate = t

// What is still Chinese in English mode. Only the completeness test calls this:
// it is how a missing entry is caught before a child sees it.
export function untranslated(text) {
  return hasChinese(t(text)) ? text : null
}

// ---------------------------------------------------------------------------
// The DOM half. Every panel is built as an HTML string and handed to innerHTML,
// so there is no single place to translate on the way in. Rather than edit every
// builder, the rendered tree is translated after the fact: sentences are
// rewritten in place, and the few attributes a screen reader reads with them.
// ---------------------------------------------------------------------------
const ATTRS = ['aria-label', 'title', 'placeholder', 'alt']

// Elements that stay inside a sentence. Anything else — a div, a p, a button —
// starts a new one, because it is laid out as its own block and its text is a
// separate thing to say.
const INLINE = new Set([
  'B', 'I', 'EM', 'STRONG', 'SMALL', 'SPAN', 'A', 'CODE', 'U', 'S', 'SUB', 'SUP',
  'MARK', 'TIME', 'ABBR', 'CITE', 'Q', 'INS', 'DEL', 'KBD', 'SAMP', 'VAR', 'BDI', 'BDO'
])

const PLACEHOLDER = /\{(\d+)\}/g

// collect reads one sentence starting at `from`. A sentence ends at a block
// element or a line break, because both are laid out as their own thing and the
// copy on either side is a complete thought that the table can key on alone.
//
// It returns the shape the table is keyed by, the nodes the sentence is made of,
// and the index of the child that ended it.
function collect(parent, from) {
  const nodes = []
  const parts = []
  const decor = []
  let text = ''
  let i = from
  const children = parent.childNodes
  for (; i < children.length; i++) {
    const child = children[i]
    if (child.nodeType === 3) {
      text += child.nodeValue
      nodes.push(child)
      continue
    }
    if (child.nodeType !== 1) {
      nodes.push(child)
      continue
    }
    const tag = child.tagName
    if (tag === 'SCRIPT' || tag === 'STYLE') {
      nodes.push(child)
      continue
    }
    if (tag === 'BR') break
    if (!INLINE.has(tag)) break
    // An element with no text of its own (a switch, a badge, an icon span) is
    // decoration: it rides along at the end of the sentence instead of becoming
    // a placeholder, so "声音和朗读<span class=switch>" stays one key.
    if (!child.textContent.trim()) {
      decor.push(child)
      nodes.push(child)
      continue
    }
    parts.push(child)
    nodes.push(child)
    text += '{' + (parts.length - 1) + '}'
  }
  return {text, nodes, parts, decor, end: i}
}

// write replaces one sentence with its English form. Placeholder nodes are moved
// rather than cloned so their own translated text and listeners survive, and
// decoration (an icon, a switch) is left where it is and simply kept: it rides
// at the end of the sentence, so the new text goes in front of it.
function write(parent, sentence, english) {
  const doc = parent.ownerDocument || globalThis.document
  const kept = new Set([...sentence.decor, ...sentence.parts])
  // The text goes where the sentence's own words were, which is in front of any
  // trailing decoration and behind any leading icon.
  const anchor = sentence.nodes.find(node => !kept.has(node)) || null
  const pieces = []
  let last = 0
  for (const found of english.matchAll(PLACEHOLDER)) {
    const before = english.slice(last, found.index)
    if (before) pieces.push(doc.createTextNode(before))
    const part = sentence.parts[Number(found[1])]
    if (part) pieces.push(part)
    last = found.index + found[0].length
  }
  const after = english.slice(last)
  if (after) pieces.push(doc.createTextNode(after))
  for (const piece of pieces) parent.insertBefore(piece, anchor)
  for (const node of sentence.nodes) {
    if (kept.has(node)) continue
    if (node.parentNode === parent) parent.removeChild(node)
  }
}

// translateElement rewrites one element and everything under it. Idempotent:
// English text has no CJK left, so a second pass finds nothing to do.
function translateElement(el) {
  for (const name of ATTRS) {
    const value = el.getAttribute?.(name)
    if (value && CJK.test(value)) el.setAttribute(name, t(value))
  }
  // Sentences are read left to right, and each one is either replaced whole or
  // left alone with its inline parts translated in place.
  let index = 0
  let guard = 0
  while (index < el.childNodes.length && guard++ < 1000) {
    const child = el.childNodes[index]
    if (child.nodeType === 1) {
      const tag = child.tagName
      if (tag !== 'SCRIPT' && tag !== 'STYLE') translateElement(child)
      index++
      continue
    }
    if (child.nodeType !== 3) {
      index++
      continue
    }
    const sentence = collect(el, index)
    if (!CJK.test(sentence.text)) {
      for (const part of sentence.parts) translateElement(part)
      index = Math.max(sentence.end, index + 1)
      continue
    }
    const english = t(sentence.text)
    for (const part of sentence.parts) translateElement(part)
    if (english === sentence.text) {
      index = Math.max(sentence.end, index + 1)
      continue
    }
    write(el, sentence, english)
    // write() rebuilt this range and removed the Chinese that was in it, so the
    // scan starts over from the beginning. Each pass consumes at least one
    // sentence, which is what bounds the loop; the guard only catches a table
    // entry that maps a sentence to itself.
    index = 0
  }
}

// Translate a whole subtree. Safe to call on a node that is already English:
// nothing matches and no node is written.
export function translateTree(root) {
  if (locale !== 'en' || !root) return root
  if (root.nodeType === 3) {
    const english = t(root.nodeValue)
    if (english !== root.nodeValue) root.nodeValue = english
    return root
  }
  if (root.nodeType === 1) translateElement(root)
  return root
}

// Keep up with panels built after boot. The observer is installed once, in
// either language: the island can be switched into English mid-session, and an
// observer that only existed when the page booted in English would leave every
// later panel untranslated. In Chinese drain() finds nothing to do, so the cost
// is one flag check per mutation batch.
let observer = null
let queued = false
const pending = new Set()

function drain() {
  queued = false
  const batch = [...pending]
  pending.clear()
  for (const node of batch) {
    if (!node.isConnected) continue
    translateTree(node)
  }
}

function note(node) {
  if (!node) return
  pending.add(node)
  if (queued) return
  queued = true
  queueMicrotask(drain)
}

export function watchTree(root) {
  if (!root || observer || typeof MutationObserver === 'undefined') return
  observer = new MutationObserver(records => {
    if (locale !== 'en') return
    for (const record of records) {
      if (record.type === 'characterData') note(record.target)
      else for (const node of record.addedNodes) note(node)
    }
  })
  observer.observe(root, {childList: true, characterData: true, subtree: true})
}

// The head is outside the observed tree, and two of its values are user-facing.
//
// The shell that index.html ships (the tab title, the two meta names, the
// canvas label) is written in Chinese, and translating it destroys the only
// copy of the original. A session that switches back to Chinese therefore needs
// that copy kept, so it is taken before the first translation and reused.
let shell = null
function snapshotShell() {
  if (shell || typeof document === 'undefined') return shell
  shell = {
    lang: document.documentElement.lang || 'zh-Hans',
    metas: [...document.querySelectorAll('meta[name="application-name"], meta[name="apple-mobile-web-app-title"]')]
      .map(meta => ({meta, text: meta.getAttribute('content') || ''})),
    attrs: []
  }
  for (const el of document.querySelectorAll('#scene[aria-label]')) {
    shell.attrs.push({el, name: 'aria-label', text: el.getAttribute('aria-label')})
  }
  return shell
}

export function translateDocument() {
  const kept = snapshotShell()
  if (!kept) return
  const english = locale === 'en'
  document.documentElement.lang = english ? 'en' : kept.lang
  // The tab title is rebuilt from the save rather than from the shell, because
  // a child may have renamed the island; the caller sets it in Chinese first.
  if (english && document.title) document.title = t(document.title)
  for (const {meta, text} of kept.metas) meta.setAttribute('content', english ? t(text) : text)
  for (const {el, name, text} of kept.attrs) el.setAttribute(name, english ? t(text) : text)
}

// sentencesOf lists the keys a subtree would be translated by: one entry per
// sentence, in the {0}/{1} shape the table is written against, plus the
// attributes that are read aloud with it. Only the copy tooling calls this — it
// is how the table is generated instead of guessed.
export function sentencesOf(root) {
  const found = new Set()
  const visit = node => {
    if (node.nodeType !== 1) return
    for (const name of ATTRS) {
      const value = node.getAttribute?.(name)
      if (value && CJK.test(value)) found.add(value)
    }
    let i = 0
    while (i < node.childNodes.length) {
      const child = node.childNodes[i]
      if (child.nodeType === 1) {
        if (child.tagName !== 'SCRIPT' && child.tagName !== 'STYLE') visit(child)
        i++
        continue
      }
      if (child.nodeType !== 3) {
        i++
        continue
      }
      const sentence = collect(node, i)
      if (CJK.test(sentence.text)) found.add(sentence.text)
      i = Math.max(sentence.end, i + 1)
    }
  }
  visit(root)
  return [...found]
}

// The audit the completeness test uses: every sentence still Chinese after a
// translation pass, with the file that produced it unknown but the wording
// exact. Only the tests call this.
export function remainingChinese(root) {
  const found = new Set()
  const visit = node => {
    if (node.nodeType === 3) {
      const value = node.nodeValue.trim()
      if (value && CJK.test(value)) found.add(value)
      return
    }
    if (node.nodeType !== 1) return
    for (const name of ATTRS) {
      const value = node.getAttribute?.(name)
      if (value && CJK.test(value)) found.add(value)
    }
    for (const child of node.childNodes) visit(child)
  }
  visit(root)
  return [...found]
}