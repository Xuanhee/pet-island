import * as T from 'three'
import {randomSequence,TAU} from './shapes.js'
import {realm,villages,royalRoads,plaza,porch,riverZ,waterRadius,bridges} from './realm.js'

const {sin,cos,PI}=Math
const unit=44
let painted
function drawGarden(beds,trees){
  const rng=randomSequence(1337)
  const paper=document.createElement('canvas')
  paper.width=realm.x*unit*2
  paper.height=realm.z*unit*2
  const c=paper.getContext('2d',{alpha:false})
  c.setTransform(unit,0,0,unit,paper.width/2,paper.height/2)
  c.lineJoin=c.lineCap='round'
  function oval(x,y,w,h,color,a=0){
    c.fillStyle=color
    c.beginPath()
    c.ellipse(x,y,w,h,a,0,TAU)
    c.fill()
  }
  function haze(x,y,r,ink){
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,ink)
    g.addColorStop(1,ink.substring(0,7)+'00')
    c.fillStyle=g
    c.fillRect(x-r,y-r,2*r,2*r)
  }
  function glint(x,y,r,color){
    c.fillStyle=color
    c.beginPath()
    c.moveTo(x,y-r)
    for(const s of [1,-1]){
      c.quadraticCurveTo(x+.11*r*s,y-.1*r*s,x+.81*r*s,y)
      c.quadraticCurveTo(x+.11*r*s,y+.1*r*s,x,y+r*s)
    }
    c.fill()
  }
  function line(path,width,ink){
    c.lineWidth=width
    c.strokeStyle=ink
    c.stroke(path)
  }
  // Meadow underpainting, scattered leafy tufts and tiny quatrefoils.
  c.fillStyle='#39978e'
  c.fillRect(-34,-28,68,56)
  for(let i=0;i<540;i++)haze(rng()*68-34,rng()*56-28,2+rng()*5,
    ['#47dfba9c','#22788190','#c8ef8897','#72db9497','#79e17e91','#17688495'][i%6])
  for(const f of villages)haze(f.x,f.z,8,'#'+f.color.toString(16).padStart(6,'0')+'5f')
  haze(0,3,13,'#7bf8d68c')
  for(let i=0;i<18000;i++){
    const x=rng()*68-34,z=rng()*56-28,s=.033+rng()*.076
    const color=['#e2ffa977','#207a8348','#7ef2cc60','#fdffbf71','#fcfba142'][i%5]
    if(i%3){
      oval(x,z,s,.43*s,color,rng()*1.8-1.2)
    }else{
      oval(x-.62*s,z,s,.38*s,color,.65)
      oval(x+.62*s,z,s,.38*s,color,-.65)
      oval(x,z-.53*s,s,.38*s,color,-1.5)
    }
  }
  for(let i=0;i<1170;i++){
    const x=rng()*68-34,z=rng()*56-28
    if(i%5===0){glint(x,z,.11,'#fff4b7');continue}
    const petal=['#fffcea','#ffbddb','#ffe382','#e2ceff'][i%4]
    for(let k=0;k<5;k++)oval(x+.081*sin(k*TAU/5),z+.081*cos(k*TAU/5),.062,.071,petal)
    oval(x,z,.048,.048,'#ffbf49')
  }

  // Lay each gilded ribbon in a single stroke across ALL junctions so
  // adjoining paths always meet without seams or end caps.
  const paths=new Path2D(),pavers=new Map()
  for(const road of royalRoads){
    paths.moveTo(...road[0])
    for(const [x,z] of road){
      paths.lineTo(x,z)
      const row=Math.round(z/.49)
      for(let j=row-2;j<=row+2;j++){
        const col=Math.round(x/.69-(j%2)*.5)
        for(let i=col-1;i<=col+1;i++){
          const a=(i+(j%2)*.5)*.69,b=j*.49
          if((a-x)**2+(b-z)**2<.72**2)pavers.set(i+':'+j,[a,b])
        }
      }
    }
  }
  for(const [w,tone] of [[3.4,'#45cc9d52'],[3.14,'#225c8040'],[2.91,'#24577450'],
    [2.68,'#b18368'],[2.59,'#fff4b7'],[2.45,'#e1a969'],[2.34,'#ffde91'],[2.22,'#fff7cf'],[2.1,'#ddbabc']])line(paths,w,tone)
  const glaze=c.createLinearGradient(-21,8,22,-9)
  ;['#ffd6bd','#ffe6c1','#ffe7df','#ffeed4','#ffdbbc'].forEach((v,j)=>glaze.addColorStop(j/4,v))
  line(paths,1.97,glaze)
  const shells=['#fff0d1','#fff0dc','#fff6dd','#ffe3d0','#ffefd2','#ffe9dc','#f8dfeb','#ffe3c5']
  for(const [x,z] of pavers.values()){
    const l=.29+rng()*.04,h=.192+rng()*.032
    c.save()
    c.translate(x,z)
    c.rotate(rng()*.14-.07)
    const tile=new Path2D()
    tile.moveTo(-l,0)
    tile.bezierCurveTo(-l,-h,-l*.62,-h,0,-h)
    tile.bezierCurveTo(l*.78,-h,l,-h*.91,l,0)
    tile.bezierCurveTo(l,h*.91,l*.8,h,0,h)
    tile.bezierCurveTo(-l*.81,h,-l,h,-l,0)
    c.fillStyle=shells[Math.floor(rng()*shells.length)]
    line(tile,.052,'#db976d53')
    c.fill(tile)
    oval(-.09,-.147,.14,.026,'#ffffffcc')
    if(rng()<.078)glint(0,0,.158,'#efae67')
    c.restore()
  }
  // Pearls on a gold thread and alternating little sprays beside the path.
  c.lineWidth=2.68
  for(const road of royalRoads)for(let i=4;i<road.length-4;i+=2){
    const [x,z]=road[i],[u,v]=road[i-1],[a,b]=road[i+1]
    const d=Math.hypot(b-v,a-u)
    if(d===0)continue
    for(const k of [-1,1]){
      const dx=k*(b-v)/d,dz=k*(u-a)/d
      const l=x+dx*1.19,m=z+dz*1.19
      oval(l,m,.059,.059,'#fffbd2')
      if(i%6===0){
        const bx=x+dx*1.46,bz=z+dz*1.46
        if(c.isPointInStroke(paths,bx*unit+paper.width/2,bz*unit+paper.height/2))continue
        for(const s of [-1,1])oval(bx+s*.09,bz,.12,.053,'#d5ffa087',s*-.8)
        oval(bx,bz-.052,.065,.067,'#fff0b1')
      }
    }
  }
  // A compass rose made of enamel petals and gold leading.
  function mosaic(x,z,r,inks){
    c.save()
    c.translate(x,z)
    c.scale(r,r)
    for(const [size,color] of [[1.04,'#65518566'],[1.018,'#af7073'],[1,'#ffda86'],[.97,'#fff9cb'],
      [.942,inks[0]],[.845,'#fcb66d'],[.817,'#fffbd4'],[.788,inks[1]]])oval(0,0,size,size,color)
    for(let k=0;k<32;k++){
      c.rotate(PI/16)
      if(k%4===0)glint(0,.889,.08,'#fffdb6')
      else oval(0,.891,.031,.028,'#ffefbc')
    }
    const petal=new Path2D()
    petal.moveTo(0,.043)
    petal.bezierCurveTo(-.253,.293,-.115,.488,0,.764)
    petal.bezierCurveTo(.115,.488,.253,.293,0,.043)
    for(let k=0;k<8;k++){
      c.rotate(PI/4)
      c.fillStyle=k%2?'#fff5b2':'#ffceb8'
      line(petal,.031,'#fff9d1')
      c.fill(petal)
      oval(0,.39,.065,.185,k%2?inks[0]:inks[1])
      glint(0,.42,.095,'#ffffe3')
      c.rotate(PI/8)
      glint(0,.63,.145,'#fffbd3')
      c.rotate(-PI/8)
    }
    oval(0,0,.222,.222,'#fff5bd')
    oval(0,0,.18,.18,'#ffa979')
    glint(0,0,.18,'#fffedf')
    c.restore()
  }
  for(const i of [0,1,3,4,5,6])mosaic(...porch[i],1.6,
    [['#eb7794','#ffacb6'],['#f6905a','#ffb37e'],null,['#6cb972','#a4d581'],
      ['#2cc6cb','#79dfd5'],['#688eda','#8ec8f7'],['#a774db','#c99deb']][i])
  mosaic(...plaza,3.03,['#9175c6','#6ecfcd'])
  mosaic(0,16.4,2.1,['#db78ac','#b4a0f7'])

  // Paint the stream across the roads. The bridge meshes cover the gaps.
  const water=new Path2D()
  water.moveTo(-34,riverZ(-34))
  for(let x=-34;x<=34.01;x+=.12)water.lineTo(x,riverZ(x))
  for(const [pad,color] of [[.53,'#334e6530'],[.36,'#418e81'],[.28,'#a4e88f'],[.14,'#ffebaf'],
    [.05,'#84e6d6'],[0,'#ccfcf3'],[-.095,'#57e4e1'],[-.35,'#28ccde'],[-.7,'#23badb'],[-1.12,'#24afd3']]){
    line(water,2*(waterRadius+pad),color)
  }
  for(let j=0;j<1250;j++){
    const x=rng()*68-34,z=riverZ(x)+(rng()-.5)*3.5
    oval(x,z,.028+rng()**3*.43,.012+rng()*.025,j%4?'#a3f7fb7a':'#fbffffca')
  }
  for(let i=0;i<290;i++){
    const x=rng()*68-34,s=i%2?1:-1,z=riverZ(x)+s*(waterRadius+rng()*.37)
    if(bridges.some(b=>Math.abs(x-b.x)<1.45))continue
    const r=.078+rng()*.18
    oval(x,z,r*1.3,r,'#537e8890')
    oval(x,z-.05,r*1.28,r*.89,['#b5cccd','#ced4d9','#f5e7d4','#c5c9ea'][i%4])
    oval(x-r*.31,z-r*.52,r*.6,r*.22,'#ffffff85')
  }
  for(const b of bridges)oval(b.x+.08,b.z,1.75,2.25,'#125e8444')
  for(const [x,z,r] of trees)haze(x+.7,z-.49,2.72*r,'#27528588')
  for(const {x,z,size} of beds){
    haze(x+.09,z,size*1.037,'#11456494')
    oval(x,z,size*.72,size*.53,'#24596355')
    for(let j=0;j<9;j++){
      const a=TAU*j/9
      oval(x+.52*size*sin(a),z+.43*size*cos(a),.271*size,.134*size,j%2?'#8bdf69':'#5eb875',PI*.5-a)
    }
  }
  return paper
}

export function meadow(scene,beds,trees){
  const mat=new T.MeshBasicMaterial({color:0x4fcba0})
  if(typeof document!=='undefined'){
    painted??=drawGarden(beds,trees)
    const map=new T.CanvasTexture(painted)
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=2
    mat.map=map
    mat.color.set(0xffffff)
  }
  const turf=new T.Mesh(new T.CircleGeometry(1,156),mat)
  turf.scale.set(realm.x,realm.z,1)
  turf.rotation.x=-Math.PI/2
  turf.position.y=.004
  turf.name='storybook-meadow'
  scene.add(turf)
}
