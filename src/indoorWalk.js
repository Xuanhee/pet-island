// Clear floor strips, inset by the width of a walker. Each overlap is a
// doorway between two strips. Coordinates are [left, right, back, front].
const plans={
  home:[
    [-3.26,2.74,-.23,4.24],                     // central rug
    [-2.94,-1.79,-2.59,1.2],                  // bedside slippers and cabinet
    [-3.8,-1.8,3.24,4.24],
    [1.78,5.06,-.24,1.47],[3.68,5.06,-2.52,1.39], // in front of the stove
    [3.68,5.61,-2.52,-.88],
    [2.55,3.04,3.46,4.24]
  ],
  store:[
    [-3.32,3.32,1.02,4.36],
    ...[-1,1].flatMap(s=>[
      [3.19,3.44,.77,1.75],[3.38,3.52,.39,.92], // beside the rounded till
      [3.5,3.74,-.62,.65],[3.5,4.03,-1.77,.19],
      [3.5,6.09,-2.28,-.56],                    // shelves
      [3.05,3.88,3.13,4.36],[3.05,4.46,3.64,4.36],
      [3.05,6.91,3.96,4.36]                     // front of the toy stands
    ].map(([l,r,b,f])=>s===1?[l,r,b,f]:[-r,-l,b,f]))
  ],
  library:[
    [-2.51,2.46,.64,4.46],                      // beside the elf
    [-2.51,-.79,-1.95,1.04],[-3.27,-.79,-1.8,.04],
    [-5.89,-.79,-1.39,-.29],                  // below the window seat
    [-3.31,-2.1,3.08,4.46],
    [2.02,3.27,3.05,4.46],[2.08,6.21,3.88,4.36] // foot of the spiral stairs
  ],
  bank:[
    [-5.75,5.75,.86,3.95]                       // customer floor only: the full-length counter seals the staff side
  ],
  paper:[
    [-3.26,3.44,-.24,4.24],                     // central mat
    [-5.9,-3.0,-.6,2.4],                        // beside the paper table
    [-3.0,1.4,-2.8,0],                          // back aisle by the display shelf
    [3.2,5.9,-.4,4.24]                          // beside the friend shelf and basket
  ]
}
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n))
const near=([l,r,b,f],{x,z})=>({x:clamp(x,l,r),z:clamp(z,b,f)})
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const contains=([l,r,b,f],{x,z})=>x>=l&&x<=r&&z>=b&&z<=f

export const indoorFloor=(room,x,z)=>plans[room].some(box=>contains(box,{x,z}))

// Inverse of the orthographic room camera at floor level. Ignore the empty
// viewport margins on tall screens and taps on the wallpaper.
export const roomTilt=.70
export function floorPoint(px,py,w,h){
  const u=Math.min(w/17.4,h/11.6)
  const x=(px-w/2)/u,z=((py-h/2)/u-1.55*Math.cos(roomTilt))/Math.sin(roomTilt)
  return Math.abs(x)<=8.1&&Math.abs(z)<=5.12?{x,z}:null
}

function overlap([l,r,b,f],[x,y,u,v]){
  const common=[Math.max(l,x),Math.min(r,y),Math.max(b,u),Math.min(f,v)]
  if(common[0]<=common[1]&&common[2]<=common[3])return common
}

// Clip against each strip. A shortcut is safe only when its intervals cover
// the whole segment, even where a route just grazes a chair.
function clear(floor,a,b){
  const dx=b.x-a.x,dz=b.z-a.z
  let reach=0
  for(;;){
    const before=reach
    for(const [l,r,back,front] of floor){
      if(dx===0&&(a.x<l||a.x>r)||dz===0&&(a.z<back||a.z>front))continue
      const fromX=dx?(dx>0?l-a.x:r-a.x)/dx:0,toX=dx?(dx>0?r-a.x:l-a.x)/dx:1
      const fromZ=dz?(dz>0?back-a.z:front-a.z)/dz:0,toZ=dz?(dz>0?front-a.z:back-a.z)/dz:1
      if(Math.max(fromX,fromZ)<=reach+1e-9)reach=Math.max(reach,Math.min(toX,toZ))
      if(reach>=1-1e-9)return true
    }
    if(reach===before)return false
  }
}

export function indoorPath(room,start,goal){
  const floor=plans[room]
  let target,best=Infinity
  for(const box of floor){
    const p=near(box,goal),d=distance(goal,p)
    if(d<best){target=p;best=d}
  }
  if(!target||!indoorFloor(room,start.x,start.z))return []
  if(clear(floor,start,target))return [target]
  const queue=floor.filter(box=>contains(box,start))
  const previous=new Map(queue.map(box=>[box,null]))
  for(const box of queue){
    if(contains(box,target)){
      const steps=[target]
      for(let here=box;previous.get(here);here=previous.get(here)){
        steps.unshift(near(overlap(here,previous.get(here)),steps[0]))
      }
      for(let j=0;j<steps.length-1;){
        if(clear(floor,steps[j-1]||start,steps[j+1]))steps.splice(j,1)
        else j++
      }
      return steps
    }
    for(const next of floor)if(!previous.has(next)&&overlap(box,next)){
      previous.set(next,box)
      queue.push(next)
    }
  }
  return []
}

