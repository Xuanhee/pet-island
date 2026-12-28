import {icon} from './icons.js'

// Short picture sets keep the early choices visually and phonetically distinct.
// Each syllable has just an initial and a final. The last two entries supply
// contrasting finals before we ask children to listen for tone alone.
const spelling=[
  ['兔子','兔','bunny','t','ù','à','ì'], ['木头','木','wood','m','ù','à','ì'],
  ['米饭','米','rice','m','ǐ','ǎ','ǔ'], ['礼物','礼','gift','l','ǐ','ǎ','ǔ'],
  ['狐狸','狐','fox','h','ú','á','é'], ['书本','书','book','sh','ū'],
  ['小猫','猫','cat','m','āo','āi','ōu'], ['小狗','狗','dog','g','ǒu','ǎo','ǔ'],
  ['书包','包','bag','b','āo','āi','ēi'], ['泡泡','泡','bubbles','p','ào','ài','èi'],
  ['贝壳','贝','shell','b','èi','ào','ài'], ['草莓','莓','berry','m','éi','áo','ái'],
  ['爱心','心','heart','x','īn','īng','ìn'], ['星星','星','star','x','īng','īn','ǐng'],
  ['饼干','饼','cookie','b','ǐng','ǐn','ìng'], ['饭盒','饭','bento','f','àn','àng','ān'],
  ['房子','房','house','f','áng','án','àng'], ['章鱼','章','octopus','zh','āng','ān','ǎng'],
  ['篮子','篮','basket','l','án','áng','ǎn'], ['蜜蜂','蜂','bee','f','ēng','ēn','èng'],
  ['热汤','汤','soup','t','āng','ān','áng'], ['苹果','苹','apple','p','íng','ín','īng']
].map(([word,letter,picture,initial,final,...alternatives])=>({word,letter,picture,initial,final,alternatives}))
const sameInitial={t:'太阳',m:'妈妈',l:'老师',h:'河水',sh:'石头',x:'西瓜',b:'爸爸',f:'风筝',zh:'竹子',p:'皮球',g:'哥哥'}
const tones=['āēīōū','áéíóú','ǎěǐǒǔ','àèìòù']

// [name, pool, skill, questions, options, optional model to copy]
const gardenPath=[
  ['声母配对','兔木','initial',2,2,true],
  ['听声母','米礼狐','initial',3,2],
  ['声母花园','书木礼兔狐','initial',3,3],
  ['单韵母','兔米礼狐','final',3,3,true],
  ['复韵母','猫狗包泡贝莓','final',3,3],
  ['听声调','猫狗包泡贝莓','tone',3,3],
  ['鼻韵母','饭篮汤房蜂苹','final',3,3],
  ['两步拼','兔木米礼狐','both',2,2],
  ['拼读花园','猫狗包泡贝莓','both',2,3],
  ['玫瑰盛开','心星饼饭房章篮蜂汤苹','both',3,3]
]

// One couplet per picture. Reusing the same paintings connects listening,
// reciting, and reading the imagery on the final visit to the moon terrace.
const poems=[
  ['咏鹅','骆宾王','白毛浮绿水','红掌拨清波','红','白黄','白鹅在水里划水'],
  ['静夜思','李白','举头望明月','低头思故乡','头','手山','月下想念家乡'],
  ['春晓','孟浩然','春眠不觉晓','处处闻啼鸟','鸟','鱼马','春天的小鸟在唱歌'],
  ['江雪','柳宗元','孤舟蓑笠翁','独钓寒江雪','雪','风花','大雪中独自钓鱼'],
  ['梅花','王安石','墙角数枝梅','凌寒独自开','开','飞来','梅花在寒风中开放'],
  ['登鹳雀楼','王之涣','白日依山尽','黄河入海流','河','沙灯','太阳落山，黄河奔流'],
  ['池上','白居易','小娃撑小艇','偷采白莲回','白','金红','小娃划船采白莲'],
  ['悯农','李绅','锄禾日当午','汗滴禾下土','土','水雨','农人顶着太阳锄地']
].map(([title,author,first,second,missing,others,meaning])=>({title,author,first,second,missing,others,meaning}))

function shuffle(values,random){
  const pool=values.slice(),result=[]
  while(pool.length)result.push(pool.splice(Math.floor(random()*pool.length),1)[0])
  return result
}

