// Device-local controls, separate from the child's exportable progress.
// This is a family setting, not a server-side account or a tamper-proof clock.
const settingsKey='paw.public.family.v1'
const clockKey='paw.public.minutes.v1'
const maxMinutes=120
const minute=60000
const iterations=100000
const validLimit=n=>Number.isInteger(n)&&n>=0&&n<=maxMinutes
const levelKeys=['plus','10','20','50','100']
const rewardOptions=[5,10,15,20]
const maxXp=3000
const maxCoins=9999999
const maxTickets=9999
const validLevel=v=>levelKeys.includes(v)
const validRewards=n=>rewardOptions.includes(n)
const validXp=n=>Number.isInteger(n)&&n>=0&&n<=maxXp
const validCoins=n=>Number.isInteger(n)&&n>=0&&n<=maxCoins
const validTickets=n=>Number.isInteger(n)&&n>=0&&n<=maxTickets
const validPin=s=>typeof s==='string'&&/^[0-9]{4,6}$/.test(s)
const error=msg=>({ok:false,error:msg})
const storageError='请允许浏览器保存本地数据，再重新打开游戏。'
const hex=bytes=>Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('')

// Ordinary HTTP on a home network may expose getRandomValues but not subtle.
// PBKDF2-HMAC-SHA256 fallback for one 32-byte result with a 16-byte salt.
// The fixed block lengths below apply only to this game's short numeric PINs.
async function localDerive(pin,salt){
  const initial=new Uint32Array([
    0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19
  ])
  const k=new Uint32Array([
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ])
  const w=new Uint32Array(64),rotr=(x,n)=>(x>>>n)|(x<<(32-n))
  function compress(seed,out){
    for(let i=16;i<64;i++){
      const x=w[i-15],y=w[i-2]
      w[i]=w[i-16]+w[i-7]+(rotr(x,7)^rotr(x,18)^(x>>>3))+(rotr(y,17)^rotr(y,19)^(y>>>10))
    }
    let a=seed[0],b=seed[1],c=seed[2],d=seed[3],e=seed[4],f=seed[5],g=seed[6],h=seed[7]
    for(let i=0;i<64;i++){
      const p=h+(rotr(e,6)^rotr(e,11)^rotr(e,25))+((e&f)^(~e&g))+k[i]+w[i]
      const q=(rotr(a,2)^rotr(a,13)^rotr(a,22))+((a&b)^(a&c)^(b&c))
      h=g;g=f;f=e;e=(d+p)|0;d=c;c=b;b=a;a=(p+q)|0
    }
    out[0]=a+seed[0];out[1]=b+seed[1];out[2]=c+seed[2];out[3]=d+seed[3]
    out[4]=e+seed[4];out[5]=f+seed[5];out[6]=g+seed[6];out[7]=h+seed[7]
  }
  const put=bytes=>bytes.forEach((v,i)=>{w[i>>>2]^=v<<(24-(i%4)*8)})
  function pad(code){
    const seed=new Uint32Array(8)
    w.fill(code,0,16);put(pin);compress(initial,seed)
    return seed
  }
  const inside=pad(0x36363636),outside=pad(0x5c5c5c5c),result=new Uint32Array(8)
  w.fill(0);put(salt);w[4]=1;w[5]=0x80000000;w[15]=(64+16+4)*8
  for(let i=0;i<iterations;i++){
    compress(inside,w)
    if(!i){w[8]=0x80000000;w[15]=(64+32)*8}
    compress(outside,w)
    for(let j=0;j<8;j++)result[j]^=w[j]
    if(i%8192===8191)await new Promise(resolve=>setTimeout(resolve,0))
  }
  return Array.from(result,n=>n.toString(16).padStart(8,'0')).join('')
}

async function derive(crypto,pin,salt){
  const data=new TextEncoder().encode(pin)
  if(!crypto.subtle)return localDerive(data,salt)
  const key=await crypto.subtle.importKey('raw',data,'PBKDF2',false,['deriveBits'])
  return hex(new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations},key,256)))
}

const optionalChecks={level:validLevel,rewards:validRewards,exp:validXp,coins:validCoins,tickets:validTickets}

function settings(raw){
  if(raw===null)return {limit:maxMinutes}
  const data=JSON.parse(raw)
  if(!/^[0-9a-f]{32}$/.test(data.salt)||!/^[0-9a-f]{64}$/.test(data.digest))
    throw Error('无效的家长设置')
  if(Object.hasOwn(data,'limit')&&!validLimit(data.limit))throw Error('无效的家长设置')
  for(const [name,valid] of Object.entries(optionalChecks)){
    if(Object.hasOwn(data,name)&&!valid(data[name]))throw Error('无效的家长设置')
  }
  return {...data,limit:data.limit??maxMinutes}
}

function usage(ranges){
  return ranges.reduce((sum,[a,b])=>sum+b-a,0)
}

// Union the foreground intervals from all tabs. Overlapping play counts once.
// The small list of sessions is replaced each local calendar day.
function union(ranges){
  const result=[]
  for(const [a,b] of ranges.sort((x,y)=>x[0]-y[0])){
    const last=result[result.length-1]
    if(last&&a<=last[1])last[1]=Math.max(last[1],b)
    else result.push([a,b])
  }
  return result
}

