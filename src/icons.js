import {avatarIcon} from './avatar.js'
/* Little keepsakes for the island. All artwork is drawn in a 100-unit square.
 * A fresh gradient namespace keeps duplicates independent in inline SVGs. */
import {diveArtwork} from './diveIcons.js'
const colors = {
  chestnut: ['a95638','803c29','56271f'],
  skin: ['ffcf9c','ffdfaf','ffb47e'], straw: ['fff491','ffd364','ed963a'],
  whirl: ['0c7860','059d75','0ac283'], moss: ['cfff66','8ce63b','4dad38'],
  sunshine: ['fff689','ffcc37','ff9d18'], honey: ['ffe47d','ffb732','ea7918'],
  amber: ['ffd34c','ff941b','db5518'], toast: ['f6ae59','c96932','97462a'],
  wood: ['ecac64','c8773e','9a4e34'], earth: ['d89e60','b67840','965035'],
  shell: ['fffdf6','fff4ca','ffd994'], milk: ['ffffff','fff9ec','f1d6ad'],
  salt: ['ffffff','f1faff','c4dce1'], sky: ['94effa','49c2eb','368cd6'],
  pearl: ['ffffff','fcf9ff','dcd5ff'], opal: ['ff97d6','b292ff','52e4ff'],
  lagoon: ['a7ffea','53ddca','20b9b9'], sea: ['6ee7ec','35c3d4','1990b0'],
  jade: ['74f0b8','20c598','0c9883'], lime: ['d6f76c','8edc42','4dbb4c'],
  budgie: ['acffc9','50dfad','17b28c'], lemon: ['fffda6','ffed66','ffca39'],
  midnight: ['526c99','2e416d','1a284d'],
  clover: ['a5e950','54c353','239958'], mint: ['deffef','8be3d3','43beba'],
  blush: ['ffc1ca','ff89a3','ed5986'], berry: ['ff9086','ff5062','e5324c'],
  red: ['ff9972','ff5649','e43337'], orange: ['ffbf55','ff812b','ed4e1e'],
  apricot: ['ffdc92','ffb15f','f37a34'], peach: ['ffd6ac','ff9b7d','eb6675'],
  petal: ['ffe4d3','ffb7b0','fb7495'], grape: ['d9b4ff','a58cea','8665d5'],
  starry: ['a79cf0','6d64cd','403a8a'],
  gold: ['fff9b0','ffd744','f99c0d'], brass: ['f9b141','f89221','e06917'],
  charcoal: ['575665','363746','262334'], night: ['464556','323040','201e30'],
  brown: ['af7452','8b5139','663826'], steel: ['ffffff','b6d9ef','8db5c9']
}
const fill = c => c in colors ? '@'+c+'@' : c === '-' ? 'none' : '#'+c
const paint = (c,outline,w=3) => ' fill="'+fill(c)+'"'+(outline?' stroke="'+fill(outline)+'" stroke-width="'+w+'"':'')
const p = (d,...args) => '<path d="'+d+'"'+paint(...args)+'/>'
const line = (d,c,w=3) => p(d,'-',c,w)
const e = (x,y,a,b,...args) => '<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'"'+paint(...args)+'/>'
const dot = (x,y,a,...args) => e(x,y,a,a,...args)
const r = (x,y,w,h,radius,...args) => '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+radius+'"'+paint(...args)+'/>'
const g = (t,art) => '<g transform="'+t+'">'+art+'</g>'
const rot = (a,art,x=50,y=50) => g('rotate('+a+' '+x+' '+y+')',art)
const place = (x,y,s,art) => g('translate('+x+' '+y+') scale('+s+') translate(-50 -50)',art)
const both = art => art + g('translate(100 0) scale(-1 1)',art)
const gleam = (d,w=4) => line(d,'fff8db',w)
const shine = (x,y,a=5,b=2.5) => rot(-30,e(x,y,a,b,'fffdf1'),x,y)
const star = (x,y,s,c='gold',rim='de7716',w=4) => place(x,y,s,p('M45 10 Q50 0 55 10 L66 31 L89 35 Q100 36 92 45 L75 62 L79 85 Q81 96 70 91 L50 81 L30 91 Q19 96 21 85 L25 62 L8 45 Q0 36 11 35 L34 31Z',c,rim,w))
const spark = (x,y,s,c='fff797') => place(x,y,s,p('M44 7 Q50 -3 56 7 C61 34 66 38 91 44 Q104 50 91 56 C66 62 61 66 56 93 Q50 103 44 93 C39 66 34 62 9 56 Q-4 50 9 44 C34 38 39 34 44 7Z',c))
const paw = c => both(rot(-21,e(32,26,10,14,c),32,26)+rot(-28,e(14,47,9,12,c),14,47))+
  p('M50 43 C63 43 67 53 75 63 C89 81 75 93 62 89 Q50 85 38 89 C25 93 11 81 25 63 C33 53 37 43 50 43Z',c)
const medallion = () => dot(50,52,45,'brass','d57519',4)+dot(50,47,44,'gold','df841e',3)+
  dot(50,47,34,'amber','fff083',4)+star(50,49,.62,'a74a1a','b95811')+
  star(50,46,.62,'fff79a','e6810e',2)+gleam('M20 24 Q27 15 37 12',5)+shine(14,34,3,3)+spark(84,66,.22,'fffac6')

function chest() {
  const coin = (x,y,a) => rot(a,dot(x,y,12,'gold','ce681a',2.7)+dot(x,y,7,'honey','fff38e',2)+gleam('M'+(x-7)+' '+(y-5)+'l4 -3',3),x,y)
  return rot(-6,
    r(11,15,75,46,14,'honey','a14b26',3.5)+
    r(17,22,63,33,9,'toast','fff08a',3)+r(20,26,57,27,7,'974322')+
    line('M24 38 V34 Q24 30 30 30 H52','682f2c',4)+
    line('M30 18V23 M62 18V23','da7719',4)+gleam('M17 25 Q20 19 25 19')+
    p('M9 52 L18 39 H81 L91 53 L84 68 H15Z','8c3a27','a24b21')+
    coin(29,46,-28)+coin(64,41,18)+coin(47,37,-16)+coin(38,51,-28)+coin(60,53,8)+coin(76,50,30)+
    p('M10 55 H90 L85 84 Q84 90 78 90 H22 Q16 90 15 84Z','orange','a44726',3.5)+
    line('M29 75 H72 M29 85H71','ca4622',3)+line('M34 69 H68','ffac47',3)+
    both(p('M13 59 H27 L30 89 H21 Q16 89 15 84Z','sunshine','ae4a23',2.5)+gleam('M19 68 L21 81',3)+dot(23,83,2.3,'b85417'))+
    r(7,51,86,13,5,'gold','a8481a',3.5)+gleam('M13 55 H31',3.5)+
    r(36,50,28,30,9,'honey','9d4022',3.5)+r(39,51,22,24,7,'sunshine','fff27e',2)+
    dot(50,60,4.7,'823722')+p('M47 62H53L54 70H46Z','823722')
  )+spark(16,13,.22,'ffd533')+
    rot(8,p('M76 5 Q76 3 80 3 H84 Q87 3 87 7 V14 H94 Q97 14 97 18 V22 Q97 25 94 25 H87 V32 Q87 36 83 36 H79 Q76 36 76 32 V25 H68 Q65 25 65 21 V17 Q65 14 69 14 H76Z','jade','fff7ce',3)+line('M81 9V16H72','b3ffe6',3),81,20)
}
function puppy() {
  return both(p('M45 22 C29 6 16 7 10 23 C6 37 0 44 5 53 Q11 62 25 55Z','night','272537',3.5)+
    line('M11 39 Q17 17 25 17','6f6870',4))+
    p('M50 14 C71 14 84 26 88 47 C95 70 82 87 62 88 Q50 92 38 88 C18 87 5 70 12 47 C16 26 29 14 50 14Z','charcoal','282435',3.5)+
    line('M38 21 Q46 18 54 19','73707a',3.5)+
    both(rot(-19,e(32,36,8,5.5,'ffbd42','e78d2b',1.5),32,36)+
      e(31,54,7.4,9,'171420','766365',1.4)+dot(29,51,3.2,'ffffff')+dot(33,57,1.4,'e4c6be')+
      e(22,65,5.6,3.4,'f29a7d'))+
    p('M50 57 C63 57 75 67 70 77 Q67 84 56 83 H44 Q33 84 30 77 C25 67 37 57 50 57Z','shell')+
    p('M40 72 Q50 67 60 72 L59 82 C59 98 41 98 41 82Z','berry','382532',3)+
    p('M43 81 Q50 76 57 80 C58 95 42 95 43 81Z','ff9e9b')+line('M50 81 V85','ee5f68',2.5)+
    p('M50 69 C46 78 33 78 35 68 M50 69 C54 78 67 78 65 68','milk','463036',3)+
    p('M43 61 Q49 58 57 61 Q61 65 54 69 Q50 73 46 69 Q39 65 43 61Z','292331')+
    e(47,63,3,1.4,'92848b')
}
const sprig = () =>
  p('M48 42 C35 38 22 36 20 25 C18 17 26 14 34 19 C41 23 46 31 48 42Z','clover','28854a',3)+
  p('M50 41 C43 36 34 17 41 8 C49 -2 59 6 59 15 Q60 26 50 41Z','lime','328b4a',3)+
  p('M52 41 Q54 24 65 15 C78 5 87 17 78 28 Q71 38 52 41Z','clover','258548',3)+
  line('M48 12L48 18 M65 26L72 20 M26 24L32 27','d5f979',4)
const root = () => sprig()+
  p('M26 50 C22 30 70 26 73 45 Q77 62 57 91 C52 98 46 98 42 91 Q30 74 26 50Z','orange','c35220',3.5)+
  p('M68 39 Q74 59 51 93 C62 83 79 51 68 39Z','ea561d')+
  line('M29 53 L39 54 M67 63 L57 62 M40 81L47 81','d9591b',4)+
  line('M34 45L42 41','ffe5a0',5)+dot(49,40,2,'fff4b4')
function garden() {
  return e(50,82,44,11,'earth','974629',3)+
    place(32,43,.79,rot(-24,root()))+place(63,51,.97,rot(23,root()))+
    p('M7 84 Q4 79 10 76 Q12 68 22 69 C25 59 45 62 48 74 Q54 68 63 73 Q79 62 84 73 Q97 73 93 84 C84 93 16 97 7 84Z','earth','944827',3.3)+
    p('M11 83 Q29 87 40 82 Q59 75 73 80 Q84 84 90 81 Q85 89 51 90 Q17 90 11 83Z','a65632')+
    line('M17 75 L21 75 M31 70 Q36 67 40 72 M71 75L77 74','ffd080',4)+
    e(38,81,4,3,'995336')+e(58,78,3,2,'f0b25d')+e(71,86,3,2,'7e402c')+e(26,88,5,3,'d88e4a')+
    p('M53 84 Q36 76 39 69 Q49 66 53 84 M53 84 Q52 65 68 67 Q68 79 53 84','lime','3d9347',2.5)
}
function shopping() {
  const handles = 'M33 36 C31 -2 69 -2 67 36'
  return rot(-7,
    line(handles,'95482c',12)+line(handles,'ffbe52',6)+gleam('M37 18Q40 11 47 11',3)+
    p('M17 29 Q15 23 23 23 H78 L90 83 Q89 90 82 91 H18 Q10 90 10 81Z','red','aa4229',3.4)+
    p('M18 31 H75 L79 88H20 Q13 88 13 82Z','shell')+
    p('M28 31 L23 88 H36 L40 31 M51 31L52 88H65 L63 31','ff9780')+
    p('M75 32 L80 87L88 83Z','ce3833')+
    r(12,24,70,15,6,'berry','bc4934',3)+gleam('M20 28H47',3)+
    e(47,61,23,23,'shell','cf5232',3)+place(47,60,.40,paw('df5944'))+
    both(dot(32,34,3.1,'733936'))+
    line('M31 33Q34 7 48 8 Q66 7 68 33','92422b',9)+
    line('M31 33Q34 7 48 8 Q66 7 68 33','ffe18e',5)+
    p('M69 30 Q75 12 90 14 Q90 29 69 30 M69 30 Q68 16 58 16 Q56 27 69 30Z','lime','44894b',2.5)+dot(70,31,5,'gold','c15431',2)
  )
}
function chart() {
  const folds='M5 33L33 19L60 30L87 19L94 77L63 90L35 79L7 93Z'
  return rot(-8,
    p(folds,'shell','aa6539',3.5)+
    p('M11 37L33 26L59 37L82 26L87 73L63 83L35 73L12 84Z','lagoon')+
    p('M12 58Q27 57 23 46Q25 31 41 37Q51 39 49 51Q45 64 61 66L62 81L35 70L13 81Z','lime','fff5b4',3)+
    p('M80 42 Q69 52 81 56 L87 55 L85 38Z','lime','fff1bf',2)+
    '<path d="M33 21L60 31L63 88L35 78Z" fill="#975c2a" opacity=".17"/>'+
    line('M33 22L35 78 M60 31L63 87','b77b40',2.2)+
    line('M18 71L28 61 M18 61L28 71','ee4e32',4.5)+
    '<path d="M32 64C48 65 41 43 53 47S50 66 70 55" fill="none" stroke="#97432a" stroke-width="3.5" stroke-dasharray="3 7"/>'+
    e(69,57,11,4,'178b85')
  )+p('M69 56 C62 48 47 34 47 23 C47 -3 90 -3 90 23 C90 34 76 48 69 56Z','red','b43429',3.5)+
   dot(69,24,10,'fff8da','d54630',3)+gleam('M54 18 Q56 13 61 12',4)
}
const speaker = p('M9 39 Q9 33 16 33 H26 L46 15 Q55 8 55 20 V80 Q55 92 46 85 L26 67H16 Q9 67 9 61Z','honey','91522f',5)+line('M18 41V55 M43 31L47 27','fff8d5',4)
const waves = line('M67 36 Q79 50 67 64 M79 23 Q101 50 79 77','985534',8)
const heavy = (path,base,ink) => line(path,base,23)+line(path,ink,15)
const heart = p('M46 89 C32 79 5 59 5 35 C5 9 35 3 50 23 C65 3 95 9 95 35 C95 59 68 79 54 89 Q50 92 46 89Z','berry','cd3c46',4)+
  p('M25 66 Q52 80 86 40 Q80 61 50 84Z','e62a4c')+
  gleam('M16 37 Q15 25 26 23',7)+shine(36,25,3.6,3.5)