// Poems are introduced as pictures before children see gaps or have to
// recall a whole line. Guided rounds supply the missing sound or first word.
const moonPath=[
  ['白鹅明月','咏鹅 静夜思','scene',2,2],
  ['春鸟冬雪','春晓 江雪 梅花','scene',3,2],
  ['小船夕阳','池上 登鹳雀楼 悯农','scene',3,3],
  ['看画辨诗','梅花 江雪 池上 春晓 咏鹅','detail',3,3],
  ['听诗找字','咏鹅 春晓 静夜思','fill',3,2,true],
  ['补个字','江雪 池上 悯农','fill',3,2],
  ['诗中填空','梅花 登鹳雀楼 悯农 池上','fill',3,3],
  ['开头接诗','咏鹅 静夜思 春晓','chain',3,2,true],
  ['接下一句','江雪 梅花 池上','chain',3,2],
  ['月光诗会','悯农 登鹳雀楼 江雪 梅花 池上','chain',3,3]
]
export const wordTitles={0:gardenPath.map(p=>p[0]),6:moonPath.map(p=>p[0])}
const reading={
  红掌拨清波:'hóng zhǎng bō qīng bō',低头思故乡:'dī tóu sī gù xiāng',
  处处闻啼鸟:'chù chù wén tí niǎo',独钓寒江雪:'dú diào hán jiāng xuě',
  凌寒独自开:'líng hán dú zì kāi',黄河入海流:'huáng hé rù hǎi liú',
  偷采白莲回:'tōu cǎi bái lián huí',汗滴禾下土:'hàn dī hé xià tǔ',
  红:'hóng',白:'bái',黄:'huáng',头:'tóu',手:'shǒu',山:'shān',鸟:'niǎo',鱼:'yú',马:'mǎ',
  雪:'xuě',风:'fēng',花:'huā',开:'kāi',飞:'fēi',来:'lái',河:'hé',沙:'shā',灯:'dēng',
  金:'jīn',土:'tǔ',水:'shuǐ',雨:'yǔ'
}

function spellingQuestion(row,pool,mode,count,guide,random){
  const {initial,final}=row,steps=[]
  const choices=(correct,options)=>shuffle([correct,...shuffle(options,random).slice(0,count-1)],random)
  if(mode==='initial'||mode==='both'){
    const options=[...new Set(pool.map(p=>p.initial))].filter(s=>s!==initial)
    steps.push({part:'initial',answer:initial,choices:choices(initial,options),
      prompt:'选出声母',clue:'和“'+sameInitial[initial]+'”开头一样'})
  }
  if(mode!=='initial'){
    const tone=tones.findIndex(group=>[...final].some(ch=>group.includes(ch)))
    const options=mode==='tone'?tones.filter((_,i)=>i!==tone).map(group=>
      final.replace(/[āáǎàēéěèīíǐìōóǒòūúǔù]/,v=>group[tones[tone].indexOf(v)])):row.alternatives
    steps.push({part:'final',answer:final,choices:choices(final,options),
      prompt:'选带声调的韵母',clue:'听一听，是第'+'一二三四'[tone]+'声'})
  }
  return {...row,steps,guide}
}

function poemQuestion(poem,pool,mode,count,guide,random){
  const {title,second,missing,others,meaning}=poem
  if(mode==='fill')return {...poem,mode,guide,steps:[{answer:missing,
    choices:shuffle([missing,...shuffle([...others],random).slice(0,count-1)],random),
    prompt:'听一听，补上一个字',clue:'再听一遍，'+second}]}
  const scene=mode!=='chain'
  // Include a look-alike (two boats, two birds or two snow scenes) on visit four.
  const similar={梅花:'江雪',江雪:'梅花',池上:'江雪',春晓:'咏鹅',咏鹅:'春晓'}
  const match=mode==='detail'?poems.find(p=>p.title===similar[title]):null
  const othersPool=shuffle(pool.filter(p=>p!==poem&&p!==match),random)
  const deck=[poem,...(match?[match]:[]),...othersPool].slice(0,count)
  const choices=shuffle(deck,random).map(p=>scene?p.title:p.second)
  return {...poem,mode:scene?'scene':'chain',guide,steps:[{answer:scene?title:second,choices,
    prompt:scene?'哪幅画藏在诗里？':'接出下一句',clue:scene?meaning:'从“'+second[0]+'”字开始'}]}
}

