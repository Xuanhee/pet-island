import {places,pathTo,walkable} from './journey.js'

// Rest beside each arrival point so the girl and her pet can still land there.
function near(area,dx,dz){
  const [x,z]=places[area].land
  return [x+dx,z+dz]
}

// The bends follow the open paths around the fountain, the east farm fence,
// the beach palms, the paper workshop and the mailbox. Reverse them for a counterclockwise walk.
const circuit=[
  {stops:[[-10.5,-17.2]],via:[]},
  {stops:[[-12.5,-13.35],[-9.2,-16.15]],
    via:[[-6.5,-14.4],[-4.7,-12.8],[-3.7,-10.4]]},
  {stops:[near('fountain',-1.5,.4),near('fountain',2.95,.5)],
    via:[[1.87,-9.84],[2.52,-12.74],[3.85,-14.02]]},
  {stops:[near('pool',-3,.8),near('pool',2,.8)],
    via:[[15,-15.5],[18.35,-15.68],[20.08,-12.3],[19.69,-5.42],[18.4,-3.04]]},
  {stops:[near('garden',-3,.85),near('garden',2,.5)],
    via:[[10.94,1.52],[8.91,2.44],[8.91,4.53]]},
  {stops:[near('beach',-1.25,1.55),near('beach',-.6,2.4)],
    via:[[7.74,5.1],[3,5.4]]},
  {stops:[near('plaza',-1.35,-.95),near('plaza',2.7,-.5)],
    via:[[-3.7,.07],[-4.6,.12],[-6.2,.65],[-8.54,.48]]},
  {stops:[near('harbor',-.4,-4.1),near('harbor',1.3,-4)],
    via:[[-10.67,-5.85],[-11.04,-11.48],[-10.38,-14.8]]}
]

export function createRoamer(random=Math.random,loop=circuit){
  const [x,z]=loop[0].stops[0]
  const npc={x,z,yaw:0,walking:false,update}
  let stop=0,direction=1,rest=20,speed=0,route=[]

  function depart(){
    if(stop===0)direction=random()<.5?1:-1
    const next=(stop+direction+loop.length)%loop.length
    const bends=direction===1?loop[stop].via:[...loop[next].via].reverse()
    const options=loop[next].stops
    const destination=options.length===1||random()<.5?options[0]:options[1]
    const steps=[]
    let from=[npc.x,npc.z]
    for(const target of [...bends,destination]){
      if(!walkable(...target))return false
      const path=pathTo(...from,...target)
      if(!path.length)return false
      steps.push(...path)
      from=target
    }
    route=steps
    stop=next
    speed=1.75+random()*.6
    npc.walking=true
    return true
  }

  // Carry leftover frame time across corners and rests. Pausing the caller's
  // updates freezes the walk, including the first twenty seconds by the door.
  function update(dt){
    if(!Number.isFinite(dt)||dt<=0)return
    while(dt>0){
      if(!npc.walking){
        if(dt<=rest+1e-9){rest=Math.max(0,rest-dt);return}
        dt-=rest
        if(!depart()){rest=5;return}
      }
      const [tx,tz]=route[0],dx=tx-npc.x,dz=tz-npc.z
      const distance=Math.hypot(dx,dz)
      npc.yaw=Math.atan2(dx,dz)
      if(speed*dt<distance){
        const step=speed*dt/distance
        npc.x+=dx*step
        npc.z+=dz*step
        return
      }
      dt-=distance/speed
      npc.x=tx
      npc.z=tz
      route.shift()
      if(!route.length){
        npc.walking=false
        npc.yaw=0
        rest=(stop===0?12:5)+random()*5
      }
    }
  }
  return npc
}

// The clown paces a small loop around his fountain stall, well clear of the
// basin, the trees and the prayer landing spot.
export const clownCircuit=[
  {stops:[[-3.45,-12]],via:[]},
  {stops:[[-2.8,-13.6]],via:[]},
  {stops:[[.3,-14.9]],via:[[-1.9,-14.6]]},
  {stops:[[2,-13]],via:[]},
  {stops:[[1.7,-10.4]],via:[[2.1,-11.3]]}
]
export function createClownRoamer(random=Math.random){
  return createRoamer(random,clownCircuit)
}
