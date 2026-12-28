import {icon} from './icons.js'

const many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
function shuffle(items){
  const result=items.slice()
  for(let end=result.length-1;end>0;end--){
    const j=Math.floor(Math.random()*(end+1))
    ;[result[end],result[j]]=[result[j],result[end]]
  }
  return result
}
export const natureTitles={
  3:['种下种子','开花结果','谁饿了','送它回家','谁住这里','草莓长大','四季小树','下个季节','往回想想','花园侦探'],
  4:['数到三','数到五','送一颗','送给朋友','凑成五','凑成十','补满两排','两人分享','三人分享','泡泡派对']
}
const svg=body=>`<svg viewBox="0 0 100 100" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`
const face=`<g fill="#623939"><ellipse cx="40" cy="48" rx="2.6" ry="3.7"/><ellipse cx="60" cy="48" rx="2.6" ry="3.7"/>
  <path d="M46 52Q50 58 54 52" fill="none" stroke="#623939" stroke-width="2"/></g>
  <g fill="#ff897a"><ellipse cx="35" cy="53" rx="4" ry="2.5"/><ellipse cx="65" cy="53" rx="4" ry="2.5"/></g>`
const sun=svg(`<g stroke="#ffad2c" stroke-width="7">${many(12,i=>`<path d="M50 7v8" transform="rotate(${i*30} 50 50)"/>`)}</g>
  <circle cx="50" cy="50" r="28" fill="#ffdb44" stroke="#ed8816" stroke-width="3"/>
  <path d="M30 40Q34 30 47 28" stroke="#fff7b1" stroke-width="5" fill="none"/>${face}`)
const blossom=`<g fill="#fffefa" stroke="#f39ca5" stroke-width=".75">${many(5,i=>
  `<ellipse rx="5" ry="7" cy="-6" transform="rotate(${i*72})"/>`)}</g><circle r="5" fill="#ffbd30" stroke="#f89828"/>`

function strawberry(stage){
  const stems=`<path d="M50 61Q45 47 50 ${stage===2?39:22}" stroke="#278957" stroke-width="4" fill="none"/>
    <path d="M49 57Q24 61 18 34Q40 32 49 57M50 53Q54 27 84 32Q74 58 50 53" fill="#75d85a" stroke="#299459" stroke-width="2"/>
    <path d="M45 53L29 41M55 49L74 38" stroke="#efff97" stroke-width="2.5"/>`
  return svg(`<ellipse cx="50" cy="90" rx="40" ry="6" fill="#245737" opacity=".19"/>
    <g stroke="#a54430" stroke-width="2">
      <path d="M21 63H79L74 85Q71 96 30 91Q25 90 24 84Z" fill="#ff845e"/>
      <path d="M23 68H78L77 74Q44 78 23 74" fill="#dd5834" stroke="none"/>
      <path d="M17 59Q51 51 83 59V67Q50 75 17 67Z" fill="#ffac6e"/>
      <ellipse cx="50" cy="58" rx="33" ry="6" fill="#ffca85"/>
      <ellipse cx="50" cy="59" rx="29" ry="4" fill="#845031"/>
    </g>
    <path d="M26 65L39 66M29 77L30 83" stroke="#ffe0ab" stroke-width="3"/>
    <g transform="translate(6 38)scale(.88)">${face}</g>
    <g class="fn-growth">
      ${stage===1?'<ellipse cx="50" cy="55" rx="9" ry="6" fill="#ffa955" stroke="#9d582d" stroke-width="2"/><path d="M44 54L49 52" stroke="#fff7c8" stroke-width="2.5"/>':''}
      ${stage>=2?stems:''}
      ${stage===3?`<g transform="translate(49 23)scale(1.6)">${blossom}</g>`:''}
      ${stage===4?`<svg x="27" y="1" width="46" height="46">${icon('berry')}</svg>`:''}
    </g>`)
}

