import {bloomChapters} from './game.js'

// First count visible stars, then build equal groups, finally name the
// repeated addition. Every answer can still be found by counting the art.
const gardens=[
  ['数星星',2,[2],['each']],
  ['两朵花',2,[2,2],['each','sum']],
  ['补一颗',2,[2,1],['fill','sum']],
  ['两颗一组',2,[2,2,2],['each','sum']],
  ['三颗一组',3,[3,2],['fill','add','sum']],
  ['星星加法',3,[3,1,2],['fill','add','sum']],
  ['乘号初见',2,[2,2],['add','multiply','sum']],
  ['三朵星花',2,[2,1,1],['fill','multiply','sum']],
  ['三三成群',3,[3,2,2],['fill','multiply','sum']],
  ['星光花海',3,[3,2,3,2],['fill','multiply','sum']]
].map(([name,each,stars,steps],level)=>({name,each,stars,steps,level,groups:stars.length}))
export const bloomTitles=gardens.map(g=>g.name)

function question(step,{groups,each,level}){
  const total=groups*each
  switch(step){
    case 'each':
      return {ask:groups===1?'花里有几颗星？':'每朵花有几颗星？',tip:'看第一朵，一颗一颗数。',choices:level<2?[1,2]:[1,2,3],answer:each}
    case 'fill':
      return {ask:'点花补星，每朵 '+each+' 颗。',tip:'点有空星星的花，每次补一颗。'}
    case 'add':{
      const expr=Array(groups).fill(each)
      return {ask:'把星星加起来，选哪一道？',tip:'每朵写一个 '+each+'，写 '+groups+' 次。',
        choices:[expr.join(' + '),[...expr.slice(1),each-1].join(' + '),[...expr,each].join(' + ')].slice(0,groups===2?2:3),
        answer:expr.join(' + ')}
    }
    case 'multiply':
      return {ask:groups+' 个 '+each+'，用乘法怎么写？',tip:groups+' 朵花，每朵 '+each+' 颗。',
        choices:[groups+' × '+each,groups+' × '+(each-1),(groups-1)+' × '+each].slice(0,level<8?2:3),answer:groups+' × '+each}
    case 'sum':
      return {ask:groups+' 朵花，一共有几颗星？',tip:each+' 颗一组，跟着亮光数。',
        choices:level<3?[total,total-1]:[total-1,total,total+1],answer:total}
  }
}
export function bloomLines(){
  return gardens.flatMap(g=>g.steps.flatMap(step=>{
    const q=question(step,g)
    return [q.ask,q.tip]
  }))
}

// Keep the star beds dark even on the gold petals. An empty outline is one
// available space, so the child can see which flowers need another star.
function star(id,x,y,filled,order){
  const path='M0 -14Q2 -14 5 -6L13 -5Q16 -4 13 -1L8 4L9 12Q9 15 6 13L0 10L-7 13Q-10 14 -9 10L-8 4L-14 -2Q-16 -5 -12 -5L-5 -6Q-2 -14 0 -14Z'
  return `<g transform="translate(${x} ${y})">
    <g class="bloom-star ${filled?'':'bloom-empty'}" style="--order:${order}">
      <path d="${path}" fill="${filled?'url(#'+id+'star)':'#625585'}" stroke="${filled?'#ffdb79':'#fff4b9'}"
        stroke-width="1.7" ${filled?'':'stroke-dasharray="4 3"'}/>
      ${filled?'<path d="M-10 -3L-3 -4L0 -10L1 -3L-6 0Z" fill="#fffdeb"/>':''}
    </g></g>`
}

function flower(index,count,each,order,fill,guide,fresh){
  const id='bloom'+index
  const slots=each===2?[[49,64],[83,64]]:[[66,46],[49,76],[83,76]]
  const petals=Array.from({length:8},(_,k)=>`
    <g transform="rotate(${45*k} 66 63)">
      <path d="M66 58C60 53 32 23 49 9Q57 2 66 7Q77 1 84 10C100 28 71 55 66 58Z"
        fill="url(#${id}petal)" stroke="var(--rim)" stroke-width="1.5"/>
      <path d="M50 21Q51 11 59 12M74 12Q79 12 81 17" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="3"/>
      <path d="M62 42L57 25L66 35L75 19L69 42" fill="var(--rim)" opacity=".29"/>
    </g>`).join('')
  const growing=fill&&count<each
  const classes=['bloom-flower',growing?'bloom-thirsty':'',guide?'bloom-guide':'',fresh?'bloom-fresh':''].join(' ')
  const label='第'+(index+1)+'朵花，'+count+'颗星'+(growing?'，点一下补一颗':'')
  const art=`<svg viewBox="0 0 132 157" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <defs>
      <linearGradient id="${id}petal" x2="0" y2="1"><stop stop-color="var(--tip)"/><stop offset=".36" stop-color="var(--petal)"/><stop offset="1" stop-color="var(--rim)"/></linearGradient>
      <linearGradient id="${id}star" x2=".24" y2="1"><stop stop-color="#fffde3"/><stop offset=".48" stop-color="#ffe25c"/><stop offset="1" stop-color="#ff9123"/></linearGradient>
      <radialGradient id="${id}bed"><stop stop-color="#644985"/><stop offset="1" stop-color="#362952"/></radialGradient>
    </defs>
    <path d="M66 91Q62 127 68 149" fill="none" stroke="#8cd779" stroke-width="8"/>
    <path d="M66 146Q32 159 17 118Q54 116 66 146M67 151Q76 118 116 120Q102 153 67 151" fill="#49ac83" stroke="#a7ee99" stroke-width="2"/>
    <path d="M35 128L61 143M72 147L99 130" fill="none" stroke="#d0fa80" stroke-width="2.5"/>
    <g transform="rotate(${index%2?8:-8} 66 63)">${petals}</g>
    <circle cx="66" cy="63" r="39" fill="url(#${id}bed)" stroke="#fff1c3" stroke-width="3"/>
    ${slots.map(([x,y],k)=>star(id,x,y,k<count,k)).join('')}
  </svg>`
  const attrs=`class="${classes}" style="--order:${order}" aria-label="${label}"`
  return growing?`<button type="button" data-flower="${index}" ${attrs}>${art}</button>`:
    `<span role="img" ${attrs}>${art}</span>`
}

