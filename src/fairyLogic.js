// Indexes in each phrase refer to the bells on screen, low to high.
const notes=[
  ['爱心',523.25,'#ff7088','#b32859','M24 43C19 39 3 28 3 16A11 11 0 0 1 24 12A11 11 0 0 1 45 16C45 28 29 39 24 43Z'],
  ['树叶',587.33,'#6ede95','#078265','M41 4Q44 45 12 38L5 45L3 42L10 35Q-3 15 41 4ZM13 34Q26 26 35 12Q16 26 13 34Z'],
  ['星星',659.25,'#ffcb44','#d67712','M24 2L31 16L46 18L35 29L38 45L24 37L10 45L13 29L2 18L17 16Z'],
  ['水滴',783.99,'#52dafa','#1762c4','M24 3Q42 22 41 29A17 17 0 0 1 7 29Q6 22 24 3Z'],
  ['月亮',880,'#ca91ff','#7745c8','M33 4A21 21 0 1 0 45 32A19 19 0 0 1 33 4Z']
]
export const logicTitles={
  1:['听一声','一来一回','看图敲','听两声','小回音','三音小曲','四颗铃铛','尾音回响','四音小调','森林音乐会'],
  5:['冰上小桥','双冰桥','拐个弯','雪谷转弯','转两下','冰梯小径','雪山阶梯','冰晶长廊','绕过雪峰','城堡归途']
}
export function logicLines(){
  return ['先听，再照着敲。','轮到你啦！','点冰块转一转，接通小路，帮小兔回家。',
    ...notes.map(([name])=>'敲'+name+'风铃'),
    ...[1,2,3].map(n=>'点亮起来的冰块，转'+n+'次。')]
}
// First follow a glowing bell, then match icons, then recall a short tune.
// A melody never requires two quick taps on the same bell.
const music=[
  {bells:[0,2],tunes:['0','1'],guide:true},
  {bells:[0,2],tunes:['01','10'],guide:true},
  {bells:[0,2,3],tunes:['01','02','10','12','20','21'],pictures:true},
  {bells:[0,2,3],tunes:['01','02','10','12','20','21']},
  {bells:[0,2,3],tunes:['010','020','101','121','202','212']},
  {bells:[0,2,3],tunes:['012','021','102','120','201','210']},
  {bells:[0,1,2,3],tunes:['023','210','320','123','032','132','213','301']},
  {bells:[0,1,2,3],tunes:['0121','1232','3212','2101','0232','3121','1303','2313']},
  {bells:[0,1,2,3],tunes:['0123','3210','0213','3120','2031','1320','0312','1023']},
  {bells:[0,1,2,3,4],tunes:['0234','4320','3412','2143','0321','1340','4210','1234']}
]
const pick=(items,random)=>items[Math.floor(random()*items.length)]
export function chimesForLevel(level,random=Math.random){
  const {bells,tunes}=music[level]
  return {bells:bells.slice(),sequence:Array.from(pick(tunes,random),Number)}
}