const seasons=['春天','夏天','秋天','冬天']
const canopy=['#8ada75','#20b685','#ff962c','#f5fbff']
const crown=['#c9f773','#92de61','#ffcc42','#ffffff']
const edge=['#419049','#088565','#dd7031','#74acdc']
function tree(index){
  const leaves=`M19 62C-2 55 5 35 15 32Q12 15 30 17C34 -1 66 -2 71 16Q89 13 87 33C102 43 95 69 75 63Q69 71 53 66Q37 75 29 64Q22 66 19 62Z`
  const decorations=[[28,27],[71,46],[46,14],[21,46],[54,39],[71,24],[37,55]]
  return svg(`<ellipse cx="49" cy="88" rx="42" ry="7" fill="#245737" opacity=".22"/>
    <path d="${leaves}" fill="${canopy[index]}" stroke="${edge[index]}" stroke-width="2.2"/>
    <path d="M11 45Q7 38 19 35Q15 18 33 21Q45 -9 68 20C85 16 90 44 75 42Q63 50 52 42Q40 52 32 42Q25 53 11 45" fill="${crown[index]}"/>
    <path d="M30 88Q45 82 43 62L27 43L46 55L51 26L55 56L76 40L57 63Q53 79 72 88Z" fill="#bf7248" stroke="#8d4f36" stroke-width="1.9"/>
    <path d="M45 81L49 66M47 59L40 54" stroke="#efac69" stroke-width="3"/>
    ${decorations.map(([x,y],i)=>`<g transform="translate(${x} ${y}) rotate(${i*37}) scale(.51)">${[
      blossom,'<path d="M-8 7Q-13 -10 10 -11Q12 8 -8 7" fill="#d6fb76"/><path d="M-7 6L3 -5" stroke="#6dc840" stroke-width="2"/>',
      '<path d="M0 -10Q17 -17 13 -4Q13 13 0 10Q-11 16 -14 0Q-16 -15 0 -10" fill="#ed4437" stroke="#a7462b" stroke-width="2"/><path d="M0 -9L2 -17" stroke="#7e4b2d" stroke-width="4"/><circle cx="-6" cy="-4" r="3" fill="#ffafa3"/>',
      '<path d="M-8 0H9M0 -9V9M-6 -6L6 6M-6 6L6 -6" stroke="#8dd7f6" stroke-width="3"/>'
    ][index]}</g>`).join('')}
    <g transform="translate(66 85)scale(.72)">${index===3?'<ellipse rx="27" ry="8" fill="#fff"/>':blossom}</g>
  `)
}