function questions(id,level,random,all){
  if(![0,6].includes(id)||!Number.isInteger(level)||!wordTitles[id][level])throw new RangeError('未知的精灵关卡')
  const [,keys,mode,n,count,guide]=(id===0?gardenPath:moonPath)[level]
  const names=keys.split(' ')
  const pool=id===0?spelling.filter(row=>keys.includes(row.letter)):poems.filter(p=>names.includes(p.title))
  const build=id===0?spellingQuestion:poemQuestion
  return (all?pool:shuffle(pool,random).slice(0,n)).map(row=>build(row,pool,mode,count,guide,random))
}

export function wordRound(id,level,random=Math.random){
  return questions(id,level,random,false)
}

const glowLine='找一找，哪一个在发光？'
export function wordLines(){
  const lines=new Set([glowLine])
  for(const id of [0,6])for(const level of wordTitles[id].keys()){
    for(const q of questions(id,level,()=>0,true)){
      q.steps.forEach((step,part)=>{
        lines.add(wordLine(q,level,part))
        lines.add(step.clue+'。')
      })
      if(q.letter||q.mode==='chain')lines.add((q.letter||q.second)+'。')
    }
  }
  return [...lines]
}

// Small, self-contained picture-book illustrations in a 200 × 140 frame.
const path=(d,fill)=>`<path d="${d}" fill="#${fill}"/>`
const line=(d,color,width=3)=>`<path d="${d}" fill="none" stroke="#${color}" stroke-width="${width}"/>`
const oval=(x,y,rx,ry,color)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#${color}"/>`
const place=(x,y,s,body)=>`<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`
const blossom=(x,y,size,color)=>place(x,y,size,
  [0,72,144,216,288].map(a=>`<g transform="rotate(${a})">${oval(0,-6,5,7,color)}</g>`).join('')+
  oval(0,0,4,4,'ffc540')+oval(-1,-1,1.7,1.7,'fff4a2'))
const glints=line('M-5 106h34m7 0h5m103 7h36m-20-15h31M23 128h41m10 0h6m18-6h27','ecfff5',2)
const clouds=path('M-5 33h69q0-8-11-7Q44 3 27 22Q10 18 9 28H-5M121 49h92V34q-11-6-24 2Q174 13 156 38q-14-2-14 6q-14-1-21 5','fffff2')
const hills=(far,near)=>path('M0 81Q29 30 58 53T111 58Q153 10 200 62V106H0Z',far)+
  path('M0 63Q35 39 91 73Q122 91 157 66Q186 46 200 50V110H0Z',near)
const boat=path('M32 89Q84 102 150 88L136 106Q94 111 48 106Z','793d3c')+
  line('M32 89Q84 102 150 88','ffbf62',5)+line('M62 103h61','b76641',3)
const hat=path('M-34 2L-4-18Q0-21 4-18L34 2Q4 10-34 2','ac5736')+
  path('M-35 0L-4-19Q0-22 4-19L35 0Q4 5-35 0','ffb437')+
  line('M-19-5l13-9M-5-4l5-9M8-5l-4-7','ffe47b',3)
const reeds=path('M0 126Q3 100-9 75Q9 85 14 121Q13 100 32 86Q27 107 17 122Q37 106 53 116Q41 122 23 127Z','368563')+
  line('M11 123Q22 91 17 66','4d874c',3)+line('M17 76l-2-18','bc6834',8)
const bird=(x,y,body,wing)=>place(x,y,1,
  path('M-18-1L-42 6L-21 17Z',wing)+oval(0,1,24,22,body)+oval(6,10,14,10,'fff6d1')+
  path('M11-12L30-1L11 2','e37929')+oval(11,-8,4,4,'3e2e40')+oval(12,-9,1.6,1.6,'fffaf4')+
  path('M-7 9Q8-14-27-2Q-20 13-7 9',wing)+oval(7,0,4,2.6,'fe8972'))
const lotus=(x,y,s)=>place(x,y,s,
  path('M0 0Q-11-15 0-28Q12-15 0 0','fffced')+
  path('M0 0Q-15-3-17-21Q-3-22 0 0Q3-22 17-21Q15-3 0 0','fff3e6')+
  path('M0 0Q-16 4-24-11Q-10-14 0-3Q10-14 24-11Q16 4 0 0','fff')+oval(0,-3,6,3,'ffc842'))
