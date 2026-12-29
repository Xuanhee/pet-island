// All mini-games share the same five rewards per local day. Other sources
// (login, practice) keep separate allowances in the same daily record.
export const dailyCoins=40, gamePrize=10
export function dateString(date){
  return [date.getFullYear(),date.getMonth()+1,date.getDate()].join('-')
}
export function today(){return dateString(new Date(Date.now()))}
export function newDay(date=today()){
  return {date,count:0,login:0,math:0,games:0,freeHint:true}
}
export function awardMiniGame(s,date=today()){
  if(s.daily?.date!==date)s.daily=newDay(date)
  if(s.daily.games+gamePrize>dailyCoins)return 0
  s.daily.games+=gamePrize
  s.coins+=gamePrize
  return gamePrize
}