const homes={
  snow:svg(`<circle cx="50" cy="50" r="43" fill="#5aabe5" stroke="#3378bc" stroke-width="4"/>
    <g stroke="white" stroke-width="5">${many(6,i=>`<path transform="rotate(${i*60} 50 50)" d="M50 49V14M40 20L50 30L60 20" fill="none"/>`)}</g>`),
  pond:svg(`<ellipse cx="50" cy="62" rx="46" ry="27" fill="#54c589" stroke="#21875b" stroke-width="3"/>
    <ellipse cx="50" cy="60" rx="43" ry="22" fill="#4cd8ef" stroke="#2588bf" stroke-width="2.4"/>
    <path d="M19 58Q27 52 37 58T54 58M45 70Q52 66 59 69" fill="none" stroke="#fff" stroke-width="3"/>
    <path d="M23 47L19 22M30 44V32M24 44L11 30" stroke="#238059" stroke-width="4"/>
    <path d="M19 24L17 15M30 32V21" stroke="#a46a32" stroke-width="6"/>
    <ellipse cx="68" cy="48" rx="21" ry="8" fill="#a7eb58" stroke="#379c65" stroke-width="3"/>
    <path d="M69 49Q47 47 47 29L59 34Q57 28 68 17Q78 21 76 34L88 28Q90 46 69 49Z" fill="#ffaccc" stroke="#e65f85" stroke-width="2.7"/>`),
  nest:svg(`<path d="M4 85L89 65M72 69L87 49" stroke="#925029" stroke-width="10"/>
    <path d="M76 58Q70 28 94 19Q100 43 76 58" fill="#84dc61" stroke="#289359" stroke-width="3"/>
    <ellipse cx="46" cy="46" rx="37" ry="15" fill="#8b4527" stroke="#cf7634" stroke-width="5"/>
    <g fill="#dfffff" stroke="#76b5c6" stroke-width="3"><ellipse cx="30" cy="37" rx="12" ry="18"/><ellipse cx="50" cy="31" rx="12" ry="18"/><ellipse cx="66" cy="40" rx="12" ry="18"/></g>
    <path d="M7 45Q44 62 86 45Q78 80 45 76Q16 75 7 45Z" fill="#d98b42" stroke="#984521" stroke-width="3"/>
    <path d="M22 55L58 70M30 70L74 53M47 54L69 66" stroke="#ffce68" stroke-width="5"/>`),
  hive:svg(`<path d="M18 10H87M47 11V24" stroke="#8e5734" stroke-width="8"/>
    <path d="M27 14Q5 10 5 35Q28 30 27 14" fill="#7ed757" stroke="#289359" stroke-width="3"/>
    <g stroke="#c66c26" stroke-width="3">${[25,33,40,36,25].map((r,i)=>`<rect x="${50-r}" y="${18+i*14}" width="${r*2}" height="18" rx="9" fill="${i%2?'#ffb52d':'#ffda4c'}"/>`).join('')}</g>
    <circle cx="49" cy="60" r="14" fill="#5d3427" stroke="#aa5224" stroke-width="4"/>`),
  burrow:svg(`<path d="M8 81Q6 24 48 21Q95 21 92 80Z" fill="#b26c42" stroke="#884526" stroke-width="4"/>
    <path d="M27 81Q25 42 48 41Q72 40 72 81" fill="#54302a"/>
    <path d="M8 58C-5 38 11 15 28 19Q55 -3 77 19Q103 29 90 56Q85 56 80 44L74 50Q60 30 41 36L30 35L19 55L15 48Z" fill="#76da53" stroke="#339651" stroke-width="3"/>
    <g transform="translate(23 27)scale(.8)">${blossom}</g>
    <path d="M10 84H87" stroke="#7dc63d" stroke-width="7"/>`)
}

const names={seed:'种子',water:'浇水',sun:'太阳',bee:'蜜蜂',moon:'月亮',shell:'贝壳',yarn:'毛线',ball:'皮球',duck:'小鸭',
  pond:'池塘',nest:'鸟巢',hive:'蜂巢',burrow:'地洞',flower:'花朵',fish:'小鱼',carrot:'胡萝卜',corn:'玉米',cookie:'饼干',
  bunny:'小兔',parrot:'小鸟',penguin:'企鹅',cat:'小猫',fox:'小狐狸',
  grain:'种子',sprout:'发芽',bloom:'开花',fruit:'结果'}