// Each route is a walk on a rectangular grid, numbered in reading order.
// Keep the entrance on the left and the castle on the right when reflecting it.
const snowBend=[[4,5,6,2,3],[4,5,1,2,3]]
const stairs=[[10,11,6,7,2,3,4],[10,11,12,7,8,3,4]]
// "twice" counts bends needing a second tap. The other displaced tiles
// take one tap, so the number of turns doesn't jump when the route changes.
const mazes=[
  {cols:3,rows:1,shuffle:1,paths:[[0,1,2]]},
  {cols:4,rows:1,shuffle:2,paths:[[0,1,2,3]]},
  {cols:4,rows:2,shuffle:2,paths:snowBend},
  {cols:4,rows:2,shuffle:3,paths:snowBend},
  {cols:4,rows:3,shuffle:3,twice:1,paths:[[8,9,5,1,2,3],[8,9,10,6,2,3]]},
  {cols:5,rows:3,shuffle:4,twice:1,paths:[[10,11,6,1,2,3,4],[10,11,12,7,2,3,4]]},
  {cols:5,rows:3,shuffle:4,twice:2,paths:stairs},
  {cols:5,rows:3,shuffle:5,twice:2,paths:stairs},
  {cols:5,rows:3,shuffle:5,twice:3,paths:[[10,11,6,1,2,3,8,13,14]]},
  {cols:6,rows:3,shuffle:6,twice:3,paths:[[12,13,7,1,2,3,9,15,16,17],[12,13,14,8,2,3,4,10,16,17]]}
]
// Directions run clockwise from north. A straight track repeats after two turns.
function trace(board){
  const {cells,path,cols}=board
  const lit=[path[0]]
  let i=path[0],out=1
  while(true){
    const j=i+[-cols,1,cols,-1][out]
    if(!cells[j]||lit.includes(j)||Math.abs(j%cols-i%cols)>1)break
    const enter=(out+2)%4
    if(j===path.at(-1)){
      if(enter===3)lit.push(j)
      break
    }
    const {turn,straight}=cells[j],a=turn%4,b=(a+(straight?2:1))%4
    if(enter!==a&&enter!==b)break
    lit.push(j)
    out=enter===a?b:a
    i=j
  }
  board.lit=lit
  board.solved=lit.at(-1)===path.at(-1)
}

export function createIce(level,random=Math.random){
  const {cols,rows,shuffle,twice=0,paths}=mazes[level]
  const reflected=random()<.5
  const path=pick(paths,random).map(i=>reflected?(rows-1-Math.floor(i/cols))*cols+i%cols:i)
  const cells=Array(rows*cols).fill(null)
  cells[path[0]]={fixed:true}
  cells[path.at(-1)]={fixed:true}
  const movable=path.slice(1,-1)
  movable.forEach((i,k)=>{
    const dirs=[-cols,1,cols,-1]
    const a=dirs.indexOf(path[k]-i),b=dirs.indexOf(path[k+2]-i)
    const straight=Math.abs(a-b)===2
    const target=straight?a%2:(a+1)%4===b?a:b
    cells[i]={straight,target,turn:target}
  })
  for(let k=0;k<shuffle;k++){
    const i=pick(k<twice?movable.filter(n=>!cells[n].straight):movable,random)
    movable.splice(movable.indexOf(i),1)
    const cell=cells[i]
    const steps=k<twice?2:1
    cell.turn=(cell.target+4-steps)%4
  }
  const board={cols,rows,path,cells}
  trace(board)
  return board
}
export function turnIce(board,i){
  const cell=board.cells[i]
  if(board.solved||!Number.isInteger(i)||!cell||cell.fixed)return false
  cell.turn++
  trace(board)
  return true
}
export function iceHint(board){
  if(board.solved)return null
  for(const i of board.path){
    const cell=board.cells[i]
    if(cell.fixed)continue
    const times=(cell.target+4-cell.turn%4)%(cell.straight?2:4)
    if(times)return {index:i,times}
  }
  return null
}