function walker([x,z]){
  return {x,z,path:[],yaw:0,moving:false}
}
function advance(body,speed,dt){
  let left=speed*dt
  while(body.path.length&&left>0){
    const next=body.path[0],d=distance(body,next)
    if(d>.001)body.yaw=Math.atan2(next.x-body.x,next.z-body.z)
    if(d>left){
      body.x+=(next.x-body.x)*left/d
      body.z+=(next.z-body.z)*left/d
      break
    }
    body.x=next.x
    body.z=next.z
    body.path.shift()
    left-=d
  }
  body.moving=body.path.length>0
}

// Measure spacing in the camera plane so name tags stay clear of other pets.
function gap(p,a,b){
  const dx=b.x-a.x,dz=(b.z-a.z)*.65,x=p.x-a.x,z=(p.z-a.z)*.65
  const t=clamp((x*dx+z*dz)/(dx*dx+dz*dz||1),0,1)
  return Math.hypot(x-dx*t,z-dz*t)
}
const end=body=>body.path.at(-1)||body

export function createIndoorWalk(room,start,random=Math.random){
  const girl=walker(start),pets=new Map()
  let followIn=0
  function walk(x,z){
    const path=indoorPath(room,girl,{x,z})
    if(!path.length)return false
    girl.path=path
    return true
  }
  function sync(ids,spots){
    for(const id of pets.keys())if(!ids.includes(id))pets.delete(id)
    ids.forEach((id,j)=>{
      if(pets.has(id))return
      const score=([x,z])=>Math.min(...[girl,...pets.values()].map(body=>gap({x,z},body,end(body))))
      const spot=score(spots[j])>=1.18?spots[j]:spots.reduce((a,b)=>score(a)>=score(b)?a:b)
      const pet=walker(spot)
      pet.rest=1.18+j*.76
      pet.speed=1.36+.44*random()
      pets.set(id,pet)
      if(room!=='home'&&(distance(pet,girl)>2.2||distance(pet,girl)<1.24))pet.path=beside(girl,pet)
    })
  }

  // Residents take short, independent strolls, reserving their stopping
  // positions and giving the player priority when she crosses their route.
  function stroll(pet,yielding){
    const others=[...pets.values()].filter(other=>other!==pet)
    const goal=end(girl)
    for(let n=0;n<42;n++){
      const angle=random()*Math.PI*2,d=1.36+random()*2.74
      const p={x:pet.x+Math.sin(angle)*d,z:pet.z+Math.cos(angle)*d}
      if(!indoorFloor(room,p.x,p.z)||!clear(plans.home,pet,p))continue
      if(gap(p,girl,goal)<1.47||(!yielding&&gap(goal,pet,p)<1.22))continue
      if(yielding&&n<24&&gap(girl,pet,p)<Math.min(1.1,gap(girl,pet,pet)-.08))continue
      if(others.some(o=>gap(p,o,end(o))<1.52||gap(end(o),pet,p)<1.16||gap(o,pet,p)<1.08))continue
      pet.path=[p]
      pet.speed=yielding?2.75:1.36+.44*random()
      pet.rest=1.9+3.2*random()
      return
    }
    pet.rest=.53
  }

  // Pick a clear spot beside the girl. At a wall or a narrow corner prefer
  // the side the pet is already on instead of crossing through its owner.
  function beside(owner,pet){
    let best=Infinity,point
    for(const side of [-1,1])for(const [dx,dz] of [[1.65,.27],[1.6,-.45],[1.58,0],[1.22,1.14],[1.21,-1.24],[0,1.87],[0,-1.87],[1.34,0],[1.16,0]]){
      const p={x:owner.x+side*dx,z:owner.z+dz}
      if(!indoorFloor(room,p.x,p.z)||!clear(plans[room],owner,p))continue
      const cost=distance(p,pet)+Math.abs(dz)*.26+(dz<0?.36:0)+(distance(p,owner)<1.5?2:0)
        +(gap(p,girl,owner)<1?3:0)
      if(cost<best){point=p;best=cost}
    }
    if(point)return indoorPath(room,pet,point)
    // If the player stops in the narrow aisle between a display and the
    // checkout, tuck the pet just around the corner, along its actual path.
    const path=indoorPath(room,pet,owner)
    let left=1.42
    while(path.length){
      const b=path.at(-1),a=path.at(-2)||pet,d=distance(a,b)
      if(d>left){
        path[path.length-1]={x:b.x+(a.x-b.x)*left/d,z:b.z+(a.z-b.z)*left/d}
        break
      }
      path.pop()
      left-=d
    }
    return path
  }
  function update(dt){
    if(!(dt>0&&Number.isFinite(dt)))return
    const requested=girl.path.length>0
    advance(girl,3.72,dt)
    if(room==='home'){
      for(const pet of pets.values()){
        const yielding=gap(end(pet),girl,girl.path[0]||girl)<1.18
        if(!pet.moving)pet.rest-=dt
        if(yielding||(!pet.path.length&&pet.rest<=0))stroll(pet,yielding)
        advance(pet,pet.speed,dt)
      }
    }else{
      followIn-=dt
      for(const pet of pets.values()){
        if(requested&&!girl.moving)pet.path=beside(girl,pet)
        else if(girl.moving&&followIn<=0){
          // Look a short way ahead to let the companion step aside when
          // the girl turns towards it, without cutting through furniture.
          followIn=.19
          const ahead={x:girl.x,z:girl.z,path:girl.path.slice()}
          advance(ahead,3.72,.41)
          if(gap(pet,girl,ahead)<1.18)pet.path=beside(ahead,pet)
          else pet.path=distance(pet,girl)>1.74?indoorPath(room,pet,girl):[]
        }
        advance(pet,4.11,dt)
      }
    }
  }
  return {girl,pets,sync,walk,update}
}
