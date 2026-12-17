// Original miniatures. Each column lasts one eighth-note. Numbers are scale
// degrees, 8/9/a continue into the next octave, "-" ties, and "." leaves air.
// The first number in a bar is its chord. All pitches emitted below are MIDI.
const scores={
  island:{
    tonic:67,bpm:98,swing:.071,lead:'marimba',reply:'ukulele',
    bars:[
      '1 3-5.6-53','5 2--.5.27','6 6-8.6-53','4 4--.2.4.',
      '1 3.5-3.21','2 2-4-6...','5 5--.7.95','5 2---..23',
      '1 3-5.6-53','5 2-5.7-95','6 8--.6-53','4 4--.6-42',
      '2 2.4-6.84','5 7-5.2.75','1 8---5-3.','1 1---....',
      '4 6-8-9-86','1 5-3.5...','2 4-6-8-64','5 2--.5.75',
      '3 3.5-7.95','6 6-8.a-86','2 4.6-4.21','5 2---..25',
      '1 3-5.6-53','5 2--.5.27','6 6-8.6-53','4 4--.6-42',
      '2 2-4.6-84','5 5-7-9-75','1 8---5.3.','1 1---....'
    ]
  },
  home:{
    tonic:65,bpm:68,swing:0,lead:'felt',reply:'box',
    bars:[
      '1 3--5-6','1 5--3--','4 4--6-8','1 5----.',
      '6 3--6-5','2 4--2--','5 2--5-7','5 5---..',
      '1 3--5-6','1 5--3--','4 6--8-9','1 8--5--',
      '2 4--6-4','5 2--3-2','1 1-----','1 ......',
      '6 6--8-a','3 9--7--','4 8--6-4','1 5----.',
      '6 3--6-8','2 6--4--','5 5--7-9','5 7---..',
      '1 8--5-6','3 5--3--','4 4--6-8','6 3----.',
      '2 4--2-4','5 5--3-2','1 1-----','1 ......'
    ]
  },
  store:{
    tonic:63,bpm:114,swing:.14,lead:'pizz',reply:'robot',
    bars:[
      '1 5.8.5-3.','4 .46.8-6.','1 5.3.2.35','5 2-..5...',
      '6 6.8.6-3.','2 .24.6-4.','5 5.7.9.75','1 8-......',
      '1 5.8.5-3.','4 .46.8-6.','3 7.5.3.57','6 6-..3...',
      '2 4.2.4-6.','5 .57.9-7.','1 8.5.3.21','1 3-......',
      '4 .68.6.4.','5 5.7.9-7.','1 .58.5.3.','6 6--.3...',
      '2 .24.6.8.','3 7.5.3-5.','4 6.8.9.86','5 5-....25',
      '1 5.8.5-3.','4 .46.8-6.','3 7.5.3.57','6 6-..3...',
      '2 2.4.6.84','5 5.7.9.75','1 8-5.3.21','1 1-......'
    ]
  },
  library:{
    tonic:62,bpm:67,swing:0,lead:'piano',reply:'harp',
    bars:[
      '1 5---3-2-','6 3---6---','4 4---..62','5 5-----..',
      '3 7---5-3-','6 6---..35','2 4-2-4-6-','5 2----...',
      '1 5---3-2-','6 3---6---','4 8---6-4-','1 5---..35',
      '2 6-4---2-','5 5-7---9-','1 8-------','1 ........',
      '6 8---a-9-','3 7---..53','4 6---8-6-','1 5-----..',
      '2 4---6-8-','6 6---3---','4 4-6-8-9-','5 7----...',
      '1 5---3-2-','6 3---6-8-','4 6---4-2-','1 3---..13',
      '2 4-2---6-','5 5-7---2-','1 1-------','1 ........'
    ]
  }
}

const voicings={
  1:[-13,-6,-4,-2,1], 2:[-12,-5,-3,-1,2], 3:[-11,-6,-4,-2,0],
  4:[-10,-6,-3,-1,1], 5:[-9,-7,-5,-2,0], 6:[-8,-6,-4,-1,1]
}
const major=[0,2,4,5,7,9,11]
function pitch(root,degree){
  const index=degree-1,octave=Math.floor(index/7)
  return root+12*octave+major[index-7*octave]
}
export const hasMusicScene=id=>typeof id==='string'&&(id==='intro'||Object.hasOwn(scores,id))

