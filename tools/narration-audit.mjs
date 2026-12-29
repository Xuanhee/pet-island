// Audits every line the island can speak, so a bake step has one enumerable
// input instead of guessing from scattered say() calls.
//
// Usage: node tools/narration-audit.mjs [--write]
import {readdirSync,readFileSync,writeFileSync,mkdirSync,statSync} from 'node:fs'
import {join,dirname} from 'node:path'

const SRC='src'
const OUT='tools/narration.manifest.json'
const CJK=/[\u3400-\u9fff]/
const PUNCT=/[，。！？、：；·…—]/

// Removes comments without touching string bodies, so a quoted "//" survives.
function strip(src){
  let out='',i=0,block=false,line=false,str=null
  while(i<src.length){
    const c=src[i],n=src[i+1]
    if(block){if(c==='*'&&n==='/'){block=false;i+=2;continue}i++;continue}
    if(line){if(c==='\n'){line=false;out+=c}i++;continue}
    if(str){
      out+=c
      if(c==='\\'){out+=src[i+1]??'';i+=2;continue}
      if(c===str)str=null
      i++;continue
    }
    if(c==='/'&&n==='*'){block=true;i+=2;continue}
    if(c==='/'&&n==='/'){line=true;i+=2;continue}
    if(c==='\''||c==='"'||c==='`'){str=c;out+=c;i++;continue}
    out+=c;i++
  }
  return out
}

const RE=/'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)"|`((?:\\.|[^`\\])*)`/g
// Returns each Chinese literal with its own position, so concatenation is
// judged per literal. A line may join one finished sentence and one fragment
// ("read=['找到宝藏啦！',names[sub]+'。']"), and only the second is unbakeable.
function literals(line){
  const out=[]
  RE.lastIndex=0
  let m
  while((m=RE.exec(line))){
    const text=m[1]??m[2]??m[3]??''
    if(!CJK.test(text))continue
    // Look past whitespace on both sides for a + that glues this literal on.
    const before=line.slice(0,m.index).replace(/\s+$/,'')
    const after=line.slice(m.index+m[0].length).replace(/^\s+/,'')
    const glued=(before.endsWith('+')||after.startsWith('+'))&&!/\+\+/.test(line)
    out.push({text,glued,interpolated:m[3]!==undefined&&text.includes('${')})
  }
  return out
}