const grove=`<svg class="fl-backdrop" viewBox="0 0 900 500" preserveAspectRatio="none" aria-hidden="true">
  <defs>
    <g id="fl-canopy">
      <path fill="#fff39b" d="M0 0H350Q328 57 251 43Q223 103 144 84Q132 163 69 151Q53 221 0 206Z"/>
      <path fill="#a4db74" d="M0 0H316Q288 38 235 29Q196 81 122 58Q103 130 46 116Q24 171 0 161Z"/>
      <path fill="#52b987" d="M0 0H172Q159 31 84 34Q74 77 0 97Z"/>
      <path fill="none" stroke="#915432" stroke-width="15" d="M-10 149Q65 75 228 97"/>
      <path fill="#6bc472" stroke="#459f69" stroke-width="3" d="M71 103Q60 51 15 51Q17 92 71 103M85 100Q122 68 163 80Q125 114 85 100M69 104Q98 111 94 161Q57 142 69 104"/>
      <g fill="#fff6d6"><circle cx="146" cy="61" r="10"/><circle cx="139" cy="70" r="10"/><circle cx="153" cy="72" r="10"/></g>
      <circle cx="146" cy="68" r="6" fill="#ff9226"/>
    </g>
    <g id="fl-hedge"><path fill="#bfe78d" d="M0 500V308Q81 306 87 391Q155 348 196 423Q277 382 330 456Q394 432 451 476V500Z"/>
      <path fill="#72cf97" d="M0 500V371Q69 360 74 431Q191 396 209 478Q295 435 350 500Z"/>
      <path fill="#49b290" d="M0 500V408Q42 426 51 453Q83 426 137 450L113 475Q162 466 175 500Z"/>
      <path fill="#ffffa3" d="M45 463Q48 476 62 479Q48 481 45 496Q42 482 29 479Q42 476 45 463M218 420L222 429L231 432L222 435L218 444L214 435L205 432L214 429Z"/>
    </g>
  </defs>
  <use href="#fl-canopy"/><use href="#fl-canopy" transform="translate(900) scale(-1 1)"/>
  <use href="#fl-hedge"/><use href="#fl-hedge" transform="translate(900) scale(-1 1)"/>
</svg>`

function badge(note){
  const [, ,light,dark,shape]=notes[note]
  return `<svg aria-hidden="true" viewBox="0 0 48 48"><path d="${shape}" fill="${light}" fill-rule="evenodd" stroke="${dark}" stroke-width="3" stroke-linejoin="round"/></svg>`
}
const watchAndTap=`<svg class="fl-watch" viewBox="0 0 48 48" aria-hidden="true">
  <path d="M2 24Q24 -9 46 24Q24 57 2 24Z" fill="#fff" stroke="#5c4a72" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="24" cy="24" r="11" fill="#29afbf"/><circle cx="24" cy="24" r="7" fill="#34457b"/>
  <circle cx="27" cy="20" r="3.5" fill="#fff"/>
</svg>
<svg class="fl-tap" viewBox="0 0 48 48" aria-hidden="true">
  <path d="M17 6V2M7 10L4 7M27 10L30 7M6 19H2M28 19H32" fill="none" stroke="#f18322" stroke-width="3.5" stroke-linecap="round"/>
  <path d="M13 29V16A4 4 0 0 1 21 16V24Q25 20 29 25Q33 23 36 27Q43 26 41 34L37 45H16L5 33Q3 26 9 27Z" fill="#ffdb80" stroke="#984822" stroke-width="3" stroke-linejoin="round"/>
</svg>`
function bell(note,k){
  const [name,,light,dark,shape]=notes[note],id='fl-glass'+note
  return `<button type="button" class="fl-bell" style="--fl-color:${light};--fl-edge:${dark};--fl-drop:${k*2}%" data-bell="${k}" aria-label="${name}风铃">
    <span class="fl-cord"></span>
    <svg class="fl-chime" viewBox="0 0 160 264" aria-hidden="true">
      <defs>
        <radialGradient id="${id}" cx=".3" cy=".21" r=".86">
          <stop stop-color="white"/><stop offset=".35" stop-color="${light}"/>
          <stop offset=".83" stop-color="${dark}"/><stop offset="1" stop-color="${light}"/>
        </radialGradient>
        <linearGradient id="${id}rim">
          <stop stop-color="#ef8c21"/><stop offset=".26" stop-color="#fffbc0"/>
          <stop offset=".55" stop-color="#ffc83d"/><stop offset=".82" stop-color="#f08820"/><stop offset="1" stop-color="#ffe979"/>
        </linearGradient>
      </defs>
      <g stroke-linejoin="round" stroke-linecap="round">
        <circle cx="80" cy="21" r="13" stroke="#ac5c2a" stroke-width="10" fill="none"/>
        <circle cx="80" cy="21" r="13" stroke="#ffda61" stroke-width="6" fill="none"/>
        <path d="M55 38Q80 12 105 38L102 51H58Z" fill="url(#${id}rim)" stroke="#bd641e" stroke-width="3"/>
        <ellipse cx="80" cy="146" rx="66" ry="18" fill="${dark}" stroke="#924328" stroke-width="4"/>
        <path d="M80 137V242" fill="none" stroke="#b65c25" stroke-width="5"/>
        <path d="M80 137V242" fill="none" stroke="#ffea77" stroke-width="2"/>
        <circle cx="80" cy="163" r="13" fill="url(#${id}rim)" stroke="#be681e" stroke-width="3"/>
        <path d="M13 143C37 112 11 36 80 36S123 112 147 143Q80 120 13 143Z" fill="url(#${id})" stroke="${dark}" stroke-width="4"/>
        <path d="M25 113Q38 129 51 112Q65 129 80 113Q95 129 109 112Q122 129 135 113" fill="none" stroke="#fff5ce" stroke-width="3" opacity=".75"/>
        <path d="M10 151Q5 138 24 134Q80 120 136 134Q156 139 150 151Q80 136 10 151Z" fill="url(#${id}rim)" stroke="#bd641e" stroke-width="3"/>
        <path d="M44 69Q50 54 67 51M39 85L38 91" stroke="#fff" stroke-width="7" fill="none" opacity=".85"/>
        <path d="${shape}" transform="translate(54 58) scale(1.09)" fill="#fffde0" stroke="${dark}" stroke-width="2.5"/>
        <g transform="translate(52 182) scale(1.16)">
          <path d="${shape}" fill="url(#${id})" fill-rule="evenodd" stroke="#fff9ce" stroke-width="7"/>
          <path d="${shape}" fill="url(#${id})" fill-rule="evenodd" stroke="${dark}" stroke-width="2.6"/>
        </g>
        <circle cx="80" cy="243" r="7" fill="#ffdb48" stroke="#c36f27" stroke-width="2"/>
      </g>
    </svg>
    <span class="fl-spark"></span>
  </button>`
}

