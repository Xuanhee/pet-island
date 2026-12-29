import {today as dayKey, awardMiniGame} from './gameRewards.js'

// The deep trench is the late-game sea: it needs the top level and at least one
// reef puzzle solved at the cove, so children arrive already comfortable with
// the underwater world.
export const deepUnlockLevel=30
export const deepLimit=5
export const deepStreakStep=3

// Each animal is one picture-book spread: two short story lines, then a
// question a child can answer from the story (or from the picture), and a
// grown-up read science fact that lands after the catch.
export const deepCreatures=[
  {
    id:'clown',name:'小丑鱼',kind:'fish',stars:1,icon:'clown',
    story:['海葵摇呀摇，像一朵软软的云。','小丑鱼钻进去，在海葵里睡午觉。'],
    ask:'小丑鱼最喜欢住在哪里？',
    options:['海葵里','珊瑚上','贝壳里'],answer:0,
    fact:'小丑鱼住在海葵里。它帮海葵赶走爱吃海葵的小鱼，海葵用触手保护它，它们是好邻居。'
  },
  {
    id:'tang',name:'蓝吊鱼',kind:'fish',stars:2,icon:'tang',
    story:['它穿着蓝蓝的衣裳，尾巴黄澄澄。','游过珊瑚的时候，像一条蓝色的小船。'],
    ask:'绘本里蓝吊鱼的尾巴是什么颜色？',
    options:['黄色','红色','紫色'],answer:0,
    fact:'蓝吊鱼的身体是蓝色的，尾巴却是亮亮的黄色。看看它游动时，尾巴怎样摆动吧。'
  },
  {
    id:'shrimp',name:'小虾',kind:'shrimp',stars:1,icon:'shrimp',
    story:['小虾弓着背，一蹦一蹦地游。','忽然一弹尾巴，就退到石头后面啦。'],
    ask:'小虾遇到危险，怎么逃跑？',
    options:['用力弹尾巴后退','钻进沙子','飞出海面'],answer:0,
    fact:'小虾的尾巴一弯一弹，能倒着飞快地后退，一下子躲开想吃它的大鱼。'
  },
  {
    id:'starfish',name:'海星',kind:'other',stars:1,icon:'starfish',
    story:['海星有五只角，像一颗会走路的星星。','它的脚藏在肚子下面，慢慢爬呀爬。'],
    ask:'海星的脚长在哪里？',
    options:['肚子下面的管足','背上的小刺','嘴巴里面'],answer:0,
    fact:'海星用肚子上许多小管足走路。它的角要是断了，还能慢慢再长出来。'
  },
  {
    id:'crab',name:'小螃蟹',kind:'other',stars:1,icon:'crab',
    story:['小螃蟹横着走，沙子上留下小脚印。','两只大钳子举高高，好像在打招呼。'],
    ask:'绘本里的小螃蟹怎样走过沙滩？',
    options:['横着走','跳着走','滚着走'],answer:0,
    fact:'这只螃蟹可以用钳子夹住食物，也可以用钳子保护自己。'
  },
  {
    id:'seahorse',name:'海马',kind:'other',stars:2,icon:'seahorse',
    story:['海马长着马一样的头，尾巴卷卷的。','它用尾巴缠住海草，风浪来了也不怕。'],
    ask:'海马用什么固定自己？',
    options:['卷卷的尾巴','细细的腿','大大的鳍'],answer:0,
    fact:'海马不是马，是鱼。它用卷尾巴缠住海草。海马宝宝是爸爸生出来的哦！'
  },
  {
    id:'jelly',name:'水母',kind:'other',stars:2,icon:'jelly',
    story:['水母的伞一开一合，把水往外推。','长触手跟着飘，像软软的丝带。'],
    ask:'水母靠什么在水里游？',
    options:['伞一开一合喷水','用尾巴左右摆','用翅膀拍水'],answer:0,
    fact:'水母的身体像小伞，一开一合把水喷出去，就向前游啦。有的触手带小刺，不要用手摸哦。'
  },
  {
    id:'lobster',name:'龙虾',kind:'shrimp',stars:3,icon:'lobster',
    story:['龙虾披着硬壳，像穿了盔甲。','它用大螯夹住食物，也能保护自己。'],
    ask:'龙虾的大螯有什么用？',
    options:['夹食物和防御','当船桨划水','扇风乘凉'],answer:0,
    fact:'绘本里这只龙虾有两只大螯。大螯像一对钳子，可以张开，也可以合起来。'
  },
  {
    id:'puffer',name:'河豚',kind:'fish',stars:2,icon:'puffer',
    story:['大鱼来追，河豚咕噜噜吸进水。','它鼓成圆球，吓退了大鱼。'],
    ask:'河豚鼓起来是为了什么？',
    options:['吓退想吃它的敌人','比谁的身体更大','给自己当气球玩'],answer:0,
    fact:'河豚遇到危险会吸水鼓成刺球，吓退敌人。它身体里有毒，不能随便吃。'
  },
  {
    id:'lantern',name:'深海鮟鱇鱼',kind:'fish',stars:3,icon:'lantern',
    story:['深海里，鮟鱇鱼举起头顶的小灯。','小鱼看见亮光，游过来了。'],
    ask:'这条鮟鱇鱼头顶的小灯有什么用？',
    options:['吸引小鱼靠近','给自己取暖','当眼睛看路'],answer:0,
    fact:'有些深海鮟鱇鱼会用发光的诱饵吸引猎物。它们自己就像会钓鱼的小渔夫。'
  },
  {
    id:'turtle',name:'海龟',kind:'other',stars:2,icon:'turtle',
    story:['海龟妈妈游回出生的沙滩，慢慢地爬。','把圆圆的蛋埋进沙子里，再游回大海。'],
    ask:'海龟宝宝是在哪里出生的？',
    options:['沙滩上的沙坑里','深海的石头下','海草的叶子上'],answer:0,
    fact:'海龟妈妈会游回自己出生的沙滩下蛋。小海龟从沙坑里爬出来，自己游向大海。'
  },
  {
    id:'octopus',name:'小章鱼',kind:'other',stars:2,icon:'octopus',
    story:['小章鱼八只腕足，上面排满小吸盘。','遇到危险，它喷出一团墨汁，趁乱溜走。'],
    ask:'章鱼遇到危险会怎样？',
    options:['喷墨汁逃跑','大声喊叫','卷成球滚走'],answer:0,
    fact:'章鱼有八条腕足，每条上面都有小吸盘。遇到危险，它喷出墨汁挡住敌人，自己赶紧游走。'
  },
  {
    id:'whale',name:'鲸鱼宝宝',kind:'other',stars:3,icon:'whale',
    story:['鲸是哺乳动物，要到海面换气。','鲸宝宝喝妈妈的奶长大。'],
    ask:'鲸鱼是属于哪一类的动物？',
    options:['哺乳动物','鱼类','两栖动物'],answer:0,
    fact:'鲸鱼用肺呼吸，会浮到海面换气，还会给宝宝喂奶，所以鲸鱼是哺乳动物，不是鱼。'
  }
]

