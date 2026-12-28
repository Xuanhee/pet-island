// Inline art for the dive bag, Dave's counter, the kitchen and pet meals.
// Named paints use the island's existing per-icon gradient namespace.
const paint=c=>c==='-'?'none':/^[0-9a-f]{6}$/.test(c)?'#'+c:'@'+c+'@'
const style=(c,edge,w=3.4)=>' fill="'+paint(c)+'"'+(edge?' stroke="'+paint(edge)+'" stroke-width="'+w+'"':'')
const path=(d,...args)=>'<path d="'+d+'"'+style(...args)+'/>'
const line=(d,c,w)=>path(d,'-',c,w)
const oval=(x,y,rx,ry,...args)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'"'+style(...args)+'/>'
const dot=(x,y,r,...args)=>oval(x,y,r,r,...args)
const group=(t,art)=>'<g transform="'+t+'">'+art+'</g>'
const rot=(a,art,x=50,y=50)=>group('rotate('+a+' '+x+' '+y+')',art)
const both=art=>art+group('translate(100 0) scale(-1 1)',art)
const shine=d=>line(d,'fffde1',4)
const specks=(c,points)=>points.map(p=>dot(...p,c)).join('')
const eye=(x,y,r=6)=>dot(x,y,r+1.7,'fff9de')+oval(x,y,r,r*1.06,'2b1c39')+dot(x-r*.28,y-r*.34,r*.34,'ffffff')
const star=(x,y,s=1,c='gold',edge='b96225')=>group('translate('+x+' '+y+') scale('+s+')',
  path('M-3-12Q0-18 3-12L6-6L13-5Q18-4 14 1L9 6L10 13Q11 17 6 15L0 12L-6 15Q-11 17-10 13L-9 6L-14 1Q-18-4-13-5L-6-6Z',c,edge,2.5))
const face=(x,y)=>eye(x,y)+oval(x-5,y+10,5,3,'ff9386')+line('M'+(x+6)+' '+(y+7)+'q4 5 8 0','562337',2.7)
const grin=both(eye(37,54,5)+oval(30,63,5,3,'ffa4a4'))+line('M44 61Q50 68 56 61','55213b',3)
const tail=(c,edge)=>path('M28 46C8 22 0 31 8 51C0 71 10 80 30 56Z',c,edge)+line('M13 42L20 49M12 60L19 55','fff2a9',2.8)
const fin=(c,edge)=>path('M51 54C27 49 31 71 49 65Q62 58 51 54Z',c,edge,2.7)

const clownfish=rot(-9,
  tail('orange','512439')+
  path('M34 41Q31 8 64 19L74 40M34 57Q29 89 64 80L75 58','orange','582331',4)+
  path('M21 49C29 34 44 23 65 24C93 25 105 61 82 72C59 84 33 69 21 55Z','orange','782b21',3.8)+
  path('M58 25Q51 46 56 50Q59 62 58 75L69 75Q62 50 69 25ZM34 35Q28 52 35 67L44 72Q36 47 45 28Z','milk','46223a',3.5)+
  fin('orange','612938')+face(73,45)+shine('M75 32L80 35'))

const blueTang=rot(-6,
  tail('gold','19335f')+
  path('M20 48C39 25 51 8 71 20C93 32 99 56 87 67C65 89 40 79 20 55Z','sky','253967',4)+
  path('M24 48Q50 7 72 23Q85 31 82 36Q75 32 68 36C55 45 43 49 31 53L48 64Q30 64 24 54Z','midnight')+
  path('M32 45Q49 25 59 33Q55 43 32 45Z','3cb4ff')+
  fin('lemon','3053a9')+face(71,45)+shine('M54 23L60 22'))

const puffer=rot(-7,
  tail('honey','b95c19')+path('M37 30C34 9 65 6 64 26Z','orange','c85d24')+
  oval(56,51,35,31,'sunshine','bb6022',3.8)+
  path('M25 61Q56 71 88 58C84 87 34 88 25 61Z','milk')+
  specks('fff4ae',[[47,38,3.7],[54,31,2],[34,41,2]])+shine('M34 34L41 29')+
  fin('amber','c36b1b')+eye(70,43,7.2)+oval(65,54,5,3,'ff8d66')+
  oval(89,56,6,5,'802335','ff8056',4.5))

