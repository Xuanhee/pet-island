import {key,validate} from './game.js'
import {redeemStars,rollbackRedeem,localDateKey} from './starBank.js'

// Cover the current and next task pools, achievements and ledger, including
// UTF-8 text. Apply the same bound before reading a file and before offering it.
export const progressBytes=2*1024*1024

function checkedFile(text){
  const file=new Blob([text],{type:'application/json'})
  if(file.size>progressBytes)throw new RangeError('进度文件过大')
  return file
}

export function saveFile(state){
  return checkedFile(JSON.stringify(state))
}

export async function readProgressFile(file){
  if(file.size>progressBytes)throw new RangeError('进度文件过大')
  const next=validate(JSON.parse(await file.text()))
  // Validation can migrate a pre-bank save and add new records.
  saveFile(next)
  return next
}

// Importing includes parent-configured tasks and spendable time credits.
// Never apply a preview after the user has left it, or when storage fails.
export async function replaceProgress({next,currentProfile,control,authorize,active,storage}){
  const failure={ok:false,error:'进度未替换，请检查浏览器存储空间'}
  try{
    const before=control.snapshot()
    if(!before.storageOk||before.locked)return failure
    if(before.hasPin&&!(await authorize())?.ok)return {ok:false}
    const after=control.snapshot()
    if(!after.storageOk||after.locked||before.hasPin!==after.hasPin||!active())return {ok:false}
    next.profile??=currentProfile
    const text=JSON.stringify(next)
    checkedFile(text)
    const store=storage??globalThis.localStorage
    store.setItem(key,text)
    return {ok:true}
  }catch{return failure}
}

// The clock and progress have separate keys. Persist the debit first, then
// restore both the in-memory ledger and its saved copy if the clock refuses it.
export function starPayment(bank,save){
  function persist(){
    try{return !!save()}catch{return false}
  }
  return {
    charge(minutes){
      const result=redeemStars(bank,minutes,{date:localDateKey()})
      if(!result.ok||persist())return result
      rollbackRedeem(bank,result.entry)
      return {ok:false,error:'进度保存失败，未扣星光，请检查浏览器存储空间。'}
    },
    refund(result){
      const rollback=rollbackRedeem(bank,result.entry)
      return rollback.ok&&persist()
    }
  }
}
