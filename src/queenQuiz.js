import {icon} from './icons.js'
import {play,say} from './sound.js'

// Each picture is read in both directions, 25 days apart.
const pictures=[
  ['dog','小狗','汪汪叫，摇尾巴'], ['apple','苹果','红红的，咬一口脆脆的'],
  ['moon','月亮','有时弯，有时圆'], ['fish','小鱼','水里游，尾巴摆'],
  ['book','书本','一页一页翻着看'], ['ball','皮球','拍一拍，跳起来'],
  ['leaf','树叶','春天长在树枝上'], ['duck','小鸭','扁扁嘴，嘎嘎叫'],
  ['corn','玉米','金黄的小粒排成行'], ['heart','爱心','上面圆圆，下面尖尖'],
  ['bunny','兔子','长耳朵，短尾巴'], ['ship','帆船','风吹白帆，水上走'],
  ['house','房子','有门有窗，能住人'], ['parrot','小鸟','有翅膀，会飞翔'],
  ['berry','草莓','红果子上有小点点'], ['cat','小猫','喵喵叫，爱吃鱼'],
  ['bubbles','泡泡','圆圆的，一碰就破'], ['bed','小床','晚上躺在上面睡觉'],
  ['star','星星','夜空里，眨眼睛'], ['shell','贝壳','海边捡，像小扇子'],
  ['gift','礼盒','系上彩带送朋友'], ['noodles','面条','长长的，用筷子挑起来'],
  ['wood','木头','能做桌子和椅子'], ['flower','花环','小花围成一个圈'],
  ['cookie','饼干','烤出来的脆点心']
]

// Test the first character of each familiar word. Syllables are distinct,
// including tones, so both matching directions have a single answer.
const readings=[
  ['山羊','shān'],['水杯','shuǐ'],['火车','huǒ'],['木马','mù'],['田地','tián'],
  ['日出','rì'],['月光','yuè'],['星空','xīng'],['白云','bái'],['风车','fēng'],
  ['雨点','yǔ'],['雪花','xuě'],['花朵','huā'],['草地','cǎo'],['树叶','shù'],
  ['小手','xiǎo'],['大人','dà'],['人们','rén'],['口水','kǒu'],['耳朵','ěr'],
  ['手心','shǒu'],['足下','zú'],['头发','tóu'],['心里','xīn'],['眼睛','yǎn'],
  ['牛奶','niú'],['羊毛','yáng'],['马车','mǎ'],['鸟儿','niǎo'],['鱼尾','yú'],
  ['虫子','chóng'],['竹子','zhú'],['米饭','mǐ'],['瓜果','guā'],['果树','guǒ'],
  ['春天','chūn'],['夏天','xià'],['秋天','qiū'],['冬天','dōng'],['天上','tiān'],
  ['早上','zǎo'],['晚上','wǎn'],['红花','hóng'],['绿叶','lǜ'],['蓝天','lán'],
  ['书包','shū'],['老师','lǎo'],['同学','tóng'],['名字','míng'],['回家','huí']
]

// The first character is given. Only the second completes the word.
const words=[
  ['太阳','耳桌','白天挂在天上'],['学校','河灯','上课的地方'],
  ['飞机','耳牙','有机翼，在天上飞'],['眼睛','车门','用来看东西'],
  ['牙刷','雨云','早晚用它刷牙'],['朋友','鱼山','一起玩的小伙伴'],
  ['电灯','羊草','晚上点亮它'],['铅笔','云鸟','写错了可以用橡皮擦'],
  ['鼻子','树灯','用它闻花香'],['衣服','雪牛','穿在身上'],
  ['老虎','云雪','额头上有个王字'],['西瓜','耳足','绿皮红心，夏天吃'],
  ['汽车','山草','有轮子，在路上跑'],['桌子','羊雨','上面能放书'],
  ['彩虹','脚手','雨后天上的七色桥'],['爸爸','花星','和妈妈一起爱我'],
  ['萝卜','月猫','小白兔爱吃的菜'],['蝴蝶','风木','花丛里，扇彩翅'],
  ['公园','耳脚','有树有花，可以散步'],['雪人','怎读','冬天用雪堆的小伙伴'],
  ['嘴巴','云山','说话吃饭都用它'],['狮子','风水','头上长着一圈毛'],
  ['兔子','星云','长耳朵，蹦蹦跳'],['香蕉','脚门','黄黄的，弯弯的水果'],
  ['医生','云田','生病时找他看病']
]
const opposites=[
  ['大小','红白','大象大，蚂蚁呢？'],['多少','快慢','十个多，一个呢？'],
  ['上下','远近','楼上和楼下'],['左右','长短','两只手，一左一右'],
  ['前后','冷热','排队时，有人在前，有人在后'],
  ['里外','红绿','门里和门外'],['近远','大小','家门口近，天边呢？'],
  ['快慢','黑白','兔子快，乌龟呢？'],['高矮','新旧','比一比两个人的身高'],
  ['冷热','粗细','冰块冷，开水呢？'],['开关','里外','开门，再把门关上'],
  ['长短','早晚','两根绳子比长度'],['黑白','远近','墨水黑，雪花呢？'],
  ['早晚','前后','早上起床，晚上睡觉'],['来去','大小','你来我往，来来去去'],
  ['进退','高矮','向前进，往后退'],['轻重','多少','羽毛轻，石头呢？'],
  ['新旧','快慢','新衣服穿久了就旧了'],['有无','冷热','没有，也可以说无'],
  ['粗细','新旧','树干粗，头发呢？'],['笑哭','开关','难过时会流眼泪'],
  ['好坏','左右','好人和坏人'],['直弯','高低','直直的路，拐了弯'],
  ['甜苦','远近','糖很甜，苦瓜呢？'],['宽窄','早晚','大路宽，小路呢？']
]