function startBells(view,{level,play,tone,speak,win,afterSpeech=fn=>fn()},after,cancel){
  const {bells,sequence}=chimesForLevel(level)
  const {guide:guided,pictures}=music[level]
  view.innerHTML=`<div class="fl-scene fl-grove">${grove}
    <div class="fl-banner"><strong role="status"></strong>${watchAndTap}
      <span class="fl-beats">${sequence.map(()=>'<span></span>').join('')}</span>
    </div>
    <div class="fl-bells" style="--fl-count:${bells.length}">${bells.map(bell).join('')}</div>
  </div>`
  const title=view.querySelector('strong')
  const keys=Array.from(view.querySelectorAll('.fl-bell'))
  const beats=Array.from(view.querySelectorAll('.fl-beats > span'))
  let count=0,phase='demo',help=false
  const done=()=>count===sequence.length
  function draw(demo=-1){
    beats.forEach((slot,k)=>{
      const show=demo>=0?k<=demo:k<count||phase!=='demo'&&(guided||pictures)
      slot.innerHTML=show?badge(bells[sequence[k]]):k+1
      slot.className=k===(demo>=0?demo:count)?'fl-current':k<count&&phase!=='demo'?'fl-hit':''
    })
  }
  function ring(i,duration){
    tone(notes[bells[i]][1],1.1)
    keys[i].classList.add('fl-ring')
    after(()=>keys[i].classList.remove('fl-ring'),duration)
  }
  function guide(){
    help=false
    const i=sequence[count]
    keys[i].classList.add('fl-clue')
    title.textContent='敲'+notes[bells[i]][0]+'风铃'
    speak(title.textContent)
  }
  function listen(){
    phase='input'
    title.className='fl-input'
    keys.forEach(key=>key.disabled=false)
    draw()
    title.textContent=count?'接着敲':'轮到你啦'
    if(help)guide()
    else{
      if(guided)keys[sequence[count]].classList.add('fl-clue')
      if(!count)speak('轮到你啦！')
    }
  }
  function playBeat(k){
    if(k===sequence.length)return listen()
    draw(k)
    ring(sequence[k],750)
    after(()=>playBeat(k+1),960)
  }
  function demo(initial=false){
    if(done())return
    cancel()
    phase='demo'
    help=false
    title.className='fl-demo'
    title.textContent='看一看，听一听'
    keys.forEach(key=>{
      key.disabled=true
      key.classList.remove('fl-ring','fl-miss','fl-clue')
    })
    draw()
    if(initial)speak('先听，再照着敲。')
    after(()=>afterSpeech(()=>playBeat(0)),initial?2150:360)
  }
  function click(event){
    const key=event.target.closest('[data-bell]')
    if(!key||phase!=='input')return
    const i=Number(key.dataset.bell)
    phase='pause'
    if(i!==sequence[count]){
      key.classList.add('fl-miss')
      title.textContent='再试一试'
      play('retry')
      after(()=>{
        key.classList.remove('fl-miss')
        phase='input'
        guide()
      },570)
      return
    }
    key.classList.remove('fl-clue')
    ring(i,375)
    count++
    draw()
    title.textContent=done()?'真好听！':'接着敲'
    if(done()){
      title.className=''
      keys.forEach(key=>key.disabled=true)
      after(win,810)
    }else after(()=>{
      phase='input'
      if(guided)keys[sequence[count]].classList.add('fl-clue')
    },190)
  }
  demo(true)
  return {click,repeat:()=>demo(),hint(){
    if(done())return
    if(phase==='demo')help=true
    else guide()
  }}
}

