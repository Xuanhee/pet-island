// Shared between the walking map, the route planner and the 3D houses.
export const realm={x:34,z:28,walkX:32,walkZ:26}
export const court=[
  {name:'红莓',place:'玫瑰谷',color:0xf64766,x:-21,z:10,icon:'heart',line:'送你一场甜甜的爱心雨！',spell:'爱心雨'},
  {name:'橙铃',place:'风铃林',color:0xff8826,x:-22,z:-7,icon:'speak',line:'风吹过树梢，铃铛就唱歌。',spell:'摇风铃'},
  {name:'小葵',place:'星辉城堡',color:0xffc620,x:-2.51,z:-1.33,icon:'flower',line:'一起数星星，让星花开吧！',spell:'星花乘法'},
  {name:'绿芽芽',place:'嫩芽森林',color:0x63c948,x:-9,z:-16,icon:'leaf',line:'我是绿树叶的姐姐！这是弟弟种的树。',spell:'吹树叶'},
  {name:'泡泡',place:'水滴泉',color:0x15cfc4,x:10,z:-16,icon:'water',line:'我的泡泡里，藏着小水滴！',spell:'吹泡泡'},
  {name:'雪绒',place:'冰晶城',color:0x518cfe,x:22,z:-6,icon:'diamond',line:'伸出手，接住一片小雪花。',spell:'下小雪'},
  {name:'紫月',place:'月光台',color:0xb269f2,x:21,z:10,icon:'star',line:'流星来啦，快许个愿！',spell:'流星雨'},
  {name:'精灵女王',place:'王国广场',color:0xffc858,x:2.24,z:-1.44,icon:'queen'}
]
export const villages=court.filter((_,i)=>i!==2&&i!==7)
export const plaza=[0,2.64],bow=[0,16.4]
export const porch=court.map(f=>[f.x+(f.x>0?-1.75:1.75),f.z+1.88])
const [rose,wind,,leaf,bubble,snow,moon]=porch

// Endpoints are shared junctions. Keep each bridge approach straight and
// sample the same centreline for the artist's brush and the walking guide.
function trail(points){
  const out=[]
  for(let j=1;j<points.length;j++){
    const a=points[j-2]||points[0],b=points[j-1],c=points[j],d=points[j+1]||c
    const n=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/.38)
    for(let k=0;k<n;k++){
      const u=k/n,v=1-u
      out.push(b.map((x,i)=>x*v*v*(1+2*u)+c[i]*u*u*(1+2*v)+
        .5*u*v*((c[i]-a[i])*v-(d[i]-x)*u)))
    }
  }
  out.push(points.at(-1))
  return out
}
export const royalRoads=[
  [leaf,[-4,-15.8],[1,-16.6],[5,-14.9],bubble],
  [plaza,[.18,5.85],[0,8.2],[0,11.15],[.75,14],bow],
  [plaza,[0,-2.32]],
  ...[-1,1].flatMap(s=>{
    const near=s<0?wind:snow,north=s<0?leaf:bubble,south=s<0?rose:moon
    const fork=[s*9,1.7],brook=[s*7.1,12.9]
    return [
      [plaza,[s*2.86,.05],[s*4.8,-3.8],[s*5,-8.6],north],
      [north,[s*13,-10.5],[s*17,-9.1],near],
      [plaza,[s*4.7,3.92],[s*7,3.25],fork],
      [fork,[s*9,-.74]],
      [fork,[s*13.5,.5],[s*17,-1],near],
      [near,[s*24.55,-1.2],[s*25,2],[s*25,5],[s*24.46,9.44],[s*22.26,11.87],south],
      [plaza,[s*3.8,5.25],[s*6.65,6.17],[s*7.1,8.8],brook],
      [south,[s*15.4,11.25],[s*11.55,12.74],brook],
      [brook,[s*4.2,14.76],bow]
    ]
  })
].map(trail)

const banks=[[0,8.38],[6,9],[8.7,8.92],[16,4.22],[21,2.05],[25,2.12],[30,-.58],[34,.1]]
export function riverZ(x){
  x=Math.abs(x)
  for(let i=1;i<banks.length;i++){
    const [a,z]=banks[i-1],[b,w]=banks[i]
    if(x<=b){
      const t=(x-a)/(b-a)
      return z+(w-z)*t*t*(3-2*t)
    }
  }
  return banks.at(-1)[1]
}
export const bridges=[-25,-7.1,0,7.1,25].map(x=>({x,z:riverZ(x)}))
export const waterRadius=1.87,span=2.57
export function inStream(x,z){
  return Math.abs(z-riverZ(x))<waterRadius+.16&&!bridges.some(b=>Math.abs(x-b.x)<1.02)
}
export function deckHeight(x,z){
  const bridge=bridges.find(b=>Math.abs(x-b.x)<1.17&&Math.abs(z-b.z)<span)
  return bridge ? .48*(1-((z-bridge.z)/span)**2) : 0
}