const snow=Array.from({length:38},(_,i)=>oval((i*73+14)%200,(i*i*11+23*i+3)%140,i%3+1,i%3+1,'fff')).join('')
const pictures={
  咏鹅:['84e1ee','fff0b3',clouds+hills('8ec89e','5bba8c')+
    path('M0 80H200V140H0Z','38bbac')+path('M0 106Q45 121 104 110T200 106V140H0Z','1aa5a4')+
    oval(103,104,68,10,'27968f')+line('M86 98l-9 15h-9m45-14-4 20h-11','ff783d',7)+
    path('M38 58Q49 78 108 69C115 50 98 15 134 15Q149 15 151 30Q153 46 135 46Q132 54 139 73C148 109 55 127 38 58','fffaf1')+
    path('M43 70Q63 69 91 59Q109 53 115 67C124 95 61 99 43 70','ffefd3')+
    line('M56 78q13 2 24-4m-11 11q17 1 25-8','ffd19a',3)+
    path('M150 27Q159 35 172 36Q164 47 144 42Z','ff792c')+oval(138,27,4,4,'343153')+oval(139,26,1.5,1.5,'fff')+
    oval(133,36,6,3,'ffba9a')+reeds+glints],
  静夜思:['34306f','b5a7ed',oval(132,47,45,45,'9387d7')+oval(132,47,38,38,'ffe493')+
    oval(132,45,36,36,'fffacd')+oval(151,40,9,9,'fff0af')+oval(139,31,4,4,'fff0af')+
    line('M29 18v12m-6-6h12M72 32v8m-4-4h8m105 16v12m-6-6h12','fff6bd',2)+hills('786abe','5457a4')+
    path('M0 102Q69 78 115 98T200 85V140H0Z','383775')+
    path('M46 89L78 68L112 90V125H46Z','b394b2')+
    path('M28 92L77 59L128 91Q109 96 100 91L77 77L55 93Z','312451')+
    path('M72 96H93V115H72Z','ffdf80')+line('M82 96v19m-10-10h21','925068',2)+
    path('M0 94Q14 83 35 96Q50 98 52 115Q125 128 200 106V140H0Z','252752')+
    oval(135,109,2,2,'ffe38c')+oval(33,78,2,2,'ffe38c')+oval(165,121,3,3,'ffe38c')],
  春晓:['7fddec','ffefa3',clouds+
    line('M-10 88Q67 119 205 76M131 94Q175 74 193 13','864547',10)+
    line('M-5 86Q75 114 204 74','c67b4a',3)+
    bird(60,76,'ffcd43','ef7625')+bird(124,70,'63c7eb','3f75b6')+
    line('M85 44V22l12 5','674193',4)+oval(79,45,8,5,'674193')+
    blossom(26,108,1.45,'ff7292')+blossom(52,121,.96,'fffbea')+
    blossom(177,47,1.32,'ff7282')+blossom(189,22,.7,'ff5772')+blossom(159,86,.82,'fffbe8')+
    path('M153 87Q169 107 194 96Q181 76 153 87M19 87Q1 74 4 59Q19 63 19 87','62af48')],
  江雪:['6799c7','edfbff',
    path('M0 79L30 23L64 65L102 40L123 59L162 12L200 54V85H0Z','91bcd8')+
    path('M10 60L30 23L54 53L30 41L26 52L23 47ZM129 52L162 12L200 54L168 37L155 46L155 34Z','fff')+
    path('M0 89Q50 85 200 74V140H0Z','5791ba')+
    path('M0 66Q86 75 63 84L0 96M200 50Q131 63 143 72Q155 76 200 78M200 107L128 132L200 140','fff')+
    boat+path('M71 92Q74 49 90 55Q107 57 110 92Z','72505c')+
    oval(93,58,10,10,'ffd597')+line('M105 71L148 35Q174 26 174 108','483955',2)+place(90,53,.72,hat)+
    line('M106 74l15-9','885843',7)+oval(173,108,7,2,'c8f8ff')+glints+snow],
  梅花:['93bdd4','fff0d6',
    path('M0 46L116 68L200 31V140H0Z','ffefd2')+
    line('M0 48L116 69L200 33','666282',10)+line('M0 44L116 65L200 29','fff',6)+
    line('M117 79v69M9 73l68 12m93-11 36-15','e4c4b9',3)+snow+
    line('M23 154Q44 97 103 63Q137 43 147 11M76 83Q140 93 187 53M51 111Q35 73 49 35','6c334c',8)+
    line('M118 50Q88 42 82 18M108 79Q136 108 174 104','632c45',4)+
    blossom(50,43,1.47,'f63c59')+blossom(41,78,1,'fd7482')+blossom(87,28,1,'ff5374')+
    blossom(120,48,1.75,'e73356')+blossom(149,17,1,'ff7592')+blossom(178,58,1.36,'f7375c')+
    blossom(144,82,1.16,'fd738c')+blossom(91,81,.82,'fa5888')+blossom(155,104,.78,'f63c59')+
    path('M0 127Q45 106 102 126T200 120V140H0Z','fff')],
  登鹳雀楼:['ff925f','fff2b4',oval(84,46,35,35,'f9623c')+oval(84,45,30,30,'ffeed1')+
    line('M14 39h25m66-8h33m-9 8h30','ffd99c',3)+hills('da7f60','9f4653')+
    path('M0 73Q43 98 96 86Q174 61 200 74V140H0Z','644066')+
    path('M107 80Q191 76 125 96Q90 106 140 111Q165 114 217 140H77Q30 115 93 99Q166 81 107 80','ffd04b')+
    line('M128 85Q148 86 119 94M80 121Q90 124 125 127','fff8a8')+
    path('M0 77L89 140H0ZM200 87L143 108L200 125','472853')+
    line('M139 20q7-2 11 4q2-7 11-7M164 34q6 0 9 5q2-6 11-7','813753',2)],
  池上:['68d6d9','fff7ad',clouds+hills('86cd84','4fae81')+
    path('M0 78H200V140H0Z','5cd3bf')+glints+boat+
    line('M77 61L32 122','9c5432',5)+line('M44 108L32 122','b26734',11)+
    path('M66 92Q63 66 82 60Q103 61 106 92Z','f2523e')+
    line('M78 70l-15 8m27-8 25 4','ffb37a',9)+oval(82,47,22,22,'613348')+oval(82,25,12,11,'613348')+
    oval(83,51,19,17,'ffcd8c')+oval(76,50,2.8,3.5,'392836')+oval(92,50,2.8,3.5,'392836')+
    line('M80 58q4 5 9 0','b84e41',2)+line('M115 79l12-22','45934a')+lotus(129,56,.8)+
    oval(160,126,47,15,'359668')+oval(60,136,46,13,'5aa73d')+oval(11,104,41,11,'43b06f')+
    lotus(163,117,1.1)+lotus(22,96,.8)],
  悯农:['ffd476','fff9d0',oval(149,36,29,29,'ff993c')+oval(149,36,22,22,'fff784')+hills('d3d768','92af43')+
    path('M0 98Q78 71 200 98V140H0Z','ca783c')+
    line('M3 128Q93 103 200 128M0 108Q75 88 206 110','fbbd58',7)+
    line('M56 119l13-40 26 36','494569',13)+path('M48 88Q56 44 92 53L83 93Z','21777c')+
    oval(94,50,18,18,'9e4b37')+oval(102,54,13,14,'fda86d')+oval(108,55,2,2,'633438')+
    place(98,43,.92,hat)+line('M61 47l88 46','7c422e',6)+line('M147 91l-7 24','58526c',10)+
    line('M71 65l16-3m-5 14 29 1','fbae66',10)+oval(122,62,3,4,'3bb8e6')+
    [14,32,110,159,184].map(x=>place(x,124-(x%5)*3,.8,
      path('M0 0Q1-18-17-24Q-15-5 0 0Q18-6 20-24Q8-23 0-5Q2-30-5-32Z','519137'))).join('')]
}
let artNumber=0
function painting(title){
  const [top,bottom,art]=pictures[title],id='fwSky'+(++artNumber)
  return `<svg class="fw-picture" aria-hidden="true" viewBox="0 0 200 140" stroke-linecap="round" stroke-linejoin="round">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#${top}"/><stop offset="1" stop-color="#${bottom}"/></linearGradient></defs>
    <path fill="url(#${id})" d="M0 0H200V140H0Z"/>${art}</svg>`
}

