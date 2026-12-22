// Every thing the island can name lives here, once, as an id plus one entry per
// language. Nothing in this file knows about a scene, a panel or a sound: it is
// the single source of truth that the bake script reads, the word book lists and
// the touch handler speaks.
//
// A word entry carries three things beyond its spelling:
//   say   what the speaker actually pronounces. English needs this because the
//         written form and the spoken form differ ("clamshell" is two words
//         said aloud), and Chinese needs it for measure words ("一条小鱼").
//   kind  the classifier the sentence templates pick. "a clam" and "some sand"
//         take different articles, so the article cannot be guessed from the
//         spelling alone.
//   book  whether touching it files the word into the word book. Function words
//         and one-off lines stay out.
const KIND = {count: 'count', mass: 'mass', action: 'action', place: 'place', creature: 'creature' }

// A tiny helper keeps the tables readable: zh('蛤蜊','一条蛤蜊') in the Chinese
// column, en('clam','a clam') in the English one.
const zh = (text, say) => ({ text, say: say || text })
const en = (text, say, kind) => (kind ? { text, say: say || text, kind } : { text, say: say || text })

// ---------------------------------------------------------------------------
// Things: harvest, food, treasure, gear, toys, creatures, buildings, actions.
// The ids match the keys already used by game.js, so a scene can pass its own
// id straight through without a translation table in between.
// ---------------------------------------------------------------------------
const ENTRIES = {
  // Shore catch
  clam: { zh: zh('蛤蜊', '一只蛤蜊'), en: en('clam', 'a clam', KIND.count), emoji: 'shell', book: true },
  crab: { zh: zh('小螃蟹', '一只小螃蟹'), en: en('crab', 'a crab', KIND.count), book: true },
  moonShell: { zh: zh('月亮贝', '一枚月亮贝'), en: en('moonshell', 'a moonshell', KIND.count), book: true },
  razor: { zh: zh('蛏子', '一个蛏子'), en: en('razor clam', 'a razor clam', KIND.count), book: true },
  kingRazor: { zh: zh('蛏王', '一个蛏王'), en: en('king razor', 'a king razor clam', KIND.count), book: true },
  octopus: { zh: zh('小章鱼', '一只小章鱼'), en: en('octopus', 'an octopus', KIND.creature), book: true },

  // Crops and snacks
  carrot: { zh: zh('胡萝卜', '一根胡萝卜'), en: en('carrot', 'a carrot', KIND.count) },
  berry: { zh: zh('草莓', '一颗草莓'), en: en('strawberry', 'a strawberry', KIND.count) },
  corn: { zh: zh('玉米', '一个玉米'), en: en('corn', 'an ear of corn', KIND.count) },
  fish: { zh: zh('小鱼', '一条小鱼'), en: en('fish', 'a fish', KIND.creature) },
  apple: { zh: zh('苹果', '一个苹果'), en: en('apple', 'an apple', KIND.count) },
  cookie: { zh: zh('饼干', '一块饼干'), en: en('cookie', 'a cookie', KIND.count) },

  // Materials
  yarn: { zh: zh('毛线', '一团毛线'), en: en('yarn', 'some yarn', KIND.mass) },
  leaf: { zh: zh('叶子', '一片叶子'), en: en('leaf', 'a leaf', KIND.count) },
  wood: { zh: zh('木头', '一块木头'), en: en('wood', 'a piece of wood', KIND.mass) },
  shell: { zh: zh('贝壳', '一枚贝壳'), en: en('shell', 'a shell', KIND.count) },

  // Meals
  salad: { zh: zh('果蔬沙拉', '一份果蔬沙拉'), en: en('salad', 'a salad', KIND.mass) },
  soup: { zh: zh('蛤蜊玉米汤', '一碗蛤蜊玉米汤'), en: en('clam soup', 'clam soup', KIND.mass) },
  rice: { zh: zh('螃蟹饭团', '一个螃蟹饭团'), en: en('rice ball', 'a rice ball', KIND.count) },
  cake: { zh: zh('月亮小饼', '一块月亮小饼'), en: en('moon cake', 'a moon cake', KIND.count) },
  noodles: { zh: zh('蛏子面', '一碗蛏子面'), en: en('noodles', 'noodles', KIND.mass) },
  royal: { zh: zh('蛏王盛宴', '一份蛏王盛宴'), en: en('royal feast', 'a royal feast', KIND.count) },
  bento: { zh: zh('章鱼便当', '一份章鱼便当'), en: en('bento', 'a bento box', KIND.count) },

  // Treasure
  silver: { zh: zh('白银', '一块白银'), en: en('silver', 'some silver', KIND.mass), book: true },
  gold: { zh: zh('黄金', '一块黄金'), en: en('gold', 'some gold', KIND.mass), book: true },
  amethyst: { zh: zh('紫水晶', '一颗紫水晶'), en: en('amethyst', 'an amethyst', KIND.count), book: true },
  emerald: { zh: zh('绿宝石', '一颗绿宝石'), en: en('emerald', 'an emerald', KIND.count), book: true },
  ruby: { zh: zh('红宝石', '一颗红宝石'), en: en('ruby', 'a ruby', KIND.count), book: true },
  catseye: { zh: zh('猫眼石', '一颗猫眼石'), en: en("cat's eye", "a cat's eye stone", KIND.count), book: true },
  diamond: { zh: zh('钻石', '一颗钻石'), en: en('diamond', 'a diamond', KIND.count), book: true },

  // Wearables and toys
  ball: { zh: zh('皮球', '一个皮球'), en: en('ball', 'a ball', KIND.count) },
  duck: { zh: zh('小黄鸭', '一只小黄鸭'), en: en('rubber duck', 'a rubber duck', KIND.count) },
  frisbee: { zh: zh('飞盘', '一个飞盘'), en: en('frisbee', 'a frisbee', KIND.count) },
  scarf: { zh: zh('红领巾', '一条红领巾'), en: en('scarf', 'a scarf', KIND.count) },
  bow: { zh: zh('蝴蝶结', '一个蝴蝶结'), en: en('bow', 'a bow', KIND.count) },
  bee: { zh: zh('蜜蜂装', '一件蜜蜂装'), en: en('bee costume', 'a bee costume', KIND.count) },
  flower: { zh: zh('小花冠', '一个小花冠'), en: en('flower crown', 'a flower crown', KIND.count) },
  cape: { zh: zh('星星斗篷', '一件星星斗篷'), en: en('star cape', 'a star cape', KIND.count) },
  none: { zh: zh('不穿', '什么都不穿'), en: en('nothing', 'nothing') },

  // Creatures and their food
  dog: { zh: zh('小狗', '一只小狗'), en: en('dog', 'a dog', KIND.creature) },
  cat: { zh: zh('小猫', '一只小猫'), en: en('cat', 'a cat', KIND.creature) },
  bunny: { zh: zh('小兔', '一只小兔'), en: en('bunny', 'a bunny', KIND.creature) },
  fox: { zh: zh('小狐狸', '一只小狐狸'), en: en('fox', 'a fox', KIND.creature) },
  parrot: { zh: zh('小鹦鹉', '一只小鹦鹉'), en: en('parrot', 'a parrot', KIND.creature) },
  penguin: { zh: zh('小企鹅', '一只小企鹅'), en: en('penguin', 'a penguin', KIND.creature) },

  // Buildings and places
  cottage: { zh: zh('小木屋', '我的小木屋'), en: en('cottage', 'the cottage', KIND.place) },
  shop: { zh: zh('杂货店', '岛上的杂货店'), en: en('shop', 'the shop', KIND.place), book: true },
  lighthouse: { zh: zh('灯塔', '海边的灯塔'), en: en('lighthouse', 'the lighthouse', KIND.place), book: true },
  mill: { zh: zh('风车', '农场的风车'), en: en('windmill', 'the windmill', KIND.place) },
  harbor: { zh: zh('码头', '小岛的码头'), en: en('harbor', 'the harbor', KIND.place) },
  fountain: { zh: zh('喷泉', '岛心的喷泉'), en: en('fountain', 'the fountain', KIND.place), book: true },
  garden: { zh: zh('菜园', '我的菜园'), en: en('garden', 'the garden', KIND.place), book: true },
  kitchen: { zh: zh('厨房', '小厨房'), en: en('kitchen', 'the kitchen', KIND.place) },
  library: { zh: zh('图书馆', '树屋图书馆'), en: en('library', 'the library', KIND.place) },
  petstore: { zh: zh('宠物商店', '宠物商店'), en: en('pet shop', 'the pet shop', KIND.place) },
  beach: { zh: zh('沙滩', '暖暖的沙滩'), en: en('beach', 'the beach', KIND.place) },
  forest: { zh: zh('森林', '安静的森林'), en: en('forest', 'the forest', KIND.place), book: true },
  ocean: { zh: zh('海底世界', '蓝蓝的海底世界'), en: en('sea', 'the sea', KIND.place), book: true },
  woods: { zh: zh('树林', '后面的树林'), en: en('woods', 'the woods', KIND.place) },
  scarecrow: { zh: zh('稻草人', '田里的稻草人'), en: en('scarecrow', 'the scarecrow', KIND.count), book: true },
  ship: { zh: zh('海盗船', '我的海盗船'), en: en('pirate ship', 'the pirate ship', KIND.place) },

  // Actions, so a tap on a tool can speak the verb rather than the noun.
  water: { zh: zh('浇水', '浇水'), en: en('water', 'water the plants', KIND.action) },
  // The spoken form matches the written one. It used to read "挖一挖沙子",
  // which is a different phrase from the card's "挖沙" and from the line the
  // dig panel speaks, so a child pointing at the card heard words that were
  // not on it.
  dig: { zh: zh('挖沙', '挖沙'), en: en('dig', 'dig the sand', KIND.action), book: true },
  // "fish" is the animal and "go fishing" is the thing you do. The two used to
  // share one English spelling, which made the word book show a bare "fish" on
  // the fishing card and read the noun where the action was meant.
  fishAction: { zh: zh('钓鱼', '钓鱼'), en: en('go fishing', 'go fishing', KIND.action), book: true },
  cook: { zh: zh('做饭', '做饭'), en: en('cook', 'cook something', KIND.action) },
  harvest: { zh: zh('收获', '收菜'), en: en('harvest', 'harvest the crops', KIND.action) },
  feed: { zh: zh('喂食', '喂伙伴吃东西'), en: en('feed', 'feed your friend', KIND.action) },
  play: { zh: zh('玩耍', '一起玩'), en: en('play', 'play together', KIND.action), book: true },
  pray: { zh: zh('祈福', '在喷泉祈福'), en: en('pray', 'pray at the fountain', KIND.action) }
}