const planting=[
  ['种草莓，先种什么？','把种子埋进土里。','seed','shell','ball','种下啦！'],
  ['土干了，怎么办？','用小水壶浇浇水。','water','yarn','shell','发芽啦！'],
  ['小苗需要什么光？','小苗需要阳光。','sun','moon','ball','开花啦！'],
  ['请谁来传花粉？','小蜜蜂采蜜，也能帮花传粉。','bee','duck','fish','结出草莓啦！']
]
const animalPairs=[
  [['bee','蜜蜂去哪里采蜜？','花朵里有甜甜的花蜜。','flower','fish','corn'],
   ['bee','送蜜蜂回家','蜜蜂住在金色的蜂巢里。','hive','pond','nest']],
  [['bunny','小兔爱吃什么？','小兔爱吃橙色的胡萝卜。','carrot','fish','cookie'],
   ['bunny','小兔想钻进哪里？','找找草丛下的地洞。','burrow','nest','pond']],
  [['penguin','企鹅爱吃什么？','企鹅会下水抓小鱼。','fish','corn','carrot'],
   ['fish','小鱼去哪里游泳？','小鱼离不开水。','pond','nest','burrow']],
  [['parrot','小鸟去哪里孵蛋？','找找有鸟蛋的小窝。','nest','pond','hive']]
]
const stages=['grain','sprout','bloom','fruit']
const trees=['找找开花的树。','找找绿叶最茂密的树。','找找结满红苹果的树。','找找盖着白雪的树。']
const seasonSigns=['花儿开了，哪棵是春天的树？','绿叶茂密，哪棵是夏天的树？','苹果红了，哪棵是秋天的树？','下雪了，哪棵是冬天的树？']
const growth=[
  ['种子会先变成什么？','种子发芽，长出小绿叶。','发芽啦！'],
  ['小苗接着会怎样？','找一找白色的小花。','开花啦！'],
  ['花谢了，会长出什么？','找一找红红的草莓。','结出草莓啦！']
]
function plant(index,n){
  const [ask,tip,answer,b,c,cheer]=planting[index]
  return {ask,tip,answer,choices:[answer,b,c].slice(0,n),cheer,art:done=>strawberry(index+Number(done))}
}
function grow(index){
  const [ask,tip,cheer]=growth[index]
  return {ask,tip,cheer,answer:stages[index+1],choices:stages.filter((_,i)=>i!==index),
    art:done=>strawberry(index+1+Number(done))}
}
function animal([visitor,ask,tip,answer,b,c],n=3){
  return {ask,tip,answer,choices:[answer,b,c].slice(0,n),cheer:names[homes[visitor]?answer:visitor]+'好开心！',
    art:done=>`<div class="fn-visitor">${picture(visitor)}</div>${done?`<div class="fn-gift">${picture(answer)}</div><div class="fn-heart">${icon('heart')}</div>`:''}`}
}
function treeRound(from,direction){
  const to=(from+direction+4)%4,answer=seasons[to]
  const ask=direction?seasons[from]+(direction>0?'过后是？':'之前是？'):seasonSigns[to]
  const sign=[icon('flower'),icon('leaf'),icon('apple'),homes.snow][to]
  return {ask,tip:trees[to],choices:direction?seasons.filter((_,i)=>i!==from):seasons.filter((_,i)=>i!==(to+2)%4),
    answer,cheer:answer+'来啦！',art:done=>direction||done?tree(done?to:from):sign,
    season:done=>done?to:from}
}
const residents=[
  ['hive','蜂巢是谁的家？','蜜蜂住在金色的蜂巢里。','bee','bunny','fish'],
  ['nest','谁在这个窝里孵蛋？','小鸟在鸟巢里孵蛋。','parrot','bee','bunny'],
  ['burrow','谁会钻进这个地洞？','小兔会钻进草丛下的地洞。','bunny','fish','parrot']
]
function gardenPlan(level){
  const [bee,rabbit,penguin,bird]=animalPairs
  switch(level){
    case 0:return [plant(0,2),plant(1,2)]
    case 1:return [plant(2,2),plant(3,3)]
    case 2:return [rabbit,penguin,bee].map(pair=>animal(pair[0],2))
    case 3:return [bird[0],bee[1],rabbit[1]].map(row=>animal(row))
    case 4:return residents.map(row=>animal(row))
    case 5:return [0,1,2].map(grow)
    case 6:return [0,1,2,3].map(i=>treeRound(i,0))
    case 7:return [0,1,2,3].map(i=>treeRound(i,1))
    case 8:return [0,3,2,1].map(i=>treeRound(i,-1))
    case 9:return [animal(penguin[1]),grow(1),animal(residents[0]),treeRound(2,-1)]
  }
}
export function gardenLines(){
  const lines=new Set(['再想一想'])
  for(let i=0;i<10;i++)for(const {ask,tip,cheer} of gardenPlan(i)){
    lines.add(ask).add(tip).add(cheer)
  }
  return [...lines]
}
function gardenRounds(level){
  const ordered=gardenPlan(level)
  const rounds=[2,3,4,8].includes(level)?shuffle(ordered):ordered
  return rounds.map(round=>({...round,choices:shuffle(round.choices)}))
}
function picture(key){
  if(seasons.includes(key))return tree(seasons.indexOf(key))
  if(stages.includes(key))return strawberry(stages.indexOf(key)+1)
  return key==='sun'?sun:homes[key]||icon(key)
}

