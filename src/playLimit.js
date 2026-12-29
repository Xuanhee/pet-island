// Device-local controls, separate from the child's exportable progress.
// This is a family setting, not a server-side account or a tamper-proof clock.
const settingsKey='paw.public.family.v1'
const clockKey='paw.public.minutes.v1'
const maxMinutes=120
const maxCutoff=1439
const minute=60000
const iterations=100000
const maxBonusMinutes=15
const maxBonusMs=maxBonusMinutes*minute
export const BONUS_OPTIONS=Object.freeze([5,10,15])
export const LOCK_REASONS=Object.freeze({
  storage:'storage',
  parentPaused:'parent_paused',
  cutoff:'cutoff',
  exhausted:'exhausted'
})
export const REDEEM_REASONS=Object.freeze({
  storage:'storage',
  parentPaused:'parent_paused',
  cutoff:'cutoff',
  bonusDisabled:'bonus_disabled',
  insufficientTime:'insufficient_time',
  alreadyRedeemed:'already_redeemed'
})
const validLimit=n=>Number.isInteger(n)&&n>=0&&n<=maxMinutes
// Minutes from local midnight; null means "no cutoff". Missing legacy values mean null.
const validCutoff=n=>n===null||(Number.isInteger(n)&&n>=0&&n<=maxCutoff)
const validBonus=n=>BONUS_OPTIONS.includes(n)
// The parent panel can also tune the island's own numbers (level, reward, xp,
// coins, tickets), so those fields are validated here next to the limit: one
// settings blob, one place that decides what a sane value is.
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
const redeemError={
  [REDEEM_REASONS.storage]:storageError,
  [REDEEM_REASONS.parentPaused]:'家长已暂停游戏，今天不能兑换星光加时。',
  [REDEEM_REASONS.cutoff]:'已经过了今天的游玩截止时间，不能再兑换星光加时了。',
  [REDEEM_REASONS.bonusDisabled]:'家长尚未开启星光加时。完成任务仍可积攒星光。',
  [REDEEM_REASONS.insufficientTime]:'今天剩余的时间不够完整加时，请保留星光。',
  [REDEEM_REASONS.alreadyRedeemed]:'今天已经兑换过星光加时了，明天再来吧。'
}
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
  // Legacy settings predate the cutoff field: missing means unrestricted (null).
  if(data.cutoff!==undefined&&!validCutoff(data.cutoff))throw Error('无效的家长设置')
  return {...data,limit:data.limit??maxMinutes}
}

function usage(ranges){
  return ranges.reduce((sum,[a,b])=>sum+b-a,0)
}