function rose(open){
  const leaves=path('M47 95Q13 96 7 66Q39 63 47 89Q51 61 93 61Q91 91 47 95','34945a')+
    path('M41 87Q20 81 11 68Q35 72 41 87M54 83Q62 67 88 64Q79 81 54 83','92d950')
  const flower=open
    ?path('M9 46Q-5 20 24 17Q33-3 58 8Q81 6 84 25Q103 39 86 58Q79 78 53 77Q25 80 20 64Q6 61 9 46','c92e55')+
      path('M13 40Q4 23 25 21Q32 3 54 12Q78 7 81 31Q98 33 84 53Q72 76 42 70Q13 69 13 40','ff6485')+
      path('M29 23Q49 45 75 25Q79 51 48 61Q17 49 29 23','e33a5c')+
      path('M21 22Q25 54 64 53Q31 68 21 22M31 22Q62 5 70 24Q72 38 44 36Q70 25 43 21Z','ffd2cf')+
      line('M81 32Q66 50 52 51M15 42Q19 56 29 60','ffb7ab',5)
    :line('M47 92V43','33965b',7)+path('M48 66Q16 49 48 15Q79 43 48 66','e75873')+
      path('M34 50Q30 34 48 17Q57 28 34 50','ffb1b5')+
      path('M48 69Q23 63 26 36Q41 44 48 59Q55 40 70 35Q74 63 48 69','59b951')
  return leaves+flower
}