// A long second pass varies the melody instrument, accompaniment and rests.
// Emit calls use (timbre, MIDI key, duration, peak gain, delay in seconds).
export function scoreStep(id,step,emit){
  const {tonic,bpm,bars,swing,lead,reply}=scores[id]
  const eighth=30/bpm,len=id==='home'?6:8
  const beat=step%len,measure=Math.floor(step/len)
  const bar=measure%bars.length,pass=Math.floor(measure/bars.length)%4
  const [chord,phrase]=bars[bar].split(' ')
  const shape=voicings[chord]
  const key=i=>pitch(tonic,shape[i])
  const accent=beat===0?1:beat%2?.82:.919
  const middle=bar>=16&&bar<24
  const quiet=(bar%8===7)||(pass%2===1&&bar>=14&&bar<20)
  const solo=pass%2===1&&bar>=16&&bar<20
  const voice=middle!==(pass%2===1)?reply:lead
  const tone=phrase[beat]
  if(tone!=='.'&&tone!=='-'&&!solo){
    let held=1
    while(phrase[beat+held]==='-')held++
    const length=held*eighth
    const note=pitch(tonic,parseInt(tone,16))
    const linger=id==='store'?.172:id==='island'?.397:id==='home'?.94:1.04
    emit(voice,note,length+linger,accent*(id==='store'?.083:id==='island'?.087:.072),beat%2?.008:0)
  }
  const bass=(seconds,volume,alt=false)=>emit('bass',key(0)+(alt?7:0),seconds,volume,0)
  const arpeggio=(kind,pattern,seconds,volume)=>{
    const i=pattern[beat]
    if(i!=='.')emit(kind,key(i),seconds,volume*accent,.009)
  }
  switch(id){
    case 'island':{
      if(beat===0||(!quiet&&beat===4))bass(.973,.068,beat===4)
      if(!quiet&&(beat===2||beat===6)){
        const up=beat===6&&bar%2
        for(let j=0;j<3;j++)emit('ukulele',key(up?4-j:j+2),.543,.026-.003*j,.015*j)
      }else if(beat===7&&bar%4===2&&!quiet)emit('ukulele',key(3),.358,.027,.009)
      if(quiet)arpeggio('harp','..2.3.4.',1.16,.041)
      if(beat===3&&[7,15,31].includes(bar)&&(bar+pass)%3!==0){
        emit('bird',79+(pass%2)*2,.143,.018,.068)
        emit('bird',83+(pass%2)*2,.192,.013,.283)
      }
      break
    }
    case 'home':{
      if(beat===0)bass(2.27,.057)
      arpeggio('harp',pass%2?'.23.42':'.234.3',1.44,.034)
      if(beat===0&&bar%4!==3)emit('velvet',key(2),2.684,.019,.061)
      if(beat===3&&bar%8===7)emit('box',key(4)+12,2.1,.026,.013)
      break
    }
    case 'store':{
      if(beat===0||beat===4)bass(.573,.072,beat===4)
      if(beat===2||(!quiet&&beat===6)){
        emit('pizz',key(3),.402,.032,0)
        emit('pizz',key(4),.36,.037,.018)
      }
      if(beat===3&&!quiet&&bar%2===1)emit('wood',key(2)+12,.089,.024,.011)
      if(beat===5&&bar%4===3){
        emit('robot',key(3)+12,.264,.038,.031)
        emit('robot',key(4)+12,.383,.039,.031+eighth)
      }
      if(solo)arpeggio('marimba','.2.3.4.3',.611,.061)
      break
    }
    case 'library':{
      if(beat===0)bass(2.93,.053)
      arpeggio('harp',bar%2?'.1.2..3.':'..23..4.',1.844,.034)
      if(beat===4&&!quiet)emit('felt',key(1),1.974,.035,0)
      if(beat===2&&bar%8===7){
        emit('box',key(3)+12,2.314,.029,0)
        if(pass%2===0)emit('box',key(4)+12,2.094,.022,eighth*2)
      }
      if(solo)arpeggio('box','..4..3..',2.131,.035)
      break
    }
  }
  return eighth*(beat%2?1-swing:1+swing)
}