const butterflyfish=rot(-4,
  tail('gold','b85b23')+line('M65 29Q34 2 12 16','934726',8)+line('M65 29Q34 2 12 16','fffcd9',3.5)+
  path('M21 50L35 14Q37 7 49 16C76 24 79 40 93 49Q99 57 88 59Q66 75 41 88Q36 91 34 83Z','lemon','b95a1d',3.7)+
  path('M47 19L55 23Q47 47 57 76L48 81Q36 51 47 19ZM68 31L78 41L81 63L70 70Z','milk')+
  path('M62 24L70 29L78 65L68 70Z','midnight')+
  dot(34,40,7,'28214b','ffffff',2.6)+fin('honey','bf6c28')+face(70,45)+shine('M39 20L38 25'))

const squid=rot(10,
  both(path('M41 44Q5 52 20 27L42 11Z','grape','693981')+
    path('M24 57Q25 72 14 74C-1 79 19 98 35 81Q34 95 44 94Q53 93 51 62Z','petal','9d427f')+
    line('M36 78L38 72','ad4486',3)+dot(23,80,3,'ffffff'))+
  path('M45 9Q49 4 55 9C84 29 95 68 52 70C5 70 17 29 45 9Z','grape','6c3886',3.8)+
  path('M25 53Q47 60 75 53C71 74 32 74 25 53Z','petal')+
  grin+shine('M33 31Q36 23 44 19')+specks('fbedff',[[55,24,3.2],[63,29,2.4],[54,33,2]]))

const seahorse=
  path('M32 46Q3 33 17 56Q7 68 31 68Z','orange','b14627')+
  path('M31 28L23 11L37 16L43 5L50 18L60 12L57 28Z','red','ad3d28')+
  path('M33 36C12 62 37 97 60 94C85 90 79 63 61 68Q45 72 59 81Q66 84 63 77C70 78 67 89 57 86C43 81 63 63 48 48Q63 53 70 38L80 41L83 30L67 26C56 14 32 17 33 36Z','honey','ab4927',3.7)+
  oval(83,36,5,9,'orange','ac3f24')+
  path('M44 50Q61 55 50 78Q33 67 44 50Z','shell')+line('M42 59L52 61M44 67L51 68','ed9538',2.5)+
  path('M34 53C17 43 13 62 31 64L35 59Z','peach','b04a31',2.6)+
  eye(54,31)+oval(48,41,5,3,'f0785a')+shine('M39 28L42 25')

const lobster=rot(5,
  both(line('M46 63Q20 57 18 67M42 69Q24 68 24 77M36 54L20 42','a92f25',7)+
    line('M46 63Q20 57 18 67M42 69Q24 68 24 77M36 54L20 42','ff8042',3)+
    path('M22 48C0 45 2 20 10 15L19 27L25 17Q38 43 22 48Z','red','ac3624')+shine('M12 28L13 34')+
    line('M44 39Q46 15 30 7','b33023',3)+dot(30,7,3,'orange','a63221',2))+
  both(oval(42,86,12,7,'red','b53220'))+oval(50,71,15,14,'orange','9b3720')+
  line('M38 71Q50 77 62 71','c44025',3.3)+
  oval(50,50,24,22,'red','a52723')+shine('M35 42Q38 36 44 36')+grin)

function crab(king){
  const c=king?'red':'apricot',edge=king?'962638':'b14a21'
  const legs=king?'M25 52L12 43L5 56M22 60L10 61L6 76M29 68L17 74L17 87M34 74L27 89':'M30 55Q13 50 9 64M27 67Q14 66 12 78M35 75L25 86'
  return both(line(legs,edge,8)+line(legs,king?'fb5754':'ffab48',3.5)+
    path('M26 49Q0 44 7 20L16 29L23 19Q38 31 26 49Z',c,edge)+
    path('M8 28L7 20L16 29L23 19L27 26Q21 37 8 28Z','milk')+shine('M13 34L17 39'))+
    path('M17 54Q15 45 22 44Q25 36 32 38Q50 26 68 38Q77 36 78 44Q86 46 83 54C85 92 15 92 17 54Z',c,edge,4)+
    path('M23 66Q50 72 77 66Q50 91 23 66Z',king?'apricot':'milk')+
    both(dot(37,47,10,'milk',edge,2.8)+eye(37,47)+oval(29,60,5,3,'ff866f'))+
    line('M44 58Q50 66 56 58','6a2d25',3.3)+
    (king?path('M37 34L32 14L44 21L50 7L56 21L68 14L63 34Z','gold',edge)+dot(50,27,4,'berry','a53622',2):
      both(dot(35,24,4,'lemon','df7c24',2.3)+dot(44,15,2.6,'milk','d9792b',1.9)))
}
const manta=rot(-7,
  line('M50 61C49 81 40 86 24 87','2e356d',5)+dot(24,87,4,'sky','283772',2.6)+
  path('M5 34Q5 28 12 29Q32 31 39 24Q49 15 61 24Q67 31 88 29Q95 28 95 34Q93 49 72 57L54 73Q50 77 46 73L28 57Q7 49 5 34Z','midnight','2d3065',4)+
  path('M27 46Q50 55 73 46Q67 57 50 72Q33 57 27 46Z','salt')+
  both(path('M29 43Q19 26 30 17Q37 16 35 30Z','sky','243870',3)+
    eye(38,38)+oval(33,48,4,2.5,'ffa5be')+specks('61edf9',[[14,37,2],[21,41,3],[24,48,2]]))+
  line('M45 45Q50 51 55 45','2f2749',3)+star(81,72,.52))