// Canned pet food is generated, so its words are generated too rather than
// hand-written six times.
for (const [id, label] of [['dog', '小狗'], ['cat', '小猫'], ['bunny', '兔兔'], ['fox', '狐狸'], ['parrot', '鹦鹉'], ['penguin', '企鹅']]) {
  const name = { dog: 'dog', cat: 'cat', bunny: 'bunny', fox: 'fox', parrot: 'parrot', penguin: 'penguin' }[id]
  ENTRIES[id + 'Can'] = {
    zh: zh(label + '罐头', '一罐' + label + '罐头'),
    en: en(name + ' food', name + ' food', KIND.mass)
  }
}

export const wordIds = Object.keys(ENTRIES)

// One word in the island's language. A missing language falls back to Chinese
// so a half-translated build still says something rather than going silent.
export function word(id, lang) {
  const entry = ENTRIES[id]
  if (!entry) return null
  return entry[lang] || entry.zh
}

export function wordText(id, lang) {
  return word(id, lang)?.text || ''
}

// What a speaker should pronounce, which is not always what is written.
export function wordSay(id, lang) {
  const found = word(id, lang)
  return found?.say || found?.text || ''
}

// What a word is — a thing, an action, a place — is a property of the word, not
// of the language it is written in. Only the English column carries the tag, so
// asking for the Chinese kind used to fall through to `count` and an action got
// a noun frame ("这是钓鱼。"). The tag is therefore read from the entry, taking
// whichever column declares it.
export function wordKind(id, lang) {
  const entry = ENTRIES[id]
  if (!entry) return KIND.count
  return entry[lang]?.kind || entry.zh?.kind || entry.en?.kind || KIND.count
}

export function hasWord(id) {
  return Object.hasOwn(ENTRIES, id)
}

// Whether touching this thing files it into the word book. The book can only
// ever hold what a child can actually reach on the island, so the count it
// shows must be taken from this list rather than from every entry: the lexicon
// also names dishes, buildings and lines that are spoken but never tapped, and
// counting those would promise a total nobody can finish.
export function inBook(id) {
  return ENTRIES[id]?.book === true
}

export const bookIds = wordIds.filter(inBook)

// The English article for a word, so callers never write "a apple".
export function article(id, lang) {
  if (lang !== 'en') return ''
  const said = wordSay(id, lang)
  if (/^(a|an|some|the|nothing)\b/i.test(said)) return ''
  return /^[aeiou]/i.test(said) ? 'an' : 'a'
}