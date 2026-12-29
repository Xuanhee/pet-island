import {group,ball,box,cyl,stick,batch} from './shapes.js'

// Wild critters for pet brawls. Same folded-cardstock build as the paper
// partners so each critter stays disposable while ears, tails and heads move.
const C={
  card:0xfff6de, card2:0xf1dfbc, milk:0xfffdf6, cream:0xffe8c4,
  honey:0xffc13d, gold:0xf2a52e,
  ink:0x34252f, ink2:0x4b3742,
  blush:0xff9d90, berry:0xf46a5c,
  brown:0xa9653c, brown2:0x7f4626, cocoa:0x7d4a37,
  amber:0xe08a3e, apricot:0xf2b27a,
  steel:0x9aa3ad, steel2:0x6f7884, charcoal:0x4a4f57,
  sand:0xffe0ad,
  coral:0xf26a55, coral2:0xe0523f, coralDark:0xc64333,
  snow:0xf8f5ec, wing:0xb7c4d1, wingDark:0x8493a5,
  grape:0xb893e8, grapeDark:0x895fc9,
  leaf:0x7cc45c, leaf2:0x62aa51, leafDark:0x4a8f45
}
const sides=[-1,1]

function bake(parent,draw){
  const g=group()
  draw(g)
  parent.add(batch(g))
  return parent
}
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
  const hop=rig.hop??.045, tailAmp=rig.tailAmp??.2, tailAxis=rig.tailAxis||'y'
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
    bob.rotation.z=.04*step*gait+.02*Math.sin(t*1.9)*(happy?1.4:1)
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
      const flop=.05*Math.abs(step)*gait+.10*bounce+.026*Math.sin(t*3.1+s*1.3)
      e.rotation.z=b.z+s*flop
      e.rotation.x=b.x-.09*gait-.13*bounce+.035*Math.sin(t*2.4+s)
    })
    if(head){
      const b=headBase
      head.rotation.x=b.x+(rig.headNod??.03)*Math.sin(t*2.2)-.04*bounce
      head.rotation.y=b.y+(rig.headTurn??.06)*Math.sin(t*1.3)
      head.rotation.z=b.z+.04*Math.sin(t*1.7)-.03*step*gait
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

// Hedgehog: cream face and belly, folded brown paper spikes across its back.
function hedgehog(root){
  const feet=sides.map(s=>hinge(root,s*.13,.12,.05,s,g=>{
    ball(g,C.brown2,0,-.04,.06,.10,.07,.16,12)
    ball(g,C.cream,0,-.05,.14,.06,.04,.05,9)
  }))
  const bob=group(root)
  bake(bob,g=>{
    ball(g,C.brown2,0,.42,0,.29,.27,.25,18)
    ball(g,C.cream,0,.38,.14,.20,.18,.13,16)
    for(const [x,y,z,rx,rz,len] of [
      [0,.66,-.02,-.25,0,.20],
      [-.14,.60,-.05,-.45,.35,.18],[.14,.60,-.05,-.45,-.35,.18],
      [-.22,.47,-.10,-.72,.52,.17],[.22,.47,-.10,-.72,-.52,.17],
      [0,.52,-.17,-.92,0,.19]
    ]){
      const sp=cyl(g,C.brown,x,y,z,0,.075,len,7)
      sp.rotation.x=rx;sp.rotation.z=rz
    }
  })
  const arms=sides.map(s=>hinge(bob,s*.265,.45,.04,s,g=>{
    ball(g,C.brown2,s*.04,-.07,.02,.07,.11,.075,10)
    ball(g,C.cream,s*.055,-.16,.03,.055,.055,.05,8)
  }))
  arms.forEach((a,i)=>a.rotation.z=sides[i]*.3)
  const head=group(bob,0,.42,.15)
  bake(head,g=>{
    ball(g,C.cream,0,.12,.03,.245,.205,.20,18)
    ball(g,C.cream,0,.075,.17,.15,.115,.10,14)
    for(const s of sides)eye(g,s*.095,.17,.20,.040)
    cheeks(g,.095,.18,.165,.055,.018)
    ball(g,C.ink2,0,.115,.265,.034,.028,.026,9)
    smile(g,.085,.258,.036,.014,.009)
    const tuft=cyl(g,C.brown,0,.32,.01,0,.075,.14,7)
    tuft.rotation.x=-.15
  })
  const ears=sides.map(s=>hinge(head,s*.175,.27,-.03,s,g=>{
    ball(g,C.brown,s*.02,.035,0,.075,.08,.045,10)
    ball(g,C.blush,s*.02,.03,.035,.042,.045,.02,9)
  }))
  ears.forEach((e,i)=>e.rotation.z=sides[i]*.16)
  const tail=hinge(bob,0,.34,-.22,0,g=>{ball(g,C.brown,0,.02,-.05,.07,.075,.07,10)})
  return finish(root,{bob,head,ears,arms,feet,tail,hop:.04,tailAmp:.16,headNod:.03,headTurn:.05})
}

// Squirrel: amber cardstock with a big folded tail and a little acorn.
function squirrel(root){
  const feet=sides.map(s=>hinge(root,s*.14,.12,.06,s,g=>{
    ball(g,C.brown2,0,-.04,.06,.105,.075,.18,12)
    ball(g,C.cream,0,-.05,.155,.07,.045,.055,9)
  }))
  const bob=group(root)
  bake(bob,g=>{
    ball(g,C.amber,0,.40,0,.225,.245,.19,18)
    ball(g,C.cream,0,.375,.135,.15,.185,.085,16)
  })
  const arms=sides.map(s=>hinge(bob,s*.215,.54,.04,s,g=>{
    ball(g,C.amber,s*.045,-.11,.02,.075,.14,.08,12)
    ball(g,C.cream,s*.06,-.225,.045,.06,.06,.055,10)
    if(s===1){
      ball(g,C.brown,.075,-.255,.075,.055,.07,.05,10)
      ball(g,C.card,.075,-.20,.075,.06,.028,.052,9)
      stick(g,C.brown2,[.075,-.30,.075],[.075,-.335,.08],.012)
    }
  }))
  arms.forEach((a,i)=>a.rotation.z=sides[i]*.3)
  const tail=hinge(bob,0,.30,-.16,0,g=>{
    ball(g,C.amber,0,.02,-.07,.11,.12,.10,12)
    ball(g,C.amber,0,.17,-.15,.145,.155,.12,14)
    ball(g,C.amber,0,.34,-.19,.155,.16,.12,14)
    ball(g,C.cream,0,.48,-.17,.10,.115,.085,12)
  })
  tail.rotation.x=.06
  const head=group(bob,0,.64,.03)
  bake(head,g=>{
    ball(g,C.amber,0,.20,.01,.275,.24,.245,20)
    ball(g,C.cream,0,.13,.20,.145,.11,.095,14)
    for(const s of sides)eye(g,s*.105,.235,.225,.038)
    cheeks(g,.15,.18,.18,.055,.018)
    ball(g,C.ink,0,.165,.30,.036,.028,.026,9)
    smile(g,.14,.292,.038,.015,.009)
    for(const s of sides){
      const tuft=cyl(g,C.brown,s*.10,.40,.05,0,.045,.12,7)
      tuft.rotation.z=-s*.28
    }
  })
  const ears=sides.map(s=>hinge(head,s*.175,.34,-.02,s,g=>{
    box(g,C.amber,s*.025,.10,0,.11,.22,.06,.022)
    ball(g,C.blush,s*.025,.09,.04,.04,.085,.018,9)
  }))
  ears.forEach((e,i)=>e.rotation.z=sides[i]*.18)
  return finish(root,{bob,head,ears,arms,feet,tail,hop:.055,tailAmp:.22,headNod:.03})
}

// Raccoon: grey cardstock, ink mask and a striped ring tail.
function raccoon(root){
  const feet=sides.map(s=>hinge(root,s*.14,.12,.06,s,g=>{
    ball(g,C.charcoal,0,-.04,.06,.11,.075,.18,12)
    ball(g,C.cream,0,-.05,.155,.07,.045,.055,9)
  }))
  const bob=group(root)
  bake(bob,g=>{
    ball(g,C.steel,0,.40,0,.23,.25,.195,18)
    ball(g,C.cream,0,.375,.135,.155,.19,.085,16)
    for(const s of sides)ball(g,C.steel2,s*.22,.52,.035,.036,.036,.026,8)
  })
  const arms=sides.map(s=>hinge(bob,s*.22,.53,.04,s,g=>{
    ball(g,C.steel,s*.045,-.11,.02,.075,.14,.08,12)
    ball(g,C.charcoal,s*.06,-.225,.03,.06,.062,.055,10)
  }))
  arms.forEach((a,i)=>a.rotation.z=sides[i]*.28)
  const tail=hinge(bob,0,.30,-.15,0,g=>{
    ball(g,C.charcoal,0,.02,-.07,.095,.095,.085,12)
    ball(g,C.steel,0,.12,-.15,.12,.12,.10,12)
    ball(g,C.charcoal,0,.24,-.21,.125,.125,.10,12)
    ball(g,C.steel,0,.35,-.23,.115,.115,.095,12)
    ball(g,C.charcoal,0,.44,-.22,.085,.085,.075,10)
  })
  tail.rotation.x=.07
  const head=group(bob,0,.65,.03)
  bake(head,g=>{
    ball(g,C.steel,0,.20,.01,.285,.245,.25,20)
    const frost=cyl(g,C.cream,0,.34,.06,0,.12,.16,8)
    frost.rotation.x=-.2
    for(const s of sides){
      const mask=ball(g,C.charcoal,s*.108,.225,.205,.105,.085,.05,12)
      mask.rotation.z=-s*.28
      ball(g,C.milk,s*.108,.228,.252,.045,.048,.022,10)
      ball(g,C.ink,s*.108,.226,.272,.025,.028,.014,8)
      ball(g,C.milk,s*.098,.24,.281,.012,.012,.007,6)
      const ear=cyl(g,C.steel2,s*.19,.42,-.02,0,.10,.22,8)
      ear.rotation.z=-s*.34
      const inner=cyl(g,C.cream,s*.185,.405,.01,0,.055,.15,7)
      inner.rotation.z=-s*.34
    }
    ball(g,C.cream,0,.115,.235,.14,.105,.10,14)
    cheeks(g,.10,.18,.15,.055,.018)
    ball(g,C.ink,0,.155,.315,.042,.032,.028,9)
    smile(g,.125,.306,.04,.015,.01)
  })
  return finish(root,{bob,head,arms,feet,tail,tailAxis:'x',tailAmp:.24,hop:.048,headNod:.03,headTurn:.05})
}

// Boar: chunky brown cardstock, honey snout, little cream tusks and a mane.
function boar(root){
  const feet=sides.map(s=>hinge(root,s*.15,.115,.06,s,g=>{
    cyl(g,C.brown2,0,-.035,.06,.085,.075,.15,10)
    ball(g,C.charcoal,0,-.075,.155,.07,.035,.055,9)
  }))
  const bob=group(root)
  bake(bob,g=>{
    ball(g,C.brown,0,.42,0,.265,.26,.22,18)
    ball(g,C.apricot,0,.385,.15,.165,.18,.09,16)
    for(const [y,z,len,rx] of [[.63,-.06,.17,-.35],[.56,-.15,.17,-.7],[.47,-.215,.15,-1]]){
      const mane=cyl(g,C.brown2,0,y,z,0,.075,len,7)
      mane.rotation.x=rx
    }
  })
  const arms=sides.map(s=>hinge(bob,s*.245,.50,.04,s,g=>{
    ball(g,C.brown,s*.045,-.09,.02,.08,.125,.085,12)
    ball(g,C.brown2,s*.055,-.195,.035,.065,.065,.06,10)
  }))
  arms.forEach((a,i)=>a.rotation.z=sides[i]*.3)
  const tail=hinge(bob,0,.40,-.21,0,g=>{
    ball(g,C.brown,0,.02,-.06,.055,.055,.07,10)
    ball(g,C.brown2,0,.09,-.10,.045,.045,.055,9)
  })
  const head=group(bob,0,.66,.05)
  bake(head,g=>{
    ball(g,C.brown,0,.19,.01,.30,.255,.26,20)
    ball(g,C.apricot,0,.105,.23,.155,.115,.10,14)
    for(const s of sides){
      ball(g,C.ink2,s*.06,.095,.325,.022,.03,.016,8)
      const tusk=cyl(g,C.cream,s*.125,.06,.245,0,.034,.13,7)
      tusk.rotation.z=-s*.36;tusk.rotation.x=.14
      const tuskBase=ball(g,C.cream,s*.125,.025,.24,.04,.035,.03,8)
      tuskBase.rotation.z=-s*.3
      eye(g,s*.135,.255,.215,.038)
      stick(g,C.brown2,[s*.185,.335,.21],[s*.09,.315,.24],.016)
    }
    cheeks(g,.09,.18,.21,.055,.018)
    ball(g,C.brown2,0,.135,.325,.065,.05,.035,10)
    smile(g,.05,.27,.02,.008,.008)
    const earL=cyl(g,C.brown,-.25,.43,-.03,0,.10,.25,8)
    earL.rotation.z=.62;earL.rotation.x=-.1
    const earR=cyl(g,C.brown,.25,.43,-.03,0,.10,.25,8)
    earR.rotation.z=-.62;earR.rotation.x=-.1
    const innerL=cyl(g,C.blush,-.245,.415,.01,0,.05,.16,7)
    innerL.rotation.z=.62;innerL.rotation.x=-.1
    const innerR=cyl(g,C.blush,.245,.415,.01,0,.05,.16,7)
    innerR.rotation.z=-.62;innerR.rotation.x=-.1
  })
  return finish(root,{bob,head,arms,feet,tail,tailAxis:'x',tailAmp:.18,hop:.042,headNod:.035,headTurn:.045})
}

// Deer: apricot cardstock with cream spots, folded paper antlers and big ears.
function deer(root){
  const feet=sides.map(s=>hinge(root,s*.14,.12,.06,s,g=>{
    ball(g,C.brown2,0,-.04,.06,.105,.075,.18,12)
    ball(g,C.cream,0,-.05,.155,.07,.045,.055,9)
  }))
  const bob=group(root)
  bake(bob,g=>{
    ball(g,C.apricot,0,.42,0,.225,.255,.19,18)
    ball(g,C.cream,0,.385,.135,.15,.195,.085,16)
    for(const [x,y] of [[-.10,.47],[.07,.51],[.14,.40]])ball(g,C.milk,x,y,.155,.042,.048,.018,9)
  })
  const arms=sides.map(s=>hinge(bob,s*.215,.55,.04,s,g=>{
    ball(g,C.apricot,s*.045,-.11,.02,.075,.14,.08,12)
    ball(g,C.brown2,s*.06,-.225,.04,.058,.06,.055,10)
  }))
  arms.forEach((a,i)=>a.rotation.z=sides[i]*.28)
  const tail=hinge(bob,0,.36,-.18,0,g=>{ball(g,C.cream,0,.02,-.06,.08,.085,.075,12)})
  const head=group(bob,0,.68,.03)
  bake(head,g=>{
    ball(g,C.apricot,0,.20,.01,.27,.23,.235,20)
    ball(g,C.cream,0,.125,.20,.135,.10,.095,14)
    for(const s of sides)eye(g,s*.105,.225,.21,.038)
    cheeks(g,.135,.175,.175,.055,.018)
    ball(g,C.ink2,0,.15,.295,.038,.03,.026,9)
    smile(g,.12,.285,.038,.015,.009)
    for(const s of sides){
      const spot=ball(g,C.milk,s*.145,.33,.06,.04,.035,.018,8)
      spot.rotation.z=-s*.3
    }
  })
  const ears=sides.map(s=>hinge(head,s*.22,.31,-.03,s,g=>{
    const ear=ball(g,C.apricot,s*.09,.06,0,.12,.075,.04,12)
    ear.rotation.z=s*.35
    const inner=ball(g,C.blush,s*.085,.055,.035,.075,.045,.018,10)
    inner.rotation.z=s*.35
  }))
  ears.forEach((e,i)=>e.rotation.z=sides[i]*.14)
  const antlers=sides.map(s=>hinge(head,s*.10,.38,-.02,s,g=>{
    stick(g,C.cream,[0,0,0],[s*.04,.15,-.02],.028)
    stick(g,C.cream,[s*.04,.15,-.02],[s*.015,.29,-.01],.024)
    stick(g,C.cream,[s*.035,.11,-.01],[s*.13,.18,0],.02)
    stick(g,C.cream,[s*.02,.22,-.01],[s*.09,.27,.01],.018)
  }))
  antlers.forEach(a=>a.userData.side=0)
  return finish(root,{bob,head,ears,arms,feet,tail,hop:.055,tailAmp:.2,headNod:.035,headTurn:.05})
}

// Crab: coral cardstock shell, stalk eyes and two big paper pincers.
function crab(root){
  const feet=[]
  for(const s of sides)for(const [x,z] of [[.29,.17],[.32,0],[.29,-.16]]){
    feet.push(hinge(root,s*x,.17,z,s,g=>{
      ball(g,C.coralDark,s*.06,-.03,0,.09,.04,.055,8)
      ball(g,C.coral2,s*.12,-.075,0,.052,.034,.042,7)
    }))
  }
  const bob=group(root)
  bake(bob,g=>{
    ball(g,C.coral,0,.33,0,.40,.27,.31,18)
    ball(g,C.cream,0,.29,.15,.27,.17,.13,16)
    for(const [x,y,z] of [[-.18,.44,-.05],[.16,.46,-.02],[0,.50,-.12]]){
      ball(g,C.coral2,x,y,z,.06,.04,.04,9)
    }
    for(const s of sides){
      stick(g,C.coralDark,[s*.15,.52,.11],[s*.16,.64,.13],.022)
      ball(g,C.milk,s*.16,.67,.14,.075,.08,.065,10)
      eye(g,s*.16,.67,.195,.032)
    }
    cheeks(g,.30,.26,.23,.06,.02)
    smile(g,.31,.32,.05,.022,.01)
  })
  const arms=sides.map(s=>hinge(bob,s*.33,.34,.05,s,g=>{
    ball(g,C.coral,s*.08,-.04,.03,.09,.08,.085,10)
    ball(g,C.coral,s*.20,.02,.05,.115,.085,.10,12)
    ball(g,C.coral2,s*.185,-.14,.07,.095,.055,.085,10)
    ball(g,C.coralDark,s*.26,.02,.09,.045,.04,.045,8)
  }))
  arms.forEach((a,i)=>a.rotation.z=sides[i]*.32)
  return finish(root,{bob,arms,feet,hop:.03,headNod:0,headTurn:0})
}

// Gull: snow-white cardstock, folded grey wings and a little honey beak.
function gull(root){
  const feet=sides.map(s=>hinge(root,s*.11,.17,.04,s,g=>{
    stick(g,C.gold,[0,0,0],[0,-.10,.01],.022,.024,6)
    ball(g,C.honey,s*.01,-.13,.06,.065,.03,.095,10)
  }))
  const bob=group(root)
  bake(bob,g=>{
    ball(g,C.snow,0,.42,0,.235,.28,.205,18)
    ball(g,C.milk,0,.38,.13,.155,.19,.085,16)
    for(const [x,y] of [[-.10,.50],[.09,.52],[0,.56]]) ball(g,C.wing,x,y,-.17,.055,.04,.03,8)
  })
  const arms=sides.map(s=>hinge(bob,s*.19,.55,-.02,s,g=>{
    const wing=ball(g,C.wing,s*.035,-.13,-.02,.065,.20,.15,14)
    wing.rotation.z=s*.12
    ball(g,C.wingDark,s*.06,-.27,-.03,.045,.09,.11,12)
    ball(g,C.snow,s*.03,-.09,.05,.05,.10,.10,10)
  }))
  // Tucked rather than spread, so a resting gull reads as standing.
  arms.forEach((a,i)=>a.rotation.z=-sides[i]*.30)
  const tail=hinge(bob,0,.34,-.16,0,g=>{
    const fan=ball(g,C.wing,0,.04,-.09,.11,.09,.16,12)
    fan.rotation.x=.25
    ball(g,C.snow,0,.02,-.13,.07,.055,.13,12)
  })
  const head=group(bob,0,.66,.05)
  bake(head,g=>{
    ball(g,C.snow,0,.16,.01,.215,.19,.19,20)
    for(const s of sides)eye(g,s*.09,.19,.185,.036)
    cheeks(g,.12,.155,.155,.05,.016)
    ball(g,C.honey,0,.125,.225,.075,.048,.105,10)
    ball(g,C.gold,0,.10,.285,.028,.024,.035,8)
  })
  return finish(root,{bob,head,arms,feet,tail,tailAxis:'x',tailAmp:.18,hop:.05,headNod:.03,headTurn:.08})
}

// Octopus: lavender paper mantle with a soft face and curling suction-cup arms.
function octopus(root){
  const bob=group(root)
  bob.position.y=-.05
  bake(bob,g=>{
    ball(g,C.grape,0,.52,0,.33,.31,.30,18)
    ball(g,C.grapeDark,0,.35,0,.27,.14,.25,16)
    ball(g,C.cream,0,.50,.14,.25,.22,.14,16)
    for(const s of sides){
      ball(g,C.milk,s*.12,.56,.25,.105,.115,.065,12)
      eye(g,s*.12,.56,.30,.045)
    }
    cheeks(g,.44,.235,.205,.06,.022)
    smile(g,.42,.285,.06,.024,.011)
    ball(g,C.grape,0,.77,-.01,.15,.09,.13,12)
    ball(g,C.grapeDark,0,.83,-.02,.07,.05,.07,10)
  })
  const arms=[]
  for(const s of sides){
    arms.push(hinge(bob,s*.26,.34,.02,s,g=>{
      ball(g,C.grape,s*.07,-.06,0,.085,.085,.08,12)
      ball(g,C.grape,s*.13,-.14,.03,.07,.07,.07,11)
      ball(g,C.grapeDark,s*.15,-.21,.08,.055,.045,.055,10)
      ball(g,C.grapeDark,s*.11,-.24,.13,.04,.035,.045,9)
      for(const [x,y,z] of [[.08,-.14,.075],[.11,-.21,.115]]) ball(g,C.milk,s*x,y,z,.018,.018,.018,6)
    }))
    arms.push(hinge(bob,s*.12,.30,.17,s,g=>{
      ball(g,C.grape,s*.04,-.06,.05,.07,.07,.07,11)
      ball(g,C.grapeDark,s*.06,-.14,.10,.05,.05,.055,10)
      ball(g,C.grapeDark,s*.03,-.20,.14,.038,.034,.04,9)
      ball(g,C.milk,s*.045,-.13,.155,.017,.017,.017,6)
    }))
  }
  arms.forEach((a,i)=>{
    a.rotation.z=sides[Math.floor(i/2)]*(i%2?.10:.20)
  })
  return finish(root,{bob,arms,hop:.045,headNod:0,headTurn:0})
}

// Frog: lime cardstock, big dome eyes and strong folded back legs.
function frog(root){
  const feet=sides.map(s=>hinge(root,s*.20,.16,.0,s,g=>{
    ball(g,C.leafDark,s*.05,-.02,-.04,.10,.10,.14,12)
    ball(g,C.leaf2,s*.02,-.09,.10,.10,.045,.15,12)
  }))
  const bob=group(root)
  bake(bob,g=>{
    ball(g,C.leaf,0,.32,0,.30,.25,.25,18)
    ball(g,C.cream,0,.28,.12,.21,.17,.13,16)
    for(const [x,y,z] of [[-.14,.48,-.06],[.12,.50,-.08],[0,.53,-.12]]){
      ball(g,C.leafDark,x,y,z,.055,.035,.04,9)
    }
  })
  const arms=sides.map(s=>hinge(bob,s*.24,.40,.08,s,g=>{
    ball(g,C.leaf,s*.05,-.07,.02,.065,.09,.07,11)
    ball(g,C.leaf2,s*.07,-.15,.06,.06,.055,.06,10)
  }))
  arms.forEach((a,i)=>a.rotation.z=sides[i]*.26)
  const head=group(bob,0,.46,.04)
  bake(head,g=>{
    ball(g,C.leaf,0,.08,.03,.25,.16,.21,18)
    for(const s of sides){
      ball(g,C.leaf,s*.15,.20,.02,.115,.11,.10,12)
      ball(g,C.milk,s*.15,.21,.105,.082,.082,.07,12)
      eye(g,s*.15,.21,.172,.034)
    }
    cheeks(g,.02,.19,.165,.055,.018)
    smile(g,.04,.245,.07,.026,.011)
    for(const s of sides)ball(g,C.ink2,s*.032,.115,.242,.016,.012,.012,7)
  })
  return finish(root,{bob,head,arms,feet,hop:.06,headNod:.035,headTurn:.05})
}

// Owl: cocoa-brown cardstock, cream belly, big paper eye discs and ear tufts.
function owl(root){
  const feet=sides.map(s=>hinge(root,s*.11,.10,.05,s,g=>{
    ball(g,C.gold,s*.02,-.02,.03,.065,.035,.09,10)
    for(const dx of [-.03,0,.03]) ball(g,C.amber,s*.02+dx,-.045,.11,.02,.018,.035,7)
  }))
  const bob=group(root)
  bake(bob,g=>{
    ball(g,C.brown,0,.42,0,.28,.32,.24,18)
    ball(g,C.cream,0,.38,.145,.19,.23,.10,16)
    for(const [x,y] of [[-.09,.36],[.08,.30],[0,.48]]) ball(g,C.apricot,x,y,.205,.05,.035,.025,9)
  })
  const arms=sides.map(s=>hinge(bob,s*.27,.52,.02,s,g=>{
    const wing=ball(g,C.brown2,s*.03,-.12,-.01,.075,.21,.14,14)
    wing.rotation.z=s*.1
    ball(g,C.cocoa,s*.05,-.26,-.02,.05,.10,.11,12)
  }))
  arms.forEach((a,i)=>a.rotation.z=sides[i]*.16)
  const tail=hinge(bob,0,.27,-.17,0,g=>{
    const fan=ball(g,C.brown2,0,.05,-.08,.14,.10,.15,12)
    fan.rotation.x=.22
    ball(g,C.cocoa,0,.10,-.13,.09,.07,.12,10)
  })
  const head=group(bob,0,.74,.04)
  bake(head,g=>{
    ball(g,C.brown,0,.18,.01,.31,.26,.26,20)
    for(const s of sides){
      ball(g,C.cream,s*.13,.21,.22,.115,.115,.05,14)
      eye(g,s*.13,.21,.262,.046)
      ball(g,C.brown2,s*.13,.32,.19,.09,.03,.05,9)
    }
    cheeks(g,.10,.23,.18,.055,.018)
    const beak=box(g,C.honey,0,.14,.27,.085,.085,.055,.012)
    beak.rotation.z=Math.PI/4
    ball(g,C.gold,0,.09,.30,.038,.04,.035,8)
  })
  const ears=sides.map(s=>hinge(head,s*.20,.38,-.01,s,g=>{
    const tuft=ball(g,C.brown2,s*.04,.06,0,.08,.13,.055,12)
    tuft.rotation.z=-s*.35
    ball(g,C.apricot,s*.06,.13,.02,.04,.05,.03,9)
  }))
  ears.forEach((e,i)=>e.rotation.z=sides[i]*.18)
  return finish(root,{bob,head,ears,arms,feet,tail,tailAxis:'x',tailAmp:.16,hop:.045,headNod:.02,headTurn:.16})
}

const makers={hedgehog,squirrel,raccoon,boar,deer,crab,gull,octopus,frog,owl}

export function createWildCritter(species='hedgehog'){
  if(!Object.hasOwn(makers,species))species='hedgehog'
  const root=group()
  root.name='wild-'+species
  return makers[species](root)
}