function question(kind,prompt,subject,answer,others,hint,slot){
  const choices=others.slice()
  choices.splice(slot,0,answer)
  return {kind,prompt,subject,answer,choices,hint}
}

export function queenQuizForDay(day){
  // Calendar days, independent of clock time, time zone and DST.
  const [year,month,date]=day.split('-').map(Number)
  const n=(Date.UTC(year,month-1,date)/86400000%50+50)%50
  const slots=[0,1,2].map(i=>(n+i*(n%2?1:2))%3)
  const [image,name,tip]=pictures[n%25]
  const images=[pictures[(n+8)%25],pictures[(n+17)%25]]
  const picture=n%2
    ?question('image','看词选图',name,image,images.map(a=>a[0]),tip,slots[0])
    :question('word','看图选词',image,name,images.map(a=>a[1]),tip,slots[0])
  const [example,sound]=readings[n]
  const otherSounds=[readings[(n+7)%50],readings[(n+21)%50]]
  const hint='想想“'+example+'”的第一个字'
  const reading=n%4===0||n%4===3
    ?question('pinyin','选出这个字的拼音',example[0],sound,otherSounds.map(a=>a[1]),hint,slots[1])
    :question('character','看拼音选字',sound,example[0],otherSounds.map(a=>a[0][0]),hint,slots[1])
  const opposite=n%2===1
  const [pair,others,clue]=(opposite?opposites:words)[Math.floor(n/2)]
  const pairQuestion=opposite
    ?question('opposite','找意思相反的字',pair[0],pair[1],[...others],clue,slots[2])
    :question('complete','选一个字，组成词',pair[0]+'□',pair[1],[...others],clue,slots[2])
  return [picture,reading,pairQuestion]
}

const imageLabel=id=>pictures.find(p=>p[0]===id)[1]

export function startQueenQuiz(host,day,index,onCorrect,onBack){
  const questions=queenQuizForDay(day)
  const doc=host.ownerDocument, view=doc.createElement('section')
  view.className='queen-quiz'
  view.setAttribute('aria-label','女王的语文题')
  let closed=false,answered=false,hints=0,timer

  function paint(){
    const q=questions[index], picture=q.kind==='word', images=q.kind==='image'
    const progress=questions.map((_,i)=>{
      const complete=i<index||(i===index&&answered)
      return `<i class="${complete?'qq-complete':i===index?'qq-current':''}">${complete?icon('check'):i+1}</i>`
    }).join('')
    const choices=q.choices.map((value,i)=>{
      const lit=value===q.answer&&(answered||hints>=2)
      return `<button type="button" data-choice="${i}" aria-label="${images?imageLabel(value):value}"
        class="${lit?'qq-lit':''}" ${answered?'disabled':''}>${images?icon(value):value}</button>`
    }).join('')
    const answer=images?imageLabel(q.answer):q.answer
    const result=q.kind==='complete'?q.subject[0]+answer:answer
    const message=answered?'答对啦！'+result:hints?q.hint:q.prompt
    view.innerHTML=`<div class="qq-page qq-${q.kind}">
      <div class="qq-heading">
        <button type="button" data-back aria-label="返回精灵女王">${icon('back')}</button>
        <strong>女王的语文题</strong>
        <button type="button" data-hint ${answered?'disabled':''}>${icon('star')}提示</button>
      </div>
      <div class="qq-progress" aria-label="第 ${index+1} 题，共 3 题">${progress}</div>
      <div class="qq-guide">${icon('queen')}<span role="status">${message}</span></div>
      <div class="qq-subject" ${picture?'role="img" aria-label="'+imageLabel(q.subject)+'"':''}>${picture?icon(q.subject):q.subject}</div>
      <div class="qq-choices">${choices}</div>
    </div>`
  }
  function cleanup(){
    closed=true
    clearTimeout(timer)
    view.removeEventListener('click',click)
    doc.removeEventListener('keydown',key,true)
    view.remove()
  }
  function back(){
    if(closed)return
    cleanup()
    onBack()
  }
  function key(event){
    if(event.key!=='Escape')return
    event.stopPropagation()
    back()
  }
  function click(event){
    event.stopPropagation()
    const button=event.target.closest('button')
    if(!button||button.disabled||closed)return
    const data=button.dataset
    if('back' in data)return back()
    if(answered)return
    const q=questions[index]
    if('hint' in data||q.choices[data.choice]!==q.answer){
      play('tap')
      if(!hints&&'choice' in data)say('再试一次，你可以的。')
      hints++
      paint()
      return
    }
    // Save synchronously before showing feedback. The parent can remove
    // this quiz inside onCorrect, including when it presents the reward.
    answered=true
    if(onCorrect(index)===false)return back()
    if(closed)return
    if(index===questions.length-1)return cleanup()
    play('correct')
    paint()
    timer=setTimeout(()=>{
      index++
      hints=0
      answered=false
      paint()
    },650)
  }
  paint()
  host.append(view)
  view.addEventListener('click',click)
  doc.addEventListener('keydown',key,true)
  return cleanup
}