const tundra=`<svg class="fl-backdrop" viewBox="0 0 900 500" preserveAspectRatio="none" aria-hidden="true">
  <defs>
    <g id="fl-hills">
      <path fill="#f4ffff" d="M0 127L68 42L123 134L156 101L296 275L372 174L451 293V500H0Z"/>
      <path fill="#b3dafb" d="M0 127L32 87L38 116L69 91L102 122L98 92L126 143L162 114L180 148L153 129L137 172L296 275L372 174L451 293V500H0Z"/>
      <path fill="#98baef" d="M0 234L67 139L166 286L260 217L345 327L451 311V500H0Z"/>
      <path fill="#e6faff" d="M0 268Q104 188 302 379L451 356V500H0Z"/>
      <path fill="#b8d9ff" d="M0 421Q78 390 170 463Q294 412 451 459V500H0Z"/>
      <path fill="#f2fcff" d="M0 434Q159 419 222 476Q343 446 451 481V500H0Z"/>
    </g>
    <g id="fl-pine" stroke-linejoin="round">
      <path fill="#477fbe" d="M45 0L17 65H27L9 95H21L0 139Q45 157 90 139L69 95H81L63 65H73Z"/>
      <path fill="#f2ffff" d="M45 0L17 65Q38 62 46 50Q58 63 73 65ZM23 71L9 95Q32 96 45 82Q58 96 81 95L67 71Q45 88 23 71M17 104L0 139Q20 141 45 129Q66 142 90 139L73 104Q45 121 17 104"/>
    </g>
  </defs>
  <use href="#fl-hills"/><use href="#fl-hills" transform="translate(900) scale(-1 1)"/>
  <use href="#fl-pine" x="-10" y="267"/><use href="#fl-pine" transform="translate(52 341) scale(.7)"/>
  <use href="#fl-pine" x="820" y="272"/><use href="#fl-pine" transform="translate(778 345) scale(.7)"/>
</svg>`
const castle=`<svg class="fl-castle" viewBox="0 0 100 100" aria-hidden="true">
  <g stroke-linejoin="round" stroke-width="3">
    <path fill="#ff6599" stroke="#a32b69" d="M50 29V5L74 11L50 17"/>
    <path fill="#fff" stroke="#457cc5" d="M34 78V43H66V78Z"/>
    <path fill="#a68bff" stroke="#544aa0" d="M26 45L50 18L74 45Z"/>
    <path fill="#73ecff" stroke="#457cc5" d="M9 86V61H31V72H69V61H91V86Z"/>
    <path fill="#8b76e4" stroke="#544aa0" d="M4 63L20 40L36 63ZM64 63L80 40L96 63Z"/>
    <path fill="#5c599c" stroke="#fff" d="M39 88V78A11 11 0 0 1 61 78V88Z"/>
    <path fill="#ffdc55" stroke="#dc8130" d="M50 41L58 52L50 63L42 52Z"/>
  </g>
</svg>`
const bunny=`<svg class="fl-bunny" viewBox="0 0 100 100" aria-hidden="true">
  <ellipse cx="50" cy="92" rx="31" ry="6" fill="#4561a1" opacity=".32"/>
  <g stroke="#6c5387" stroke-width="3" stroke-linejoin="round" fill="#fff">
    <ellipse cx="50" cy="76" rx="23" ry="18"/>
    <ellipse cx="33" cy="88" rx="10" ry="6"/><ellipse cx="67" cy="88" rx="10" ry="6"/>
    <path fill="#ff779c" d="M61 68L78 80L80 69L70 63Q51 72 30 63Q27 79 61 74Z"/>
    <path d="M28 35C-1 -1 36 -13 42 30Q51 28 58 30C64 -13 101 -1 72 35C106 67 65 71 50 71S-6 67 28 35Z"/>
  </g>
  <path fill="#ffacc3" d="M30 32C13 6 30 3 36 30ZM70 32C88 5 71 4 64 30Z"/>
  <g fill="#543d6c"><ellipse cx="35" cy="49" rx="4" ry="5"/><ellipse cx="65" cy="49" rx="4" ry="5"/></g>
  <path d="M44 55Q50 63 56 55" fill="none" stroke="#794258" stroke-width="3" stroke-linecap="round"/>
  <g fill="#ffabc0"><ellipse cx="26" cy="56" rx="6" ry="4"/><ellipse cx="74" cy="56" rx="6" ry="4"/></g>
</svg>`
const crystal=`<svg class="fl-crystal" viewBox="0 0 100 100" aria-hidden="true">
  <ellipse cx="50" cy="82" rx="41" ry="10" fill="#5f81cd" opacity=".42"/>
  <path d="M8 54L20 43L35 54L40 21L56 6L72 29L67 52L84 36L94 58L77 80L32 86Z" fill="#75d6ff" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>
  <path d="M8 54L24 62L32 86ZM32 86L50 34L56 6L72 29L55 83ZM55 83L80 56L94 58L77 80Z" fill="#7e99ec"/>
  <path d="M40 21L56 6L50 34L72 29L56 6L50 34ZM67 52L84 36L80 56L94 58L84 36Z" fill="#ebfdff"/>
</svg>`
function track(d){
  return `<svg class="fl-track" viewBox="0 0 100 100" aria-hidden="true" fill="none">
    <path d="${d}" stroke="var(--fl-rail)" stroke-width="38"/>
    <path d="${d}" stroke="var(--fl-road)" stroke-width="29"/>
    <path d="${d}" stroke="#fff" stroke-width="5" stroke-dasharray="10 7"/>
  </svg>`
}
function iceTile(cell,i){
  if(!cell)return '<div class="fl-drift">'+crystal+'</div>'
  return `<button type="button" class="fl-ice" data-ice="${i}">
    ${track(cell.straight?'M50 0V100':'M50 0V24Q50 50 76 50H100')}
  </button>`
}