// Dishes share the island's enamel crockery and side ingredients.
const plate=oval(50,68,45,22,'steel','427792',3.5)+oval(50,64,45,21,'salt','427792',3.5)+oval(50,64,36,14,'abdfed')
const leaf=path('M19 67C4 61 9 43 19 48Q14 22 28 30Q40 27 37 46L50 62Z','lime','337e3a',3)+line('M22 44L34 64','438434',3)
const garnish=both(leaf)
function bowl(c,edge,inside){
  return oval(50,84,23,8,edge)+path('M8 42Q12 86 50 86Q88 86 92 42Z',c,edge,4)+
    oval(50,43,42,19,'milk',edge,4)+oval(50,45,37,14,inside)+
    line('M17 61Q50 78 83 61','fffbd3',3.8)+star(50,70,.47)
}
const berries=dot(53,21,10,'berry','a62547',3)+dot(67,25,8,'grape','692474',3)+
  path('M51 14Q30 17 36 7Q51 3 51 14M56 13Q61 1 72 9Q72 16 56 13','lime','378137',2.6)+
  dot(50,18,2.7,'ffe4e3')+dot(64,22,2,'fdd4ff')
const corn=specks('ffc029',[[29,40,4],[47,49,4],[72,45,4],[54,32,4]])
const steam=line('M33 19Q27 14 34 8M50 18Q42 10 51 5M67 19Q60 12 67 9','f8ac56',4)

const clownfishMeal=plate+garnish+
  path('M19 59C26 23 43 13 50 13Q69 14 81 59Q89 77 51 76Q10 77 19 59Z','milk','ae593a',3.7)+
  path('M26 40C38 9 58 4 74 41Q70 47 64 43L57 48L48 42L38 46Z','peach','cf5331',3)+
  line('M34 29L43 42M45 20L56 39M58 21L68 38','fff0ce',4)+
  path('M36 76V58Q51 53 64 58V76Z','whirl','065e52',2.7)+
  dot(48,34,3.6,'lemon')+specks('e5ae5e',[[30,56,2.5],[68,51,2],[70,62,2.3]])

const blueTangMeal=steam+bowl('sky','2d6496','fff4d4')+
  specks('e69b56',[[33,42,4],[62,47,4],[54,35,3.6]])+specks('60c144',[[41,34,3],[70,40,3],[29,49,3]])+
  path('M35 45Q46 29 60 41Q52 57 35 45Z','peach','cb6c4b',2.6)+line('M45 38L49 46','fff1dd',3)
const patty=oval(0,5,24,14,'amber','a04122',3.2)+oval(0,0,24,14,'honey','ad4e21',3.2)+
  line('M-11 5L-6-4M-1 5L4-4M9 5L14-4','da6724',3.7)+specks('fff4aa',[[-14,-4,2],[-6,9,1.8],[15,4,2.6]])
