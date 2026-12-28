// Rotate through familiar topics. The three pictures always come from one
// topic, so "red" never competes with a red apple and numbers stay together.
const topics=[
  [
    ['cat','小猫','🐱'],['dog','小狗','🐶'],['rabbit','兔子','🐰'],['duck','鸭子','🦆'],['pig','小猪','🐷'],
    ['cow','奶牛','🐄'],['horse','马','🐴'],['sheep','绵羊','🐑'],['chicken','鸡','🐔'],['goat','山羊','🐐']
  ],[
    ['apple','苹果','🍎'],['banana','香蕉','🍌'],['pear','梨','🍐'],['peach','桃子','🍑'],['grapes','葡萄','🍇'],
    ['lemon','柠檬','🍋'],['cherry','樱桃','🍒'],['watermelon','西瓜','🍉'],['strawberry','草莓','🍓'],['pineapple','菠萝','🍍']
  ],[
    ['fish','小鱼','🐟'],['crab','螃蟹','🦀'],['whale','鲸鱼','🐳'],['turtle','海龟','🐢'],['dolphin','海豚','🐬'],
    ['shrimp','小虾','🦐'],['penguin','企鹅','🐧'],['octopus','章鱼','🐙'],['lobster','龙虾','🦞'],['squid','鱿鱼','🦑']
  ],[
    ['red','红色','🔴'],['blue','蓝色','🔵'],['yellow','黄色','🟡'],['green','绿色','🟢'],['orange','橙色','🟠'],
    ['purple','紫色','🟣'],['brown','棕色','🟤'],['white','白色','⚪'],['black','黑色','⚫']
  ],[
    ['milk','牛奶','🥛'],['egg','鸡蛋','🥚'],['bread','面包','🍞'],['rice','米饭','🍚'],['cake','蛋糕','🎂'],
    ['cookie','饼干','🍪'],['pizza','披萨','🍕'],['cheese','奶酪','🧀'],['candy','糖果','🍬'],['honey','蜂蜜','🍯']
  ],[
    ['eye','眼睛','👁️'],['hand','手','✋'],['ear','耳朵','👂'],['nose','鼻子','👃'],['mouth','嘴巴','👄'],
    ['foot','脚','🦶'],['tooth','牙齿','🦷'],['tongue','舌头','👅'],['bone','骨头','🦴'],['heart','心','❤️']
  ],[
    ['sun','太阳','☀️'],['moon','月亮','🌙'],['star','星星','⭐'],['cloud','云朵','☁️'],['snow','雪','❄️'],
    ['rainbow','彩虹','🌈'],['island','小岛','🏝️'],['shell','贝壳','🐚'],['wave','海浪','🌊'],['mountain','山','⛰️'],['fire','火','🔥']
  ],[
    ['one','一','1️⃣'],['two','二','2️⃣'],['three','三','3️⃣'],['four','四','4️⃣'],['five','五','5️⃣'],
    ['six','六','6️⃣'],['seven','七','7️⃣'],['eight','八','8️⃣'],['nine','九','9️⃣'],['ten','十','🔟']
  ],[
    ['bed','床','🛏️'],['house','房子','🏠'],['key','钥匙','🔑'],['door','门','🚪'],['chair','椅子','🪑'],
    ['clock','钟','🕒'],['spoon','勺子','🥄'],['phone','电话','☎️'],['soap','肥皂','🧼'],['basket','篮子','🧺']
  ],[
    ['book','书','📖'],['pencil','铅笔','✏️'],['ruler','尺子','📏'],['pen','钢笔','🖋️'],['school','学校','🏫'],
    ['bell','铃铛','🔔'],['paper','纸','📄'],['scissors','剪刀','✂️'],['backpack','书包','🎒'],['computer','电脑','💻']
  ],[
    ['lion','狮子','🦁'],['tiger','老虎','🐯'],['panda','熊猫','🐼'],['monkey','猴子','🐵'],['fox','狐狸','🦊'],
    ['mouse','老鼠','🐭'],['snake','蛇','🐍'],['elephant','大象','🐘'],['giraffe','长颈鹿','🦒'],['zebra','斑马','🦓']
  ],[
    ['tree','树','🌳'],['flower','花','🌷'],['leaf','叶子','🍃'],['corn','玉米','🌽'],['carrot','胡萝卜','🥕'],
    ['potato','土豆','🥔'],['tomato','番茄','🍅'],['mushroom','蘑菇','🍄'],['cucumber','黄瓜','🥒'],['broccoli','西兰花','🥦']
  ],[
    ['hat','帽子','🎩'],['shirt','上衣','👕'],['dress','连衣裙','👗'],['shoe','鞋','👟'],['socks','袜子','🧦'],
    ['coat','外套','🧥'],['scarf','围巾','🧣'],['gloves','手套','🧤'],['glasses','眼镜','👓'],['crown','王冠','👑']
  ],[
    ['bus','公交车','🚌'],['bike','自行车','🚲'],['car','汽车','🚗'],['train','火车','🚂'],['plane','飞机','✈️'],
    ['boat','小船','⛵'],['truck','卡车','🚚'],['rocket','火箭','🚀'],['tractor','拖拉机','🚜'],['helicopter','直升机','🚁']
  ],[
    ['ball','球','⚽'],['kite','风筝','🪁'],['drum','鼓','🥁'],['piano','钢琴','🎹'],['guitar','吉他','🎸'],
    ['balloon','气球','🎈'],['bear','小熊','🧸'],['puzzle','拼图','🧩'],['robot','机器人','🤖'],['gift','礼物','🎁']
  ]
].map(topic=>topic.map(([word,zh,icon])=>Object.freeze({word,zh,icon})))

const cards=[]
for(let i=0;i<Math.max(...topics.map(t=>t.length));i++){
  for(const topic of topics)if(topic[i])cards.push(topic[i])
}
export const diveWords=Object.freeze(cards)

export function diveQuestion(index,rng=Math.random){
  const pos=Number.isSafeInteger(index)&&index>=0?index%diveWords.length:0
  const answer=diveWords[pos]
  const others=topics.find(t=>t.includes(answer)).filter(c=>c!==answer)
  const pick=n=>Math.min(n-1,Math.max(0,Math.floor(rng()*n)))
  const choices=others.splice(pick(others.length),1)
  choices.push(others[pick(others.length)])
  choices.splice(pick(3),0,answer)
  return {...answer,choices}
}

// What stands under a picture on the answer sheet, given the language the island
// is speaking. The three pictures are the answer sheet, so the caption decides
// whether the round is a listening test at all:
//
//   Chinese  "小猫" is a meaning hint. The child has to know that the word they
//            heard means 小猫, and the hint is in a language they already read.
//   English  the spelling of the word is the answer itself. Printing it turns
//            the round into a reading match — the speaker becomes decoration and
//            a child who cannot yet read is locked out. So the picture stands
//            alone and the sound is the only clue.
export function choiceCaption(choice,lang){
  return lang==='en'?'':choice.zh
}