// The whole lesson stays within ten. Only the positions of buttons and friends
// vary, so a first visit or replay never starts with an unexpectedly hard task.
const animals=['bunny','cat','fox','penguin']
const count=answer=>({kind:'count',answer})
const split=(total,gift)=>({kind:'split',total,answer:total-gift})
const fill=(total,answer)=>({kind:'fill',total,answer})
const share=(groups,each)=>({kind:'share',groups,total:groups*each,answer:each})
const bubblePlans=[
  [count(1),count(2),count(3)],
  [count(3),count(5),count(4)],
  [split(3,1),split(4,1)],
  [split(5,2),split(6,2),split(7,3)],
  [fill(5,1),fill(5,2),fill(5,3)],
  [fill(10,1),fill(10,3),fill(10,4)],
  [fill(10,5),fill(10,7),fill(10,6)],
  [share(2,2),share(2,3)],
  [share(3,2),share(3,3)],
  [split(9,4),fill(10,8),share(2,5)]
]
function numberRounds(level){
  const friends=shuffle(animals)
  return bubblePlans[level].map((spec,index)=>{
    const {answer,total,kind,groups=2}=spec
    const max=kind==='count'?(level===0?3:5):kind==='fill'?total-1:total
    const size=level===0||level===2?2:3
    const start=Math.max(1,Math.min(max-size+1,answer-(size===2?index%2:1)))
    const choices=shuffle(Array.from({length:size},(_,i)=>start+i))
    if(kind==='count'||kind==='fill')return {...spec,choices}
    const recipients=Array.from({length:groups},(_,j)=>friends[(index+j)%friends.length])
    return {...spec,choices,recipients,piles:kind==='split'?[total,0]:Array(groups).fill(0)}
  })
}

const landscape=`<svg class="fn-land" viewBox="0 0 800 250" preserveAspectRatio="none" aria-hidden="true">
  <path d="M0 60Q130 -20 360 120Q580 -4 800 62V250H0" fill="var(--far)"/>
  <path d="M0 116Q280 85 410 127Q630 60 800 100V250H0" fill="var(--near)"/>
  <path d="M0 150Q220 74 475 118Q730 159 800 127V250H0" fill="var(--grass)"/>
  <path d="M0 208Q123 133 315 161T800 173V250H0" fill="#fff" opacity=".27"/>
  <g fill="#fffad8" opacity=".8">${many(16,i=>`<ellipse cx="${(i*137)%800}" cy="${130+(43*i)%75}" rx="${4+i%4}" ry="3"/>`)}</g>
</svg>`

function gardenScene(round,done){
  const season=round.season?.(done)??1
  const falling=round.season&&season!==1?many(9,i=>`<i class="fn-fall" style="left:${6+11*i}%;animation-delay:-${i*.83}s"></i>`):''
  return `<div class="fn-garden fn-season-${season}">${landscape}<i class="fn-cloud"></i><i class="fn-cloud"></i>
    ${falling}<div class="fn-hero ${done?'fn-cheer':''}">${round.art(done)}</div></div>`
}

// A small ten-frame for each group keeps the bubbles in countable rows.
function pearls(n,slots=n,columns=5,extra=''){
  return `<span class="fn-pearls ${extra}" style="--across:${columns}">${many(slots,i=>
    `<i class="fn-pearl${i>=n?' fn-empty':''}" style="--order:${i}"></i>`)}</span>`
}
function tray(round,index,interactive,glow,miss,landing){
  const who=names[round.recipients[index]],n=round.piles[index]
  const action=interactive?` data-send="${index}"`:' disabled'
  const style='fn-tray fn-color-'+index+(glow?' fn-glow':'')+(miss?' fn-miss':'')+(landing?' fn-landed':'')
  const columns=n>6?5:n===4?2:3
  return `<button type="button" class="${style}"${action} aria-label="${who}，${n}颗">
    ${icon(round.recipients[index])}<span class="fn-bowl">${pearls(n,n,columns)}</span></button>`
}
function controls(round,{help,miss,done},showDots){
  return `<div class="fn-options">${round.choices.map(key=>{
    const label=names[key]||key
    const state=key===miss?'fn-miss':(help||done)&&key===round.answer?'fn-glow':''
    const art=typeof key==='string'?picture(key):showDots?pearls(key,key,Math.min(key,5),'fn-pink'):''
    return `<button type="button" class="${state}" data-pick="${key}" aria-label="${label}" ${done?'disabled':''}>${art}<b>${label}</b></button>`
  }).join('')}</div>`
}