function record(ranges,start,end,left){
  const additions=[]
  for(const [a,b] of ranges){
    if(start>=end||left<=0)break
    if(a>start){
      const until=Math.min(a,end,start+left)
      additions.push([start,until])
      left-=until-start
    }
    start=Math.max(start,b)
  }
  if(start<end&&left>0)additions.push([start,Math.min(end,start+left)])
  return additions.length?union([...ranges,...additions]):ranges
}

export function createPlayLimit({
  onChange=()=>{}, storage, now=()=>Date.now(), doc=globalThis.document, win=globalThis.window,
  crypto=globalThis.crypto, autoTick=true
}={}){
  const store=()=>storage===undefined?globalThis.localStorage:storage
  let started=false,away=false,disposed=false,notifying=false,timer,cursor=null,day='',ranges=[]
  const shown=()=>!away&&!doc?.hidden&&doc?.visibilityState!=='hidden'
  function snapshot(){
    const time=now(),d=new Date(time),today=[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')
    const midnight=d.setHours(0,0,0,0)
    if(day!==today){day=today;ranges=[]}
    try{
      const db=store(),config=settings(db.getItem(settingsKey))
      const raw=db.getItem(clockKey),shared=raw===null?null:JSON.parse(raw)
      if(raw!==null&&(typeof shared?.day!=='string'||!Array.isArray(shared.ranges)))throw Error()
      if(shared?.day===day){
        for(const pair of shared.ranges){
          if(!Array.isArray(pair)||pair.length!==2||!pair.every(Number.isSafeInteger)||pair[0]>=pair[1])throw Error()
        }
        ranges=union([...ranges,...shared.ranges])
      }
      const limit=config.limit
      if(cursor!==null)ranges=record(ranges,Math.max(midnight,cursor),time,limit*minute-usage(ranges))
      const usedMs=usage(ranges),remainingMs=Math.max(0,limit*minute-usedMs)
      const serialized=JSON.stringify({day,ranges})
      if(serialized!==raw)db.setItem(clockKey,serialized)
      cursor=started&&shown()&&remainingMs>0?time:null
      const {level,rewards,exp,coins,tickets}=config
      return {day,limit,usedMs,remainingMs,locked:!remainingMs,hasPin:!!config.digest,storageOk:true,
        level:level??null,rewards:rewards??null,exp:exp??null,coins:coins??null,tickets:tickets??null}
    }catch{
      cursor=null
      return {day,limit:0,usedMs:0,remainingMs:0,locked:true,hasPin:true,storageOk:false,
        level:null,rewards:null,exp:null,coins:null,tickets:null}
    }
  }

  function update(){
    const state=snapshot()
    clearTimeout(timer)
    if(!disposed&&autoTick&&shown()){
      timer=setTimeout(update,Math.min(1000,state.remainingMs||1000))
      timer.unref?.()
    }
    if(!disposed&&!notifying){
      notifying=true
      try{onChange(state)}finally{notifying=false}
    }
    return state
  }

  function onVisibility(){update()}
  function onHide(){away=true;update()}
  function onShow(){away=false;update()}
  // Don't echo every other tab's clock writes. The next tick reads them.
  function onStorage(e){if(!e.key||e.key===settingsKey)update()}
  const events=[[doc,'visibilitychange',onVisibility],[win,'pagehide',onHide],
    [win,'pageshow',onShow],[win,'storage',onStorage]]
  for(const [target,name,fn] of events)target?.addEventListener(name,fn)

  async function authorize(pin,change){
    if(!validPin(pin))return error('请输入 4 到 6 位数字密码。')
    if(change&&!validLimit(change.limit))return error('每天可以设置 0 到 120 分钟。')
    if(change?.newPin&&!validPin(change.newPin))return error('新密码需要 4 到 6 位数字。')
    if(change){
      for(const [name,valid] of Object.entries(optionalChecks)){
        if(Object.hasOwn(change,name)&&!valid(change[name]))return error('家长设置的内容不正确。')
      }
    }
    try{
      const db=store(),raw=db.getItem(settingsKey),config=settings(raw)
      if(config.digest){
        const salt=new Uint8Array(config.salt.match(/../g).map(n=>parseInt(n,16)))
        if(await derive(crypto,pin,salt)!==config.digest)return error('密码不正确，请再试一次。')
      }else if(!change)return error('请先设置家长密码。')
      if(change&&(!config.digest||change.newPin)){
        const salt=crypto.getRandomValues(new Uint8Array(16))
        config.salt=hex(salt)
        config.digest=await derive(crypto,change.newPin||pin,salt)
      }
      if(disposed||db.getItem(settingsKey)!==raw)return error('设置已经更新，请重新输入。')
      if(change){
        if(!snapshot().storageOk)return error(storageError)
        const next={...config,limit:change.limit}
        for(const name of Object.keys(optionalChecks)){
          if(Object.hasOwn(change,name))next[name]=change[name]
        }
        db.setItem(settingsKey,JSON.stringify(next))
        update()
      }
      return {ok:true}
    }catch{return error(storageError)}
  }

  return {
    start(){if(!disposed)started=true;return update()},
    pause(){started=false;return update()},
    snapshot,
    verify:pin=>authorize(pin),
    configure:(options={})=>{
      const change={limit:options.limit,newPin:options.newPin}
      for(const name of Object.keys(optionalChecks)){
        if(options[name]!==undefined)change[name]=options[name]
      }
      return authorize(options.pin,change)
    },
    dispose(){
      if(disposed)return
      disposed=true;started=false;clearTimeout(timer)
      for(const [target,name,fn] of events)target?.removeEventListener(name,fn)
      snapshot()
    }
  }
}

