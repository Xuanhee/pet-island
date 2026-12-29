import test from 'node:test'
import assert from 'node:assert/strict'
import {mapPositions} from '../src/atlas.js'
import {places} from '../src/journey.js'

test('all destinations remain tappable when the bank, workshop and balloon cluster at the coast',()=>{
  for(const [width,height] of [[320,568],[390,844],[568,320],[844,390],[768,1024],[1280,800]]){
    const small=width<=550||height<=490
    const titleWidth=width<680?260:354
    const header={left:(width-titleWidth)/2,right:(width+titleWidth)/2,top:12,bottom:76}
    const scale=width/Math.max(61,width/height*40)
    for(const current of Object.keys(places)){
      const markers=Object.entries(places).map(([id,{point:[x,y,z],name}])=>({
        id,x:width/2+x*scale,y:height/2+((z+11.87)*Math.sin(.634)-y*Math.cos(.634))*scale-(id==='fountain'?45:0),
        w:small?43+15*name.length:60+18*name.length,h:small?38:49,here:id===current,prize:id==='fountain'
      }))
      const layout=mapPositions(markers,width,height,header)
      const occupied=[header]
      for(const {id,w,h} of markers){
        const [x,y]=layout[id],msg=width+'×'+height+' '+current+' / '+id
        assert.ok(x>=w/2&&x<=width-w/2&&y>=h/2&&y<=height-h/2,msg)
        for(const r of occupied)assert.ok(x-w/2>=r.right||x+w/2<=r.left||y-h/2>=r.bottom||y+h/2<=r.top,msg)
        occupied.push({left:x-w/2,right:x+w/2,top:y-h/2,bottom:y+h/2})
      }
    }
  }
})