const artwork = {
  ...diveArtwork,
  goggles:line('M82 71L88 18','185375',13)+line('M82 71L88 18','22cdc0',7)+
    r(80,7,16,23,6,'honey','aa552c',3)+p('M5 51Q5 34 23 34H69Q86 34 86 51V62C86 83 61 90 51 72Q46 62 40 72C27 91 5 81 5 63Z','sky','12466a',9)+
    line('M6 57V50Q6 35 23 35H68Q84 35 85 51V58','26ddc8',5)+gleam('M16 58L27 45M25 62L38 46M59 60L70 47',5)+
    dot(46,80,12,'164764')+dot(46,80,8,'honey'),
  oxygen:r(42,8,16,24,4,'sky','12406a',4)+r(34,6,32,10,5,'amber','933f2a',3)+r(28,21,44,73,18,'honey','a75422',4)+
    r(25,34,50,9,4,'lagoon','145576',3)+r(25,73,50,9,4,'lagoon','145576',3)+
    dot(50,58,12,'fff5cf')+line('M50 52V64M44 58H56','129695',5)+gleam('M37 30L41 27',4)+
    line('M61 15Q89 15 83 49','1b5b74',5)+dot(82,54,9,'185375')+dot(82,54,5,'sky'),
  diveGuide:e(50,90,34,22,'lagoon','155071',4)+e(50,47,43,42,'amber','963f26',4)+e(50,54,37,31,'skin','ffbe35',4)+
    line('M84 62L91 16','175074',6)+r(85,5,12,18,4,'honey','a85231',3)+line('M32 51H67','164764',8)+
    [33,67].map(x=>e(x,50,16,14,'ffdfa0','124469',6)+e(x,50,16,14,'-','26dac4',3)+e(x,51,4,6,'352435')+dot(x-1,48,1.7,'ffffff')+gleam('M'+(x-11)+' 50l5 -6',3)).join('')+
    e(50,72,6,5,'782940')+e(44,66,8,4,'683523')+e(56,66,8,4,'683523')+e(50,62,6,4,'ff875f')+
    dot(50,21,10,'fff6de')+dot(50,21,7,'lagoon')+gleam('M24 26L30 20',5),
  pets: puppy(), dog: puppy(), garden: garden(), math: chest(), map: chart(), shop: shopping(),
  paw: paw('brown'), star: star(50,50,1)+gleam('M41 34L48 20',5), heart, coin: medallion(),
  sound: speaker+waves, speak: speaker+waves,
  mute: speaker+line('M68 38L90 62 M68 62L90 38','cf5250',10),
  settings: Array.from({length:8},(_,i)=>rot(i*45,r(39,5,22,31,6,'9d623d','88472e',3))).join('')+
    dot(50,50,36,'9d623d')+dot(50,48,32,'b5794d')+dot(50,50,17,'fff2cd','835037',5)+
    line('M27 31 Q33 23 41 22','d6a16b',5),
  check: heavy('M15 54L40 78L86 23','138e67','59db81'),
  plus: heavy('M50 17 V83 M17 50 H83','9e592e','ffbb3f'),
  back: line('M82 50H17L48 19 M17 50L48 81','925634',17),
  close: line('M22 22L78 78 M22 78L78 22','925634',17),
  lock: line('M28 51V31C28 1 72 1 72 31V54','895631',19)+line('M28 51V31C28 1 72 1 72 31V54','ffe9ac',10)+
    r(12,39,76,54,13,'honey','94512a',4)+gleam('M22 53Q22 48 32 48H45',4)+dot(50,62,10,'855031')+line('M50 65V77','855031',10)
}

