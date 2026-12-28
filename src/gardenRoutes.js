import {royalRoads,bridges,riverZ,span,inStream} from './realm.js'

// The river is a strip with a continuous bank. A straight segment may only
// cross the strip through the interior of a bridge.
export function crossesWater(a,b){
  if(Math.max(a.z,b.z)<-2.62||Math.min(a.z,b.z)>11.04)return false
  const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.29)
  for(let i=1;i<n;i++){
    if(inStream(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return true
  }
  return false
}
export function bankNodes(open){
  const out=[]
  for(const {x,z} of bridges)for(const s of [-1,1])out.push({x,z:z+s*span})
  for(let x=-30;x<=30;x+=3){
    for(const s of [-1,1]){
      const z=riverZ(x)+s*2.55
      if(open(x,z))out.push({x,z})
    }
  }
  return out
}

const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
// A sparse graph of the painted curves. Joining a path midway avoids
// sending someone already on a road back to the previous junction.
export function gardenGuide({clear,open}){
  const nodes=new Map()
  for(const road of royalRoads){
    let last
    for(const [x,z] of road){
      const key=x+','+z
      if(!nodes.has(key))nodes.set(key,{x,z,links:[]})
      const n=nodes.get(key)
      if(last&&open(x,z)&&open(last.x,last.z)&&clear(last,n)){
        n.links.push(last)
        last.links.push(n)
      }
      last=n
    }
  }
  return function guide(start,goal){
    let best=Infinity,first
    const cost=new Map(),prev=new Map(),queue=new Set()
    for(const n of nodes.values()){
      const d=dist(start,n)
      if(d<best&&clear(start,n)){first=n;best=d}
      const end=dist(goal,n)
      if(end<1.65&&clear(n,goal)){cost.set(n,end);queue.add(n)}
    }
    if(!first||best>5)return
    while(queue.size){
      let nearest
      for(const n of queue)if(!nearest||cost.get(n)<cost.get(nearest))nearest=n
      if(nearest===first){
        const steps=[]
        for(let n=first;n;n=prev.get(n))steps.push({x:n.x,z:n.z})
        steps.push(goal)
        return steps
      }
      queue.delete(nearest)
      for(const n of nearest.links){
        const score=cost.get(nearest)+dist(nearest,n)
        if(score<(cost.get(n)??Infinity)){
          cost.set(n,score)
          prev.set(n,nearest)
          queue.add(n)
        }
      }
    }
  }
}
