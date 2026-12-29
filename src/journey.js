import {shore,coastLimit,spring,westBridge,onBridge,shipyard,onShipyard,captainSite,starBankLand,inStarBank,onBankLawn} from './terrain.js'
import {forestObstacles,woodTree} from './forest.js'
import {mermaidLand,mermaidSite} from './mermaid.js'
import {gladeSite} from './mushroomGlade.js'
import {appleTree} from './appletree.js'

export const mathChest=[-3.15,3.17]
// The trench mouth sits on the south-east corner of the beach, clear of the
// diver, the clam pits and the star bank path. The radius is the offer zone:
// walk into it and the little 「深海秘境」 button appears below.
export const deepEntrance=[23,8.4,2.4]
export const treeSites={
  apple:{tree:appleTree,land:[11.69,-3.24],label:'摘苹果',w:2.33,y:1.61,h:2.12},
  wood:{tree:woodTree,land:[woodTree[0]+1.54,woodTree[1]+2.48],label:'摇树捡木头',w:2.67,y:2.03,h:3.37}
}

export const places={
  plaza:{name:'小屋',icon:'house',land:[-.66,1.94],point:[-1,.9,-2.2],line:'到家啦！'},
  fountain:{name:'喷泉',icon:'fountain',land:[-1.44,-9.96],point:[spring[0],4.12,spring[1]],line:'点一点女神像，闭上眼睛，许个愿吧！'},
  garden:{name:'菜园',icon:'garden',land:[13.3,-3.07],point:[14,1,-7.8],line:'到菜园啦，点一块田地来种菜吧！'},
  woods:{name:'森林',icon:'leaf',land:[-13.52,-14.86],point:[-12,1.2,-18],line:'到森林啦！点圆圆的绿门，去绿树叶家吧！'},
  cove:{name:'美人鱼',icon:'mermaid',land:mermaidLand,point:[mermaidSite[0],1,mermaidSite[1]],line:'听！美人鱼在礁石上唱歌呢！'},
  harbor:{name:'码头',icon:'fish',land:[-11.45,5.46],point:[-10,0,6.3],line:'点鱼竿，来钓数字小鱼吧！'},
  shipyard:{name:'船坞',icon:'ship',land:[-18.85,4.65],point:[-18.8,1.3,5.3],line:'到船坞啦！去看看海盗爷爷的大船吧！'},
  pool:{name:'泳池',icon:'duck',land:[9.45,-15.53],point:[10,.4,-20.9],line:'泳池到啦！点一下池水，就能玩连连看。'},
  beach:{name:'沙滩',icon:'shell',land:[10.36,4.76],point:[13,0,8.2],line:'沙滩到啦！来挖蛤蜊吧！'},
  // The landing sits on the front yard directly in front of the -15° door;
  // the map pin still floats above the headland lawn, clear of garden/beach.
  bank:{name:'星光时间银行',icon:'bank',land:starBankLand,point:[22.3,5.1,.6],line:'星光时间银行到啦！点门进去，看看今天的星光任务吧！'},
  mist:{name:'雾桥',icon:'lock',land:[-29.5,-14.9],point:[-25.5,.4,westBridge.z],line:'桥的那头都是雾，等雾散了再来吧。'},
  paper:{name:'纸艺工坊',icon:'paper',land:[14.15,1.9],point:[13.5,1.5,0],line:'纸艺工坊到啦！点小屋的门进去折纸吧！'},
  balloon:{name:'热气球',icon:'hotair',land:[24.2,0.1],point:[25.3,1.55,-0.1],line:'系留热气球到啦！找售票员买票，绕村庄飞一圈吧！'},
  deep:{name:'海沟',icon:'whale',land:[21.6,9.6],point:[23,.4,8.2],line:'到海沟啦！点下面的深海秘境按钮，潜入海里吧！'}
}
export function region(x,z){
  if(Math.hypot(x-spring[0],z-spring[1])<4.1)return 'fountain'
  // The sightseeing balloon's mooring meadow, in step with balloonRide.js BALLOON_STOP.
  // Radius 1.8 covers the bigger craft plus the seller at her step away, so the
  // landing spot west of the ropes and the ground in front of her both read balloon.
  if(Math.hypot(x-25.3,z+.1)<1.8)return 'balloon'
  if(x< -22&&Math.abs(z-westBridge.z)<2.25)return 'mist'
  if(x<shipyard.right&&z> -5.2)return 'shipyard'
  if(x< -8&&z> -7)return 'harbor'
  if(Math.hypot(x-mermaidLand[0],z-mermaidLand[1])<5.1)return 'cove'
  if(z< -9&&x< -2)return 'woods'
  if(x>1.6&&z< -13.13)return 'pool'
  if(onBankLawn(x,z))return 'bank'
  if(x>11.7&&x<16.3&&z>-2.2&&z<2.1)return 'paper'
  if(x>8&&z<1.44)return 'garden'
  if(Math.hypot(x-deepEntrance[0],z-deepEntrance[1])<deepEntrance[2])return 'deep'
  if(x>7.41&&z>=1.44)return 'beach'
  return 'plaza'
}
export const trees=[
  [-7.84,-2.86,1],[-6.43,-5.61,1],[-5.64,-6.87,.9],[-4.53,-5.87,.8],[-3.9,-8.42,.62],[3.27,-7.93,.8],[4.75,-6.32,.81],[6.85,-5.32,.98],[8.11,-1.56,.8],[-7.88,2.02,.81],[-6.37,4.42,.78],[7.62,3.28,.91],
  [-8.3,-8.8,.87],[-6.5,-9.23,.82],[-15.3,-7.83,.96],[-21.16,-6.08,.84],[-13.51,-5.12,.83],[-6.58,-11.2,.55],
  [5.8,-10.77,.94],[3.1,-10.53,.71],[4.11,-11.96,.76],[7.9,-8.45,.79],[16.89,-13.36,1.36],[13.68,-12.86,.91],
  [-2.2,-18.3,.85],[.98,-22.3,.88],[-1.22,-23.3,1.1],[-4.1,-20.72,.95],[-3.1,-17.5,.76],
  [7.6,-28.01,.84],[3.9,-27.5,1.07],[11.84,-28.84,1.1],[13.96,-28.62,.81],[8.9,-29.3,1],
  [-11.5,-27.4,1.13],[-14.44,-27.92,.9],[-9.3,-30.5,.85],[-5.48,-31.67,.92],[-1.22,-31.24,1.02],[2.1,-32.86,.8],[5.3,-31.54,.99],
  [-22,-9.97,.79],[-21.21,-13.49,.83],[-22.7,-18.4,1],[-20.59,-20.17,.87],[-18.86,-24.18,.74],
  [21.39,-5.89,.8],[22.44,-9.08,1],[21.93,-12.87,.9],[23.77,-16.74,1.01],[20.94,-19.5,.88],[19.7,-22.78,.95]
]
const disks=[[...gladeSite,1.06],[...appleTree,.93],[...spring,2.13],[deepEntrance[0],deepEntrance[1],1.62],...forestObstacles,...trees,[...mathChest,1.047],[-5.99,-.37,.46],[-.86,-2.64,.46],[-13.96,-1.2,1.38],[10.7,-10.5,1.43],[15.69,-10,.56],[15.0,5.6,1.15],[9.72,3.52,.41],[16.16,.64,.59],[14.67,-25.88,1],[3.54,-25.21,.58],[16.75,-25.04,.6],
  // The tethered balloon: the wicker basket is a solid prop at the mooring, and the
  // flight-master is a person, not a doorway. Both stay inside the offer circle.
  [25.3,-0.1,.9],[25.5,1.1,.5]]
