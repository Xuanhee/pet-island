// The shore fishery has its own oxygen and word progress. Its sales never
// enter the three daily coin counters, or the rod and clam loot tables.
export const airTime=300000, netLimit=5, wordsPerTank=3, wordCount=150
export const diverSite=[18.55,7.55], outfittingSite=[16.85,7.64], waterEntry=[17.15,9.93]
export const rarity=['常见','少见','稀有','珍稀']
const entries=[
  // species, label, tier, coins, recipe name, side, cooking seconds, fullness, body colours
  ['clownfish','小丑鱼',0,5,'珊瑚饭团','corn',15,35,'#ff862e','#fff7e1'],
  ['blueTang','蓝吊鱼',0,6,'蓝湾鱼粥','carrot',18,38,'#328bf6','#fff055'],
  ['puffer','小黄鱼',0,7,'金黄鱼饼','corn',20,40,'#ffc943','#ff853d'],
  ['butterflyfish','蝴蝶鱼',1,10,'蝴蝶面','carrot',24,45,'#ffe450','#324983'],
  ['squid','小鱿鱼',1,12,'鱿鱼圈','corn',26,48,'#ffa1a4','#c04687'],
  ['seahorse','海马',1,14,'海星果冻','berry',27,50,'#ffbd40','#ea7343'],
  ['lobster','大龙虾',2,22,'龙虾浓汤','corn',35,60,'#fc603c','#a8304a'],
  ['dungeness','珍宝蟹',2,25,'珍宝蟹包','carrot',38,65,'#ed8837','#ad4558'],
  ['manta','小蝠鲼',3,38,'星空慕斯','berry',45,75,'#5476bc','#294676'],
  ['kingCrab','帝王蟹',3,45,'帝王蟹煲','corn',52,85,'#e8463f','#922645']
]
export const seaLife=Object.fromEntries(entries.map(([id,name,tier,price,dishName,side,seconds,fullness,base,accent])=>
  [id,{id,name,tier,price,dish:id+'Meal',dishName,side,seconds,fullness,base,accent}]))
export const species=Object.keys(seaLife)
export const seaMenu=Object.values(seaLife)
export const seaDish=Object.fromEntries(seaMenu.map(item=>[item.dish,item]))
export const inRange=[5.6,5.1,4.6,4.2], effort=[4,6,8,10]
export const fightMs=[7500,7800,8200,8500]
export function freshDive(){return {gear:false,tanks:0,word:0,hits:0}}
export function validDive(d){
  return d&&!Array.isArray(d)&&typeof d.gear==='boolean'&&
    Number.isInteger(d.tanks)&&d.tanks>=0&&d.tanks<=9999999&&
    Number.isInteger(d.word)&&d.word>=0&&d.word<wordCount&&
    Number.isInteger(d.hits)&&d.hits>=0&&d.hits<wordsPerTank&&d.word%wordsPerTank===d.hits&&
    (d.gear||!(d.word||d.tanks||d.hits))
}
export function issueGear(s){
  const d=s.diving
  if(d.gear)return false
  d.gear=true;d.tanks=1
  return true
}
export function awardWord(s,index){
  const d=s.diving
  if(!d.gear||index!==d.word||d.tanks>=9999999)return false
  d.word=(d.word+1)%wordCount
  d.hits=(d.hits+1)%wordsPerTank
  if(!d.hits)d.tanks++
  return true
}
export function sellCatch(s,id){
  if(!Object.hasOwn(seaLife,id)||!(s.bag[id]>0))return 0
  const price=seaLife[id].price
  if(s.coins+price>9999999)return 0
  s.bag[id]--;s.coins+=price
  return price
}
export function beginDive(s,at){
  if(!s.diving.gear||s.diving.tanks<1||!Number.isFinite(at))return null
  s.diving.tanks--
  return {end:at+airTime,haul:[],net:null}
}
export function diveEnd(d,now){
  return d.haul.length>=netLimit?'full':now>=d.end?'empty':''
}
export function fireNet(d,target,distance,now){
  if(d.net||diveEnd(d,now)||!Object.hasOwn(seaLife,target)||!Number.isFinite(distance)||distance<0)return false
  const tier=seaLife[target].tier
  if(distance>inRange[tier])return false
  d.net={id:target,needed:effort[tier],hits:0,start:now+520,end:now+520+fightMs[tier]}
  return true
}
export function pullNet(s,d,now,tap){
  if(diveEnd(d,now)||!d.net||now<d.net.start)return ''
  const n=d.net
  if(now>=n.end){d.net=null;return 'miss'}
  if(tap&&++n.hits===n.needed){
    d.haul.push(n.id)
    s.bag[n.id]=(s.bag[n.id]||0)+1
    d.net=null
    return 'caught'
  }
  return 'tug'
}