function mathScene(round,state){
  const {kind,piles,total,recipients,answer}=round
  const {done,asking,help,miss,landing}=state
  const known=done?answer:'？'
  if(kind==='count'){
    return `<div class="fn-math"><b>${known}</b><div class="fn-set ${help?'fn-count':''}">
      ${many(answer,i=>`<i class="fn-pearl" style="--order:${i}">${help||done?i+1:''}</i>`)}
    </div></div>`+controls(round,state,false)
  }
  if(kind==='fill'){
    const filled=total-answer,added=done?answer:(miss||0)
    const caption=added>0&&!done?`${filled} ＋ ${added} ＝ ${filled+added}`:`${filled} ＋ ${known} ＝ ${total}`
    const tenFrame=many(total,i=>{
      const look=i<filled?'':i<filled+added?' fn-pink fn-added':' fn-empty'
      return `<i class="fn-pearl${look}" style="--order:${i-filled}"></i>`
    })
    return `<div class="fn-math"><b>${caption}</b><div class="fn-frame ${help?'fn-count':''}">${tenFrame}</div></div>`+controls(round,state,true)
  }
  const split=kind==='split',rest=total-piles.reduce((a,b)=>a+b,0)
  const expression=split?`${total} ＝ ${known} ＋ ${asking?total-answer:piles[1]}`:`${total} ÷ ${piles.length} ＝ ${known}`
  const source=split?`<b>${piles[1]} / ${total-answer}</b>`:`<span class="fn-source">${pearls(rest,rest,Math.max(1,rest))}<b>剩 ${rest}</b></span>`
  const goal=split?0:piles.indexOf(Math.min(...piles))
  const trays=recipients.map((_,i)=>tray(round,i,!asking&&(!split||i===0),!asking&&help&&i===goal,!asking&&miss===i,landing===i)).join('')
  return `<div class="fn-math">${asking?`<b>${expression}</b>`:source}
    <div class="fn-trays">${trays}</div></div>${asking?controls(round,state,false):''}`
}

function instructions(round,asking,help){
  if(round.ask)return help?round.tip:round.ask
  const {kind,total,answer,recipients}=round
  if(kind==='count')return help?'从左往右，数一数。':'一共有几颗泡泡？'
  if(kind==='fill')return help?'数一数，还有几个空位？':total===5?'选一组，凑成五':'选一组，凑成十'
  if(kind==='split'){
    const from=names[recipients[0]],to=names[recipients[1]]
    if(asking)return help?'数一数左边的泡泡。':from+'还剩几颗？'
    return help?'点左边，送一颗给'+to:'点蓝泡泡，送'+to+' '+(total-answer)+' 颗'
  }
  if(asking)return help?'数一数第一份。':'每人分到几颗？'
  return help?'点泡泡最少的朋友。':'点朋友，平均分 '+total+' 颗'
}
function narration(round,asking,help){
  if(round.kind==='share'&&!help){
    return asking?'每位朋友分到了几颗泡泡？':`点一点小伙伴，把${round.total}颗泡泡平均分给${round.groups}位朋友。`
  }
  return instructions(round,asking,help)
}
function celebration({kind,total,answer,groups,cheer}){
  if(cheer)return cheer
  if(kind==='count')return `一共 ${answer} 颗！`
  if(kind==='split')return `${total} 分成 ${answer} 和 ${total-answer}`
  if(kind==='fill')return total===5?'正好五颗！':'正好十颗！'
  return `${total} 除以 ${groups} 等于 ${answer}`
}
export function natureLines(){
  const lines=new Set([...gardenLines(),'再数一数','也分给别的朋友吧'])
  for(const gap of [1,2])lines.add('多了 '+gap+' 颗').add('还差 '+gap+' 颗')
  for(const round of bubblePlans.flat()){
    lines.add(celebration(round))
    for(const friend of animals)for(const ask of [true,false])for(const help of [true,false]){
      lines.add(narration({...round,recipients:[friend,friend]},ask,help))
    }
  }
  return [...lines]
}