let counter = 0
export function icon(name) {
  if(name==='player')return avatarIcon()
  if (!Object.hasOwn(artwork, name)) name = 'paw'
  const prefix = 'paw' + (++counter) + '-'
  const used = new Set()
  const body = artwork[name].replace(/@(\w+)@/g, (_, key) => {
    used.add(key)
    return 'url(#'+prefix+key+')'
  })
  let defs = ''
  for (const key of used) {
    const [top, middle, bottom] = colors[key]
    defs += '<linearGradient id="'+prefix+key+'" x1=".35" y1="0" x2=".57" y2="1"><stop stop-color="#'+top+'"/><stop offset=".47" stop-color="#'+middle+'"/><stop offset="1" stop-color="#'+bottom+'"/></linearGradient>'
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 100 100" class="icon i-'+name+'" stroke-linejoin="round" stroke-linecap="round">'+(defs?'<defs>'+defs+'</defs>':'')+body+'</svg>'
}
// Harvest and treats
const leaf = p('M20 78 C-1 43 27 12 92 9 C88 75 61 100 20 78Z','lime','298d45',4)+
  line('M11 91 Q45 46 73 28 M32 67L60 62 M46 51L46 37','2e9c4f',6)+gleam('M24 43Q28 33 40 29',5)
const strawberry = p('M12 45 C11 9 88 9 88 45 C88 69 59 96 50 96 C41 96 12 69 12 45Z','berry','be3335',3.5)+
  p('M48 88 Q80 65 82 47 Q83 68 52 90Z','d61f40')+
  [[26,54],[42,47],[58,47],[73,54],[36,68],[50,61],[64,68],[50,78]].map(([x,y])=>
    e(x,y+1,3,4,'cc2e36')+e(x,y,2.5,3,'ffe288')).join('')+
  p('M49 18L56 5Q60 2 63 8L57 18Q78 13 85 25L66 27Q74 34 73 40Q56 38 49 30Q38 42 27 40Q25 34 34 27L14 28Q22 9 49 18Z','clover','2b884e',3.5)+
  line('M29 21Q35 19 41 22','bdeb5b',4)+gleam('M19 46 L20 40',5)
const apple = p('M50 31 C12 9 1 50 20 81 Q32 100 50 91 Q68 100 80 81 C99 50 88 9 50 31Z','red','bc3c27',4)+
  p('M32 84 Q72 88 82 57 C82 78 71 94 50 88Q42 92 32 84Z','e62c27')+
  line('M39 34 Q50 39 61 34','c73624',4)+line('M50 35 Q49 12 39 9','85462a',8)+
  p('M49 23 Q55 1 82 6 Q78 31 49 23Z','clover','368441',3)+
  gleam('M23 54Q21 41 31 39',7)+shine(28,65,3,3)
const corn = rot(30,r(25,7,50,82,25,'gold','c57621',4)+
  line('M42 10Q38 44 42 64M58 10Q62 44 58 64 M28 26H72M28 40H72M28 54H72','e69c21',3)+
  line('M49 16H52M47 32H52M34 31H35M48 46H52M33 46H34M64 32H65','fff5a4',5)+
  p('M39 92Q17 62 86 31 Q81 83 54 90Z','lime','348847',3.5)+
  p('M52 94Q12 84 12 39 Q44 55 52 72 Q60 89 52 94Z','clover','328b4b',3.5)+
  line('M22 55 Q30 73 44 81','b0ed67',4))
const fish = rot(-17,
  p('M35 49C12 25 1 24 9 49C2 78 17 71 35 51Z','peach','c2653a',4)+
  p('M33 40Q34 10 54 17L68 30L64 67Q44 96 39 64Z','sea','257aa0',4)+
  p('M25 51 Q62 -1 95 46Q99 50 95 55Q66 100 25 51Z','sky','267299',4)+
  p('M41 63Q74 68 93 50Q72 86 41 63Z','dffff6')+
  p('M62 32 Q50 52 65 70','-','2178a3',3)+
  p('M55 52Q31 48 41 61Q51 67 55 52Z','peach','b75e3d',2.7)+
  dot(74,45,6,'372638')+dot(72,43,2,'ffffff')+gleam('M47 38L53 35',4))
const cookie = rot(-14,
  p('M94 51C90 110 3 106 5 50Q7 9 51 5 Q53 21 64 20Q61 33 76 33Q72 46 94 51Z','toast','915024',3.5)+
  p('M92 51C84 101 5 99 6 48Q9 10 51 6 Q51 20 64 20Q61 33 76 33Q72 46 92 51Z','honey','a2552b',3.5)+
  line('M18 34 Q26 19 40 18','ffdf92',5)+
  [[37,32],[26,57],[62,53],[51,71],[83,16],[65,6]].map(([x,y])=>rot(x,r(x-6,y-6,12,12,4,'brown','864228',2),x,y)).join('')+
  line('M18 46H18M42 48H42M39 68H39M74 62H74','c67227',5))
Object.assign(artwork,{
  apple, fish, corn, cookie, leaf, berry:rot(14,strawberry), carrot:rot(36,root()),
  seed: rot(-13,r(17,12,66,81,8,'shell','a46138',4)+
    r(14,10,72,15,4,'clover','427d37',3)+r(14,78,72,14,4,'clover','427d37',3)+
    e(49,61,16,10,'wood','844530',3)+
    p('M50 60Q46 36 31 36Q29 54 50 52 Q52 29 74 29 Q72 51 52 52Z','lime','35914b',3)+
    line('M22 16H56M22 84H56','b4f475',3)),
  yarn: dot(47,46,40,'blush','c44c52',4)+
    line('M19 68 Q22 25 65 15 M29 76 Q35 27 77 25 M39 80 Q50 41 80 36 M24 41 Q40 19 50 15 M11 47Q14 24 35 13','fff0d4',4)+
    p('M29 80Q26 39 80 25Q94 50 78 71Q60 94 29 80Z','berry','c8454d',3)+
    line('M34 74 Q45 44 82 35M44 79 Q54 53 82 46 M55 78 Q62 64 80 58 M28 42Q14 45 13 60M43 27L31 17','ffb1aa',5)+
    line('M62 78Q26 98 66 94Q97 93 92 74','c94653',7)+line('M62 77Q26 97 66 93Q97 92 92 73','ff8b96',3),
  shell: both(p('M50 71Q19 72 22 85Q22 93 50 89Z','blush','b85850',3))+
    p('M50 83Q43 84 36 78L9 57Q-2 42 14 33Q12 14 34 19Q50 -4 66 19Q88 14 86 33Q102 42 91 57L64 78Q57 84 50 83Z','petal','bd5b42',4)+
    both(line('M16 37 L39 70 M34 23L44 63','ec816f',4)+gleam('M24 27L28 31'))+
    gleam('M49 18L49 37',7)+dot(50,71,13,'salt','cf6b4b',3)+shine(46,66),
  wood: rot(-23,
    p('M23 24H77Q93 27 95 50Q93 76 77 77H23Z','wood','894227',4)+
    line('M25 33 H66 M32 61 H82 M31 71 H63','974225',4)+
    line('M38 43H54 M77 43H81','f5b860',5)+e(23,50,19,26,'shell','8c4727',4)+
    e(23,50,11,18,'honey','df9140',3)+e(23,50,4,9,'bb632f')+
    p('M49 27 L58 11 L74 17 L66 33Z','wood','8c4727',3)+rot(20,e(66,14,9,5,'shell','914629',3),66,14)),
  water: rot(-10,line('M64 43 Q94 7 94 47 Q93 74 63 75','207d8b',13)+
    line('M64 43 Q94 7 94 47 Q93 74 63 75','5bded5',6)+
    p('M43 80Q22 68 12 38L23 32L48 56Z','sea','217d93',4)+
    p('M28 35Q26 23 9 18Q0 25 7 39Z','gold','be6b21',3)+
    line('M34 51V27C34 6 68 6 68 27V44','247f9b',12)+line('M34 51V27C34 6 68 6 68 27V44','62e1dc',6)+
    r(29,37,49,49,10,'lagoon','25808d',4)+r(26,36,55,9,4,'jade','208075',3)+place(54,64,.35,heart))
})
// Playthings and clothes
const daisy = Array.from({length:7}, (_,i)=>rot(i*360/7,e(50,25,14,22,'milk','c88337',3))).join('')+
  dot(50,50,19,'gold','da7921',4)+shine(43,43,6,3)
Object.assign(artwork, {
  ball: dot(50,50,45,'red','a54331',4)+
    p('M7 52Q12 13 47 8Q25 30 29 40Q54 3 86 26Q57 25 48 46Q78 29 91 63Q81 87 60 91Q82 69 41 50Q61 74 42 92Q15 85 10 65Q28 85 32 50Z','salt')+
    p('M10 35Q22 11 47 8Q31 22 30 39 M45 47Q80 26 91 64Q84 77 72 85Q78 66 45 47Z','sky')+
    p('M33 47Q26 73 11 67Q5 54 12 34 M38 45Q46 25 66 18Q82 22 87 35Q60 23 38 45Z','gold')+
    dot(35,41,12,'milk','b4663d',3)+shine(27,22,9,4)+
    '<path d="M12 67Q55 97 92 42C101 90 36 114 12 67Z" fill="#813125" opacity=".15"/>',
  duck: p('M35 49 Q46 55 72 51Q90 48 92 39 Q101 58 87 78Q73 96 38 91Q10 89 11 68Q12 54 35 49Z','gold','c37017',4)+
    dot(37,35,25,'gold','c37017',4)+e(35,57,17,9,'ffcd33')+
    p('M23 42Q1 36 4 49Q5 59 29 53Q33 48 23 42Z','orange','ad4618',3)+
    dot(31,32,6,'352534')+dot(29,30,2,'ffffff')+e(43,43,7,4,'ff9760')+
    p('M41 72C35 59 57 65 76 58Q78 77 57 79Q43 81 41 72Z','sunshine','e38721',3)+
    gleam('M23 23Q27 17 36 17',5),
  frisbee: rot(-21,
    e(50,53,46,25,'red','ad392e',4)+e(50,45,45,24,'red','bd4433',3)+
    e(50,45,34,17,'gold','fff0ac',4)+e(50,45,27,14,'sky','2476a8',3)+
    place(50,45,.27,star(50,50,1,'fff7ca'))+gleam('M17 34Q30 27 46 26',4)),
  scarf: p('M8 26L35 9L66 10L90 26L53 89Q50 96 46 89Z','berry','9e3831',4)+
    e(50,27,35,15,'8b2d37','9e3831',4)+p('M11 28Q49 55 90 26L84 46Q45 61 16 43Z','red','b93128',3)+
    line('M25 53L49 82L74 50','ffe7b5',4)+place(49,61,.27,paw('fff3c9'))+
    p('M75 40Q69 9 91 7Q103 27 82 39Q98 47 95 66Q76 63 75 40Z','red','ac3431',3)+
    dot(76,39,10,'berry','ac3431',3)+shine(73,36),
  bow: rot(-11,both(p('M50 46Q37 13 16 15Q-1 23 11 65Q19 78 50 57Z','blush','b53854',4)+
    p('M48 49Q27 48 18 83L30 80L37 90L49 62Z','berry','af3750',3.5)+
    p('M43 42Q18 28 21 45Q24 59 44 50Z','db4566')+gleam('M14 32L17 26',5))+
    r(36,33,28,29,10,'blush','a3324e',4)+shine(45,41)),
  bee: both(rot(-23,e(22,40,16,24,'salt','6997aa',3.5),22,40)+
    line('M40 36Q39 8 26 11','553441',5)+dot(25,11,6,'brown','54303c',3))+
    p('M16 78L25 42Q28 33 36 28Q50 44 64 28Q72 33 75 42L84 78Q82 94 50 94Q18 94 16 78Z','gold','633a38',4)+
    p('M24 46Q50 56 76 46L79 59Q50 70 21 59ZM19 70Q50 82 81 70L82 81Q50 94 18 81Z','brown')+
    line('M36 29Q50 44 64 29','6a4142',7)+gleam('M29 42L32 38',4),
  flower: e(50,57,39,19,'-','308c48',9)+e(50,56,38,19,'-','83d648',4)+
    both(place(21,41,.43,leaf)+rot(17,place(16,62,.30,daisy),16,62)+place(32,71,.36,daisy))+
    place(50,73,.43,daisy)+place(50,28,.31,daisy)+both(place(33,33,.21,daisy)),
  cape: p('M22 38Q50 13 78 38Q90 63 94 84Q82 88 74 79 Q64 91 50 83Q36 91 26 79Q18 88 6 84Q10 63 22 38Z','sky','3067a2',4)+
    p('M14 84Q18 51 50 48Q82 51 86 84Q52 98 14 84Z','3860bb','324e95',3)+
    p('M18 49Q14 8 50 8Q86 8 82 49L51 58Z','sky','256397',4)+
    p('M28 43C34 12 66 12 72 43Q50 60 28 43Z','294a8b')+
    line('M9 79L20 49L48 57L80 49L91 79','ffd55a',5)+star(50,58,.51)+gleam('M28 25Q32 18 40 17',4),
  none: line('M34 29C34 6 67 6 67 28Q67 38 50 43L50 51L90 72Q99 82 86 83H14Q1 82 10 72L50 51','905331',11)+
    line('M34 29C34 6 67 6 67 28Q67 38 50 43L50 51L90 72Q99 82 86 83H14Q1 82 10 72L50 51','ffba62',5)
})
// Friends and places
function birdEyes(y){
  const eye=e(34,y,7.1,8.8,'291c27')+dot(32,y-3,3,'fffdf2')+dot(36,y+3,1.4,'c69979')
  return eye+g('translate(32 0)',eye)+both(e(27,y+10,5.9,3.4,'ff9585'))
}
function petEyes(y,nose) {
  const eyes = e(33,y,7.7,9.5,'291c27')+dot(31,y-3,3,'fffdf2')+dot(35,y+3,1.6,'c69979')
  return eyes+g('translate(34 0)',eyes)+
    both(e(22,y+11,6,3.5,'ff9585'))+
    g('translate(0 '+(y-50)+')',
      line('M50 58Q48 70 39 63M50 58Q52 70 61 63','643439',3.3)+
      p('M44 55C44 51 56 51 56 55Q55 60 50 61Q45 60 44 55Z',nose)+e(48,55,2,1,'ffbfaa'))
}
Object.assign(artwork,{
  unicorn: both(
    p('M15 46C8 35 7 15 13 13Q22 11 36 31Z','pearl','755591',3.7)+
    p('M18 39Q13 30 16 20Q24 25 28 34Z','blush'))+
    p('M50 23C76 23 89 40 89 62Q89 92 50 92Q11 92 11 62C11 40 24 23 50 23Z','pearl','755591',3.8)+
    both(e(23,71,6,3.3,'ff95b1')+
      e(33,59,7.5,9.2,'302039')+e(33,64,4.4,2.6,'9363cd')+
      dot(31,56,3.1,'ffffff')+dot(36,62,1.5,'fff6ed'))+
    e(50,80,19,13,'ffe1e9','df91ae',2.5)+
    both(rot(-19,e(42,77,1.9,2.8,'a35b78'),42,77))+
    line('M44 84Q50 89 56 84','85405e',2.7)+
    p('M50 20C22 18 11 34 12 51Q28 48 43 35Q52 46 85 47Q82 20 50 20Z','grape','755591',3.1)+
    p('M49 21Q26 18 18 37Q15 44 17 48Q36 40 49 21Z','blush')+
    p('M48 23Q29 27 24 45Q40 44 48 23Z','apricot')+
    p('M50 25Q37 27 31 45Q47 44 50 25Z','sunshine')+
    p('M50 22Q56 41 43 48Q39 33 50 22Z','lagoon')+
    p('M50 21Q67 21 76 47Q56 47 50 21Z','sky')+
    star(21,38,.205,'gold','c87735',6)+
    p('M47 6Q50 0 53 6L61 29Q51 35 39 29Z','gold','c47628',3)+
    line('M43 21Q51 22 56 17M46 13L54 11','da8129',2.2)+
    gleam('M46 25L50 24',2.5)+spark(67,12,.16,'ffbf2a'),
  queen: p('M50 16C21 16 13 37 17 62Q20 74 9 82Q15 94 36 90H64Q85 94 91 82Q80 74 83 62C87 37 79 16 50 16Z','straw','ad5f33',3.5)+
    both(p('M24 57Q12 47 4 46Q4 66 23 69Z','skin','a75943',3)+
      line('M11 54L20 61','eb8d6d',2.8)+dot(18,67,4.3,'jade','b66f24',2.3))+
    p('M28 92Q31 76 50 76Q69 76 72 92Q50 99 28 92Z','jade','216966',3)+
    both(p('M50 92Q30 89 31 78L43 77Z','milk','d8922b',2.2))+
    p('M22 50Q23 24 50 24Q77 24 78 50C82 70 68 82 50 82C32 82 18 70 22 50Z','skin','aa5840',3.2)+
    both(line('M29 55Q35 51 40 55','a56134',2.7)+
      e(36,62,5.2,6.8,'253339')+dot(34.5,60,2.1,'ffffff')+e(28,70,5,3,'ff9188'))+
    line('M45 71Q50 76 55 71','9e473e',2.8)+
    p('M50 31Q46 47 20 55Q15 20 50 18Q85 20 80 55Q57 52 50 31Z','straw','b96932',3)+
    both(gleam('M24 43Q25 37 31 34',3.5))+
    p('M27 34L23 14L38 21L50 5L62 21L77 14L73 34Q50 28 27 34Z','gold','ba6e1c',3.3)+
    both(dot(23,14,4.5,'gold','ba6e1c',2.3)+dot(34,27,2.7,'fffbd6'))+
    p('M50 15L58 25L50 36L42 25Z','jade','a55e25',2.4)+shine(48,23,2.8,1.6)+
    dot(50,87,5,'jade','f9bc3c',2.6)+
    line('M83 72L76 94','985028',6.1)+line('M83 72L76 94','ffcf3d',3.3)+
    star(84,68,.275,'gold','af5b23',8)+spark(84,67,.114,'ffffff')+spark(10,26,.15,'ffc330'),
  relic: both(
    p('M44 50Q22 47 7 30Q1 33 7 47L12 53Q5 65 21 69Q20 79 40 79Z','gold','b05e29',3.6)+
    line('M12 53Q18 60 29 61M20 69L32 70','d77e23',3)+gleam('M10 39Q14 46 20 48',3.5))+
    p('M50 5L73 33L71 58L50 82L29 58L27 33Z','opal','70499f',4)+
    p('M50 7L43 34L29 33Z','ffc4e6')+p('M29 33L43 34L40 58L30 57Z','lagoon')+
    p('M50 7L71 33L57 34Z','blush')+p('M57 34L71 33L70 57L60 58Z','sky')+
    p('M30 57L40 58L50 80Z','60a6ee')+p('M70 57L60 58L50 80Z','9670ea')+
    line('M29 33L43 34H57L71 33M43 34L50 8L57 34M40 57L43 34M60 57L57 34','ffeaff',2.1)+
    spark(47,41,.258,'ffffff')+spark(58,49,.113,'fffbdc')+
    p('M23 59Q38 58 50 71Q62 58 77 59Q76 78 50 90Q24 78 23 59Z','gold','aa5925',3.5)+
    both(gleam('M30 65L38 70',3.5))+
    dot(50,79,12,'honey','b15a1f',3)+dot(50,79,8,'opal','ffffb9',2.7)+shine(48,76,3,2)+
    spark(80,17,.213,'ffba2f')+spark(21,14,.156,'c78eff'),
  cat: both(p('M10 51Q5 15 15 8Q25 5 44 27Z','apricot','ad552f',4)+
    p('M16 39Q12 25 18 17Q27 20 33 31Z','ff8271'))+
    p('M50 21 C76 21 94 38 94 61 Q94 91 50 91Q6 91 6 61C6 38 24 21 50 21Z','apricot','a94d27',4)+
    p('M28 81Q32 63 49 60Q65 60 73 81Q56 94 28 81Z','milk')+
    line('M38 27L40 35 M50 25V37 M62 27L60 35','e77a25',6)+
    both(line('M12 52L18 54 M10 61L17 62','e0772a',4)+line('M16 67L4 68 M21 73L9 78','813f25',3))+
    petEyes(55,'bb4c45'),
  bunny: both(rot(-13,e(31,32,13,29,'milk','b8794c',3.5)+e(31,31,7,21,'petal'),31,32))+
    p('M50 35C78 35 90 50 90 69Q90 95 50 95Q10 95 10 69C10 50 22 35 50 35Z','milk','bd8858',3.5)+
    e(50,73,15,13,'ffffff')+petEyes(62,'e06072')+shine(31,47,6,3),
  fox: both(p('M12 46Q0 23 8 6Q21 4 43 29Z','brown','673635',4)+
    p('M14 41Q10 28 14 16Q24 17 35 34Z','apricot'))+
    p('M50 22Q81 21 88 49L96 64Q87 86 50 92Q13 86 4 64L12 49Q19 21 50 22Z','orange','a54e2b',4)+
    p('M7 63Q21 54 39 65Q51 74 61 65Q79 54 93 63Q85 83 50 90Q15 83 7 63Z','milk')+
    both(rot(-18,e(32,40,7,3.5,'fff3d3'),32,40))+petEyes(55,'39212a'),
  parrot: p('M69 68Q87 71 95 89Q84 93 71 87Q78 94 71 96Q55 94 50 80Z','sky','167686',3.6)+
    p('M13 51Q12 22 40 17Q30 7 38 6Q48 4 51 12C53 3 66 1 69 6Q72 12 60 17Q89 22 87 51Q96 92 50 92Q4 92 13 51Z','budgie','16775e',4)+
    p('M17 51C17 21 44 22 50 33C56 22 83 21 83 51C83 82 17 82 17 51Z','lemon')+
    both(p('M16 57Q27 61 26 81Q26 89 20 86Q3 80 6 62Q7 54 16 57Z','sea','18787e',3.3)+
      line('M12 63Q12 70 17 74','85f5da',4))+
    birdEyes(47)+
    p('M42 57Q52 53 60 57Q59 69 51 69Q44 68 42 57Z','ff6839','ae4335',3)+
    p('M39 56C40 45 61 45 62 56Q63 63 54 66Q53 59 42 59Q38 59 39 56Z','red','af4733',3)+
    gleam('M45 54Q48 51 52 53',3)+shine(31,25,5,2.5)+
    line('M41 79Q45 83 49 79Q53 83 57 79','a4ffe0',3),
  penguin: both(rot(-12,e(32,87,15,8.4,'amber','c36023',3.5),32,87))+
    p('M50 8C80 8 89 29 89 54C89 81 76 90 50 90C24 90 11 81 11 54C11 29 20 8 50 8Z','midnight','1b284a',4)+
    p('M50 33C39 16 19 22 19 46Q19 55 23 60C16 79 33 85 50 85C67 85 84 79 77 60Q81 55 81 46C81 22 61 16 50 33Z','milk')+
    both(p('M14 54Q1 64 5 77Q8 86 18 75L23 63','midnight','1b284a',3.6)+line('M12 63L10 68','5873a3',3))+
    birdEyes(45)+p('M39 54Q50 46 61 54Q63 57 59 60Q50 68 41 60Q37 57 39 54Z','amber','c85a26',3)+
    gleam('M45 55L50 54',3)+line('M32 18Q38 14 44 14','7d99c3',4),
  house: r(65,12,17,39,4,'wood','8d502b',3)+r(14,37,72,53,8,'shell','a36634',4)+
    p('M7 43L43 10Q50 4 57 10L93 43Q99 51 89 56Q85 58 80 53L50 27L20 53Q15 58 11 56Q1 52 7 43Z','red','b6472a',4)+
    p('M36 89V66C36 47 64 47 64 66V89Z','lagoon','92572b',3.5)+
    dot(58,73,3.5,'gold','a46e27',2)+dot(50,43,7,'sky','a36f2d',3)+
    line('M17 41L31 28','ffc7a1',5)+line('M11 90H89','804729',5)+
    both(dot(17,81,10,'lime','46843c',3)+place(16,76,.19,daisy)),
  gift: rot(-7,
    both(p('M48 32C39 -8 1 7 24 28L47 38Z','berry','ab3a35',4)+p('M39 27 Q24 13 24 22 Q24 27 39 27Z','9d2c25'))+
    r(14,37,72,55,9,'honey','ad572c',4)+r(8,29,84,20,6,'gold','ae5429',4)+
    r(40,29,20,63,3,'red','bb4032',3)+r(41,18,18,14,6,'berry','ae3929',3)+
    gleam('M17 35H30',4)+spark(28,67,.20,'fffbd6')+spark(72,77,.17,'fffbd6')
  ),
  bag: line('M37 23Q37 1 50 5Q63 1 63 23','844535',8)+both(r(7,53,19,31,7,'wood','8e4a2d',3))+
    r(15,15,70,78,19,'honey','9a5528',4)+r(16,17,68,38,16,'red','a94127',4)+
    r(28,57,44,30,9,'shell','b9642a',3.5)+line('M29 67H71','c97d32',3.5)+
    place(50,36,.34,paw('fff9dd'))+both(r(21,46,9,16,3,'wood','8d4726',2))+gleam('M24 32Q25 26 31 25',4)
})

// The two razor clams share paired siphons and a long, striped shell.
function razorClam(royal=false){
  const edge=royal?'9e4520':'23766a', stripe=royal?'e77816':'279d89'
  const tips=both(rot(-8,r(35,5,14,28,7,'milk','b86c3c',3)+e(42,11,4,2,'dc7754'),42,17))
  const body=(royal?'':tips)+
    r(29,23,42,65,14,royal?'gold':'mint',edge,4)+
    p('M43 84Q33 84 33 73V37Q33 27 43 27Z',royal?'fff2a2':'aeefdc')+
    line('M42 28V82M58 28V82',stripe,3)+
    r(28,23,44,11,5,royal?'honey':'jade',edge,3)+r(28,75,44,11,5,royal?'honey':'jade',edge,3)+
    gleam('M34 28H44 M34 80H38',3)+
    both(e(40,50,4.6,5.8,'352131')+dot(39,48,1.8,'ffffff')+e(36,59,4,2.7,'ff866f'))+
    line('M45 58Q50 65 55 58','59362a',3)
  const crown=p('M26 24L21 6L39 14L50 2L61 14L79 6L74 24Z','gold','b5571f',3.5)+
    r(25,21,50,10,5,'honey','ad4715',3)+dot(50,23,7,'berry','a33b2a',2.5)+shine(48,21,3,1.6)
  return royal?rot(21,body+crown)+spark(19,30,.24,'ffc01d')+spark(78,70,.29,'ffb411'):rot(35,body)
}
Object.assign(artwork,{
  basket:line('M21 50C21 -7 79 -7 79 50','9e542a',12)+line('M21 50C21 -7 79 -7 79 50','ffbf58',5)+
    e(50,49,43,12,'985033','873f23',3)+place(40,42,.50,apple)+rot(34,place(67,43,.44,leaf),67,43)+
    p('M8 51H92L84 82Q82 91 70 91H30Q18 91 16 82Z','honey','954422',4)+
    line('M15 69H85M20 81H80M29 59L32 88M71 59L68 88','c87526',3.5)+
    r(5,46,90,14,6,'apricot','9f4928',4)+gleam('M13 51H29',3)+
    dot(50,68,18,'shell','ab532b',3)+place(50,67,.27,paw('d66329')),
  crab:both(line('M27 58Q19 57 10 40M22 61Q12 58 8 64M25 67Q14 67 11 76M32 74Q23 76 21 85','ae3929',10)+
    line('M27 58Q19 57 10 40M22 61Q12 58 8 64M25 67Q14 67 11 76M32 74Q23 76 21 85','ff7150',5)+
    p('M10 15Q15 12 21 28L29 18Q39 36 25 44C5 51 -1 26 10 15Z','red','ad3729',3.5)+gleam('M10 24L10 29',3.5))+
    r(17,38,66,43,21,'red','ab3126',4)+
    p('M23 68Q50 58 77 68Q71 79 50 79Q29 79 23 68Z','apricot')+
    both(dot(37,41,11,'milk','b33d2e',3.5)+e(38,41,5.3,6.5,'422331')+dot(36,39,2,'ffffff')+e(30,57,5,3,'ffbe8e'))+
    line('M43 56Q50 65 57 56','722729',3.6),
  moonShell:rot(-12,
    p('M10 51C10 25 33 9 54 9C80 9 95 31 92 57Q88 78 63 83L56 91Q50 96 44 91L37 83Q10 76 10 51Z','sky','405ca0',4)+
    p('M15 51Q38 63 39 79Q20 72 15 51M88 51Q71 65 61 80Q84 72 88 51','lagoon')+
    both(line('M17 59Q31 61 40 79M25 73L38 79','356aa7',3.5))+
    p('M56 25C31 29 41 65 69 51C63 72 31 74 27 51Q23 22 56 25Z','lemon','45549f',3.5)+
    dot(50,81,9,'milk','5f6bb7',3)+gleam('M22 32Q26 25 35 20',4.5))+
    spark(66,32,.34,'fff597')+spark(85,15,.23,'ffbe21'),
  razor:razorClam(), kingRazor:razorClam(true),
  octopus:both(e(27,81,11,10,'a66ad1','783b91',3.5))+
    p('M50 8C76 8 88 29 82 51Q80 58 74 64C84 73 84 54 92 60C103 72 86 91 71 81Q69 97 50 86Q31 97 29 81C14 91 -3 72 8 60C16 54 16 73 26 64Q20 58 18 51C12 29 24 8 50 8Z','grape','783b91',4)+
    both(line('M29 81Q32 78 32 73','783b91',3)+e(34,45,5.3,7,'391933')+dot(32,43,2.1,'ffffff')+e(29,56,6,3.7,'ff89a5'))+
    line('M50 86V76','783b91',3)+e(50,56,10,8,'petal','8c3163',3)+e(50,56,4.5,3.5,'8c3163')+
    gleam('M28 29Q33 21 42 19',5)+shine(64,27,5,3)+dot(70,33,2.2,'ffe0fc'),
  bubbles:dot(37,59,29,'sky','1b92b0',4)+dot(73,24,16,'salt','2096c1',4)+
    dot(78,77,11,'sky','1e9abd',3.5)+gleam('M19 57Q21 43 36 40',6)+shine(69,20,6,4)+shine(75,74,3,2),
  shovel:rot(32,
    r(44,25,12,51,6,'toast','995228',4)+line('M48 30V56','ffe694',3)+
    p('M31 10Q29 5 39 5H62Q72 5 69 13L63 29Q58 35 50 35Q42 35 37 29Z','red','ae4326',4)+
    p('M40 14H60L56 23Q50 30 44 23Z','shell','b64022',3)+
    p('M26 62Q26 55 35 55H65Q74 55 74 62V71Q72 86 50 96Q28 86 26 71Z','sky','157591',4)+
    p('M36 66Q50 59 64 66Q64 79 50 86Q36 79 36 66Z','sea')+gleam('M31 68V62Q31 59 38 59',4)
  ),
  clam:both(rot(-33,e(28,42,17,29,'petal','c45755',3),28,42)+rot(-17,e(39,35,15,27,'blush','c45755',3),39,35))+
    e(50,33,13,28,'petal','c45755',3)+e(50,60,41,25,'blush','b7454f',3)+
    e(50,55,31,24,'milk','db7f5c',3)+both(dot(38,53,4.2,'573128')+shine(37,52,1.6,1.4)+e(30,61,5,2.8,'fc937c'))+
    line('M45 60Q50 68 55 60','6e3928',3)+
    p('M8 63Q48 79 92 63Q91 80 76 82Q65 94 51 90Q36 94 24 82Q9 80 8 63Z','petal','b84455',3)+
    both(line('M29 76L34 83 M43 78L44 86','fff3c7',3.4))+spark(78,21,.26),
  shuffle:line('M10 27H21C47 27 47 73 73 73H86M71 57L88 73L71 88','137b86',12)+
    line('M10 73H21C47 73 47 27 73 27H86 M71 12L88 27L71 43','21ad9d',12)+
    line('M11 25H21 M64 26H78','aefee6',3),
  stages:both(r(8,8,36,36,8,'sky','1a8ea2',4)+r(8,55,36,36,8,'gold','df8422',4)+gleam('M15 20Q15 15 22 15',4)),
  next:heavy('M31 16L68 50L31 84','a34318','fff5ce')
})

// Kitchen. Toppings sit between the back and front lips of each bowl.
function servingBowl(body,edge,stock,toppings,trim){
  return r(32,79,36,13,6,body,edge,3.5)+
    p('M6 47C8 72 21 86 50 87C79 86 92 72 94 47Z',body,edge,4)+
    e(50,47,44,16,'milk',edge,3.5)+e(50,48,38,11,stock,'ca7e31',2.5)+
    toppings+
    p('M6 47C10 64 90 64 94 47L93 55C86 72 14 72 7 55Z','milk',edge,2.7)+
    gleam('M17 65Q19 70 24 73',3.5)+trim
}
const kernel = (x,y,a) => rot(a,r(x-6,y-6,12,12,4,'gold','d37d1d',2.3)+shine(x-2,y-2,2.5,1.7),x,y)
const lettuce = p('M48 60Q27 57 18 50C2 48 7 29 18 30C9 14 32 7 37 23C44 12 60 20 54 32C68 39 61 51 48 60Z','lime','28894a',3)+
  line('M45 56L26 31M35 43L23 41M39 48L42 34','3ba448',3)+gleam('M21 25Q21 20 26 20',3)
const crescent = 'M62 10C38 32 51 62 83 60Q94 59 87 71C69 99 16 92 12 52C9 24 31 4 59 5Q66 5 62 10Z'
Object.assign(artwork,{
  kitchen:both(r(4,49,22,13,6,'honey','a84827',3.5))+
    p('M14 43H86L84 72Q83 91 50 91Q17 91 16 72Z','red','aa3928',4)+
    e(50,44,39,11,'shell','ad3e27',3.5)+e(50,45,33,7,'honey','d56a21',2)+
    both(dot(36,68,4,'54232c')+shine(35,67,1.5,1.4)+e(30,75,5,3,'ffb689'))+
    line('M44 72Q50 81 56 72','6a2826',3.5)+gleam('M21 59L22 67',4)+
    rot(-21,r(27,8,18,12,6,'honey','a2552a',3)+
      p('M7 31Q9 16 36 16Q62 16 65 31Z','lagoon','177e81',3.5)+
      r(4,28,64,9,4,'sea','137478',3)+gleam('M19 24Q25 20 32 20',3),36,25)+
    line('M70 33C76 25 64 25 71 15M83 31C92 23 78 20 87 10','e78a52',6)+
    line('M70 32C76 24 64 24 71 14M83 30C92 22 78 19 87 9','fff1bf',3),
  soup:servingBowl('lagoon','167782','honey',
    rot(10,place(37,30,.56,artwork.shell),37,30)+
    rot(7,place(72,30,.34,leaf),72,30)+
    kernel(21,44,-21)+kernel(60,39,15)+kernel(75,46,-15)+kernel(47,51,-8)+
    dot(32,51,3,'4fb845')+dot(62,51,3,'4fb845'),
    place(50,75,.19,paw('fffacf'))),
  rice:p('M14 63Q13 55 20 49Q19 41 29 36Q32 25 44 26Q51 22 60 27Q71 27 74 39Q84 41 83 52Q91 58 88 66Q98 84 80 89Q63 95 50 92Q23 95 13 87Q5 78 14 63Z','milk','b36b37',3.7)+
    both(e(35,58,4.5,5.7,'482633')+shine(34,56,1.8,1.6)+e(27,66,5.5,3.4,'ff9983')+
      line('M19 73L21 70M28 48L30 45M26 83L30 84','f6cd8a',3))+
    line('M45 63Q50 70 55 63','653028',3)+
    p('M34 90L35 78Q35 73 41 73H59Q65 73 65 78L66 90Q52 95 34 90Z','midnight','2e344d',3)+
    line('M41 79V84M47 78V82','7799ae',3)+
    both(line('M34 28L19 23M32 32L23 36M37 35L31 41','b93628',6)+
      p('M24 26C10 30 4 15 15 8L19 17L27 11Q34 19 24 26Z','red','af3527',3)+shine(14,18,2,2))+
    e(50,27,23,14,'red','af3527',3)+
    both(dot(41,16,7,'milk','ad362a',2.6)+dot(42,16,3.5,'44252c'))+
    line('M45 28Q50 34 55 28','70222a',2.8)+shine(35,28,3,2),
  cake:rot(-8,g('translate(0 7)',p(crescent,'toast','a04a23',4))+
    p(crescent,'honey','ba561f',4)+
    line('M50 13C14 15 8 64 46 76Q65 81 78 68','fff4b3',4)+
    both(dot(35,62,3,'bd642a'))+dot(28,43,3.5,'d47222')+dot(38,30,2.8,'dc862b')+dot(48,67,2.5,'cd6a1c')+
    star(74,34,.42,'lemon','c46a25',6)+shine(71,29,3,2))+spark(88,11,.18,'ffa71f')+spark(13,74,.21,'ffcd33'),
  noodles:servingBowl('red','a73c29','orange',
    line('M41 34L89 9M48 43L95 22','833e26',7)+line('M41 33L89 8M48 42L95 21','edac57',3.5)+
    ['M20 48Q24 36 38 44T65 42Q77 40 83 50','M25 52Q32 47 42 52T68 50Q76 47 78 54',
      'M42 44Q48 41 45 33Q42 25 52 25Q59 24 55 34Q53 44 62 44','M51 47Q50 37 51 31'].map(d=>line(d,'ca6621',8)+line(d,'fff2a7',4.5)).join('')+
    rot(-63,place(27,34,.45,artwork.razor),27,34)+dot(35,51,3,'52ba54')+dot(69,39,3.8,'61c451'),
    both(line('M33 73L39 78L45 73','fff4b7',3.6))),
  royal:e(50,81,30,12,'honey','b84e21',3)+
    p('M4 63H96Q93 85 50 86Q7 85 4 63Z','berry','a4382b',3.5)+
    e(50,62,46,16,'gold','ba521d',3.7)+e(50,62,38,11,'milk','df8022',2.4)+
    both(place(37,54,.69,lettuce)+dot(25,61,8,'red','ae3321',2.5)+shine(23,59,3,2))+
    rot(-21,place(50,40,.76,artwork.kingRazor),50,40)+
    star(50,79,.28,'lemon','ac421c',7)+both(spark(13,31,.23,'ffb51c')),
  bento:r(6,27,88,62,17,'sky','205b83',4)+r(6,17,88,60,17,'lagoon','205b83',4)+
    r(12,23,76,48,12,'shell','167c7b',2.5)+place(51,33,.8,lettuce)+
    rot(22,e(73,38,12,16,'milk','bf762a',2.5)+dot(73,40,7,'honey'),73,38)+
    star(73,59,.23,'gold','c4591d',8)+place(40,44,.62,artwork.octopus)+
    r(38,74,24,12,5,'gold','935333',2.7)+gleam('M44 78H53',2.5),
  salad:servingBowl('lime','328049','lime',
    lettuce+rot(26,place(61,39,.81,lettuce),61,39)+
    rot(28,place(63,31,.61,root()),63,31)+rot(-18,place(32,37,.48,strawberry),32,37)+
    kernel(66,50,-14)+dot(79,45,5,'red','ae3924',2)+shine(78,43,2,1.5),
    place(50,76,.18,heart)),
  bed:both(r(13,67,12,25,5,'wood','8f462e',3.6))+
    r(6,23,18,59,8,'honey','a45127',3.5)+r(10,48,80,29,9,'milk','a35833',3.2)+
    rot(-9,r(14,38,35,19,8,'milk','b77640',3)+gleam('M21 44H33',4),31,47)+
    p('M42 46Q48 38 58 39H78Q90 39 90 54V74H35V61Q35 52 42 46Z','sky','33609b',3.5)+
    line('M44 68V56Q44 50 50 47','adf9ff',5)+star(65,58,.24,'lemon','bd751a',6)+
    r(6,70,88,13,5,'honey','a45127',3.5)+r(82,49,12,33,6,'honey','a45127',3.5)+gleam('M12 31V40',3)+
    place(66,21,.4,p(crescent,'gold','d07124',7))+spark(84,12,.2,'ffb41b')+spark(37,24,.17,'ffba20'),
  outside:Array.from({length:8},(_,i)=>rot(i*45,line('M74 6V10','ef8b1f',5),74,26)).join('')+
    dot(74,26,12,'gold','dd781f',3)+shine(70,22,4,2)+
    p('M6 81Q17 64 41 67Q59 49 76 65Q85 62 94 76C99 94 6 98 6 81Z','lime','29864d',3.5)+
    p('M32 78L35 44H49L52 78Q44 83 32 78Z','wood','93492b',3.5)+
    p('M20 58C3 53 4 32 20 29C19 6 53 3 59 27C80 34 72 59 56 58Q42 70 20 58Z','clover','26834c',3.5)+
    gleam('M28 23Q33 16 42 18',4)+dot(21,42,6,'red','ad3c29',2)+dot(50,34,6,'red','ad3c29',2)+
    shine(19,40,2,1.5)+shine(48,32,2,1.5)+place(72,74,.2,daisy)+line('M18 77L22 81L26 75','3aa850',3.5),
  swap:p('M17 40Q8 40 8 31Q8 22 17 22H58V12Q58 4 66 8L91 26Q98 31 91 36L66 54Q58 58 58 50V40Z','lagoon','126f74',4)+
    gleam('M17 28H39',4)+
    p('M83 60Q92 60 92 69Q92 78 83 78H42V88Q42 96 34 92L9 74Q2 69 9 64L34 46Q42 42 42 50V60Z','apricot','ac4b20',4)+
    gleam('M18 65L33 54 M52 66H72',4)
})

// The same face on the label and in the shelf row helps early readers.
for(const [id,color] of Object.entries({dog:'sunshine',cat:'orange',bunny:'blush',fox:'red',parrot:'jade',penguin:'sky',unicorn:'opal'})){
  artwork[id+'Can']=rot(-6,
    e(50,77,39,16,'steel','426483',4)+
    p('M11 23H89V76C88 92 12 92 11 76Z',color,'805c51',3.5)+
    line('M12 72C18 86 81 86 88 72','fffaca',3)+
    e(50,23,40,15,'steel','426483',4)+e(50,22,32,9,'bdd2e0','f9ffff',3)+
    rot(-8,e(52,20,13,6,'6b98b0','ffffff',4)+dot(43,22,3,'b6c7dc'))+
    line('M18 38V58','fff5d8',4)+dot(51,59,21,'fffef1')+place(51,59,.41,artwork[id]))
}
const gearColors={
  Dog:['f5b533','a36120'], Cat:['3cc7a0','18765c'], Bunny:['ff90ab','a64062'],
  Fox:['ef6445','953827'], Parrot:['40bdee','216896'], Penguin:['757ee5','43488b']
}
function equipHat(pet,mark){
  const [c,d]=gearColors[pet]
  return rot(-4,
    p('M24 60Q19 20 50 17Q81 20 76 60Z',c,d,4)+
    gleam('M31 32Q35 23 45 22',4)+mark+
    p('M13 55Q50 66 87 55Q95 59 88 69Q50 86 12 69Q5 59 13 55Z',d,d,4)+
    p('M25 61Q50 69 75 61L71 67Q50 76 29 67Z',c))
}
function equipPack(pet,mark){
  const [c,d]=gearColors[pet]
  return rot(-3,
    line('M37 24Q37 5 50 8Q63 5 63 24',d,6)+
    both(r(9,42,10,32,5,d,d,3))+
    r(19,24,62,66,16,c,d,4)+
    r(23,29,54,24,12,'fff2d6',d,3)+
    gleam('M31 35Q34 32 42 32',3.5)+
    dot(50,66,17,'fff6dd',d,3)+mark)
}
function equipBadge(pet,mark){
  const [c,d]=gearColors[pet]
  return rot(-3,
    r(9,26,82,17,8,c,d,3.6)+
    gleam('M17 31H37',3.2)+both(r(15,25,8,19,3,'ffd75c','a8671b',2.4))+
    p('M50 34L75 41V61Q75 81 50 93Q25 81 25 61V41Z','gold','a8671b',4)+
    p('M50 42L68 47V61Q68 75 50 85Q32 75 32 61V47Z',c,d,3)+mark)
}
for(const pet of Object.keys(gearColors)){
  const motif=(x,y,size)=>star(x,y,size,'fff5d6',gearColors[pet][1],3)
  artwork['hat'+pet]=equipHat(pet,motif(50,39,.27))
  artwork['pack'+pet]=equipPack(pet,motif(50,66,.33))
  artwork['badge'+pet]=equipBadge(pet,motif(50,62,.29))
}
artwork.robot=line('M50 22V10','187a83',6)+dot(50,9,7,'gold','ce6b2c')+
  r(2,42,96,24,11,'honey','a15c1e',3)+r(10,19,80,67,22,'milk','196878',4)+
  r(17,30,66,45,16,'midnight','59c1b4',3)+both(e(35,48,5,9,'9affe2')+line('M23 60H30','ff9785',4))+
  line('M43 58Q50 69 57 58','bffff0',3.6)+rot(-8,r(29,80,42,14,7,'lagoon','157683',3))+star(49,86,.23)

// Treasures in the little bedroom cabinet.
artwork.fountain=both(line('M50 60Q25 8 10 56M50 63Q36 4 20 22','2583b2',9)+
  line('M50 60Q25 8 10 56M50 63Q36 4 20 22','73eeff',4)+dot(10,62,4,'sky'))+
  p('M5 68C6 83 17 94 50 94S94 83 95 68Z','shell','b96c2b',4)+e(50,68,45,15,'milk','b96c2b',3)+
  e(50,68,39,10,'lagoon')+r(39,32,22,39,7,'milk','c88145',3)+e(50,45,21,7,'gold','c88145',3)+star(50,23,.48)
artwork.starwing=both(line('M49 51Q48 23 35 17','663582',4)+dot(35,17,5,'gold')+
  p('M49 60C37 87 7 102 14 71Q16 60 26 55C-6 46 -2 -2 29 18Q49 32 49 60','grape','67409f',4)+
  p('M44 53Q14 50 14 28Q30 20 44 53','sky')+e(30,69,10,9,'blush')+spark(26,37,.21,'fffdf1'))+
  e(50,59,7,20,'honey','743875')+star(50,52,.3)
function bullion(c,top,front,edge){
  return p('M6 60L15 37L60 15L87 23L96 53L53 82L6 69Z',c,edge,4)+
    p('M15 37L60 15L87 23L49 47Z',top)+p('M15 37L49 47L53 82L6 69Z',front)+
    line('M10 55L52 66L89 42','fffdeb',3)+line('M15 37L49 47L87 23M49 47L53 82',edge,3)+
    line('M28 39L57 24','fffdf0',4)+spark(74,18,.31,'fffde4')
}
artwork.silver=bullion('steel','edfaff','b1cfe7','516898')
artwork.gold=bullion('amber','fff37a','ffcc28','bd6218')
artwork.amethyst=rot(12,p('M19 62L30 21L49 5L73 24L79 68L55 94L29 83Z','grape','602895',4)+
  p('M49 5L44 30L30 21Z','fcdaff')+p('M44 30L63 27L73 24L49 5Z','ce87ff')+
  p('M44 30L63 27L66 70L37 76Z','a343e7')+p('M79 68L66 70L37 76L55 94Z','7034cc')+
  line('M33 29L27 58','fffaff',6)+spark(65,31,.38,'ffffff'))
artwork.emerald=rot(17,p('M13 22L29 7H71L87 22V78L71 93H29L13 78Z','jade','00795c',5)+
  p('M13 22L29 7L38 22H62L71 7L87 22L71 32V68L87 78L71 93L62 78H38L29 93L13 78L29 68V32Z','51f9b2')+
  p('M29 32L38 22H62L71 32V68L62 78H38L29 68Z','jade','0b9a74',3)+line('M22 45V26L31 18','ffffff',5)+spark(72,67,.36,'ffffdf'))
artwork.ruby=p('M7 46L20 20L49 7L79 17L94 44L82 77L54 94L20 80Z','berry','ad1c46',4)+
  p('M7 46L32 34L20 20L49 7L33 32L61 25L79 17L72 42L94 44L69 61L82 77L53 70L54 94L30 63L20 80Z','ff364b')+
  p('M32 34L61 25L72 42L69 61L53 70L30 63L22 47Z','berry')+
  p('M20 80L30 63L53 70L54 94L82 77L69 61L94 44L82 77L54 94Z','c6003d')+spark(32,28,.38,'fff8ea')+shine(43,37,6,3)
artwork.catseye=rot(24,e(50,50,35,45,'honey','915028',5)+e(50,50,30,41,'9e622d')+
  e(50,50,25,39,'honey')+e(50,50,15,39,'lemon')+e(50,50,6,40,'fffdf2')+
  line('M27 55Q24 28 37 21','fff5b9',4)+spark(64,62,.31,'fffffe'))
artwork.diamond=p('M5 37L25 12H75L95 37L50 91Z','sky','277bbc',5)+
  p('M5 37L30 37L50 91L70 37L95 37L50 91Z','3c98f7')+
  p('M5 37L25 12L30 37L50 12L70 37L75 12L95 37Z','deffff')+
  line('M6 37H94M25 13L30 37L50 89L70 37L75 13M30 37L50 13L70 37','3795dc',3)+
  line('M18 31L30 17H45','ffffff',4)+spark(68,32,.44,'ffffff')
artwork.book=p('M8 25Q26 20 50 32Q74 20 92 25V86Q67 81 50 92Q33 81 8 86Z','jade','147569',5)+
  both(p('M13 16Q31 13 50 24V81Q32 71 13 75Z','milk','a86236',3)+line('M21 32Q33 31 41 37M21 45Q32 44 41 50M21 58Q32 57 41 62','e2a966',3.6))+
  p('M63 21V48L70 42L77 46V17Z','berry','bb5746',2)
artwork.elf=both(p('M24 51L3 44Q9 74 27 72','peach','a25134',3))+
  e(50,60,34,30,'peach','914629',3.5)+e(50,40,36,23,'lime','237c42',3.2)+
  both(rot(29,e(33,42,16,12,'clover','378842',2.4),33,42)+
    e(35,63,5.6,7.6,'2c1c18')+dot(33,60,2.2,'fffde3')+e(26,73,6.5,3.5,'ff846d'))+
  line('M44 73Q50 80 56 73','8c3924',3)+line('M50 31L50 12','338339',4)+
  both(p('M49 20Q35 22 29 4Q46 1 49 20','lime','41882a',3))+rot(-23,e(50,39,12,11,'clover'),50,39)
artwork.ship=line('M48 66V7M73 66V23','733624',6)+
  p('M49 7L77 14L49 23Z','red','98401d',3)+
  p('M24 26H62Q52 40 65 56H14Q28 40 24 26Z','milk','ad5a30',3.5)+
  p('M70 33H89Q84 42 93 54H70Q66 44 70 33Z','red','a64423',3)+
  p('M6 59Q50 69 95 59L78 86H22Z','wood','83401c',4)+
  line('M12 66Q56 75 89 66','ffdc53',5)+
  dot(43,46,6,'ed6043')+dot(36,39,2,'ed6043')+dot(43,36,2.3,'ed6043')+dot(50,39,2,'ed6043')+
  line('M9 85Q18 91 28 85Q40 94 50 85Q60 94 72 85Q81 91 92 85','14b4c6',8)
artwork.mermaid=p('M15 74Q1 13 48 14Q92 9 87 63L96 79Q72 95 33 80Z','grape','7f4288',4)+
  e(49,49,30,29,'peach','923e38',3)+
  p('M18 44Q19 15 43 15Q79 11 82 49Q61 43 56 30Q44 47 18 44Z','grape','7f4288',3)+
  both(e(37,53,4.2,6,'341f26')+dot(36,51,1.9,'ffffff')+e(30,61,5,2.9,'ff8e85'))+
  p('M43 61Q49 65 55 61Q50 76 43 61Z','red','832d26',2)+
  p('M27 76Q51 66 66 84Q72 88 80 82Q70 73 79 66L87 78L96 70Q99 88 83 89Q51 105 27 76Z','jade','216e7b',3)+
  p('M61 10L68 17L79 14L77 24L86 33L72 34L65 43L61 29L51 25L62 21Z','gold','ce6e2a',2.5)

artwork.portal=e(50,86,44,10,'jade','17665c',3.4)+
  e(50,82,40,9,'lime','358e54',2.7)+
  e(50,47,36,42,'moss','196745',3.9)+e(50,47,31,37,'whirl','dcffa2',3)+
  p('M49 14C23 23 14 53 30 69C40 80 63 80 73 60Q56 76 40 66C24 56 28 31 44 27Q62 20 75 37Q70 15 49 14Z','jade')+
  p('M33 71Q18 54 31 34C43 17 72 21 76 44C79 63 60 74 46 65Q32 56 39 42Q45 32 58 36C42 36 40 55 51 57Q64 60 65 47Q64 31 46 31C30 34 24 53 33 71Z','moss')+
  p('M50 50Q53 55 57 50Q60 45 55 42Q47 38 41 47Q45 35 55 37Q69 40 61 54Q55 62 44 56Q42 53 42 50Q45 53 50 50Z','dfff87')+
  line('M24 37Q29 23 40 18M61 78Q74 73 78 58','bcff8c',3.9)+
  both(p('M28 86Q13 88 10 70Q27 70 28 86Z','lime','238752',2.6)+
    p('M30 85Q21 73 29 66Q40 78 30 85Z','clover','218449',2.4))+
  p('M32 89L42 78H59L68 89Q50 92 32 89Z','shell','c18c4e',2.5)+
  spark(78,18,.333,'ffdc3d')+spark(78,18,.203,'fffec0')+spark(16,37,.231,'fff8a2')+
  spark(51,48,.142,'ffffff')+dot(90,34,3,'ffcc28')

artwork.islands=
  p('M8 47H92L84 65L72 70L64 83L51 94L39 85L33 76L23 72Z','earth','87482e',3.6)+
  p('M21 58L40 61L50 91L39 83L33 74L23 71Z','e3a55d')+
  p('M59 62L76 57L64 79L52 91Z','a45535')+
  p('M6 47C6 21 94 21 94 47C94 57 82 61 69 63Q65 75 59 65Q55 61 49 66Q43 70 37 64Q17 64 13 56Q6 56 6 47Z','clover','28753b',3.4)+
  e(50,46,41.5,12.8,'lime')+
  p('M43 48Q53 47 55 51L53 58Q53 75 47 86Q36 81 35 62Q35 54 43 48Z','sky','237cae',2.2)+
  line('M43 62L46 76M48 61L49 69','c0fff3',2.8)+
  p('M32 46Q31 29 23 19L31 18Q41 30 40 47Z','wood','975127',2.7)+
  line('M32 33L37 31M35 40L38 39','ffdc7d',2.2)+
  p('M29 17Q11 8 5 26L22 23Q12 29 16 40Q28 34 30 24Q36 33 47 29Q43 20 36 18Q45 11 55 16Q47 2 34 10Q27 0 15 7Q24 10 29 17Z','clover','237543',3)+
  dot(25,22,4.1,'toast','8d421c',1.9)+dot(32,21,4.3,'wood','8d421c',1.9)+
  r(50,28,30,21,4,'shell','9f5327',2.7)+r(61,36,9,13,4,'sea','885332',1.7)+
  p('M44 31Q57 14 64 13Q71 13 85 31Q84 35 77 33H49Q43 35 44 31Z','red','a83425',2.7)+
  line('M52 28L62 19','ffc898',3)+
  p('M14 81C4 81 4 70 12 68Q13 61 22 61Q30 61 31 68Q39 69 39 75Q39 81 31 81Z','salt','75b8c4',2.7)+
  spark(84,78,.227,'ffc52d')+spark(88,12,.191,'ffd639')

artwork.saucer=rot(-9,
  p('M39 71L25 93Q49 100 75 93L61 71Z','lemon')+
  e(50,63,34,17,'midnight','473274',4)+
  e(50,56,46,16,'grape','503377',4)+
  p('M22 49Q22 17 50 17Q78 17 78 49C73 59 27 59 22 49Z','lagoon','493375',4)+
  gleam('M30 40Q31 30 41 27',5)+
  line('M50 16V9','563676',4)+dot(50,8,6,'gold','a05628',3)+
  both(e(40,42,3.1,4.8,'3a3365')+dot(19,57,4.3,'lemon','79509a',2)+dot(34,63,4,'milk'))+
  line('M46 47Q50 51 54 47','483564',2.6)+dot(50,65,5,'gold','79509a',2))+
  spark(12,27,.22,'ffbc27')+spark(82,11,.2,'ffcd37')+spark(86,82,.26,'b687ff')
artwork.moon=p('M54 7A44 44 0 1 0 94 63Q54 79 40 45Q35 23 54 7Z','sunshine','db8216',4)+
  gleam('M15 45Q17 30 30 22',4.5)+line('M24 55Q31 65 38 55','834425',4)+
  star(73,27,.41,'lemon','de8613',7)+spark(59,48,.16,'fffba0')
artwork.mood=dot(50,50,45,'sunshine','d47219',4)+
  gleam('M19 32 Q25 21 37 17',5)+shine(45,15,3,2)+
  both(e(24,59,9,5,'ff9155')+line('M23 46 Q30 31 38 46','6c3522',6.6))+
  p('M33 58Q50 64 67 58C66 82 35 82 33 58Z','803623','703326',3.2)+
  p('M39 69Q50 61 61 69Q50 80 39 69Z','ff8491')
artwork.sad=dot(50,50,45,'sky','3773ae',4)+
  gleam('M19 32Q25 21 37 17',5)+
  both(line('M20 37Q30 37 36 31','374364',5.4)+e(30,50,5,7,'303455')+e(23,63,7,4,'f3abd0'))+
  line('M39 71Q50 59 61 71','34395d',6)+
  p('M75 54C66 69 68 77 76 77C86 77 87 68 75 54Z','salt','3489be',2.6)

artwork.pat=rot(-18,
  p('M72 69C53 87 26 66 15 62C4 58 7 46 18 49L36 54L12 35C4 26 12 18 21 23L41 37L24 18C19 10 28 2 36 10L53 28L45 15C40 7 51 2 57 11L72 30C82 42 87 48 82 58Z','fff5d9','994526',4)+
  line('M28 56L40 61Q59 70 68 65','ffdfac',5)+
  p('M59 74L82 52Q86 49 91 55L97 63L71 91L60 84Q55 79 59 74Z','ff6761','943d2a',4)+
  dot(80,69,4,'fff4b3'))+spark(15,77,.18)+spark(81,10,.16)
artwork.satiety=
  p('M51 55L64 46L81 64Q95 60 96 73Q96 81 86 83Q83 99 70 95Q61 92 65 80Z','milk','965029',3.6)+
  line('M75 89Q80 89 81 83','fffef8',3.8)+
  p('M48 73C24 76 2 58 6 33C8 12 32 1 51 7C64 10 72 21 73 34Q86 44 77 53L58 73Q51 79 48 73Z','toast','85371c',4)+
  p('M11 32Q18 7 42 10C58 11 68 23 68 36Q56 43 47 60C30 67 7 54 11 32Z','amber')+
  line('M15 33Q20 18 35 16','ffe399',6)+shine(40,16,3.8,2.8)+
  line('M32 31L41 23M41 41L53 29M51 48L60 39','bc5220',4.5)+
  line('M33 34L41 27M43 44L53 34','ffbb49',2.3)+
  line('M52 66Q60 50 72 44','ffb14b',3)+dot(23,49,2.4,'ffdc79')+dot(30,53,1.7,'ffd973')

// Remaining-play-time clock: same gradient-and-outline keepsake style.
artwork.clock = dot(50,55,38,'honey','94512a',4) +
  dot(50,55,30,'milk','dcae6e',2.5) +
  Array.from({length:12},(_,i)=>rot(i*30,line('M50 30V35','c99558',3),50,55)).join('') +
  line('M50 55V37','94512a',6)+line('M50 55L65 64','94512a',6)+
  dot(50,55,4.5,'red','a93a2b',2)+
  r(43,6,14,14,6,'honey','94512a',3.2)+gleam('M24 39Q29 28 40 24',5)

// 星光时间银行：奶油色小屋 + 蓝紫星空屋顶 + 金色星徽。
artwork.bank = r(14,47,72,39,10,'shell','a36634',4) +
  p('M9 50 L43 17 Q50 10 57 17 L91 50 Q98 58 87 61 Q82 63 78 58 L50 33 L22 58 Q18 63 13 61 Q2 58 9 50Z','starry','332e6e',4) +
  line('M25 24L31 18','b3a8f2',4)+
  star(50,31,.22,'gold','c4721a',4)+
  p('M39 86V65Q39 56 50 56Q61 56 61 65V86Z','teal','1b555b',3)+
  dot(56,72,2.8,'gold','a36a24',2)+
  both(r(22,56,8,28,3,'milk','b27a42',3)+r(19,54,14,6,3,'honey','94602a',3))+
  star(50,51,.25,'gold','c4721a',4)+
  both(dot(80,81,7,'lime','46843c',3)+dot(80,78,3,'honey','b77c2c',2))+
  r(8,85,84,6,3,'honey','94602a',3)

// 星光成就小奖章：圆形金质奖章 + 短双绶带 + 星心 + 高光（替代成就处的蝴蝶）。
artwork.medal = both(p('M28 4 L47 10 L45 44 L35 37 L24 40 Z','jade','125d58',3.5)+
  line('M31 11 L33 31','8ff5d2',3))+
  dot(50,61,32,'brass','7f451c',4)+
  dot(50,60,29,'gold','a55a17',3.2)+
  dot(50,59,23,'sunshine','d88a22',2.8)+
  Array.from({length:8},(_,i)=>rot(i*45,dot(50,35.5,2,'fff7b8','c38220',1.4),50,59)).join('')+
  star(50,59,.37,'fff8a6','b96a17',3)+
  gleam('M27 48 Q32 37 44 32',5)+
  shine(29,74,4,2.2)+spark(79,37,.22,'fffbd6')

// 白色大眼猫头鹰管理员：奶白羽毛、琥珀金虹膜、蜂蜜喙、腮红和金星徽。
artwork.owl = both(p('M30 34L15 10Q33 10 43 27','milk','8b5a3b',4))+
  p('M50 20C74 20 87 39 86 63C85 83 70 93 50 93C30 93 15 83 14 63C13 39 26 20 50 20Z','milk','8b5a3b',4)+
  p('M38 75Q50 66 62 75Q50 88 38 75Z','shell','c0905c',3)+
  e(33,52,17,19,'shell','9b683c',3)+e(67,52,17,19,'shell','9b683c',3)+
  dot(33,52,12,'amber','8f4518',3)+dot(67,52,12,'amber','8f4518',3)+
  dot(33,52,7,'night')+dot(67,52,7,'night')+
  dot(29,48,3.2,'fffdf2')+dot(63,48,3.2,'fffdf2')+
  p('M45 64Q50 60 55 64Q55 73 50 77Q45 73 45 64Z','honey','a35e22',3)+
  both(dot(22,72,6,'blush','d66b73',2))+
  star(50,84,.18,'gold','b56c1c',3)+
  line('M36 18Q50 25 64 18','e5c398',3)
Object.assign(artwork,{
  paper: rot(-7,
    r(30,10,58,68,9,'honey','a05a2d',3.8)+
    p('M22 22H62L82 42V84Q82 90 76 90H26Q20 90 20 84V28Q20 22 26 22Z','shell','96562f',3.8)+
    p('M62 22L82 42H70Q62 42 62 34Z','sunshine','96562f',3.4)+
    place(45,64,.40,paw('ffb340'))+line('M30 36H46','e2ac74',4))+
    spark(86,14,.22)+spark(13,74,.18,'e9fbff'),
  sticker: rot(8,dot(50,50,41,'sunshine','c9721c',4)+dot(50,50,32,'shell','eda63c',2.6)+
    star(50,50,.66,'berry','a83240',3)+p('M79 76Q89 71 93 82Q92 89 84 92Z','milk','c98a4a',3)+
    line('M22 42Q24 27 38 21','fff6c5',4))+spark(14,78,.19)+spark(88,17,.16),
  scissors: rot(-4,line('M18 84L84 8','7a9fb4',11)+line('M20 80L79 13','f6fcff',3.6)+
    line('M82 84L16 8','7a9fb4',11)+line('M80 80L21 13','f6fcff',3.6)+
    e(17,85,11,14,'-','ed5a55',8)+e(83,85,11,14,'-','ed5a55',8)+
    dot(50,46,6.5,'gold','a05a24',2.6)+dot(48,44,2,'fff7bf')),
  panda: both(dot(27,27,15,'charcoal','262435',3.6))+
    p('M50 20C77 20 92 38 92 61Q92 93 50 93Q8 93 8 61C8 38 23 20 50 20Z','milk','8d6a4f',3.6)+
    both(rot(-18,e(33,52,11,13.5,'charcoal'),33,52)+dot(35,50,3.8,'ffffff')+dot(36.5,51.5,1.6,'38313c'))+
    both(e(20,68,6.4,3.8,'ff9aa2'))+
    p('M43 64Q50 60 57 64Q60 69 55 74Q50 79 45 74Q40 69 43 64Z','charcoal')+
    line('M50 73Q47 79 42 77M50 73Q53 79 58 77','4a3a40',3.4)+gleam('M22 34Q28 25 38 22',4),
  whale: line('M46 32Q43 20 50 10','5ac8e6',5.5)+
    dot(36,13,4.5,'sky','2f7fae',2.4)+dot(62,9,4,'lagoon','1d8b8b',2.4)+dot(74,20,3.2,'sky','2f7fae',2.2)+
    p('M86 58Q96 42 97 26Q87 30 82 41Q76 27 65 23Q69 40 78 54Z','sky','26709e',4)+
    p('M10 60C10 34 34 22 58 28C78 33 90 48 88 64C86 82 68 90 48 90C26 90 10 82 10 60Z','sky','26709e',4)+
    p('M13 66C30 80 66 82 86 66C80 84 68 90 48 90C28 90 16 82 13 66Z','shell')+
    p('M50 72Q62 68 70 84Q56 86 48 78Z','sea','21729b',3.2)+
    dot(32,55,5,'233247')+dot(30.5,53.5,1.8,'ffffff')+dot(42,65,5.5,'ff9ca7')+
    line('M17 67Q25 72 34 69','1f6a92',3.4)+gleam('M25 41Q32 35 42 34',4),
  dino: p('M78 66Q95 68 98 86Q85 90 74 80Z','lime','2f8a4c',3.6)+
    p('M55 22L62 5L71 24Z','honey','b9651f',3.2)+p('M40 18L45 3L57 17Z','honey','b9651f',3.2)+
    p('M72 34L83 22L87 43Z','honey','b9651f',3.2)+
    p('M14 56C14 30 36 16 58 22C78 27 88 44 85 64C82 82 65 91 46 89C26 87 10 78 14 56Z','lime','2f8a4c',4)+
    p('M58 86C74 82 84 72 85 62C86 84 66 92 46 90C40 90 35 89 31 87C40 88 50 88 58 86Z','clover')+
    p('M28 56C34 58 42 58 50 55C58 64 62 76 56 86C44 88 30 84 24 74C22 66 24 60 28 56Z','shell')+
    e(34,48,8.6,10.5,'291c27')+dot(32,45,3.2,'fffdf2')+dot(36,51,1.6,'c69979')+
    dot(26,62,5.6,'ff9ca7')+line('M15 65Q22 70 30 67','2c7f4b',3.4)+
    e(20,81,9,7,'lime','2f8a4c',3.4)+line('M17 84V86M22 84V86','2c7f4b',2.4)+
    gleam('M36 26Q44 23 52 25',4)
})
// Wild critters for pet brawls and the guard shield
Object.assign(artwork,{
  hedgehog:
    p('M10 64L16 46L4 36L20 30L16 14L32 20L40 6L50 18L64 8L68 24L84 20L80 38L94 48L84 64L70 72L50 74L30 72Z','brown','663826',3.4)+
    e(50,62,35,26,'shell','96562f',3.6)+
    both(dot(21,46,6,'toast','663826',2.6))+
    both(dot(36,58,3.8,'291c27')+dot(34.8,56.4,1.5,'ffffff'))+
    both(e(23,69,6,4,'ff9aa2'))+
    dot(50,68,5,'292331')+dot(48.6,66.4,1.6,'a59080')+
    line('M50 73Q45 78 40 75M50 73Q55 78 60 75','4a3a40',2.8)+
    both(e(36,90,8,4.5,'toast','663826',2.8))+
    gleam('M26 52Q32 44 42 42',4)+spark(88,78,.2)+spark(16,86,.15,'fff797'),
  squirrel:
    p('M58 86C86 94 100 72 95 50C91 32 74 19 58 26C46 32 49 48 61 48C71 48 80 52 78 62C76 72 62 74 52 78Z','orange','a4431d',3.6)+
    line('M70 72C84 68 89 56 83 44C79 36 71 33 65 36','ffdf9a',4)+
    both(e(31,91,10,5,'toast','8f3d1a',2.8))+
    e(50,74,24,20,'amber','8f3d1a',3.6)+
    e(46,76,14,13,'shell')+
    both(p('M28 24Q20 6 36 10Q45 12 42 26Z','orange','8f3d1a',3.2)+p('M30 21Q26 13 34 15Q38 17 36 23Z','ffb7b0'))+
    e(50,42,29,27,'orange','8f3d1a',3.8)+
    both(e(26,52,6,4,'ff9aa2'))+
    both(dot(38,38,4,'291c27')+dot(36.7,36.3,1.6,'ffffff'))+
    e(50,52,16,13,'shell','a4431d',3)+
    dot(50,48,4.2,'4a2a20')+dot(48.6,46.6,1.5,'c69979')+
    line('M50 52Q45 58 40 55M50 52Q55 58 60 55','6b3a22',2.6)+
    r(45.6,58,3.6,5.4,1.6,'shell','96562f',1.8)+r(50.8,58,3.6,5.4,1.6,'shell','96562f',1.8)+
    e(50,81,7.6,9,'toast','7a3f1e',2.8)+
    p('M40 76Q50 67 60 76Q50 80 40 76Z','brown','663826',2.6)+
    line('M50 70L51 64','663826',3)+gleam('M46 84L46 81',2.6)+
    both(dot(39,78,4.6,'orange','8f3d1a',2.4))+
    spark(86,13,.2)+spark(12,32,.16,'fff797'),
  raccoon:
    e(64,78,10,12,'shell','5f6b78',3.2)+
    rot(-24,e(75,70,10.5,11,'charcoal','262334',3.2),75,70)+
    e(84,57,11,11.5,'shell','5f6b78',3.2)+
    e(88,42,9.5,11,'charcoal','262334',3.2)+
    both(e(33,90,9,5,'charcoal','262334',2.8))+
    e(50,74,24,20,'steel','5f6b78',3.6)+
    e(46,77,14,12,'shell')+
    both(p('M24 28Q14 8 32 12Q43 14 40 30Z','steel','5f6b78',3.2)+p('M27 25Q22 15 32 17Q37 18 35 26Z','ffb7b0'))+
    p('M16 48C16 28 32 19 50 19C68 19 84 28 84 48C84 64 68 72 50 72C32 72 16 64 16 48Z','steel','5f6b78',3.6)+
    p('M43 20Q50 15 57 20L54 37Q50 41 46 37Z','shell')+
    e(33,45,12,8.5,'charcoal')+e(67,45,12,8.5,'charcoal')+e(50,43,10,6,'charcoal')+
    both(e(24,56,5,3.4,'ff9aa2'))+
    both(dot(34,45,4.2,'ffffff')+dot(35.2,45.6,2.2,'201c24'))+
    e(50,60,15,10,'shell','5f6b78',2.8)+
    e(50,56,4.8,3.8,'262334')+dot(48.6,54.8,1.4,'ffffff')+
    line('M50 60Q45 65 40 62M50 60Q55 65 60 62','3f3a44',2.6)+
    both(dot(40,81,4.6,'charcoal','262334',2.4))+
    spark(14,30,.16)+spark(88,84,.18,'fff797'),
  boar:
    p('M30 26L34 8L44 20L52 6L60 20L70 10L72 28Z','toast','663826',3.2)+
    both(p('M20 36Q6 26 10 12Q26 16 32 32Z','brown','663826',3.4)+p('M22 32Q14 24 16 18Q24 21 28 30Z','ffb7b0'))+
    both(e(31,91,9,5,'earth','663826',2.8))+
    e(50,62,38,32,'brown','663826',4)+
    e(50,68,24,17,'apricot','97462a',3.4)+
    both(e(43,67,3.2,4.4,'663826')+dot(42,65.6,1.1,'ffcf9c'))+
    both(dot(33,50,4.2,'291c27')+dot(31.8,48.4,1.6,'ffffff'))+
    both(line('M25 42L37 45','663826',3.4))+
    both(e(20,62,6,4,'ff9aa2'))+
    both(p('M28 78Q22 70 27 62Q33 69 34 76Z','shell','96562f',2.8))+
    gleam('M22 40Q28 30 40 28',4.5)+spark(88,16,.18)+spark(12,80,.15),
  deer:
    both(p('M30 34L24 20L13 12L24 17L21 4L29 16L36 6L31 22L35 32Z','shell','96562f',2.8))+
    both(p('M22 42Q4 38 8 22Q24 25 34 38Z','apricot','97462a',3.2)+p('M22 38Q12 35 14 28Q22 30 28 36Z','ffb7b0'))+
    e(50,78,26,16,'apricot','97462a',3.6)+
    e(50,81,15,10,'shell')+
    dot(34,76,2.8,'fff4ca')+dot(64,74,2.4,'fff4ca')+dot(42,72,2,'fff4ca')+
    both(e(38,93,8,4.4,'brown','663826',2.6))+
    e(50,44,26,24,'apricot','97462a',3.6)+
    both(e(27,55,6,4,'ff9aa2'))+
    both(dot(38,44,4.4,'2b1c22')+dot(36.6,42.4,1.7,'ffffff'))+
    dot(44,30,2,'fff4ca')+dot(56,30,2,'fff4ca')+
    e(50,57,13,10,'shell','97462a',2.8)+
    e(50,53,4.4,3.6,'663826')+dot(48.8,52,1.3,'ffd6ac')+
    line('M50 57Q45 62 40 59M50 57Q55 62 60 59','6b3a22',2.6)+
    gleam('M28 32Q33 25 42 22',3.6)+spark(87,20,.18)+spark(12,70,.14),
  crab:
    both(line('M22 68L9 74 M25 77L12 83 M30 85L19 90','c24836',4.4))+
    both(p('M32 50 C14 48 6 34 12 24 C19 13 35 17 38 30 L29 34 L34 42Z','red','a42f26',3.4)+
      p('M31 58 C18 62 10 54 12 46 C16 39 28 43 32 50Z','berry','a42f26',3.2)+
      gleam('M17 27Q20 22 27 22',3))+
    e(50,64,31,23,'red','a42f26',3.8)+
    e(50,67,19,13,'shell')+
    both(e(23,71,5.5,3.6,'ff9aa2'))+
    both(line('M38 46V31','a42f26',4.6)+dot(38,26,10,'shell','a42f26',3.2)+dot(39,26,4.4,'291c27')+dot(37.5,24.2,1.8,'ffffff'))+
    line('M50 67Q45 74 39 71M50 67Q55 74 61 71','8f3a2e',2.8)+
    dot(38,60,2.6,'e2604c')+dot(58,56,3,'e2604c')+dot(62,68,2.2,'e2604c')+
    gleam('M26 56Q34 51 44 52',3.6)+spark(88,16,.18)+spark(10,38,.14,'fff797'),
  gull:
    both(p('M37 85 L33 94 L47 91 L43 85Z','orange','a04a22',2.6))+
    p('M26 74 L7 84 L15 90 L31 82Z','steel','5f6b78',3.2)+
    e(48,62,25,26,'shell','5f6b78',3.6)+
    p('M57 43 C79 47 91 60 85 74 C77 88 57 84 51 69Z','steel','5f6b78',3.4)+
    p('M70 66 C79 70 83 76 80 82 C73 84 67 78 65 71Z','5f6b78','4c5866',2.8)+
    line('M60 52Q73 62 70 76 M55 57Q64 66 61 78','5f6b78',2.6)+
    e(43,38,22,20,'shell','5f6b78',3.6)+
    p('M24 37 L5 43 L25 50Z','honey','9d5424',3.2)+
    line('M23 43H12','f08a2a',2.6)+
    dot(48,36,4.6,'291c27')+dot(46.5,34.2,1.8,'ffffff')+
    dot(31,46,5,'ffb7a0')+
    line('M8 16Q17 12 26 16','9fd6e8',3.2)+
    gleam('M34 52Q41 48 49 47',3.6)+spark(88,18,.18)+spark(14,62,.14,'fff797'),
  octopus:
    both(p('M18 62 C8 68 6 82 14 89 C23 93 31 86 27 79 C25 75 19 78 21 83','grape','6b47a8',3.4)+
      p('M33 72 C29 80 31 89 39 91 C45 90 45 83 40 81','grape','6b47a8',3.2)+
      dot(16,78,2.4,'shell','6b47a8',1.2)+dot(23,87,2,'shell','6b47a8',1.2))+
    p('M19 54 C19 26 34 12 50 12 C66 12 81 26 81 54 C81 66 68 72 50 72 C32 72 19 66 19 54Z','grape','6b47a8',3.8)+
    both(dot(37,44,9.5,'shell','6b47a8',2.8)+dot(38,44,4.6,'291c27')+dot(36.4,42.2,1.8,'ffffff'))+
    both(e(24,57,5.6,3.6,'ff9aa2'))+
    line('M50 54Q45 62 38 58M50 54Q55 62 62 58','6b47a8',2.8)+
    dot(30,24,2.4,'e8d4ff')+dot(66,32,2,'e8d4ff')+
    gleam('M34 28Q41 20 51 18',4.4)+spark(88,16,.18)+spark(12,36,.14,'fff797'),
  frog:
    both(p('M25 70 C12 70 9 86 20 92 C33 96 40 84 33 74Z','clover','267a3f',3.4)+
      p('M8 86 Q16 82 25 88 Q16 96 8 90Z','clover','267a3f',3)+
      line('M30 78Q27 84 30 89','8ee35a',3))+
    e(50,64,29,25,'lime','267a3f',3.8)+
    e(50,68,19,15,'shell')+
    both(dot(34,31,16,'lime','267a3f',3.6)+dot(34,29,9.5,'shell','267a3f',2.8)+dot(35,29,4.6,'291c27')+dot(33.4,27.2,1.8,'ffffff'))+
    both(e(23,60,5.6,3.6,'ff9aa2'))+
    line('M50 57Q42 67 31 62M50 57Q58 67 69 62','267a3f',3.2)+
    dot(46,43,2,'267a3f')+dot(54,43,2,'267a3f')+
    dot(64,48,3,'3f9646')+dot(72,56,2.4,'3f9646')+dot(78,46,2,'3f9646')+
    gleam('M25 72Q30 68 37 68',3.4)+spark(88,16,.18)+spark(12,32,.14,'fff797'),
  owl:
    both(p('M22 30 L15 6 L39 20Z','toast','663826',3.4)+p('M23 24 L20 13 L31 20Z','ffb7a0'))+
    both(p('M16 54 C6 62 5 78 14 88 C23 84 25 68 25 57Z','earth','663826',3.2))+
    p('M19 56 C19 30 32 17 50 17 C68 17 81 30 81 56 C81 80 68 91 50 91 C32 91 19 80 19 56Z','toast','663826',3.8)+
    p('M50 34 C65 34 73 46 73 62 C73 77 63 86 50 86 C37 86 27 77 27 62 C27 46 35 34 50 34Z','shell')+
    line('M36 56Q42 62 48 56 M52 56Q58 62 64 56 M40 69Q46 75 52 69 M54 69Q60 75 66 69','b77b45',2.4)+
    both(dot(37,42,15,'shell','663826',3.2)+dot(37,42,10,'honey','a35424',2.4)+dot(37,42,5,'291c27')+dot(35.4,40.2,2,'ffffff'))+
    p('M50 45 L43 55 L50 63 L57 55Z','honey','a35424',2.8)+
    both(line('M40 92V98 M46 93L48 98','c67a21',3.4))+
    gleam('M26 40Q29 31 36 27',3.6)+spark(88,18,.18)+spark(12,62,.14,'fff797'),
  shield:
    p('M50 7C63 17 76 19 88 19C88 52 80 76 50 94C20 76 12 52 12 19C24 19 37 17 50 7Z','honey','9d5424',4)+
    p('M50 17C60 24 70 26 79 26C79 52 72 70 50 84C28 70 21 52 21 26C30 26 40 24 50 17Z','jade','0f6b53',3)+
    line('M50 22V80','61e3b2',2.2)+
    star(50,46,.5,'gold','c9791c',2.6)+
    dot(25,36,2.4,'fff4a8')+dot(75,36,2.4,'fff4a8')+
    gleam('M21 26Q23 21 28 17',3.6)+spark(84,12,.19)+spark(14,76,.15)
})
// Deep sea picture-book friends
const clownIcon = rot(-14,
  p('M35 49C12 25 1 24 9 49C2 78 17 71 35 51Z','honey','b04a1e',4)+
  p('M33 40Q34 10 54 17L68 30L64 67Q44 96 39 64Z','orange','b04a1e',4)+
  p('M25 51Q61 -1 95 46Q99 50 95 55Q66 100 25 51Z','orange','b04a1e',4)+
  p('M43 21Q53 48 43 80Q50 84 57 78Q65 48 56 18Z','milk','b04a1e',3)+
  p('M67 26Q76 46 68 77Q74 80 80 70Q85 46 77 28Z','milk','b04a1e',2.8)+
  p('M41 63Q74 68 94 51Q72 86 41 63Z','sunshine')+
  p('M55 52Q31 48 41 61Q51 67 55 52Z','peach','b75e3d',2.7)+
  dot(78,44,6,'372638')+dot(76.4,42.4,2.2,'ffffff')+dot(85,54,4,'ff9aa2')+gleam('M49 34L55 30',4)
)
const tangIcon = rot(-13,
  p('M35 50C12 24 1 25 10 50C2 78 18 72 35 52Z','sunshine','b0641c',4)+
  p('M33 38Q35 10 56 17L68 30L64 66Q44 94 38 62Z','sky','1f5fa6',4)+
  p('M25 51Q60 -1 94 45Q99 50 94 56Q66 100 25 51Z','sky','1f5fa6',4)+
  p('M40 62Q72 68 94 51Q72 87 40 62Z','lagoon')+
  p('M58 23Q73 27 86 41Q76 36 62 36Q52 34 46 28Z','midnight','1a3a70',2.6)+
  line('M48 38Q56 50 58 66M62 36Q70 48 70 66','1a3a70',3.2)+
  dot(78,44,6,'22304d')+dot(76.4,42.4,2.2,'ffffff')+gleam('M48 34L54 30',4)+spark(88,18,.16,'fff797')
)
const shrimpIcon = rot(-10,
  line('M60 26Q78 8 94 12M58 30Q82 18 97 28','b04a1e',3)+
  p('M60 18Q44 18 32 32Q10 52 18 74Q26 88 44 86Q30 74 36 56Q44 38 66 34Z','peach','b04a1e',4)+
  p('M24 76Q10 84 8 98Q22 96 30 88Q38 96 52 94Q46 82 34 82Z','berry','a8431d',3.6)+
  line('M39 34L49 44M29 48L41 56M24 64L36 68','e07c50',3)+
  line('M45 42L53 54M39 48L47 60M34 62L42 72','f79a70',2.8)+
  dot(61,27,8,'milk','a8431d',2.8)+dot(62,27,3.8,'291c27')+dot(60.8,25.4,1.5,'ffffff')+
  line('M46 70Q54 73 60 67','b04a1e',2.8)+gleam('M29 46Q33 40 39 38',3.4)+spark(84,80,.16,'fff2c4')
)
const starfishIcon = p('M50 10Q55 0 60 11L70 32L91 36Q102 38 94 47L77 63L81 85Q82 96 72 92L50 82L28 92Q18 96 19 85L23 63L6 47Q-2 38 9 36L30 32L40 11Z','orange','a8431d',4)+
  p('M50 20Q53 15 56 22L64 39L79 42Q85 43 80 48L68 60L71 76Q71 82 65 80L50 73L35 80Q29 82 29 76L32 60L20 48Q15 43 21 42L36 39L44 22Z','sunshine')+
  both(dot(40,49,4.8,'372638')+dot(38.6,47.4,1.8,'ffffff'))+
  line('M50 56Q45 62 40 58M50 56Q55 62 60 58','a8431d',2.8)+
  both(e(30,57,4.6,2.9,'ff9aa2'))+
  dot(50,30,2.6,'fff2c4')+dot(50,71,2.6,'fff2c4')+
  gleam('M28 20Q32 14 38 12',3.6)+spark(8,78,.16,'fff797')
const seahorseIcon =
  line('M56 68C74 72 82 84 72 93C62 100 49 93 52 83C54 75 64 76 66 82','c96a24',11)+
  line('M56 68C74 72 82 84 72 93C62 100 49 93 52 83C54 75 64 76 66 82','honey',6)+
  p('M44 56Q22 68 16 54Q26 50 32 44Q20 40 26 30Q40 40 48 44Z','sunshine','c96a24',3)+
  p('M62 24Q78 22 86 30Q88 36 78 38Q66 40 56 36Z','orange','b04a1e',3.6)+
  dot(50,44,22,'orange','b04a1e',4)+
  p('M30 48C24 62 30 76 46 82C60 86 74 80 74 66C74 54 60 48 50 46Z','orange','b04a1e',4)+
  p('M40 25L34 12L46 20L48 6L56 20Z','sunshine','c96a24',3)+
  dot(55,40,8,'milk','b04a1e',2.8)+dot(56,40,4,'291c27')+dot(54.6,38.4,1.6,'ffffff')+
  e(41,50,5,3.2,'ff9aa2')+line('M64 36Q70 37 74 34','b04a1e',2.8)+
  dot(42,62,2.4,'ffd77e')+dot(52,70,2.4,'ffd77e')+dot(64,72,2.2,'ffd77e')+spark(84,14,.18,'fff797')
const jellyIcon =
  line('M32 62Q24 78 32 92M44 64Q38 82 46 96M56 64Q54 82 62 94M68 62Q76 76 68 90','b46ae0',6)+
  line('M32 62Q24 78 32 92M44 64Q38 82 46 96M56 64Q54 82 62 94M68 62Q76 76 68 90','e2b8ff',2.6)+
  p('M14 56C14 26 30 10 50 10C70 10 86 26 86 56C80 64 70 64 64 56C58 64 46 64 40 56C34 64 22 64 14 56Z','grape','6b47a8',4)+
  p('M22 48C24 30 34 20 48 18C40 26 36 38 36 54C30 58 24 56 22 48Z','f1d8ff')+
  both(dot(38,44,5,'372638')+dot(36.6,42.4,1.8,'ffffff'))+
  both(e(28,52,5.4,3.4,'ff9aa2'))+
  line('M44 53Q50 59 56 53','6b47a8',2.8)+
  dot(66,26,2.6,'f1d8ff')+dot(76,36,2,'f1d8ff')+gleam('M26 34Q32 24 42 20',4.4)+spark(88,18,.18,'fff797')
const lobsterIcon =
  line('M44 22Q34 6 20 8M56 22Q64 6 80 10','b23324',3)+
  both(p('M34 54Q16 50 12 34Q10 24 20 22Q30 22 30 32Q33 24 40 28Q44 36 38 46Q40 54 34 54Z','red','a42f26',3.4)+dot(23,29,3,'fff2c4'))+
  p('M38 74Q50 82 62 74L60 90Q50 100 40 90Z','berry','a42f26',3.6)+
  p('M32 86Q40 98 50 96Q60 98 68 86Q74 96 62 100Q50 104 38 100Q26 96 32 86Z','red','a42f26',3.4)+
  e(50,58,22,20,'red','a42f26',4)+
  e(50,62,13,11,'shell')+
  both(line('M38 44V32','a42f26',4.6)+dot(38,27,9,'shell','a42f26',3)+dot(39,27,4,'291c27')+dot(37.6,25.4,1.6,'ffffff'))+
  both(e(27,62,5.4,3.4,'ff9aa2'))+
  line('M50 62Q45 69 39 66M50 62Q55 69 61 66','8f3a2e',2.8)+
  dot(42,54,2.4,'ffd77e')+dot(58,53,2.6,'ffd77e')+gleam('M30 52Q36 47 44 48',3.6)+spark(86,78,.16,'fff797')
const pufferIcon =
  Array.from({length:12},(_,i)=>rot(i*30,p('M50 6L44 23H56Z','lemon','b7851f',2.8))).join('')+
  both(p('M20 52Q6 46 8 60Q12 68 24 64Z','honey','b7851f',3.4))+
  dot(50,52,32,'sunshine','b7851f',4)+
  e(50,62,24,18,'milk')+
  both(dot(38,46,9,'milk','8b5c18',2.8)+dot(39,46,4.8,'291c27')+dot(37.4,44.2,1.8,'ffffff'))+
  both(e(26,58,5.6,3.6,'ff9aa2'))+
  e(50,62,9,6,'peach','a85c2a',2.6)+line('M44 62H56','a85c2a',2.4)+
  dot(36,72,2.6,'d9a13f')+dot(60,72,2.8,'d9a13f')+dot(68,64,2.2,'d9a13f')+
  gleam('M26 36Q32 27 42 24',4.4)+spark(88,16,.18,'fff797')
const lanternIcon =
  spark(66,14,.34,'ffec7e')+dot(66,14,5.5,'fff7b0','e2a92b',2.4)+
  line('M64 20Q58 22 55 30','6f8fc4',3.6)+
  p('M30 54C12 38 4 40 10 56C4 72 18 70 32 58Z','midnight','0f1c3a',4)+
  p('M24 56Q40 20 74 30Q98 40 92 62Q86 84 56 84Q30 84 24 56Z','midnight','0f1c3a',4)+
  p('M28 62Q54 82 88 64Q82 84 56 84Q34 84 28 62Z','3f5f96')+
  p('M72 58Q88 56 92 64Q86 74 74 70Z','6b1e3a','0f1c3a',2.8)+
  p('M76 60L79 66L82 60ZM85 62L87 67L90 64Z','milk')+
  dot(66,44,8,'milk','0f1c3a',3)+dot(67,44,4.4,'291c27')+dot(65.6,42.4,1.8,'ffffff')+
  e(56,56,5,3.2,'ff9aa2')+gleam('M31 42Q38 33 50 30',4.2)+dot(44,36,2,'6f8fc4')
const turtleIcon =
  both(p('M24 46Q6 36 4 48Q8 58 26 56Z','jade','17665c',3.4)+p('M22 74Q6 78 8 90Q20 92 30 80Z','jade','17665c',3.4))+
  e(50,66,30,26,'lagoon','17665c',4)+
  e(50,64,20,17,'mint','2b8a5c',3)+
  line('M50 47V81M36 54L44 64L36 74M64 54L56 64L64 74','2b8a5c',2.6)+
  dot(50,30,20,'jade','17665c',4)+
  both(dot(42,28,5.4,'milk','17665c',2.4)+dot(42.8,28,2.8,'291c27')+dot(41.6,26.8,1.1,'ffffff'))+
  both(e(31,36,5,3,'ff9aa2'))+line('M43 38Q50 44 57 38','17665c',2.8)+
  gleam('M34 22Q39 14 47 13',4)+spark(86,14,.18,'fff797')
Object.assign(artwork,{clown:clownIcon,tang:tangIcon,shrimp:shrimpIcon,starfish:starfishIcon,seahorse:seahorseIcon,jelly:jellyIcon,lobster:lobsterIcon,puffer:pufferIcon,lantern:lanternIcon,turtle:turtleIcon})

// Festival theme switch icon: a six-armed snowflake with a milk-white core.
const snowIcon=Array.from({length:3},(_,i)=>rot(i*60,
  line('M50 12V88','49c2eb',6)+line('M50 25L39 16 M50 25L61 16 M50 75L39 84 M50 75L61 84','49c2eb',5)+
  gleam('M50 20V44',4)
)).join('')+dot(50,50,9,'milk','49c2eb',3)
Object.assign(artwork,{snow:snowIcon})

// The balloon clown's icon: three bright balloons on curling strings, the
// same red, honey and sky bunch he holds on the plaza.
Object.assign(artwork,{
  balloon:e(50,30,19,23,'red','b43429',4)+
    gleam('M38 23 Q40 15 48 13',3.4)+
    e(28,44,14,17,'honey','c06a1f',3.6)+
    gleam('M20 40 Q21 34 27 32',2.8)+
    e(72,44,14,17,'sky','2a6f9b',3.6)+
    gleam('M64 40 Q65 34 71 32',2.8)+
    p('M46 51 L50 57 L54 51Z','red','b43429',2.6)+
    p('M24 59 L28 64 L32 59Z','honey','c06a1f',2.4)+
    p('M68 59 L72 64 L76 59Z','sky','2a6f9b',2.4)+
    line('M50 57 Q46 71 52 82 Q55 89 50 95','b98a5c',3)+
    line('M28 64 Q24 76 32 84 Q36 90 29 95','b98a5c',3)+
    line('M72 64 Q77 76 69 84 Q65 90 73 95','b98a5c',3)+
    spark(84,18,.12,'fff797')})

// The sightseeing balloon's icon: a striped envelope over its little wicker
// basket, in the same candy palette as the envelope it labels.
Object.assign(artwork,{
  hotair:e(50,36,26,29,'red','b43429',4)+
    gleam('M32 27 Q37 15 49 11',4)+
    line('M40 60 Q44 72 46 75','b98a5c',2.6)+
    line('M60 60 Q56 72 54 75','b98a5c',2.6)+
    r(43,75,14,11,3,'b98a5c','94512a',2.6)+
    spark(74,14,.11,'fff797')})

// ---------------------------------------------------------------------------
// The word book draws every card from the lexicon id, so an id without art
// silently falls back to a paw print and the card looks broken. These are the
// entries the lexicon can file that had no drawing yet: the places a child can
// tap and the three verbs the tool buttons speak.
// ---------------------------------------------------------------------------
const conifer = (x,y,s) => place(x,y,s,
  p('M50 6 L74 44 H26Z','clover','2b7a44',3)+
  p('M50 30 L84 78 H16Z','lime','2b7a44',3)+
  line('M50 78 V96','8b5a33',7)+gleam('M40 60 L50 44',4))
const broadleaf = (x,y,s) => place(x,y,s,
  dot(50,34,28,'lime','2e8046',3.5)+dot(30,50,20,'clover','2e8046',3)+dot(70,50,20,'clover','2e8046',3)+
  line('M50 66 V96','8b5a33',7)+gleam('M36 26 Q42 18 50 17',4))
const waveLine = (y,c='a8ecff') => line('M6 '+y+' Q20 '+(y-9)+' 34 '+y+' T62 '+y+' T90 '+y,c,5)

Object.assign(artwork,{
  // A striped tower on a rock, with the lamp lit: the landmark the reef map
  // points at, not a generic house.
  lighthouse:
    line('M42 74 L38 30 H62 L58 74Z','milk','b8623a',3.5)+
    p('M38 30 H62 L58 74 H42Z','milk')+
    p('M40 42 H60 L59 54 H41Z','red','b1332b',2.5)+
    p('M42 62 H58 L57 73 H43Z','red','b1332b',2.5)+
    r(34,22,32,10,4,'charcoal','2b2a36',3)+
    r(40,8,20,16,5,'honey','a95c22',3)+
    r(44,11,12,10,4,'sunshine','fff6c2',2.6)+
    p('M38 8 H62 L50 1Z','red','a93026',3)+
    line('M50 1 V-6','8b5a33',3)+
    line('M36 18 L6 8 M64 18 L94 8','ffe98a',5)+
    e(50,84,44,15,'steel','8a9aa6',3)+e(50,86,30,9,'c9d6de')+
    waveLine(95,'2fb3c9')+spark(84,30,.13,'fff797'),
  forest: conifer(26,58,.62)+conifer(74,62,.52)+conifer(50,44,.78)+
    e(50,92,46,8,'2f8a4c')+gleam('M34 84 Q50 78 66 84',4),
  woods: broadleaf(28,54,.62)+broadleaf(74,58,.54)+broadleaf(50,40,.8)+
    e(50,92,46,8,'3f9a52')+dot(28,88,5,'ffd75e')+dot(70,92,4,'ff9a6a'),
  ocean:
    p('M0 46 H100 V100 H0Z','sea')+
    p('M0 46 Q18 34 36 46 T72 46 T108 46 V100 H0Z','lagoon','1d8fa8',3)+
    p('M0 62 Q18 50 36 62 T72 62 T108 62 V100 H0Z','sky','2b7fa8',3)+
    line('M12 54 Q20 48 28 54 M58 54 Q66 48 74 54','d6fbff',4)+
    place(50,76,.52,artwork.fish)+
    dot(22,34,7,'d6fbff')+dot(30,20,4,'d6fbff')+dot(14,22,3,'d6fbff'),
  beach:
    p('M2 62 Q30 44 58 56 Q82 66 98 60 V100 H2Z','sunshine','d99b3c',3)+
    p('M2 74 Q34 60 62 72 Q84 80 98 76 V100 H2Z','apricot','d99b3c',2.5)+
    place(30,72,.42,artwork.shell)+
    star(70,74,.34,'peach','c2653a',3)+
    line('M8 92 Q26 86 44 92 M56 94 Q74 88 92 94','fff3c9',4)+
    p('M6 44 Q22 30 42 36 Q30 46 6 44Z','milk','c99a5c',2.5),
  scarecrow:
    line('M50 30 V96','9a6634',7)+
    line('M18 48 H82','9a6634',6)+
    p('M30 40 H70 L64 78 Q50 84 36 78Z','sky','2f7fa0',3)+
    p('M38 46 H62 L60 60 H40Z','milk','2f7fa0',2)+
    line('M48 40 V78 M52 40 V78','ffd75e',3)+
    line('M18 48 L14 58 M82 48 L86 58','ffd75e',4)+
    line('M22 44 L14 40 M78 44 L86 40','ffd75e',4)+
    dot(50,24,15,'ffdca0','c68a4a',3)+
    both(dot(45,23,2.4,'3a2b22'))+
    line('M45 30 Q50 34 55 30','b0713a',2.6)+
    p('M28 18 H72 L66 8 Q50 2 34 8Z','straw','c08a2c',3)+
    line('M32 14 H68','a9741f',3)+
    e(50,94,30,7,'2f8a4c'),
  mill:
    line('M46 44 H54 L58 88 H42Z','shell','b08a55',3)+
    p('M46 44 H54 L58 88 H42Z','shell')+
    line('M44 60 H56 M43 74 H57','c9a271',2.5)+
    p('M50 34 L62 44 H38Z','red','a93026',3)+
    rot(18,r(46,10,8,34,3,'milk','a8794a',2.5),50,44)+
    rot(108,r(46,10,8,34,3,'milk','a8794a',2.5),50,44)+
    rot(198,r(46,10,8,34,3,'milk','a8794a',2.5),50,44)+
    rot(288,r(46,10,8,34,3,'milk','a8794a',2.5),50,44)+
    dot(50,44,5,'brown','8b5139',2)+
    e(50,92,34,8,'2f8a4c')+spark(80,20,.14,'fff797'),
  harbor:
    p('M4 66 H96 V100 H4Z','sea')+
    waveLine(76,'9fe6f7')+waveLine(90,'9fe6f7')+
    line('M14 62 V84 M34 62 V84 M54 62 V84 M74 62 V84','9a6634',6)+
    r(8,56,84,10,3,'wood','8c5227',3)+
    line('M14 64 H88','d69a56',3)+
    p('M62 30 H86 L80 54 H68Z','red','a93026',3)+
    line('M74 30 V6','8b5a33',4)+
    p('M75 8 L94 16 L75 24Z','milk','b8623a',2.5)+
    dot(66,44,2.6,'2a2530')+dot(72,44,2.6,'2a2530')+dot(78,44,2.6,'2a2530')+
    line('M18 20 Q24 12 32 12','fff8db',3),
  library:
    r(12,44,76,48,6,'wood','8a5028',3.5)+
    r(16,48,68,40,4,'honey')+
    line('M18 62 H82 M18 76 H82','a25f2c',3)+
    [22,32,42,52,62,72].map((x,i)=>r(x,50+(i%2)*14,8,12,2,['red','sky','lime','gold','grape','lagoon'][i],'8b5a33',2)).join('')+
    p('M4 46 L50 12 L96 46 Q100 50 96 54 H4 Q0 50 4 46Z','clover','2c7a45',3.5)+
    dot(50,34,9,'lime','2c7a45',2.5)+
    line('M50 58 V70','8b5a33',3)+
    place(50,80,.30,artwork.book),
  petstore:
    r(10,42,80,50,8,'shell','a06a3c',3.5)+
    p('M4 44 L50 10 L96 44 Q100 48 92 50 H8 Q0 48 4 44Z','berry','a93026',3.5)+
    r(30,62,40,30,5,'milk','c08a4a',3)+
    r(34,66,32,22,4,'lagoon')+
    place(50,77,.36,paw('fff6de'))+
    gleam('M18 56 H30',3.5)+
    line('M22 42 V32 M78 42 V32','8b5a33',4)+
    dot(22,30,5,'gold','c08a2c',2.4)+dot(78,30,5,'gold','c08a2c',2.4),
  // Verbs: the tool the child taps, not the thing it makes.
  dig: rot(22,r(46,20,10,50,5,'toast','995228',4)+
    p('M26 62 Q26 54 36 54 H64 Q74 54 74 62 V72 Q72 88 50 96 Q28 88 26 72Z','sky','157591',4)+
    p('M36 66 Q50 58 64 66 Q64 80 50 88 Q36 80 36 66Z','sea')+
    r(42,6,16,18,5,'honey','a2552a',3.5)+gleam('M46 10 L48 18',3))+
    p('M8 84 Q22 72 42 80 Q56 86 44 94 H8Z','earth','a9743c',2.5)+
    dot(20,88,3,'fff3c9')+dot(34,90,2.4,'fff3c9'),
  fishAction:
    line('M14 88 Q34 30 82 24','8b5a33',5)+
    line('M82 24 Q90 40 84 56','d8e6ef',3)+
    p('M84 56 Q90 62 86 68 Q80 64 84 56Z','steel','7d8a99',2.5)+
    place(46,74,.40,artwork.fish)+
    p('M40 20 Q52 10 66 14 Q58 24 40 20Z','sky','2b7fa8',2.5)+
    waveLine(94,'4fc3d8')+
    spark(70,8,.12,'fff797'),
  play:
    p('M50 8 L86 44 L50 92 L14 44Z','red','a93026',3.5)+
    p('M50 8 L86 44 L50 92Z','gold')+
    line('M50 8 V92 M14 44 H86','a93026',2.6)+
    line('M50 92 Q56 100 44 100','a93026',3)+
    spark(78,18,.13,'fff797')+spark(24,74,.11,'fff797')+
    dot(20,18,9,'sky','2b7fa8',2.6)+dot(20,18,4,'milk'),
  cook: rot(-8,r(16,40,68,48,10,'red','a93026',3.5)+
    r(12,34,76,12,5,'charcoal','2b2a36',3)+
    line('M30 34 Q26 16 38 10 M50 34 Q46 12 60 8 M70 34 Q68 20 78 16','dbe7f0',5)+
    gleam('M22 54 H34',4))+
    p('M22 88 H78','8b5a33',4),
  harvest:
    e(50,60,40,26,'honey','a2552a',3.5)+
    p('M12 58 Q50 40 88 58 L82 84 Q80 92 68 92 H32 Q20 92 18 84Z','toast','a2552a',3.5)+
    line('M20 70 H80 M24 82 H76','c87526',3)+
    place(40,52,.34,artwork.carrot)+place(64,50,.30,artwork.apple)+
    line('M50 58 Q50 34 50 26','2f8a4c',3)+
    p('M50 30 Q40 22 42 12 Q54 14 54 28Z','lime','2f8a4c',2.4)+
    gleam('M28 64 L30 74',3),
  feed:
    e(50,58,40,18,'milk','b08a55',3.5)+
    p('M14 56 Q14 50 24 50 H76 Q86 50 86 56 L82 82 Q80 92 50 92 Q20 92 18 82Z','shell','b08a55',3.5)+
    p('M20 58 Q50 44 80 58 Q78 70 50 70 Q22 70 20 58Z','apricot','c08a4a',2.5)+
    [[34,62],[50,58],[66,62],[42,66],[58,66]].map(([x,y])=>dot(x,y,3.2,'ffd75e','c08a2c',1.6)).join('')+
    line('M20 76 H80','c9a271',3)+
    place(50,40,.30,artwork.heart)
})

// A place the child taps that shares its shape with an existing drawing: the
// cottage is the house, the shop's pet window is the shop. Aliasing keeps one
// drawing to maintain instead of two near-identical ones.
Object.assign(artwork,{cottage:artwork.house})

// Prayer at the fountain: two cupped hands under a rising spark, so the card
// reads as the action rather than as the fountain it happens at.
Object.assign(artwork,{
  pray:
    dot(50,26,16,'sunshine','d99b3c',3)+
    star(50,26,.42,'fff7c2','e0a12c',2)+
    line('M50 4 V12 M26 12 L31 18 M74 12 L69 18','ffd75e',3.5)+
    p('M12 62 Q12 54 22 54 H36 Q44 54 44 62 V74 Q44 92 28 92 Q12 92 12 74Z','skin','c98a52',3)+
    p('M88 62 Q88 54 78 54 H64 Q56 54 56 62 V74 Q56 92 72 92 Q88 92 88 74Z','skin','c98a52',3)+
    line('M17 62 V72 M83 62 V72','e8b07a',3)+
    p('M44 78 Q50 72 56 78 Q56 92 50 92 Q44 92 44 78Z','skin','c98a52',2.5)+
    gleam('M20 66 Q22 60 28 60',3.5)+
    e(50,96,40,6,'sky','2b7fa8',2.5)
})