export function startBloomPuzzle(host,ctx){
  const {level}=ctx,garden=gardens[level]
  if(!garden)throw new RangeError('未知的星花关卡')
  const {each,steps,groups}=garden,counts=garden.stars.slice()
  const addition=Array(groups).fill(each).join(' + '),product=groups+' × '+each
  const view=host.ownerDocument.createElement('section')
  view.className='bloom-puzzle bloom-'+bloomChapters.findIndex(a=>a.includes(level))
  view.setAttribute('aria-label',garden.name)
  view.style.setProperty('--flowers',groups)
  const qs=steps.map(step=>{
    const q=question(step,garden)
    // Shuffle only at entry, so asking for help never moves a button.
    for(let n=(q.choices?.length||0)-1;n>0;n--){
      const j=Math.floor(Math.random()*(n+1))
      ;[q.choices[n],q.choices[j]]=[q.choices[j],q.choices[n]]
    }
    return q
  })
  let stage=0,hints=0,closed=false,winTimer
  function repeat(){
    const q=qs[stage]
    if(!closed&&q)ctx.speak(hints?q.tip:q.ask)
  }
  function paint(fresh=-1){
    const step=steps[stage],won=!step,q=qs[stage]
    const flowers=counts.map((n,i)=>flower(i,n,each,i,step==='fill',
      hints>0&&(step==='each'?i===0:step!=='fill'||n<each),fresh===i)).join('')
    let message=won?'一共 '+groups*each+' 颗星！':hints?q.tip:q.ask
    let formula='',tally=false
    if(step==='fill'){formula=counts.map(n=>`<b>${n}</b>`).join('');tally=true}
    if(step==='sum'&&hints)formula=counts.map((_,i)=>`<b style="--order:${i}">${(i+1)*each}</b>`).join('')
    if(step==='multiply')formula=addition+' = ？'
    if(step==='sum'&&!hints)formula=(level>=6?product:addition)+' = ？'
    if(step==='add'&&hints)formula=addition
    if(won&&groups>1)formula=addition+' = '+(level>=6?product+' = ':'')+groups*each
    const choices=q?.choices?.map((value,i)=>{
      const help=hints>=2&&value===q.answer?'bloom-help':''
      return `<button type="button" class="${help}" data-choice="${i}">${value}</button>`
    }).join('')||''
    view.innerHTML=`<div class="bloom-plot ${won?'bloom-won':''}">
      <div class="bloom-progress">${steps.map((_,i)=>`<i class="${i<=stage?'bloom-lit':''}"></i>`).join('')}</div>
      <div class="bloom-question" role="status"><span>${message}</span></div>
      <div class="bloom-row">${flowers}</div>
      <div class="bloom-math${tally?' bloom-tally':''}">${formula}</div>
      <div class="bloom-choices">${choices}</div>
    </div>`
  }
  function dispose(){
    if(closed)return
    closed=true
    clearTimeout(winTimer)
    view.removeEventListener('click',click)
    view.remove()
  }
  function advance(){
    stage++
    hints=0
    paint()
    if(stage===steps.length){
      ctx.play('correct')
      winTimer=setTimeout(()=>{if(!closed)ctx.win()},1450)
    }else{
      ctx.play('flutter')
      repeat()
    }
  }
  function hint(){
    if(closed||!qs[stage])return
    hints++
    paint()
    repeat()
  }
  function click(event){
    event.stopPropagation()
    const button=event.target.closest('button')
    if(!button||closed||button.disabled)return
    const data=button.dataset,q=qs[stage]
    if(!q)return
    if('flower' in data&&steps[stage]==='fill'){
      const i=Number(data.flower)
      if(!(counts[i]<each))return
      counts[i]++
      if(counts.every(n=>n===each))return advance()
      ctx.play('collect')
      paint(i)
    }else if('choice' in data&&q.choices){
      if(q.choices[Number(data.choice)]===q.answer)return advance()
      ctx.play('tap')
      hint()
    }
  }
  paint()
  host.append(view)
  view.addEventListener('click',click)
  repeat()
  return {dispose,repeat,hint,get complete(){return stage===steps.length}}
}