// Old clock data is `{day, ranges}`. Bonus/temp fields are optional so it still
// loads; when present they must be sane or the clock is treated as corrupt.
function clockData(raw){
  if(raw===null)return null
  const shared=JSON.parse(raw)
  if(typeof shared?.day!=='string'||!Array.isArray(shared.ranges))throw Error()
  for(const pair of shared.ranges){
    if(!Array.isArray(pair)||pair.length!==2||!pair.every(Number.isSafeInteger)||pair[0]>=pair[1])throw Error()
  }
  if(shared.bonusMs!==undefined&&(
    !Number.isSafeInteger(shared.bonusMs)||shared.bonusMs<0||shared.bonusMs>maxBonusMs
  ))throw Error()
  if(shared.redeemedToday!==undefined&&typeof shared.redeemedToday!=='boolean')throw Error()
  // Only the parent time panel writes these two fields. Legacy records omit both.
  const temp=shared.temporaryMs===undefined?0:shared.temporaryMs
  const extension=shared.cutoffExtensionMs===undefined?0:shared.cutoffExtensionMs
  if(!Number.isSafeInteger(temp)||temp<0||temp%(5*minute)||temp>Number.MAX_SAFE_INTEGER-(maxMinutes+maxBonusMinutes)*minute||
    !Number.isSafeInteger(extension)||extension<0||extension%(5*minute)||extension>temp)throw Error()
  return shared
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
  // A hold is an independent pause reason (e.g. the task lock page). Holds never
  // touch `started`, so opening pause/start and task holds cannot cancel each other.
  const holds=new Set()
  let bonusMs=0,redeemedToday=false,temporaryMs=0,cutoffExtensionMs=0
  const shown=()=>!away&&!doc?.hidden&&doc?.visibilityState!=='hidden'
  function snapshot(){
    const time=now(),d=new Date(time),today=[d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')
    const midnight=d.setHours(0,0,0,0)
    const endOfTodayAt=new Date(midnight).setHours(24,0,0,0)
    if(day!==today){day=today;ranges=[];bonusMs=0;redeemedToday=false;temporaryMs=0;cutoffExtensionMs=0}
    const paused=holds.size>0
    try{
      const db=store(),config=settings(db.getItem(settingsKey))
      const raw=db.getItem(clockKey),shared=clockData(raw)
      if(shared?.day===day){
        ranges=union([...ranges,...shared.ranges])
        const sharedBonus=shared.bonusMs??0
        bonusMs=Math.max(bonusMs,sharedBonus)
        if(shared.redeemedToday===true||sharedBonus>0)redeemedToday=true
      }
      // Temporary time is replaceable. Never restore it from stale tab memory.
      temporaryMs=shared?.day===day?(shared.temporaryMs??0):0
      cutoffExtensionMs=shared?.day===day?(shared.cutoffExtensionMs??0):0
      const limit=config.limit
      const cutoff=config.cutoff===undefined?null:config.cutoff
      // Only opt-in grants *new* exchanges. An already approved bonus lives
      // in today's clock, independent of later changes to this preference.
      const allowStarBonus=config.allowStarBonus===true
      const effectiveLimitMs=limit*minute+bonusMs+temporaryMs
      // Time stops accruing at the cutoff even if no tick happened exactly then.
      // Calendar boundaries are in local time, even on days when the clock changes.
      // A parent-checked extension only applies to today and is capped at midnight.
      const effectiveCutoff=cutoff===null?null:Math.min(1440,cutoff+cutoffExtensionMs/minute)
      const cutoffAt=cutoff===null?Infinity:d.setHours(0,effectiveCutoff,0,0)
      const endOfDay=cutoff===null?endOfTodayAt:cutoffAt
      const cutoffReached=time>=cutoffAt
      if(cursor!==null)
        ranges=record(ranges,Math.max(midnight,cursor),Math.min(time,cutoffAt),effectiveLimitMs-usage(ranges))
      const usedMs=usage(ranges),budgetRemainingMs=Math.max(0,effectiveLimitMs-usedMs)
      const serialized=JSON.stringify({day,ranges,bonusMs,redeemedToday,temporaryMs,cutoffExtensionMs})
      if(serialized!==raw)db.setItem(clockKey,serialized)
      // Precedence: parent pause (limit 0) beats cutoff, cutoff beats time-exhausted.
      let lockedReason=null
      if(limit===0)lockedReason=LOCK_REASONS.parentPaused
      else if(cutoffReached)lockedReason=LOCK_REASONS.cutoff
      else if(budgetRemainingMs<=0)lockedReason=LOCK_REASONS.exhausted
      const locked=!!lockedReason
      // remainingMs is what can actually be played right now (0 while locked);
      // budgetRemainingMs is the unused base+bonus budget even if a lock hides it.
      const remainingMs=locked?0:Math.min(budgetRemainingMs,cutoffAt-time)
      let redeemReason=null
      if(limit===0)redeemReason=REDEEM_REASONS.parentPaused
      else if(cutoffReached)redeemReason=REDEEM_REASONS.cutoff
      else if(redeemedToday||bonusMs>0)redeemReason=REDEEM_REASONS.alreadyRedeemed
      else if(!allowStarBonus)redeemReason=REDEEM_REASONS.bonusDisabled
      // An exchange must add the *full* chosen duration. Once the normal
      // allowance runs out, the entire window up to cutoff/midnight is free.
      // If a parent lowered the limit below usage, don't spend stars on debt.
      const extraMs=endOfDay-time-budgetRemainingMs
      const redeemOptions=redeemReason||usedMs>effectiveLimitMs?[]:
        BONUS_OPTIONS.filter(minutes=>minutes*minute<=extraMs)
      if(!redeemReason&&!redeemOptions.length)redeemReason=REDEEM_REASONS.insufficientTime
      cursor=started&&shown()&&!paused&&!locked&&remainingMs>0?time:null
      const {level,rewards,exp,coins,tickets}=config
      return {
        day,limit,cutoff,effectiveCutoff,usedMs,bonusMs,temporaryMs,temporaryMinutes:Math.round(temporaryMs/minute),
        cutoffExtensionMs,effectiveLimitMs,budgetRemainingMs,remainingMs,
        locked,lockedReason,
        paused,holds:[...holds],
        allowStarBonus,redeemedToday,canRedeem:!redeemReason,redeemReason,redeemOptions,
        cutoffRemainingMs:cutoff===null?null:Math.max(0,cutoffAt-time),
        hasPin:!!config.digest,storageOk:true,
        // The parent panel's tuning values ride along with the snapshot so the
        // panel can show them without a second read of storage.
        level:level??null,rewards:rewards??null,exp:exp??null,coins:coins??null,tickets:tickets??null
      }
    }catch{
      cursor=null
      return {
        day,limit:0,cutoff:null,effectiveCutoff:null,usedMs:0,bonusMs:0,temporaryMs:0,temporaryMinutes:0,
        cutoffExtensionMs:0,effectiveLimitMs:0,budgetRemainingMs:0,remainingMs:0,
        locked:true,lockedReason:LOCK_REASONS.storage,
        paused,holds:[...holds],
        allowStarBonus:false,redeemedToday:false,canRedeem:false,redeemReason:REDEEM_REASONS.storage,redeemOptions:[],
        cutoffRemainingMs:null,hasPin:true,storageOk:false,
        level:null,rewards:null,exp:null,coins:null,tickets:null
      }
    }
  }

  function update(){
    const state=snapshot()
    clearTimeout(timer)
    if(!disposed&&autoTick&&shown()){
      const untilCutoff=state.cutoffRemainingMs
      timer=setTimeout(update,Math.min(
        1000,
        state.remainingMs>0?state.remainingMs:1000,
        untilCutoff>0?untilCutoff:1000
      ))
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
    if(change&&change.cutoff!==undefined&&!validCutoff(change.cutoff))
      return error('请设置 00:00 到 23:59 之间的截止时间，或选择不限制。')
    if(change?.allowStarBonus!==undefined&&typeof change.allowStarBonus!=='boolean')
      return error('请选择是否允许用星光加时。')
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
        // undefined keeps the stored cutoff (or the legacy "missing = unrestricted").
        if(change.cutoff!==undefined)next.cutoff=change.cutoff
        if(change.allowStarBonus!==undefined)next.allowStarBonus=change.allowStarBonus
        // The parent panel's tuning fields are optional too: a panel that only
        // changes the time limit must not wipe the level or reward settings.
        for(const name of Object.keys(optionalChecks)){
          if(Object.hasOwn(change,name))next[name]=change[name]
        }
        db.setItem(settingsKey,JSON.stringify(next))
        update()
      }
      return {ok:true}
    }catch{return error(storageError)}
  }

  // Independent pause reasons (task lock, etc.). Never changes `started` or
  // visibility handling, so releasing a hold resumes only if play was otherwise
  // allowed to count. hold()/release() record elapsed time immediately.
  function hold(reason='task'){
    const name=typeof reason==='string'&&reason.trim()?reason:'task'
    if(!disposed)holds.add(name)
    return update()
  }
  function release(reason='task'){
    const name=typeof reason==='string'&&reason.trim()?reason:'task'
    if(!disposed)holds.delete(name)
    return update()
  }
  function clearHolds(){
    holds.clear()
    return update()
  }

  // Read-only view of today's bonus/redeem state for the bank and rest page.
  function redeemStatus(){
    const state=snapshot()
    return {
      day:state.day,limit:state.limit,cutoff:state.cutoff,effectiveCutoff:state.effectiveCutoff,allowStarBonus:state.allowStarBonus,
      bonusMs:state.bonusMs,bonusMinutes:Math.round(state.bonusMs/minute),
      redeemedToday:state.redeemedToday,canRedeem:state.canRedeem,reason:state.redeemReason,
      options:[...BONUS_OPTIONS],redeemOptions:state.redeemOptions,
      remainingMs:state.remainingMs,lockedReason:state.lockedReason,storageOk:state.storageOk
    }
  }

  function checkBonus(state,minutes){
    const code=state.redeemReason||
      (!state.redeemOptions.includes(minutes)&&REDEEM_REASONS.insufficientTime)
    return code?{ok:false,code,error:redeemError[code],state}:null
  }

  // Add today's once-per-day star bonus. This never deducts stars and never
  // changes the parent's limit; the caller coordinates the star charge. All
  // validation happens before the single clock write, so a failure leaves no
  // bonus and no redemption recorded. Not undoable once it succeeds.
  function addBonus(minutes,expectedDay){
    if(disposed)return {ok:false,code:'disposed',error:'计时模块已关闭，请刷新页面后重试。'}
    if(!validBonus(minutes))return {ok:false,code:'invalid_minutes',error:'星光加时只能选择 5、10、15 分钟。'}
    const state=snapshot()
    if(expectedDay&&state.day!==expectedDay)
      return {ok:false,code:'day_changed',error:'已经是新的一天，请重新选择加时时长。',state}
    const blocked=checkBonus(state,minutes)
    if(blocked)return blocked
    const nextBonus=minutes*minute
    const previousBonus=bonusMs,previousRedeemed=redeemedToday
    try{
      store().setItem(clockKey,JSON.stringify({day,ranges,bonusMs:nextBonus,redeemedToday:true,temporaryMs,cutoffExtensionMs}))
    }catch{
      bonusMs=previousBonus;redeemedToday=previousRedeemed
      return {ok:false,code:REDEEM_REASONS.storage,error:storageError,state:snapshot()}
    }
    bonusMs=nextBonus;redeemedToday=true
    const next=update()
    return {ok:true,minutes,addedMs:nextBonus,bonusMs:next.bonusMs,state:next}
  }

  // A verified panel may be stale if another tab changes the PIN or family
  // policy. Recheck the PIN and date before making one synchronous clock write.
  async function changeTemporaryTime(clear,minutes,{pin,extendCutoff=false,expectedDay}={}){
    if(disposed)return {ok:false,code:'disposed',error:'计时模块已关闭，请刷新页面后重试。'}
    if(!clear&&!validBonus(minutes))return {ok:false,code:'invalid_minutes',error:'临时加时只能选择 5、10、15 分钟。'}
    if(typeof extendCutoff!=='boolean')return error('请重新选择是否顺延截止时间。')
    const before=snapshot()
    if(!before.storageOk)return {ok:false,code:'storage',error:storageError,state:before}
    const auth=await authorize(pin)
    if(!auth.ok)return {...auth,code:'unauthorized'}
    const state=snapshot()
    if(!state.storageOk)return {ok:false,code:'storage',error:storageError,state}
    if(state.day!==before.day||(expectedDay!==undefined&&expectedDay!==state.day))
      return {ok:false,code:'day_changed',error:'已经是新的一天，请重新进入家长后台。',state}
    if(clear){
      if(!state.temporaryMs)return {ok:false,code:'nothing_to_clear',error:'今天还没有临时增加的时长。',state}
    }else{
      if(state.limit===0)return {ok:false,code:LOCK_REASONS.parentPaused,error:'当前已暂停游戏，请先调整每日上限，再临时增加时长。',state}
      if(state.lockedReason===LOCK_REASONS.cutoff&&!extendCutoff)
        return {ok:false,code:LOCK_REASONS.cutoff,error:'今天已到截止时间。如需继续，请勾选一并延长今日游玩截止时间。',state}
    }
    const extendedCutoff=extendCutoff&&state.cutoff!==null&&state.effectiveCutoff<1440
    const addedMs=minutes*minute
    const nextTemp=clear?0:state.temporaryMs+addedMs
    const nextExtension=clear?0:state.cutoffExtensionMs+(extendedCutoff?addedMs:0)
    if(nextTemp>Number.MAX_SAFE_INTEGER-(maxMinutes+maxBonusMinutes)*minute)return error('今天的临时加时已达上限。')
    try{
      store().setItem(clockKey,JSON.stringify({
        day:state.day,ranges,bonusMs,redeemedToday,temporaryMs:nextTemp,cutoffExtensionMs:nextExtension
      }))
    }catch{
      return {ok:false,code:'storage',error:storageError,state:snapshot()}
    }
    const next=update()
    if(clear)return {ok:true,clearedMs:state.temporaryMs,clearedExtensionMs:state.cutoffExtensionMs,state:next}
    return {ok:true,minutes,addedMs,temporaryMs:next.temporaryMs,cutoffExtensionMs:next.cutoffExtensionMs,extendedCutoff,state:next}
  }

  // Optional transaction helper for the star-bank charge (kept in the upper
  // layer): validate -> charge(minutes) -> addBonus; if the clock write then
  // fails, refund(chargeResult, minutes) is awaited so stars are not lost.
  // `charge`/`refund` may be sync or async and follow the `{ok,error}` shape.
  async function redeemBonus(minutes,{charge,refund}={}){
    if(disposed)return {ok:false,code:'disposed',error:'计时模块已关闭，请刷新页面后重试。'}
    if(!validBonus(minutes))return {ok:false,code:'invalid_minutes',error:'星光加时只能选择 5、10、15 分钟。'}
    const before=snapshot()
    const blocked=checkBonus(before,minutes)
    if(blocked)return blocked
    let chargeResult
    if(typeof charge==='function'){
      try{chargeResult=await charge(minutes)}
      catch(err){
        return {ok:false,code:'charge_failed',error:(err&&err.message)||'扣星失败，未兑换加时。',state:snapshot()}
      }
      if(chargeResult===false||chargeResult?.ok===false)
        return {ok:false,code:'charge_failed',error:chargeResult?.error||'扣星失败，未兑换加时。',chargeResult,state:snapshot()}
    }
    const added=addBonus(minutes,before.day)
    if(!added.ok){
      if(typeof charge==='function'&&typeof refund==='function'){
        try{
          // The charge result is passed through first so rollbackRedeem(sb, result.entry) can undo it.
          const refundResult=await refund(chargeResult,minutes)
          const refunded=refundResult!==false&&refundResult?.ok!==false
          return {...added,chargeResult,charged:true,refunded,refundResult}
        }catch(err){
          return {...added,chargeResult,charged:true,refunded:false,refundError:(err&&err.message)||String(err)}
        }
      }
      return {...added,chargeResult,charged:typeof charge==='function',refunded:false}
    }
    return {...added,chargeResult,charged:typeof charge==='function'}
  }

  return {
    start(){if(!disposed)started=true;return update()},
    pause(){started=false;return update()},
    snapshot,
    redeemStatus,
    addBonus,
    redeemBonus,
    addTemporaryTime:(minutes,options)=>changeTemporaryTime(false,minutes,options),
    clearTemporaryTime:options=>changeTemporaryTime(true,0,options),
    hold,
    release,
    clearHolds,
    verify:pin=>authorize(pin),
    configure:(options={})=>{
      const change={limit:options.limit,newPin:options.newPin,cutoff:options.cutoff,allowStarBonus:options.allowStarBonus}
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