function startIce(view,{level,play,tone,speak,win},after){
  const board=createIce(level)
  const {cols,rows,path,cells}=board
  const position=i=>`left:${(i%cols+.5)*100/cols}%;top:${(Math.floor(i/cols)+.5)*100/rows}%`
  const tiles=cells.map((cell,i)=>{
    if(i===path[0])return '<div class="fl-ice fl-lit" aria-label="雪兔起点">'+track('M50 50H100')+'</div>'
    if(i===path.at(-1))return '<div class="fl-ice" aria-label="冰晶城堡">'+track('M0 50H50')+castle+'</div>'
    return iceTile(cell,i)
  })
  view.innerHTML=`<div class="fl-scene fl-snow">
    ${tundra}
    <div class="fl-banner">
      <svg class="fl-turn" viewBox="0 0 48 48" aria-hidden="true" stroke="#2963b1" stroke-width="6" stroke-linecap="round" fill="none"><path d="M41 19A17 17 0 1 0 39 32M41 7V20H28"/></svg>
      <strong role="status"></strong><span class="fl-progress"></span>
    </div>
    <div class="fl-floe" style="--fl-cols:${cols};--fl-rows:${rows}">${tiles.join('')}${bunny}</div>
  </div>`
  const floe=view.querySelector('.fl-floe'),title=view.querySelector('strong')
  const rabbit=view.querySelector('.fl-bunny'),progress=view.querySelector('.fl-progress')
  const task='转冰块，帮小兔回家'
  let clue=level<3?iceHint(board):null,cooling=false
  function draw(message=task){
    path.forEach(i=>{
      const tile=floe.children[i],cell=cells[i]
      tile.classList.toggle('fl-lit',board.lit.includes(i))
      if(cell.fixed)return
      const marked=clue?.index===i
      tile.classList.toggle('fl-marked',marked)
      tile.querySelector('svg').style.transform='rotate('+cell.turn*90+'deg)'
      const name=`第${1+Math.floor(i/cols)}行第${1+i%cols}列，${cell.straight?'直路':'弯路'}，点一下转动`
      tile.setAttribute('aria-label',name+(marked?'，再转'+clue.times+'次':''))
      tile.disabled=board.solved
    })
    progress.textContent=(board.lit.length-1)+' / '+(path.length-1)
    title.textContent=clue?'黄框转 '+clue.times+' 次':message
  }
  function walk(k){
    rabbit.style.cssText=position(board.lit[k])
    if(k===board.lit.length-1){
      floe.classList.add('fl-home')
      title.textContent='小兔回家啦！'
      after(win,560)
    }else after(()=>walk(k+1),185)
  }
  function click(event){
    const tile=event.target.closest('[data-ice]')
    if(!tile||cooling||board.solved)return
    const i=Number(tile.dataset.ice)
    const previous=board.lit.length
    if(!turnIce(board,i))return
    cooling=true
    after(()=>{cooling=false},165)
    const next=iceHint(board)
    clue=level<2||clue&&clue.index===next?.index?next:null
    const change=board.lit.length-previous
    if(board.solved){
      draw('接通啦！')
      play('correct')
      after(()=>walk(1),230)
    }else{
      if(change>0)tone(440*2**(board.lit.length/12),.52)
      else play(change<0?'retry':'tap')
      draw(change<0?'路断啦，再转转':task)
    }
  }
  rabbit.style.cssText=position(path[0])
  draw()
  const repeat=()=>{if(!board.solved)speak('点冰块转一转，接通小路，帮小兔回家。')}
  repeat()
  return {click,repeat,hint(){
    if(board.solved)return
    clue=iceHint(board)
    draw()
    speak('点亮起来的冰块，转'+clue.times+'次。')
  }}
}

export function startLogic(host,ctx){
  const view=host.ownerDocument.createElement('section')
  view.className='fl-logic'
  host.append(view)
  const timers=new Set()
  function after(fn,ms){
    const timer=setTimeout(()=>{timers.delete(timer);fn()},ms)
    timers.add(timer)
  }
  function cancel(){
    timers.forEach(clearTimeout)
    timers.clear()
  }
  const game=(ctx.id===1?startBells:startIce)(view,ctx,after,cancel)
  view.addEventListener('click',game.click)
  return {hint:game.hint,repeat:game.repeat,dispose(){
    cancel()
    view.removeEventListener('click',game.click)
    view.remove()
  }}
}