const pufferMeal=plate+garnish+group('translate(41 39) rotate(-20)',patty)+group('translate(61 58) rotate(10)',patty)+star(32,62,.62,'lemon')
function pasta(x,y,angle){
  return group('translate('+x+' '+y+') rotate('+angle+')',path('M0-4L-15-12Q-24-14-20-6L-22 0L-20 6Q-23 15-15 12L0 4L15 12Q23 15 20 6L22 0L20-6Q24-14 15-12Z','sunshine','bb591e',3)+
    line('M-14-3L-6 0L-14 4M14-3L6 0L14 4','e77f22',3)+oval(0,0,5,7,'lemon','d47822',2.3))
}
const butterflyfishMeal=plate+garnish+pasta(38,35,-16)+pasta(66,45,22)+pasta(42,61,-7)+
  specks('f36533',[[50,29,3.8],[24,49,4],[68,66,4]])
const ring=(x,y,a)=>group('translate('+x+' '+y+') rotate('+a+')',oval(0,0,16,12,'-','b65927',15)+
  oval(0,0,16,12,'-','ffc249',9)+shine('M-13-7Q-7-13 1-12')+specks('ed7d2f',[[12,-7,2],[9,10,2],[-7,10,2]]))
const squidMeal=plate+garnish+ring(39,35,-24)+ring(65,47,25)+ring(39,62,7)+
  path('M61 68L84 58C95 73 72 85 61 68Z','lemon','d59028',2.8)+line('M72 64L80 74M73 63L73 73','ffffff',2.5)

const seahorseMeal=plate+star(48,55,2.48,'berry','b43866')+star(48,46,2.48,'blush','ce3560')+
  path('M23 43Q42 50 52 45Q62 39 75 44L64 55L67 68L48 61L30 69L33 55Z','f95884')+
  shine('M27 40L37 39L42 32')+specks('ffe7d9',[[34,50,3],[56,57,3],[48,53,1.9]])+berries

const lobsterMeal=bowl('blush','a63142','f27c3d')+corn+
  path('M40 44C28 27 35 8 46 8L52 23L64 10C77 28 62 50 40 44Z','red','ac252a',3.2)+
  shine('M41 17Q38 23 42 30')+line('M32 51Q41 45 49 49Q57 54 66 48','fffaca',3.6)

const dungenessMeal=plate+
  path('M28 78Q2 63 20 41Q33 27 49 24Q68 25 82 43Q98 67 71 78Q56 84 28 78Z','shell','b06129',3.7)+
  line('M48 26Q31 30 26 46M49 26Q43 30 40 44M52 26Q65 30 72 46M52 26Q58 30 57 43','dc954a',3.5)+
  both(path('M49 28Q25 27 36 10L44 17L48 10Q55 16 49 28Z','orange','b34b23',2.5))+
  both(oval(37,56,3.5,4.8,'783c26')+oval(30,63,5,3,'ff977a'))+line('M45 61Q50 67 55 61','783c26',3)

const mantaMeal=plate+
  path('M20 36Q50 16 80 36V66Q50 87 20 66Z','midnight','3f3375',3.6)+
  path('M22 48Q36 54 51 49Q66 44 78 53V63Q65 56 52 62Q34 67 22 60Z','grape')+
  oval(50,35,30,13,'sky','473784',3.5)+berries+star(35,32,.55,'lemon','d48124')+
  star(60,61,.48,'lemon','855aca')+specks('fffaee',[[34,53,2.8],[45,60,2],[68,49,2],[50,42,2.2],[72,66,2]])
const kingCrabMeal=
  both(oval(13,62,9,8,'-','8e3422',6))+
  path('M13 50L17 75Q19 89 50 89Q81 89 83 75L87 50Z','red','8c2f21',4)+
  oval(50,48,38,16,'orange','8f3129',4)+oval(50,48,34,11,'honey')+
  both(path('M27 48L13 31L18 12L29 24L44 45Z','red','922d21',3.4)+
    line('M18 29L27 25M25 40L34 36','fff0c2',4.5))+
  path('M37 45Q31 35 39 23Q48 22 50 31Q56 22 61 23Q71 35 63 45Z','orange','a33125',3)+
  corn+specks('7db928',[[36,51,3.3],[65,50,3]])+
  line('M22 68Q50 79 78 68','ffb332',3.5)+star(50,74,.53)

export const diveArtwork={
  clownfish,blueTang,puffer,butterflyfish,squid,seahorse,lobster,
  dungeness:crab(false),manta,kingCrab:crab(true),
  clownfishMeal,blueTangMeal,pufferMeal,butterflyfishMeal,squidMeal,
  seahorseMeal,lobsterMeal,dungenessMeal,mantaMeal,kingCrabMeal
}