const byId=new Map(deepCreatures.map(c=>[c.id,c]))
export function creatureOf(id){
  return byId.get(id)||null
}
export function deepUnlocked(level,reefStars){
  return level>=deepUnlockLevel&&reefStars>0
}

// Touch targets for the three animals swimming in the trench, in percent of
// the action area. Portrait screens stack them down the middle.
export function deepSpots(w,h){
  return w>=h
    ?[[20,42],[52,34],[80,44]]
    :[[30,24],[70,40],[32,66]]
}

export function newDeepState(day=dayKey()){
  return {caught:[],day:{date:day,count:0},streak:0,best:0,all:false}
}

export function normalizeDeep(value,day=dayKey()){
  if(!value||typeof value!=='object'||Array.isArray(value)||!Array.isArray(value.caught))return newDeepState(day)
  const caught=[]
  for(const id of value.caught){
    if(typeof id==='string'&&byId.has(id)&&!caught.includes(id))caught.push(id)
  }
  const same=value.day?.date===day
  const count=same&&Number.isInteger(value.day.count)?Math.max(0,Math.min(deepLimit,value.day.count)):0
  const safe=raw=>Number.isInteger(raw)&&raw>=0?Math.min(raw,9999999):0
  const streak=safe(value.streak)
  return {caught,day:{date:day,count},streak,best:Math.max(streak,safe(value.best)),all:caught.length===deepCreatures.length}
}

export function deepLeft(s,day=dayKey()){
  const deep=s?.deep
  if(!deep||typeof deep!=='object')return deepLimit
  if(deep.day?.date!==day)return deepLimit
  const used=Number.isInteger(deep.day.count)?Math.max(0,Math.min(deepLimit,deep.day.count)):0
  return deepLimit-used
}

function shuffled(list,rng){
  const out=list.slice()
  for(let i=out.length-1;i>0;i--){
    const j=Math.floor(rng()*(i+1))
    ;[out[i],out[j]]=[out[j],out[i]]
  }
  return out
}

// Unseen animals come first so the picture book fills up quickly; once a
// child has met everyone, known friends rotate back in for repeat visits.
export function deepSpawns(s,rng=Math.random,count=3){
  const caught=Array.isArray(s?.caught)?s.caught:[]
  const unseen=deepCreatures.filter(c=>!caught.includes(c.id)).map(c=>c.id)
  const picked=shuffled(unseen,rng).slice(0,count)
  if(picked.length<count){
    const known=deepCreatures.filter(c=>caught.includes(c.id)).map(c=>c.id)
    picked.push(...shuffled(known,rng).slice(0,count-picked.length))
  }
  return picked
}

export function makeDeepQuestion(id,rng=Math.random){
  const c=byId.get(id)
  if(!c)return null
  const order=[0,1,2].map(i=>[rng(),i]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(pair=>pair[1])
  const options=order.map(i=>c.options[i])
  return {id:c.id,ask:c.ask,options,answer:order.indexOf(c.answer)}
}

export function answerDeep(s,q,pick,{day=dayKey()}={}){
  if(!s||typeof s!=='object')return null
  const c=creatureOf(q?.id)
  if(!c||q.done)return null
  if(!Array.isArray(q.options)||q.options.length!==3||!c.options.every(o=>q.options.includes(o)))return null
  if(!Number.isInteger(q.answer)||q.answer<0||q.answer>2||q.options[q.answer]!==c.options[c.answer])return null
  if(!Number.isInteger(pick)||pick<0||pick>2)return null
  if(deepLeft(s,day)===0)return {correct:pick===q.answer,full:true}
  s.deep=normalizeDeep(s.deep,day)
  const deep=s.deep
  if(pick!==q.answer){
    deep.streak=0
    return {correct:false}
  }
  q.done=true
  deep.day.count+=1
  const isNew=!deep.caught.includes(c.id)
  if(isNew)deep.caught.push(c.id)
  deep.streak=Math.min(9999999,deep.streak+1)
  if(deep.streak>deep.best)deep.best=deep.streak
  const completed=isNew&&deep.caught.length===deepCreatures.length
  if(completed)deep.all=true
  const coins=awardMiniGame(s,day)
  return {
    correct:true,full:false,id:c.id,isNew,coins,completed,
    milestone:deep.streak%deepStreakStep===0,streak:deep.streak,all:deep.all,left:deepLimit-deep.day.count
  }
}
