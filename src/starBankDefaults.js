// 公开版示例任务与成就。仅在新建进度或主动选择「恢复默认」时使用，普通升级保留自定义内容。
// 保留任务与成就的稳定编号，修改预设时递增版本号。
export const DEFAULTS_VERSION = 3

const tasks = [
  {"id":"chore_dishes","name":"餐桌小帮手","desc":"饭后和家人一起收好餐垫，再把桌子擦干净。","reward":5,"enabled":true,"order":0},
  {"id":"chore_laundry","name":"衣物归位","desc":"把换下来的衣服放进洗衣篮，找找有没有落单的袜子。","reward":2,"enabled":true,"order":1},
  {"id":"chore_sweep","name":"收好玩具","desc":"给玩具找好位置，玩完后把它们送回家。","reward":5,"enabled":true,"order":2},
  {"id":"read_cn","name":"讲个绘本故事","desc":"选一本喜欢的绘本，把最有趣的一页讲给家人听。","reward":5,"enabled":true,"order":3},
  {"id":"study_poem","name":"读一首诗","desc":"和家人轮流读一首诗，再说说你最喜欢哪一句。","reward":3,"enabled":true,"order":4},
  {"id":"task_1","name":"画一幅画","desc":"画出你心中的小岛，给岛上的新朋友取个名字。","reward":5,"enabled":true,"order":5},
  {"id":"task_2","name":"跟着音乐动一动","desc":"挑一首喜欢的歌，和家人一起拍手打节拍。","reward":5,"enabled":true,"order":6}
]

const achievements = [
  {"id":"challenge_pool_mt0xrd3b","name":"坚持一周","desc":"连续 7 天完成每天的 3 个任务，每天请家长确认一次。","stars":3,"target":7,"reward":10,"repeatable":true,"enabled":true,"order":0,"type":"streak"},
  {"id":"ach_1","name":"坚持三天","desc":"连续 3 天完成每天的 3 个任务，每天请家长确认一次。","stars":3,"target":3,"reward":5,"repeatable":true,"enabled":true,"order":1,"type":"streak"},
  {"id":"ach_2","name":"小小故事家","desc":"为岛上的小伙伴编一个有开头和结尾的故事，讲给家人听。","stars":3,"target":1,"reward":10,"repeatable":false,"enabled":true,"order":2,"type":"single"},
  {"id":"ach_3","name":"厨房小帮手","desc":"和家人一起洗蔬菜，数一数今天有几种颜色。","stars":2,"target":1,"reward":5,"repeatable":false,"enabled":true,"order":3,"type":"single"}
]

function deepFreeze(value) {
  if (value && typeof value === 'object') {
    for (const key of Object.keys(value)) deepFreeze(value[key])
    Object.freeze(value)
  }
  return value
}

// 单一默认方案入口：{ version, tasks, fixedTaskIds, achievements }。
// starBank.js 读取后复制，不会让运行时修改污染这里。
export const STAR_BANK_DEFAULTS = deepFreeze({
  version: DEFAULTS_VERSION,
  tasks,
  fixedTaskIds: [],
  achievements
})
