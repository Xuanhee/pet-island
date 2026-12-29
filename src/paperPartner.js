import {group,ball,box,cyl,stick,batch} from './shapes.js'

// Folded paper companions. Every piece is baked into its own mesh so the
// partner stays disposable while ears, arms, feet and tails move independently.
const C={
  card:0xfff6de, card2:0xf1dfbc, milk:0xfffdf6,
  honey:0xffc13d, gold:0xf2a52e,
  coral:0xff855e, ink:0x34252f, ink2:0x4b3742,
  blush:0xff9d90, berry:0xf46a5c,
  sky:0x86d8ec, sky2:0x59b3d6, sky3:0x3f97bf, mint:0x9be7d3,
  leaf:0x7ac96a, leaf2:0x52aa52, leafSpike:0xffb340,
  sand:0xffe0ad, cocoa:0x7d4a37
}
const sides=[-1,1]

// Bake pieces drawn straight onto an animated group (torso or head).
function bake(parent,draw){
  const g=group()
  draw(g)
  parent.add(batch(g))
  return parent
}
// A hinge pivot with its own baked paper piece, drawn around the pivot.
function hinge(parent,x,y,z,side,draw){
  const pivot=group(parent,x,y,z)
  pivot.userData.side=side
  bake(pivot,draw)
  return pivot
}

function eye(g,x,y,z,r=.036,tilt=0){
  const e=ball(g,C.ink,x,y,z,r,r*1.16,r*.5,10)
  if(tilt)e.rotation.z=tilt
  ball(g,C.milk,x-r*.30,y+r*.38,z+r*.40,r*.30,r*.30,r*.16,7)
  ball(g,C.milk,x+r*.24,y-r*.30,z+r*.36,r*.13,r*.13,r*.09,6)
}
function cheeks(g,y,z,x,r=.06,rz=.02){
  for(const s of sides)ball(g,C.blush,s*x,y,z,r,r*.66,rz,9)
}
function smile(g,y,z,w=.042,h=.018,r=.009){
  for(const s of sides)stick(g,C.ink2,[s*.012,y,z],[s*w,y-h,z-.012],r,r*.65,6)
}

function finish(root,rig){
  const {bob,head=null,ears=[],arms=[],feet=[],tail=null,extra=null}=rig
  const hop=rig.hop??.045, tailAmp=rig.tailAmp??.24, tailAxis=rig.tailAxis||'y'
  const bobY=bob.position.y
  const headBase=head?head.rotation.clone():null
  const tailBase=tail?tail.rotation.clone():null
  const earsBase=ears.map(e=>e.rotation.clone())
  const armsBase=arms.map(a=>a.rotation.clone())
  const feetBase=feet.map(f=>f.rotation.clone())
  feet.forEach(f=>{f.userData.baseY=f.position.y})
  let last=0, gait=0
  root.userData.update=(t=0,walking=false,happy=false)=>{
    const dt=Math.min(.06,Math.max(0,t-last))
    last=t
    gait+=((walking?1:0)-gait)*(1-Math.exp(-14*dt))
    const step=Math.sin(t*14)
    const bounce=happy?Math.max(0,Math.sin(t*10)):0
    bob.position.y=bobY+Math.abs(step)*hop*gait+.09*bounce+.008*Math.sin(t*2.5)
    bob.rotation.z=.045*step*gait+.022*Math.sin(t*1.9)*(happy?1.4:1)
    bob.rotation.x=.026*gait+.05*bounce
    feet.forEach((f,i)=>{
      const s=f.userData.side, b=feetBase[i]
      f.rotation.x=b.x+s*step*.72*gait-.26*bounce
      f.position.y=f.userData.baseY+Math.max(0,s*step)*.04*gait
    })
    arms.forEach((a,i)=>{
      const s=a.userData.side, b=armsBase[i]
      a.rotation.x=b.x+s*step*.5*gait-.12*bounce
      a.rotation.z=b.z+s*(.055*Math.abs(step)*gait+.16*bounce+.02*Math.sin(t*1.8+s))
    })
    ears.forEach((e,i)=>{
      const s=e.userData.side, b=earsBase[i]
      const flop=.06*Math.abs(step)*gait+.10*bounce+.028*Math.sin(t*3.1+s*1.3)
      e.rotation.z=b.z+s*flop
      e.rotation.x=b.x-.09*gait-.13*bounce+.035*Math.sin(t*2.4+s)
    })
    if(head){
      const b=headBase
      head.rotation.x=b.x+(rig.headNod??.03)*Math.sin(t*2.2)-.04*bounce
      head.rotation.y=b.y+(rig.headTurn??.06)*Math.sin(t*1.3)
      head.rotation.z=b.z+.045*Math.sin(t*1.7)-.03*step*gait
    }
    if(tail){
      const b=tailBase
      if(tailAxis==='y'){
        tail.rotation.y=b.y+Math.sin(t*(happy?15:5.5))*(tailAmp*(happy?1.7:1)+gait*.06)
        tail.rotation.x=b.x+.04*Math.sin(t*3.1)
      }else if(tailAxis==='x'){
        tail.rotation.x=b.x+Math.sin(t*(happy?9:4.4))*(tailAmp*(happy?1.25:1)+gait*.05)
        tail.rotation.y=b.y+.05*Math.sin(t*2.3)
      }
    }
    if(extra)extra(t,gait,bounce,happy)
  }
  root.userData.update(0,false,false)
  return root
}