function gardenBorder(count,total,celebrate){
  const stems=line('M28 55Q55 106 30 190M35 160Q47 110 84 94','438e50',6)+
    path('M25 194Q-2 127 5 77Q32 97 25 150Q47 99 77 121Q80 149 43 164Q92 133 129 160Q97 191 25 194','439f68')+
    path('M13 205Q-2 153 12 125Q42 146 28 180Q58 146 87 157Q79 192 13 205','81c756')+
    blossom(28,168,.9,'fffce1')+blossom(65,156,.67,'fff3c2')
  return [0,1].map(side=>{
    const bloom=n=>{
      const fresh=celebrate&&n===count-1
      return `<g class="${fresh?'fw-open':''}">${rose(n<count)}</g>`
    }
    const buds=place(-1,11,.72,bloom(side))+(side+2<total?place(54,58,.59,bloom(side+2)):blossom(84,94,1.2,'fff8e5'))
    return `<svg class="fw-grove fw-side-${side}" viewBox="0 0 130 206" stroke-linecap="round" aria-hidden="true">${stems+buds}</svg>`
  }).join('')
}

const moonlight=`<svg class="fw-moon" viewBox="0 0 120 108" aria-hidden="true">
  ${path('M78 4C121 29 103 94 56 94Q25 94 11 60C64 84 94 40 78 4','ffe28d')}
  ${path('M57 9L62 25L78 30L62 35L57 51L52 35L36 30L52 25ZM19 36L22 43L29 46L22 49L19 56L16 49L9 46L16 43Z','fffab3')}
  </svg>`

function spellingCard(q,step,correct,help){
  const slot=(part,label)=>{
    const active=part===step.part&&!correct
    const pending=part==='final'&&q.steps.length===2&&step.part==='initial'
    return `<span class="fw-part ${active?'fw-blank':pending?'fw-pending':''}">
      <small>${label}</small><b>${active?'?':pending?'…':q[part]}</b></span>`
  }
  const complete=correct&&step===q.steps.at(-1)
  const syllable=complete?`<b class="fw-whole">${q.initial+q.final}</b>`:
    slot('initial','声母')+'<em>＋</em>'+slot('final','韵母')
  const model=(q.guide||help)&&!correct?`<span class="fw-model">${step.part==='initial'
    ?'<b>'+q.initial+'</b>'+q.final:q.initial+'<b>'+q.final+'</b>'}</span>`:''
  return `<div class="fw-word">
    <div class="fw-object" role="img" aria-label="${q.word}">${icon(q.picture)}${model}</div>
    <div class="fw-block"><strong>${q.letter}</strong><div class="fw-syllable">${syllable}</div></div>
    </div>`
}

function verseCard(q,correct){
  let second=q.second
  if(q.mode==='fill')second=second.replace(q.missing,`<b class="${correct?'fw-found':'fw-gap'}">${correct?q.missing:q.guide?'<small>'+reading[q.missing]+'</small>':'?'}</b>`)
  if(q.mode==='chain')second=correct?`<b class="fw-found">${second}</b>`:`<b class="fw-next">${q.guide?second[0]+' · · · ·':'·· ? ··'}</b>`
  return `<div class="fw-verse">
    ${q.mode!=='scene'?painting(q.title):''}
    <div class="fw-scroll">
      <small>《${q.title}》 <span>${q.author}</span></small>
      <div>${q.first}，<br>${second}。</div>
    </div>
    </div>`
}

