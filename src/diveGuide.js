import * as T from 'three'
import {ball,box,cyl,group,mesh,batch,stick,contact} from './shapes.js'
import {diverSite} from './diving.js'
const cream=0xfff6d6,orange=0xff7b23,gold=0xffca38,sea=0x17c8b6,navy=0x11446a,ink=0x38213c,skin=0xffaf6a
function hoop(g,c,x,y,z,r,t){
  return mesh(g,new T.TorusGeometry(r,t,7,28),c,x,y,z)
}
function pack(g,x,y,z){
  cyl(g,gold,x,y,z,.114,.114,.56,14)
  for(const j of [-1,1]){
    ball(g,orange,x,y+.28*j,z,.114,.103,.114)
    cyl(g,navy,x,y+.19*j,z,.119,.119,.064,14)
  }
  cyl(g,navy,x,y+.39,z,.045,.045,.08)
}
export function diveKit({head,body,legs,hat}){
  const gear=[]
  function add(j,fn){
    const g=group()
    fn(g)
    const part=batch(g)
    j.add(part);gear.push(part)
  }
  add(head,g=>{
    for(const j of [-1,1]){
      const x=j*.203
      hoop(g,navy,x,-.027,.46,.196,.041).scale.y=.82
      hoop(g,sea,x,-.025,.493,.196,.025).scale.y=.82
      ball(g,cream,x-.081,.082,.516,.048,.016,.01).rotation.z=.39
      stick(g,navy,[j*.422,0,.42],[j*.481,.02,-.182],.043)
    }
    box(g,sea,0,0,.475,.14,.074,.072,.019)
    stick(g,sea,[.467,-.173,.344],[.55,.462,.163],.043)
    stick(g,orange,[.541,.41,.178],[.561,.553,.139],.057)
    ball(g,navy,0,-.23,.438,.107,.086,.073)
    cyl(g,gold,0,-.23,.51,.064,.064,.035).rotation.x=Math.PI/2
    stick(g,navy,[.017,-.253,.46],[.468,-.175,.35],.038)
  })
  add(body,g=>{
    ball(g,navy,0,.214,0,.28,.30,.245)
    for(const j of [-1,1]){
      pack(g,j*.157,.218,-.287)
      ball(g,sea,j*.138,.23,.184,.098,.25,.081)
    }
    box(g,gold,0,.183,.25,.157,.093,.051,.02)
  })
  for(const l of legs)add(l,g=>{
    ball(g,navy,0,-.35,.04,.137,.157,.177)
    ball(g,sea,0,-.439,.217,.156,.048,.256)
    ball(g,gold,0,-.399,.31,.06,.017,.117)
  })
  return on=>{gear.forEach(m=>m.visible=on);hat.visible=!on}
}

// A tangerine hood, a shell badge and a teal rescue buoy.
export function makeDiver(scene){
  const root=group(scene,diverSite[0],-.18,diverSite[1])
  root.rotation.y=-.35
  const body=group(),head=group(),hand=group(),flag=group()
  contact(root,2.08,1.4)
  for(const j of [-1,1]){
    ball(body,navy,.236*j,.294,0,.168,.28,.195)
    ball(body,sea,.237*j,.111,.118,.19,.117,.32)
    ball(body,gold,.24*j,.096,.317,.223,.054,.274)
    pack(body,j*.362,.853,-.277)
    ball(body,sea,j*.333,.824,.047,.156,.278,.157)
  }
  ball(body,navy,0,.731,0,.467,.511,.382,18)
  ball(body,sea,0,.81,.271,.291,.303,.137,15)
  cyl(body,orange,0,.548,0,.475,.449,.141,20).scale.z=.84
  box(body,gold,0,.549,.409,.191,.163,.071,.021)
  ball(body,cream,0,.847,.411,.137,.137,.022)
  ball(body,orange,0,.847,.425,.082,.082,.024)
  ball(body,navy,-.472,.78,.01,.142,.293,.134).rotation.z=-.48
  ball(body,orange,-.576,.546,.029,.158,.16,.166)
  hoop(body,sea,-.742,.486,.175,.382,.128).rotation.y=.48
  for(const j of [-1,1])box(body,cream,-.742,.486+j*.376,.175,.152,.263,.238,.05)
  stick(hand,navy,[0,0,0],[.216,.176,.028],.124,.105)
  ball(hand,orange,.273,.295,.056,.151,.201,.141).rotation.z=-.28
  ball(hand,orange,.158,.29,.157,.064,.1,.079)
  ball(head,orange,0,.034,0,.643,.616,.573,24)
  ball(head,gold,0,.038,.202,.625,.557,.411,21)
  ball(head,skin,0,-.018,.323,.551,.465,.331,23)
  for(const j of [-1,1]){
    const x=j*.216
    ball(head,0x573338,x,.185,.56,.101,.045,.045).rotation.z=j*.08
    ball(head,ink,x,.016,.637,.055,.083,.046)
    ball(head,cream,x-.014,.047,.679,.021)
    hoop(head,navy,x,.035,.653,.202,.043).scale.y=.813
    hoop(head,sea,x,.035,.689,.2,.024).scale.y=.813
    ball(head,cream,x-.084,.16,.719,.048,.014,.012).rotation.z=.36
    ball(head,0xf47c52,j*.347,-.137,.559,.093,.045,.04)
    ball(head,navy,j*.598,.022,.09,.078,.206,.191)
    ball(head,sea,j*.653,.033,.098,.062,.137,.145)
    ball(head,0x693725,j*.085,-.188,.635,.116,.058,.048).rotation.z=-j*.33
  }
  box(head,navy,0,.043,.669,.11,.066,.057,.016)
  ball(head,0xed7943,0,-.103,.665,.094,.07,.071)
  ball(head,ink,0,-.268,.6,.089,.063,.034)
  ball(head,0xf56769,0,-.284,.631,.061,.026,.016)
  stick(head,navy,[.56,-.16,.243],[.7,.67,.155],.048)
  stick(head,orange,[.68,.57,.167],[.718,.764,.144],.066)
  hoop(head,cream,0,.46,.406,.134,.036).rotation.x=-.576
  ball(head,sea,0,.468,.418,.123,.119,.117)
  const h=batch(head),arm=batch(hand)
  root.add(batch(body),h,arm)
  arm.position.set(.405,.922,.056)
  stick(flag,navy,[0,0,0],[0,1.84,0],.033)
  box(flag,orange,.335,1.543,0,.702,.504,.058,.028)
  box(flag,cream,.328,1.542,.036,.759,.11,.019,.009).rotation.z=-.561
  ball(flag,gold,0,1.873,0,.083)
  for(const y of [.095,.28])hoop(flag,y>.2?orange:cream,0,y,0,.236,.1).rotation.x=Math.PI/2
  const sign=batch(flag)
  sign.position.set(.976,0,-.344);root.add(sign)
  return {
    hit(ray){return root.visible&&ray.intersectObject(root,true).some(h=>h.object.castShadow)},
    update(t,hidden){
      root.visible=!hidden
      if(hidden)return
      h.position.set(0,1.62+.034*Math.sin(t*2.3),.028)
      h.rotation.set(-.32,-.06+.122*Math.sin(t*1.34),.063*Math.cos(t*1.72))
      arm.rotation.z=.32+.36*Math.sin(t*5.6)
    }
  }
}
