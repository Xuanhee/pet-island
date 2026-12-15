import './title.css'
import {icon} from './icons.js'
import {islandName,normalizeName} from './profile.js'

// The letters are drawn as paths so they keep their rounded shapes and
// spacing even if a tablet has no local Chinese display typeface.
const letterforms={
  '爪': ['M80 10Q56 18 22 20Q24 66 7 86 M49 21V86 M71 20Q76 61 93 83', 18,
    'M21 29V44 M41 13Q61 11 74 6 M45 34V48 M70 33L72 44'],
  '岛': ['M39 3L31 17 M22 48V17H78V32Q78 42 64 37 M39 30L45 35 M22 48H92L89 81Q88 97 74 90 M10 66V84H60V67 M35 63V82', 11.8,
    'M20 24V34 M41 14H60 M67 45H84 M87 59L86 70 M7 66V75']
}

const candy={
  melon:['ff98a6','ff566e','ee3945','b92f3e'],
  mango:['ffdf4d','ffad19','ff8214','cb5812'],
  lagoon:['65f1c4','28caab','07a89d','0b827e']
}

function logo(title){
  const gradients=Object.entries(candy).map(([key,[a,b,c]])=>
    '<linearGradient id="pawtitle-'+key+'" gradientUnits="userSpaceOnUse" x1="50" x2="50" y1="3" y2="92">'+
    '<stop stop-color="#'+a+'"/><stop offset=".48" stop-color="#'+b+'"/><stop offset="1" stop-color="#'+c+'"/></linearGradient>'
  ).join('')
  const letters=[
    ['爪',162,101,1.17,-8,'melon'],
    ['爪',290,90,1.19,1,'mango'],
    ['岛',418,100,1.17,7,'lagoon']
  ]
  function drawLayer(kind){
    return letters.map(([char,x,y,s,a,color])=>{
      const [path,w,glints]=letterforms[char]
      const outline=candy[color][3]
      const stroke=(c,width,rise=0)=>'<path transform="translate(0 '+rise+')" d="'+path+'" stroke="'+c+'" stroke-width="'+width+'"/>'
      const art=kind==='border' ? stroke('#9b5129',w+36,-1)+stroke('#9b5129',w+37,6) :
        kind==='rim' ? stroke('#efb55d',w+31,6)+stroke('#fff1c3',w+31,2) :
        kind==='face' ? stroke('#fffdf0',w+27,-1) :
        stroke('#'+outline,w+1,3.85)+stroke('url(#pawtitle-'+color+')',w)+
          '<path d="'+glints+'" stroke="#fff6cf" stroke-opacity=".72" stroke-width="'+(w*.219)+'"/>'
      return '<g transform="translate('+x+' '+y+') rotate('+a+') scale('+s+') translate(-50 -50)">'+art+'</g>'
    }).join('')
  }
  const sparkle=(x,y,s)=>'<g class="welcome-glint" transform="translate('+x+' '+y+') scale('+s+')"><path fill="#ffce31" stroke="#ffffe4" stroke-width="4" d="M0-21Q3-3 17 0Q3 3 0 21Q-3 3-17 0Q-3-3 0-21Z"/></g>'
  return `<svg class="welcome-logo" viewBox="0 0 580 200" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${title}" stroke-linecap="round" stroke-linejoin="round">
    <title>${title}</title>
    <defs>${gradients}</defs>
    <g fill="none">
      ${drawLayer('border')}
      <path d="M95 116Q289 62 480 116" stroke="#9b5129" stroke-width="80"/>
      ${drawLayer('rim')}
      <path d="M94 119Q289 65 480 119" stroke="#fff2c0" stroke-width="72"/>
      ${drawLayer('face')}
      <path d="M95 116Q289 62 480 116" stroke="#fffdf0" stroke-width="71"/>
      ${drawLayer('ink')}
    </g>
    <g transform="translate(57 116) rotate(-17) scale(.94)">
      <path fill="#efb968" stroke="#995027" stroke-width="5" d="M-38 7C-67-6-54-34-34-30C-39-53-15-61-3-48C11-63 37-53 33-32C57-35 61-10 43 5C56 41 29 63 2 53C-27 61-57 46-38 7Z"/>
      <path fill="#fffcef" d="M-35 9C-60-10-49-34-27-27C-31-50-10-58-3-43C14-59 35-47 29-26C55-32 57-9 37 5C50 37 29 54 2 45C-24 54-47 39-35 9Z"/>
      <g fill="#ff7981" stroke="#dd4652" stroke-width="3">
        <ellipse cx="-34" cy="-9" rx="8.8" ry="11.9" transform="rotate(-24 -34 -9)"/>
        <ellipse cx="-13" cy="-27" rx="9.4" ry="13" transform="rotate(-11 -13 -27)"/>
        <ellipse cx="12" cy="-28" rx="9.7" ry="12.8" transform="rotate(11 12 -28)"/>
        <ellipse cx="33" cy="-10" rx="8.4" ry="12.1" transform="rotate(23 33 -10)"/>
        <path d="M0-6C14-6 33 16 30 27C26 43 9 33 0 33C-10 33-25 43-30 27C-33 15-12-6 0-6Z"/>
      </g>
      <path stroke="#ffcbb5" stroke-width="5" fill="none" d="M-16-32L-16-28M9-34L8-31 M-18 14L-11 7"/>
    </g>
    <g transform="translate(524 118) rotate(13) scale(.93)">
      <path fill="#8bdb46" stroke="#559023" stroke-width="4" d="M-7-18Q-38-61 8-70Q22-36-7-18M7-18Q11-59 43-57Q54-29 7-18M16 19Q48 0 54 35Q29 47 16 19"/>
      <path stroke="#c5f165" stroke-width="5" fill="none" d="M-5-45L-2-55 M22-37L32-45"/>
      ${Array.from({length:6},(_,j)=>'<ellipse cx="0" cy="-23" rx="17" ry="22" fill="#fff4cd" stroke="#ad5923" stroke-width="5" transform="rotate('+j*60+')"/>').join('')}
      ${Array.from({length:6},(_,j)=>'<ellipse cx="0" cy="-22" rx="16.7" ry="20" fill="#fffdf2" transform="rotate('+j*60+')"/>').join('')}
      <circle r="18" fill="#ffc823" stroke="#eb8713" stroke-width="4"/>
      <path d="M-10-6L-6-10" stroke="#fff69f" stroke-width="5"/>
    </g>
    ${sparkle(76,36,.95)}${sparkle(221,26,.68)}${sparkle(361,22,.83)}${sparkle(499,38,.67)}
  </svg>`
}
function play(){
  const letters='M106 82V36H122C143 36 143 64 122 64H106 M158 36V82H184 M198 82L217 36L236 82 M205 68H229 M246 36L264 60L282 36 M264 60V82'
  return `<svg class="welcome-play-face" viewBox="0 0 340 132" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round">
    <defs>
      <linearGradient id="welcome-sun" x1="0" x2="0" y1="0" y2="1">
        <stop stop-color="#fff98a"/><stop offset=".42" stop-color="#ffdf43"/>
        <stop offset=".68" stop-color="#ffcc20"/><stop offset="1" stop-color="#ffac19"/>
      </linearGradient>
    </defs>
    <rect x="4" y="5" width="332" height="122" rx="61" fill="#c26a18" stroke="#975225" stroke-width="5"/>
    <rect x="6" y="3" width="328" height="118" rx="59" fill="#ff9132" stroke="#fff4c8" stroke-width="6"/>
    <rect x="11" y="5" width="318" height="106" rx="53" fill="url(#welcome-sun)" stroke="#ffe06b" stroke-width="4"/>
    <path d="M28 39Q39 16 68 16H258" fill="none" stroke="#ffffcc" stroke-width="7"/>
    <path d="M281 18Q291 20 297 25" stroke="#fffab5" stroke-width="6"/>
    <path d="M55 37Q47 33 47 44V81Q47 91 56 86L84 68Q91 63 83 57Z" stroke="#e87515" stroke-width="4" fill="#fffcda"/>
    <path d="M55 34Q47 30 47 41V78Q47 88 56 83L84 65Q91 60 83 54Z" stroke="#fff6d3" stroke-width="2" fill="#fffdf2"/>
    <g fill="none" stroke-width="14">
      <path d="${letters}" stroke="#ffed82" stroke-width="16" transform="translate(0 3.5)"/>
      <path d="${letters}" stroke="#7a3b19"/>
    </g>
    <path d="M31 72Q29 66 30 60 M305 69L307 61" stroke="#ffef73" stroke-width="6"/>
  </svg>`
}

export function titleScreen(profile){
  const name=normalizeName(profile?.name)
  const title=islandName({name})
  const owner=title==='爪爪岛' ? '' : `<span class="welcome-owner" aria-hidden="true">${name}的</span>`
  return `<div class="welcome-brand${owner?' named':''}">${owner}${logo(title)}</div>
  <button type="button" class="welcome-parents" data-act="parents">${icon('lock')}家长</button>
  <div class="welcome-audio">
    <button data-act="introSound" aria-label="开关音乐">${icon('sound')}${icon('mute')}</button>
    <span>轻点听音乐</span>
  </div>
  <div class="welcome-loading" role="status" aria-label="伙伴们来了">
    ${icon('paw')}${icon('paw')}${icon('paw')}
  </div>
  <div class="welcome-skip"><button data-act="skip" aria-label="跳过动画">跳过<svg viewBox="0 0 28 20" aria-hidden="true"><path fill="currentColor" d="M1 3Q1 0 4 2L14 9Q16 10 14 12L4 19Q1 21 1 18ZM14 3Q14 0 17 2L27 9Q29 10 27 12L17 19Q14 21 14 18Z"/></svg></button></div>
  <div class="welcome-start"><button data-act="enter" aria-label="PLAY">${play()}</button></div>`
}