const blocks=[
 [-7.11,-2,-5.24,-.78],[2.1,7.4,-5.3,-.78],
 [3.94,16.06,-25.4,-16.36],[4.1,5.96,-26.79,-24.42],[2.29,4.2,-23.1,-19.19],[15.85,18.1,-22.94,-16.58],
  [10.75,17.24,-8.58,-4.63],[12.5,18.49,-12,-11.4],[18.24,18.8,-11.7,-5.91],
  [10.6,13.41,4.58,6.46],[17.36,18.59,-5.43,-4.26],
  [11.85,15.15,-1.6,1.6] // paper workshop footprint
]
export function walkable(x,z){
  if(onBridge(x,z))return x>westBridge.x-westBridge.stop&&onBridge(x,z,.38)
  if(onShipyard(x,z))return onShipyard(x,z,.44)&&
    Math.hypot(x-captainSite[0],z-captainSite[1])>.89&&
    Math.hypot(x+19.6,z-3.02)>.83
  if(Math.abs(x+11)<1.22&&z>2.4&&z<8.13)return true
  if(Math.abs(x+3.34+.12*(z-4.8))<.79&&z>4.76&&z<8.24)return true
  // The east headland uses the very same shore/sand limit as the rest of the
  // island; only the bank footprint (rotated body + front steps) is solid.
  if(shore(x,z)>coastLimit(x,z)-.17)return false
  if(inStarBank(x,z))return false
  for(const [a,b,u,v] of blocks)if(x>a&&x<b&&z>u&&z<v)return false
  for(const [a,b,r] of disks)if((x-a)**2+(z-b)**2<r*r)return false
  return true
}
// Keep the folded friend apart from the pet when a tree or a wall blocks its usual side.
export function paperRestSpot(x,z,px,pz,wild=null){
  const side=x>1.32?1:-1
  const clear=(u,v)=>Math.hypot(px-u,pz-v)>1.1&&(!wild||Math.hypot(wild.x-u,wild.z-v)>1.25)&&walkable(u,v)
  const u=x+(side===1?1.59:-1.47),v=z+.256
  if(clear(u,v))return [u,v]
  for(const [dx,dz] of [[1.15,.58],[1.12,-.72],[-1.45,.26],[.65,1.34],[-.65,1.34],[.2,-1.35],[0,1]]){
    if(clear(x+side*dx,z+dz))return [x+side*dx,z+dz]
  }
  return [x,z]
}
// Cached half-unit grid. Smooth the path only when the whole line is walkable.
const width=127, height=109, stride=.5, midX=(width-1)/2
const key=(x,z)=>Math.round(z*2+75)*width+Math.round(x*2+midX)
const xy=k=>[(k%width-midX)*stride,Math.floor(k/width)*stride-37.5]
let grid
function cells(){
  if(grid)return grid
  grid=new Uint8Array(width*height)
  for(let k=0;k<grid.length;k++)grid[k]=Number(walkable(...xy(k)))
  return grid
}
function visible(x,z,u,v){
  const n=Math.ceil(Math.hypot(u-x,v-z)*60)
  for(let i=1;i<=n;i++)if(!walkable(x+(u-x)*i/n,z+(v-z)*i/n))return false
  return true
}
function closest(x,z){
  const ok=cells(),id=key(x,z)
  // A tap in the fog can be west of column zero. Never wrap it to the east coast.
  if(Math.abs(x)<=midX*stride&&ok[id])return id
  let result=0,dist=Infinity
  for(let k=0;k<ok.length;k++)if(ok[k]){
    const [a,b]=xy(k),d=(x-a)**2+(z-b)**2
    if(d<dist){result=k;dist=d}
  }
  return result
}
export function pathTo(x,z,u,v){
  if(visible(x,z,u,v))return [[u,v]]
  const ok=cells(),src=closest(x,z),dst=closest(u,v)
  const parent=new Int32Array(ok.length).fill(-1)
  const queue=[src];parent[src]=src
  for(let j=0;j<queue.length&&parent[dst]<0;j++){
    const k=queue[j]
    for(const d of [-1,1,-width,width]){
      const to=k+d
      if(!ok[to]||parent[to]!==-1)continue
      parent[to]=k;queue.push(to)
    }
  }
  if(parent[dst]===-1)return []
  const route=[]
  for(let p=dst;p!==src;p=parent[p])route.push(xy(p))
  route.reverse()
  if(walkable(u,v))route.push([u,v])
  const out=[]
  while(route.length){
    let j=route.length-1
    while(j>0&&!visible(x,z,...route[j]))j--
    ;[x,z]=route[j]
    out.push([x,z]);route.splice(0,j+1)
  }
  return out
}