export function startNature(host,ctx){
  const {id,level}=ctx
  if(![3,4].includes(id)||!Number.isInteger(level)||!natureTitles[id][level])throw new RangeError('未知的精灵关卡')
  const garden=id===3,rounds=garden?gardenRounds(level):numberRounds(level)
  const view=host.ownerDocument.createElement('section')
  view.className='fn-game'
  host.append(view)
  let step=0,state={},timer=null,closed=false,spoken=''
  const current=()=>rounds[step]
  function paint(feedback,read=true){
    const round=current()
    const message=feedback||instructions(round,state.asking,state.help)
    const content=garden?gardenScene(round,state.done)+controls(round,state,false):mathScene(round,state)
    const mode=garden?'fn-meadow':'fn-pond fn-'+round.kind
    view.innerHTML=`<div class="fn-board ${mode}">
      <div class="fn-task"><strong role="status">${message}</strong><span>${step+1} / ${rounds.length}</span></div>
      ${content}</div>`
    spoken=feedback||narration(round,state.asking,state.help)
    if(read)ctx.speak(spoken)
  }
  function pause(ms,after,waitForVoice=false){
    function go(){
      timer=null
      if(!closed)after()
    }
    timer=setTimeout(()=>{
      if(waitForVoice&&ctx.afterSpeech)ctx.afterSpeech(go)
      else go()
    },ms)
  }
  function hint(){
    if(closed||timer!==null)return
    state.help=true
    state.landing=null
    paint()
  }
  function retry(miss,message){
    ctx.play('retry')
    state.miss=miss
    paint(message)
    pause(850,()=>{
      state.miss=null
      state.help=true
      paint(null,false)
    })
  }
  function solved(){
    const {kind}=current()
    state.done=true
    ctx.play('correct')
    paint(celebration(current()))
    pause(garden?1850:kind==='fill'||kind==='count'?1650:2400,()=>{
      if(step===rounds.length-1){
        dispose()
        ctx.win()
      }else{
        step++
        state={}
        paint()
      }
    },true)
  }
  function send(index){
    const {kind,piles,answer}=current()
    const split=kind==='split'
    if(state.asking||!piles||!(index in piles)||(split&&index!==0))return
    state.landing=null
    if(!split&&piles[index]>=answer)return retry(index,'也分给别的朋友吧')
    if(split){
      piles[0]--
      piles[1]++
    }else piles[index]++
    state.landing=split?1:index
    ctx.play('bubble')
    paint(null,false)
    const ready=split?piles[0]===answer:piles.every(n=>n===answer)
    pause(ready?550:180,()=>{
      if(!ready)return
      state={asking:true}
      paint()
    },ready)
  }
  function click(event){
    event.stopPropagation()
    const button=event.target.closest('button')
    if(closed||timer!==null||!button||button.disabled)return
    const data=button.dataset
    if('send' in data)return send(Number(data.send))
    const {kind,answer,choices,piles}=current()
    if(piles&&!state.asking)return
    const chosen=choices.find(x=>String(x)===data.pick)
    if(chosen===undefined)return
    if(chosen===answer)return solved()
    if(garden)return retry(chosen,'再想一想')
    if(kind==='fill')return retry(chosen,chosen>answer?'多了 '+(chosen-answer)+' 颗':'还差 '+(answer-chosen)+' 颗')
    retry(chosen,'再数一数')
  }
  function dispose(){
    if(closed)return
    closed=true
    clearTimeout(timer)
    view.removeEventListener('click',click)
    view.remove()
  }
  view.addEventListener('click',click)
  paint()
  return {dispose,hint,repeat(){if(!closed)ctx.speak(spoken)}}
}