export function wordLine(q,level,part){
  const prompt=q.steps[part].prompt
  if(q.letter)return q.word+'的'+q.letter+'。'+prompt+'。'
  if(q.mode==='chain')return '接出下一句。'+q.first+'，下一句是什么？'
  return q.first+'，'+q.second+'。'+(q.mode==='fill'?'补上一个字。':prompt)
}

export function startWords(host,ctx){
  const {id,level}=ctx,garden=id===0
  const round=wordRound(id,level)
  const scenes=round[0].mode==='scene',chain=round[0].mode==='chain'
  const view=host.ownerDocument.createElement('section')
  view.className='fw-game'
  let index=0,part=0,hints=0,chosen=-1,timer,closed=false
  const question=()=>round[index],step=()=>question().steps[part]

  const read=()=>wordLine(question(),level,part)
  function repeat(){
    if(!closed&&chosen===-1)ctx.speak(read())
  }
  function hint(){
    if(closed||chosen!==-1)return
    hints++
    paint()
    ctx.speak(hints>1?glowLine:step().clue+'。')
  }
  function paint(){
    const q=question(),s=step(),locked=chosen!==-1,correct=s.choices[chosen]===s.answer
    const done=correct&&part===q.steps.length-1
    const progress=round.map((_,i)=>{
      const lit=i<index||(i===index&&done)
      const state=lit?'fw-full':i===index?'fw-now':'fw-later'
      const symbol=garden?`<svg class="fw-rose" aria-hidden="true" viewBox="0 0 100 100" stroke-linecap="round">${rose(lit)}</svg>`:icon('star')
      return `<i class="${state}">${symbol}</i>`
    }).join('')
    const choices=s.choices.map((value,i)=>{
      const state=i===chosen?correct?'fw-right':'fw-try':value===s.answer&&hints>1?'fw-help':''
      const label=scenes?poems.find(p=>p.title===value).meaning:value
      const content=scenes?painting(value):garden?value:`<span><small>${reading[value]}</small>${value}</span>`
      return `<button type="button" data-fw="${i}" class="${state}" aria-label="${label}" ${locked?'disabled':''}>
        ${content}</button>`
    }).join('')
    let message=s.prompt
    if(hints)message=hints>1?'点一点发光的答案':s.clue
    if(locked)message=correct?(garden?done?'玫瑰开啦！':'声母对啦！':scenes?q.meaning:'星星亮啦！'):'再听一次，试试看'
    view.innerHTML=`<div class="fw-page ${garden?'fw-garden':'fw-night'} ${scenes?'fw-scenes':''} ${chain?'fw-chain':''} ${done?'fw-done':''}">
      ${garden?gardenBorder(index+Number(done),round.length,done):moonlight}
      <div class="fw-top">
        <div class="fw-count" aria-label="第 ${index+1} 题，共 ${round.length} 题">${progress}</div>
        <span role="status">${message}</span>
      </div>
      ${garden?spellingCard(q,s,correct,hints):verseCard(q,correct)}
      <div class="fw-choices">${choices}</div>
    </div>`
  }
  function choose(event){
    const button=event.target.closest('button[data-fw]')
    if(closed||chosen!==-1||!button||button.disabled)return
    event.stopPropagation()
    const q=question(),s=step()
    chosen=Number(button.dataset.fw)
    const correct=s.choices[chosen]===s.answer
    const complete=correct&&part===q.steps.length-1
    paint()
    ctx.play(correct?complete?'correct':'collect':'retry')
    if(!correct)ctx.speak(read())
    else if(garden&&complete)ctx.speak(q.letter+'。')
    else if(chain)ctx.speak(q.second+'。')
    function next(){
      if(closed)return
      chosen=-1
      if(!correct)hints++
      else{
        hints=0
        if(!complete)part++
        else if(index===round.length-1){
          dispose()
          ctx.win()
          return
        }else{
          index++
          part=0
        }
      }
      paint()
      if(correct)repeat()
    }
    timer=setTimeout(()=>{
      if(complete&&(garden||chain)&&ctx.afterSpeech)ctx.afterSpeech(next)
      else next()
    },!correct?430:!complete?520:chain?1800:1100)
  }
  function dispose(){
    if(closed)return
    closed=true
    clearTimeout(timer)
    view.removeEventListener('click',choose)
    view.remove()
  }
  host.append(view)
  view.addEventListener('click',choose)
  paint()
  repeat()
  return {dispose,hint,repeat}
}