// Bunny: cream cardstock with long hinged ears, blush inner fold and a honey bow.
function bunny(root){
  const feet=sides.map(s=>hinge(root,s*.145,.135,.06,s,g=>{
    ball(g,C.card2,0,-.05,.07,.115,.085,.19,12)
    ball(g,C.milk,0,-.06,.17,.075,.052,.062,9)
  }))
  const bob=group(root)
  bake(bob,g=>{
    ball(g,C.card,0,.42,0,.235,.268,.205,18)
    ball(g,C.milk,0,.395,.145,.155,.195,.085,16)
    for(const s of sides){
      const loop=ball(g,C.honey,s*.065,.555,.198,.062,.05,.028,9)
      loop.rotation.z=s*.42
    }
    ball(g,C.gold,0,.555,.214,.042,.042,.03,8)
    for(const s of sides)ball(g,C.honey,s*.228,.55,.035,.038,.038,.026,8)
  })
  const arms=sides.map(s=>hinge(bob,s*.225,.552,.03,s,g=>{
    ball(g,C.card,s*.05,-.14,0,.083,.165,.088,12)
    ball(g,C.milk,s*.068,-.265,.015,.066,.068,.068,10)
  }))
  arms.forEach((a,i)=>a.rotation.z=sides[i]*.24)
  const tail=hinge(bob,0,.345,-.18,0,g=>{
    ball(g,C.milk,0,.015,-.075,.115,.108,.10,12)
  })
  const head=group(bob,0,.69,.02)
  bake(head,g=>{
    ball(g,C.card,0,.225,.01,.305,.27,.265,20)
    ball(g,C.milk,0,.165,.215,.155,.115,.09,14)
    ball(g,C.honey,0,.395,.208,.05,.048,.024,9)
    for(const s of sides)eye(g,s*.112,.275,.244,.038)
    cheeks(g,.185,.20,.20,.062,.02)
    ball(g,C.berry,0,.20,.30,.038,.03,.028,9)
    smile(g,.172,.292,.042,.017,.01)
  })
  const ears=sides.map(s=>hinge(head,s*.135,.415,-.02,s,g=>{
    box(g,C.card,s*.03,.24,0,.155,.47,.078,.03)
    ball(g,C.blush,s*.03,.235,.052,.052,.175,.02,10)
    box(g,C.honey,s*.03,.075,.006,.16,.055,.082,.022)
  }))
  ears.forEach((e,i)=>e.rotation.z=sides[i]*.08)
  return finish(root,{bob,head,ears,arms,feet,tail,hop:.05,tailAmp:.18,headNod:.035})
}
// Fox: coral folded cardstock, milk muzzle and tail tip, inked paper ear tips.
function fox(root){
  const feet=sides.map(s=>hinge(root,s*.15,.135,.06,s,g=>{
    ball(g,C.cocoa,0,-.045,.065,.118,.085,.20,12)
    ball(g,C.milk,0,-.055,.155,.078,.05,.062,9)
  }))
  const bob=group(root)
  bake(bob,g=>{
    ball(g,C.coral,0,.42,0,.235,.265,.20,18)
    ball(g,C.milk,0,.405,.14,.158,.20,.088,16)
    for(const s of sides)ball(g,C.honey,s*.228,.55,.03,.038,.038,.026,8)
  })
  const arms=sides.map(s=>hinge(bob,s*.225,.552,.03,s,g=>{
    ball(g,C.coral,s*.05,-.135,0,.083,.155,.088,12)
    ball(g,C.cocoa,s*.065,-.255,.015,.068,.07,.07,10)
  }))
  arms.forEach((a,i)=>a.rotation.z=sides[i]*.26)
  const tail=hinge(bob,0,.33,-.15,0,g=>{
    ball(g,C.coral,0,.07,-.08,.12,.15,.13,14)
    ball(g,C.coral,0,.21,-.14,.135,.16,.125,14)
    ball(g,C.milk,0,.36,-.16,.105,.125,.095,14)
  })
  tail.rotation.x=.05
  const head=group(bob,0,.69,.02)
  bake(head,g=>{
    ball(g,C.coral,0,.22,.01,.305,.255,.255,20)
    for(const s of sides){
      const fluff=ball(g,C.milk,s*.21,.125,.115,.12,.10,.09,12)
      fluff.rotation.z=s*.32
    }
    ball(g,C.milk,0,.15,.225,.132,.10,.095,14)
    for(const s of sides)eye(g,s*.112,.262,.236,.038)
    cheeks(g,.17,.19,.20,.055,.018)
    ball(g,C.ink,0,.185,.317,.037,.029,.028,9)
    smile(g,.155,.308,.042,.015,.01)
  })
  const ears=sides.map(s=>hinge(head,s*.185,.395,-.02,s,g=>{
    cyl(g,C.coral,0,.20,0,0,.118,.40,8)
    cyl(g,C.ink,0,.37,0,0,.048,.10,8)
    cyl(g,C.blush,0,.175,.06,0,.062,.29,7)
  }))
  ears.forEach((e,i)=>{e.rotation.z=sides[i]*.18;e.rotation.x=-.04})
  return finish(root,{bob,head,ears,arms,feet,tail,hop:.048,tailAmp:.3,tailAxis:'y',headNod:.03})
}
// Panda: milk body with an ink paper shrug, round ears and a bamboo sprig.
function panda(root){
  const feet=sides.map(s=>hinge(root,s*.155,.135,.06,s,g=>{
    ball(g,C.ink,0,-.045,.065,.125,.088,.20,12)
    ball(g,C.milk,0,-.06,.155,.08,.052,.062,9)
  }))
  const bob=group(root)
  bake(bob,g=>{
    ball(g,C.milk,0,.42,0,.24,.265,.205,18)
    ball(g,C.ink,0,.535,0,.252,.128,.216,16)
    ball(g,C.milk,0,.365,.145,.15,.175,.085,14)
    for(const s of sides)ball(g,C.honey,s*.23,.50,.045,.036,.036,.025,8)
  })
  const arms=sides.map(s=>hinge(bob,s*.235,.55,.03,s,g=>{
    ball(g,C.ink,s*.052,-.135,0,.088,.16,.092,12)
    ball(g,C.ink,s*.068,-.26,.02,.072,.076,.072,10)
    if(s===1){
      stick(g,C.leaf2,[.07,-.26,.06],[.13,-.01,.15],.017)
      const l1=ball(g,C.leaf,.145,.01,.16,.028,.115,.016,8); l1.rotation.z=-.5
      const l2=ball(g,C.leaf,.072,-.015,.16,.026,.10,.015,8); l2.rotation.z=.45
      ball(g,C.honey,.10,-.11,.125,.03,.032,.03,6)
    }
  }))
  arms.forEach((a,i)=>a.rotation.z=sides[i]*.28)
  const tail=hinge(bob,0,.355,-.185,0,g=>{ball(g,C.milk,0,.02,-.075,.10,.092,.09,12)})
  const head=group(bob,0,.69,.02)
  bake(head,g=>{
    ball(g,C.milk,0,.225,.01,.335,.288,.285,20)
    for(const s of sides){
      const patch=ball(g,C.ink,s*.125,.26,.238,.095,.125,.046,14)
      patch.rotation.z=-s*.34
      ball(g,C.milk,s*.122,.258,.283,.043,.052,.022,10)
      ball(g,C.ink,s*.122,.258,.30,.024,.028,.014,8)
      ball(g,C.milk,s*.112,.272,.307,.012,.013,.007,6)
    }
    ball(g,C.milk,0,.148,.285,.135,.10,.08,14)
    ball(g,C.ink,0,.185,.352,.04,.03,.028,9)
    smile(g,.155,.35,.042,.015,.01)
    cheeks(g,.13,.19,.245,.06,.018)
  })
  const ears=sides.map(s=>hinge(head,s*.255,.43,-.02,s,g=>{
    ball(g,C.ink,s*.018,.06,0,.115,.115,.062,14)
  }))
  ears.forEach((e,i)=>e.rotation.z=sides[i]*.02)
  return finish(root,{bob,head,ears,arms,feet,tail,hop:.048,tailAmp:.2,headNod:.032,headTurn:.045})
}
// Whale: upright chubby cardstock whale with side flippers, a fluke and a spout.
function whale(root){
  const feet=sides.map(s=>hinge(root,s*.13,.115,.08,s,g=>{
    ball(g,C.sky,0,-.035,.05,.10,.075,.16,12)
    ball(g,C.milk,0,-.045,.155,.062,.04,.05,9)
  }))
  const bob=group(root)
  bake(bob,g=>{
    ball(g,C.sky2,0,.56,0,.33,.43,.29,22)
    ball(g,C.milk,0,.42,.135,.245,.31,.185,18)
    const ridge=ball(g,C.sky,0,.88,-.20,.07,.15,.09,10)
    ridge.rotation.x=-.42
  })
  const arms=sides.map(s=>hinge(bob,s*.285,.56,.02,s,g=>{
    const fin=ball(g,C.sky,s*.13,-.06,0,.155,.075,.055,12)
    fin.rotation.z=s*.18
    ball(g,C.sky3,s*.11,-.06,.045,.12,.03,.018,9)
    ball(g,C.honey,s*.01,.01,.055,.032,.032,.024,7)
  }))
  arms.forEach((a,i)=>a.rotation.z=-sides[i]*.34)
  const tail=hinge(bob,0,.31,-.16,0,g=>{
    ball(g,C.sky2,0,.02,-.05,.10,.09,.11,12)
    for(const s of sides){
      const fluke=ball(g,C.sky,s*.12,.09,-.175,.155,.045,.085,12)
      fluke.rotation.z=s*.32
    }
    ball(g,C.milk,0,-.02,-.10,.085,.045,.09,10)
  })
  tail.rotation.x=.08
  const head=group(bob,0,.56,0)
  bake(head,g=>{
    for(const s of sides)eye(g,s*.155,.095,.238,.048)
    cheeks(g,.02,.186,.245,.06,.02)
    smile(g,-.055,.288,.06,.02,.011)
  })
  const spout=hinge(bob,0,.95,-.02,0,g=>{
    ball(g,C.mint,0,.115,0,.05,.075,.05,10)
    ball(g,C.sky,-.085,.085,.01,.04,.058,.04,9)
    ball(g,C.sky,.085,.085,.01,.04,.058,.04,9)
    ball(g,C.milk,0,.05,0,.085,.028,.085,10)
  })
  return finish(root,{
    bob,head,arms,feet,tail,tailAxis:'x',tailAmp:.3,hop:.045,headNod:.025,headTurn:.05,
    extra:(t,gait,bounce,happy)=>{
      const puff=happy?Math.max(0,Math.sin(t*6)):0
      spout.scale.set(1+.12*puff+.04*Math.sin(t*2.4),1+.42*puff+.05*Math.sin(t*2.4),1+.12*puff)
      spout.rotation.z=.06*Math.sin(t*3.1)+.1*puff
    }
  })
}
// Dino: leaf green cardstock with honey paper spikes and a plated sand belly.
function dino(root){
  const feet=sides.map(s=>hinge(root,s*.16,.135,.06,s,g=>{
    ball(g,C.leaf2,0,-.045,.065,.125,.085,.20,12)
    ball(g,C.milk,0,-.06,.155,.08,.05,.062,9)
  }))
  const bob=group(root)
  bake(bob,g=>{
    ball(g,C.leaf,0,.43,0,.245,.27,.21,18)
    ball(g,C.sand,0,.375,.145,.168,.205,.092,16)
    for(const [y,w] of [[.29,.22],[.355,.26],[.42,.22]]){
      box(g,C.card2,0,y,.228,w,.024,.022,.008)
    }
    const p1=cyl(g,C.honey,0,.585,-.17,0,.075,.19,8); p1.rotation.x=-.5
    const p2=cyl(g,C.honey,0,.40,-.215,0,.08,.15,8); p2.rotation.x=-.95
    for(const s of sides)ball(g,C.honey,s*.228,.545,.035,.036,.036,.026,8)
  })
  const arms=sides.map(s=>hinge(bob,s*.235,.545,.04,s,g=>{
    ball(g,C.leaf,s*.04,-.105,.02,.073,.125,.078,12)
    ball(g,C.leaf2,s*.055,-.21,.045,.055,.06,.058,10)
  }))
  arms.forEach((a,i)=>a.rotation.z=sides[i]*.3)
  const tail=hinge(bob,0,.26,-.14,0,g=>{
    ball(g,C.leaf,0,0,-.06,.145,.14,.12,14)
    ball(g,C.leaf,0,.09,-.14,.115,.115,.10,12)
    ball(g,C.leaf2,0,.19,-.20,.078,.082,.075,12)
    const s1=cyl(g,C.honey,0,.145,-.10,0,.055,.115,8); s1.rotation.x=-.45
    const s2=cyl(g,C.honey,0,.25,-.17,0,.045,.095,8); s2.rotation.x=-.55
  })
  const head=group(bob,0,.70,.03)
  bake(head,g=>{
    ball(g,C.leaf,0,.22,.02,.315,.26,.27,20)
    ball(g,C.leaf,0,.14,.225,.20,.145,.17,16)
    ball(g,C.sand,0,.068,.22,.165,.085,.15,14)
    for(const s of sides){
      ball(g,C.ink2,s*.055,.19,.382,.016,.012,.01,6)
      eye(g,s*.152,.298,.24,.05)
    }
    cheeks(g,.172,.23,.06,.018)
    smile(g,.092,.342,.06,.02,.011)
    for(const [sy,sz,sh,rx] of [[.49,-.03,.17,0],[.455,-.145,.14,-.35],[.385,-.235,.12,-.8]]){
      const spike=cyl(g,C.leafSpike,0,sy,sz,0,.07*(sh/.17),sh,8)
      spike.rotation.x=rx
    }
  })
  return finish(root,{bob,head,arms,feet,tail,tailAxis:'y',tailAmp:.24,hop:.05,headNod:.03})
}

const makers={bunny,fox,panda,whale,dino}

export function createPaperPartner(id='bunny'){
  if(!Object.hasOwn(makers,id))id='bunny'
  const root=group()
  root.name='paper-'+id
  return makers[id](root)
}