// A line is a narration source when it feeds say(), read=, or the speech table.
// Deep-sea storybook pages and science facts are spoken straight from the data
// table (story/fact/ask), so those fields are narration sources too — without
// this the dive's lines never reached the bake list.
const DATA_FIELD=/^\s*(?:story|fact|ask)\s*:/
function kindOf(line){
  if(/\bsay\s*\(/.test(line))return 'say'
  if(/\bread\s*=/.test(line))return 'read'
  if(/^\s*"[a-zA-Z]+"\s*:/.test(line))return 'table'
  if(DATA_FIELD.test(line))return 'data'
  return null
}

// A literal is a whole spoken line only when nothing is glued onto it at
// runtime. Two signals mark a fragment: the source line concatenates or
// interpolates, or the literal itself starts with punctuation ("，欢迎来我的
// 树屋图书馆！") or is a bare trailing clause ("吗？"). Fragments cannot be baked
// alone because the finished sentence only exists at runtime.
const ENDS=/[。！？!?]$/
const LEADS_PUNCT=/^[，。！？、：；,.!?]/
const staticLines=new Map()
const templated=[]
for(const file of readdirSync(SRC).filter(f=>f.endsWith('.js'))){
  const lines=strip(readFileSync(join(SRC,file),'utf8')).split('\n')
  lines.forEach((line,index)=>{
    const kind=kindOf(line)
    if(!kind)return
    const found=literals(line)
    if(!found.length)return
    const where=file+':'+(index+1)
    for(const {text:raw,glued,interpolated} of found){
      const text=raw.trim()
      if(text.length<2)continue
      const whole=!glued&&!interpolated&&!LEADS_PUNCT.test(text)&&ENDS.test(text)&&text.length>=4
      if(whole){
        if(!staticLines.has(text))staticLines.set(text,{text,from:[]})
        staticLines.get(text).from.push(where)
      }else{
        templated.push({where,kind,fragment:text})
      }
    }
    if(!found.length&&composed)templated.push({where,kind,expr:line.trim().slice(0,120)})
  })
}

// The math prompt is assembled from blocks, so only the blocks are bakeable.
function zhNumber(n){
  const d='零一二三四五六七八九'
  if(n<10)return d[n]
  if(n===100)return '一百'
  const t=Math.floor(n/10)
  return (t===1?'':d[t])+'十'+(n%10?d[n%10]:'')
}
const EN_ONES=['zero','one','two','three','four','five','six','seven','eight','nine','ten',
  'eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen']
const EN_TENS=['','','twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety']
function enNumber(n){
  if(n<20)return EN_ONES[n]
  if(n===100)return 'one hundred'
  return EN_TENS[Math.floor(n/10)]+(n%10?'-'+EN_ONES[n%10]:'')
}

const zhWhole=[...new Set(Array.from({length:101},(_,n)=>zhNumber(n)))]
const enWhole=[...new Set(Array.from({length:101},(_,n)=>enNumber(n)))]
const zhTokens=['零','一','二','三','四','五','六','七','八','九','十','百']
const enTokens=[...EN_ONES,...EN_TENS.filter(Boolean),'hundred']

const math={
  'zh-CN':{
    whole:zhWhole,
    tokens:zhTokens,
    fixed:['加上','减去','，等于几？','找一找，哪条小鱼是答案？'],
    extra:['答对啦！','答对啦，继续加油！','答对啦，继续加油！','没关系，点点水果，数一数。','再试一次，你可以的。']
  },
  en:{
    whole:enWhole,
    tokens:enTokens,
    fixed:['plus','minus','how much?'],
    extra:['Well done!','Try again, you can do it.','Count the fruit with me.']
  }
}

// Duration model: measured TTS pacing at rate .91, plus per-clip lead-in.
const PAD=0.18
function duration(text){
  const cjk=(text.match(/[\u3400-\u9fff]/g)||[]).length
  const punct=(text.match(PUNCT)||[]).length
  const rest=text.replace(/[\u3400-\u9fff]/g,'').replace(PUNCT,'').replace(/\s+/g,' ').trim().length
  return PAD+cjk*0.215+punct*0.13+rest*0.062
}
const bytes=(seconds,kbps)=>Math.round(seconds*kbps*125)

function cost(texts,kbps){
  const seconds=texts.reduce((sum,t)=>sum+duration(t),0)
  return {clips:texts.length,seconds:+seconds.toFixed(1),kb:Math.round(bytes(seconds,kbps)/1024)}
}

const allStatic=[...staticLines.keys()]
// Tier 2 is the bounded game-flow vocabulary: short lines that are spoken as
// they are written, without a name or number glued on.
const flow=allStatic.filter(t=>t.length<=30&&!/[<>]/.test(t))
// Fragments still need a voice, so they are counted as their own bake set.
const fragments=[...new Set(templated.filter(t=>t.fragment).map(t=>t.fragment))]
  .filter(t=>t.length>=2)

const report={
  generated:new Date().toISOString(),
  totals:{
    staticLines:allStatic.length,
    fragments:fragments.length,
    templatedSites:templated.filter(t=>t.expr).length,
    characters:allStatic.reduce((n,t)=>n+t.length,0)
  },
  math:{
    'zh-CN':{whole:zhWhole.length,tokens:zhTokens.length},
    en:{whole:enWhole.length,tokens:enTokens.length}
  },
  size:{
    'math-zh':{whole:cost(zhWhole,32),tokens:cost(zhTokens,32),fixed:cost(math['zh-CN'].fixed,32)},
    'math-en':{whole:cost(enWhole,32),tokens:cost(enTokens,32),fixed:cost(math.en.fixed,32)},
    'flow-zh':cost(flow,32),
    'frag-zh':cost(fragments,32),
    'all-zh':cost([...new Set([...allStatic,...fragments])],32)
  },
  fragments,
  templated,
  lines:allStatic.sort()
}

const line=(label,entry)=>label.padEnd(22)+String(entry.clips).padStart(5)+' 段  '+
  String(entry.seconds).padStart(7)+' 秒  '+String(entry.kb).padStart(6)+' KB'

// A baked set is either inlined as base64 into the portable HTML or shipped as
// loose files. The portable build is the one that constrains the plan, so every
// tier is priced against the real dist size.
const BASE=(()=>{
  try{return statSync('dist/index.html').size}catch{return 0}
})()
// Each mp3 carries its own ID3 tag and frame headers; on one-second clips that
// fixed cost dominates, so it is charged per file rather than per second.
const PER_FILE=1200
function bake(texts,kbps){
  const seconds=texts.reduce((sum,t)=>sum+duration(t),0)
  const raw=texts.reduce((sum,t)=>sum+Math.max(Math.round(duration(t)*kbps*125),PER_FILE),0)
  return {clips:texts.length,seconds:+seconds.toFixed(1),raw,base64:Math.round(raw*4/3)}
}
function tier(label,texts,kbps=32){
  const entry=bake(texts,kbps)
  const total=BASE?BASE+entry.base64:0
  console.log('  '+label.padEnd(26)+String(entry.clips).padStart(4)+' 段'+
    String(entry.seconds.toFixed(1)).padStart(8)+' 秒'+
    String(Math.round(entry.raw/1024)).padStart(7)+' KB'+
    String(Math.round(entry.base64/1024)).padStart(7)+' KB'+
    (BASE?((total/1048576).toFixed(2)+' MB').padStart(9):'').padStart(0)+
    (BASE?('+'+((entry.base64/BASE)*100).toFixed(1)+'%').padStart(8):''))
  return entry
}

console.log('=== 台词清点 ===')
console.log('可整句烘焙   :',report.totals.staticLines,'条 /',report.totals.characters,'字')
console.log('拼接片段     :',report.totals.fragments,'条')
console.log('纯动态表达式 :',report.totals.templatedSites,'处')
console.log('\n=== 数学词块 ===')
console.log('中文 整句 0-100 :',report.math['zh-CN'].whole,'个唯一串')
console.log('中文 词块       :',report.math['zh-CN'].tokens,'个')
console.log('英文 整句 0-100 :',report.math.en.whole,'个唯一串')
console.log('英文 词块       :',report.math.en.tokens,'个')
console.log('\n=== 体积（mp3 32kbps 单声道）===')
for(const key of ['math-zh','math-en']){
  const entry=report.size[key]
  console.log('['+key+']')
  console.log(' ',line('整句方案',entry.whole))
  console.log(' ',line('词块方案',entry.tokens))
  console.log(' ',line('固定短语',entry.fixed))
}
console.log('\n=== 累计（中文）===')
console.log(' ',line('数学词块',report.size['math-zh'].tokens))
console.log(' ',line('+ 整句台词',report.size['flow-zh']))
console.log(' ',line('+ 拼接片段',report.size['frag-zh']))
console.log(' ',line('全部合计',report.size['all-zh']))

// Tiers are ordered by how much code each one forces. The first two play
// through the existing single-clip path; anything with word blocks needs a
// queue in the player because one line becomes several files.
const short=allStatic.filter(t=>t.length<=12)
const mid=allStatic.filter(t=>t.length>12&&t.length<=20)
const long=allStatic.filter(t=>t.length>20)
console.log('\n=== 烘焙层级（含每个 mp3 的固定开销）===')
if(!BASE)console.log('  (先运行 npm run build 才能算出单文件体积)')
console.log('  '+('层级').padEnd(26)+'段数    时长      mp3   base64   单文件      增幅')
tier('T0 短句 31 条 @32k',short)
tier('T0 短句 31 条 @24k',short,24)
tier('T1 +数学词块+固定 @32k',[...short,...math['zh-CN'].tokens,...math['zh-CN'].fixed])
tier('T1 +数学词块+固定 @24k',[...short,...math['zh-CN'].tokens,...math['zh-CN'].fixed],24)
tier('T2 +拼接片段 @32k',[...short,...math['zh-CN'].tokens,...math['zh-CN'].fixed,...fragments])
tier('T3 +中句 13-20 字 @32k',[...short,...mid,...math['zh-CN'].tokens,...math['zh-CN'].fixed])
tier('T4 全量 80 条+词块 @32k',[...allStatic,...math['zh-CN'].tokens,...math['zh-CN'].fixed,...fragments])
console.log('\n=== 英文侧（与中文同一脚本，只换文本表）===')
tier('EN 数学词块+固定 @32k',[...math.en.tokens,...math.en.fixed])
tier('EN 词块+固定 @24k',[...math.en.tokens,...math.en.fixed],24)

if(process.argv.includes('--write')){
  mkdirSync(dirname(OUT),{recursive:true})
  writeFileSync(OUT,JSON.stringify(report,null,1))
  console.log('\n清单已写入',OUT)
}