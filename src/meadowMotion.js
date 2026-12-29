import {court,realm,riverZ,span} from './realm.js'

const {hypot,atan2,sin,cos,PI}=Math
const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
const turn=(from,to)=>atan2(sin(to-from),cos(to-from))
const turns=[0,1,-1,2,-2,3,-3,4,-4,5,-5,6].map(n=>n*PI/6)

// Rabbits stay on their own riverbank, even at bridges. Only check a
// path at take-off; the rendered hop follows this exact segment in x,z.
function meadow(ground){
  const avoid=[...ground.obstacles,...court.map(f=>[f.x,f.z,.93]),
    [-4.7,17.8,1.23],[4.7,17.8,1.23]]
  return (a,b)=>{
    if((b.x/(realm.walkX-.55))**2+(b.z/(realm.walkZ-.55))**2>1||
      !ground.open(b.x,b.z)||!ground.clear(a,b))return false
    const dx=b.x-a.x,dz=b.z-a.z,len2=dx*dx+dz*dz
    for(let i=0;i<avoid.length;i++){
      const [x,z,r]=avoid[i]
      const u=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(len2||1)))
      if((a.x+u*dx-x)**2+(a.z+u*dz-z)**2<(r+.26)**2)return false
    }
    const n=Math.ceil(Math.sqrt(len2)/.36)
    for(let i=1;i<=n;i++){
      if(Math.abs(a.z+dz*i/n-riverZ(a.x+dx*i/n))<span+.36)return false
    }
    return true
  }
}

export function createHopper(ground,x,z,random=Math.random){
  const home={x,z},clear=meadow(ground)
  const rabbit={x,z,yaw:(x<0?1:-1)*(.39+.4*random()),lift:0,phase:0,activity:0,alert:0,update}
  let rest=1.7+1.8*random(),heading=rabbit.yaw,remaining=0,flee=false,hop=null
  // Keep just the bends in the way home. A chase can take a rabbit
  // behind a house where steering directly back would leave it stuck.
  const trail=[home]
  function jump(hero){
    const away=dist(rabbit,hero)
    if(away<3.4&&!flee){
      flee=true
      remaining=2
    }
    if(flee&&remaining<=0&&away>=5.2){
      flee=false
      rest=1.45+random()*1.25
      heading=atan2(hero.x-rabbit.x,hero.z-rabbit.z)
      return
    }
    if(!flee&&remaining<=0){
      remaining=2+Math.floor(random()*2)
      heading=random()*2*PI
    }
    const returning=!flee&&(trail.length>1||dist(home,rabbit)>2.35)
    const goal=trail.at(-1)
    let angle=heading+(random()-.5)*.62
    if(flee&&away>.04)angle=atan2(rabbit.x-hero.x,rabbit.z-hero.z)+(random()-.5)*.39
    if(returning)angle=atan2(goal.x-rabbit.x,goal.z-rabbit.z)
    const stride=flee?1.98+random()*.23:.74+random()*.32
    const side=random()<.5?1:-1
    for(const size of [stride,stride*.51]){
      for(const offset of turns){
        const yaw=angle+offset*side
        const end=returning&&!offset&&dist(goal,rabbit)<=size?goal:
          {x:rabbit.x+size*sin(yaw),z:rabbit.z+size*cos(yaw)}
        if(!flee&&(dist(hero,end)<3.62||dist(home,end)>3.32&&!returning))continue
        if(!clear(rabbit,end))continue
        const length=dist(rabbit,end)
        if(length<.03)continue
        const shortcut=trail.findIndex(point=>clear(point,end))
        if(shortcut<0)trail.push({x:rabbit.x,z:rabbit.z})
        else trail.length=shortcut+1
        if(end===goal&&trail.at(-1)===goal&&trail.length>1)trail.pop()
        heading=yaw
        rest=0
        remaining--
        hop={x:rabbit.x,z:rabbit.z,end,duration:flee?Math.max(.16,length/9):.39+random()*.08,
          peak:flee?.36:.23}
        rabbit.phase=0
        return
      }
    }
    rest=.14
  }
  function update(dt,hero){
    if(!(dt>0))return
    const near=dist(rabbit,hero)<3.4
    rest-=dt
    if(!hop&&(near||rest<=0))jump(hero)
    rabbit.yaw+=turn(rabbit.yaw,heading)*(1-Math.exp(-dt*(hop?21:4)))
    rabbit.alert+=(Number(near||flee)-rabbit.alert)*(1-Math.exp(-dt*(near?22:3)))
    rabbit.activity+=((hop?flee?1:.69:0)-rabbit.activity)*(1-Math.exp(-dt*22))
    if(!hop)return
    const u=rabbit.phase=Math.min(1,rabbit.phase+dt/hop.duration*(near&&!flee?1.6:1))
    rabbit.x=hop.x+(hop.end.x-hop.x)*u
    rabbit.z=hop.z+(hop.end.z-hop.z)*u
    rabbit.lift=4*hop.peak*u*(1-u)
    if(u===1){
      hop=null
      if(!flee&&remaining===0)rest=dist(home,rabbit)>5?.24+.33*random():.92+2.32*random()
    }
  }
  return rabbit
}
