const series=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const wrap=body=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 460" width="960" height="460" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${body}</svg>`
const at=(x,y,s,body)=>`<g transform="translate(${x} ${y}) scale(${s})">${body}</g>`
const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const path=(d,c,o='')=>`<path d="${d}" fill="${c}" ${o}/>`
const line=(d,c,w)=>path(d,'none',`stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`)
const rect=(x,y,w,h,r,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
function sky(a,b){return `<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>`+rect(0,0,960,460,0,'url(#sky)')}
const star=(x,y,r)=>at(x,y,r,path('M0-10Q1-1 9 0Q1 1 0 10Q-1 1-9 0Q-1-1 0-10','#fff5c2'))
const pine=(x,y,s,c='#12514d')=>at(x,y,s,rect(-3,-30,6,32,2,'#423652')+path('M0-80L-18-48H-11L-25-29H-15L-30-8H30L15-29H25L11-48H18Z',c))
const cloud=(x,y,s)=>at(x,y,s,path('M0 0Q0-20 23-17C25-47 68-56 80-23Q105-33 114-12Q138-16 141 0Z','#fff','opacity=".64"'))
const bird=(x,y,s)=>at(x,y,s,line('M-16-6Q-4-5 0 2Q4-5 16-6','#294569',3))
const hills=()=>path('M0 290L103 151 146 189 223 101 316 211 482 115 634 231 732 151 817 256 940 177 975 260V460H0Z','#819ec5')+path('M0 238L105 156 141 208 223 101 306 200 318 244 214 183 173 228 83 206 21 266Z','#c3d9e7')+path('M0 262L99 215 233 280 353 198 463 288 617 219 757 250 896 161 960 195V460H0Z','#44799b')
const cabin=at(0,0,1,rect(-35,-35,70,35,1,'#863d39')+path('M-43-34L-25-59H26L44-34Z','#ec6448')+rect(11,-24,14,24,0,'#553141')+rect(-20,-24,15,12,1,'#ffe993')+line('M-42-34H44','#ffcb78',4))
const flag=line('M0 1V-58','#402b53',5)+path('M2-57L49-47 2-32Z','#f85550')
const route='M70 405Q158 340 280 376T530 342C559 288 350 318 396 267S725 290 644 214S640 153 727 101'
function mountain(){
  const walker=rect(-13,-29,26,25,7,'#ff7040')+rect(-20,-30,12,21,4,'#4b3887')+line('M-6-5L-11 4M2-5L9 4','#303456',6)+dot(0,-39,12,'#ffd1a3')+path('M-14-37Q-16-57 2-54Q13-53 14-43H-1V-36Z','#ef4843')+dot(-4,-54,5,'#fff')+dot(6,-39,1.5,'#332234')+line('M13-17L19-20 26 3','#302c50',3)
  return sky('#82c8ec','#faead2')+dot(310,117,84,'#ffeda8')+cloud(37,89,1.1)+cloud(429,79,.8)+hills()+bird(344,78,1)+bird(305,56,.7)+bird(397,61,.65)+
    path('M133 402L385 213 466 235 543 160 579 183 720 93 796 148 830 145 960 274V460H133Z','#4a6392')+
    path('M375 268L546 161 579 183 721 93 672 183 696 209 645 245 650 273 514 338Z','#7899b4')+
    path('M505 202L543 160 579 183 720 93 796 148 830 145 876 196 789 174 733 137 702 155 686 146 613 204 560 190 545 179Z','#fff8f0')+
    path('M0 331C200 253 231 381 385 284S757 308 960 225V460H0Z','#48987e')+
    series(25,i=>pine(i*43,295+Math.cos(i/3)*28,.45+(i%4)*.12,'#20746c'))+
    path('M0 368C180 279 246 391 372 311S681 297 960 266V460H0Z','#91c478')+
    path('M0 367Q187 318 370 369T960 321V460H0Z','#52a774')+
    line(route,'#997e67',18)+line(route,'#ffdf9d',12)+`<path id="trail" d="${route}" fill="none"/>`+
    at(364,299,.9,cabin)+at(737,105,1,flag)+pine(37,419,1.8)+pine(174,353,1.1)+pine(827,398,1.55)+pine(936,395,2)+
    path('M0 424Q129 394 279 454Q497 385 713 428L960 348V460H0Z','#15695c')+series(28,i=>dot((167*i)%960,430+i%6*5,3,'#ffde83'))+
    `<g id="walker"><g class="bounce">${walker}</g></g>`
}
function vista(k){
  if(k===1)return sky('#ffad78','#fcdec0')+dot(530,213,141,'#fff3ad')+hills()+rect(0,300,960,160,0,'#5ba1aa')+
    series(18,i=>rect(i*174%900,319+(i*39)%133,32+i*4,4,2,'#a3d4ce'))+at(473,122,1.55,path('M-98 99H89L63 121H-69Z','#aa4835')+line('M0 0V105','#51455c',3)+path('M-4 0L-80 89H-4Z','#fffde8')+path('M6 24L7 87H60Z','#ffdd99')+path('M1-4V13L45 5Z','#fa6437'))+bird(205,64,1.3)+bird(266,90,.7)
  if(k===2)return sky('#232550','#9561ae')+series(65,i=>star((i*73)%960,(i*i*13)%460,.3+i%5*.1))+at(480,225,1.2,
    dot(0,0,130,'#ffac68')+line('M-114-13Q-55-50 122-26','#e87752',25)+line('M-118 13Q-25-6 118 16','#ffdc84',15)+
    `<ellipse rx="240" ry="36" fill="none" stroke="#ffeeaa" stroke-width="19" transform="rotate(-18)"/>`+path('M-128 20Q-139-36-95-88Q-3-187 109-70Z','#ffac68'))+dot(201,84,39,'#7ac7d6')+dot(772,332,47,'#efa1c5')
  const carriage=rect(0,0,124,65,8,'#e44444')+rect(0,46,124,8,1,'#ffcb83')+series(4,i=>rect(9+i*28,10,20,26,4,'#cde4db')+rect(11+i*28,12,16,18,2,'#303e63'))+dot(25,67,10,'#30364e')+dot(100,67,10,'#30364e')
  return sky('#51b9e1','#ffebc9')+dot(720,87,64,'#ffe590')+cloud(61,91,1)+cloud(590,72,.8)+hills()+bird(521,58,1)+bird(554,78,.56)+
    path('M0 253Q182 198 378 398L652 419Q824 183 960 192V460H0Z','#418579')+
    series(6,i=>at(i*172-34,315,1,path('M0 146V0H173V146H160L150 67C139-11 34-11 23 67L14 146Z','#ce9566')+rect(0,-13,173,16,1,'#8a5647')))+
    at(260,224,1,carriage)+at(388,224,1,carriage)+at(516,224,1,carriage)+at(644,224,1,carriage+path('M120 5L155 43 157 62H120Z','#e44444')+path('M120 10L145 36H120Z','#2c3857'))+
    series(8,i=>pine(35+i*28,325+i%3*26,1+i%4*.29))+pine(918,393,2.3)+pine(869,403,1.5)+path('M0 364Q174 344 342 460H0ZM690 460L960 305V460Z','#104f50')
}
function boss(k){
  const color=['#8973ea','#cb638b','#ef836b','#4a9b99','#bd77d0','#58bd97','#eda847'][k]
  const arms=series(k===2?8:2,i=>at(0,15,1,`<g transform="rotate(${k===2?i*26-92:i*146-73})">${line('M0 0Q-40 76 0 120T0 166',color,35)+dot(0,162,24,'#ffb47f')}</g>`))
  return sky('#22194e','#875ac0')+series(62,i=>star(i*89%960,i*i*7%425,.25+i%6*.1))+
    path('M0 269L182 308 290 387 536 319 721 342 960 198V460H0Z','#473476')+rect(0,405,960,55,2,'#302956')+
    `<ellipse cx="480" cy="405" rx="186" ry="20" fill="#211942"/><g id="boss">`+
    at(480,214,1.15,`<g class="float">${arms}${k===1||k===5?path('M-80 0L-220-95-203 50-114 40H92L195 62 224-96 83 0Z','#662748'):''}${line('M0-98V-120','#ffc46e',8)+dot(0,-122,13,'#ff8b54')+rect(-131,-92,262,196,k===0?50:90,color)+rect(-105,-48,210,90,46,'#251b4c')+dot(-47,-6,17,'#78efde')+dot(47,-6,17,'#78efde')+line('M-19 63Q0 83 19 63','#3b245b',8)}<g id="angry">${line('M-79-43L-28-28M79-43L28-28','#ffb47f',9)}</g></g>`)+'</g>'
}
function egg(){
 return sky('#196965','#bee59c')+dot(490,223,195,'#ffffff31')+dot(490,223,158,'#ffffff3d')+
 series(17,i=>at(i*71-54,470,1,`<ellipse ry="${90+i%4*40}" rx="52" fill="${i%2?'#236855':'#469867'}" transform="rotate(${i%2?25:-28})"/>`))+
 series(18,i=>star(i*163%920,i*77%325+35,.55+i%5*.19))+
 `<ellipse cx="480" cy="380" rx="230" ry="51" fill="#79483a"/><g id="egg">`+
 at(480,211,1,`<g class="float">${path('M0-160C-95-160-203 142 0 152C203 142 95-160 0-160','#ffdd99')+path('M0-160C-95-160-182 121-14 130C122 130 82-145 0-160','#fff4d7')+dot(-27,-78,18,'#f3c990')+dot(54,-8,23,'#f3c990')+dot(-67,11,12,'#f3c990')+dot(-13,73,23,'#f3c990')}<path id="crack" d="M-10 -158L-28 -117L6 -94L-10 -48L21 -5L-14 14L3 38L-14 60L14 97L-6 150" fill="none" stroke="#915d40" stroke-width="7" stroke-linejoin="round" pathLength="100"/></g>`)+'</g>'+
 series(12,i=>at(278+i*36,378+Math.sin(i/4)*23,1,line('M-21 -7L21 3',i%2?'#e7984b':'#ae6333',16)))
}
function race(n){
 const colors=['#18bfc6','#fc7d4d','#efaeea']
 const car=color=>line('M-59 8H-90M-56-7H-77','#dddafb',4)+rect(-53,-23,106,46,17,color)+path('M-33-23H15L34-13V13L15 23H-33Z','#22344f')+rect(-24,-20,38,40,7,color)+rect(-11,-19,7,38,1,'white')+rect(-56,-26,9,52,4,'#182a4b')+rect(39,-19,9,11,4,'#fff9c3')+rect(39,8,9,11,4,'#fff9c3')
 return sky('#88d5a2','#51af8d')+series(48,i=>dot(i*23,24+i%2*8,19,i%2?'#448d70':'#4e997b'))+rect(0,63,960,334,1,'#393753')+
 series(24,i=>rect(i*40,52,40,12,0,i%2?'#fff':'#ee705b')+rect(i*40,396,40,12,0,i%2?'#fff':'#ee705b'))+
 series(n-1,i=>`<path d="M0 ${64+(i+1)*332/n}h960" stroke="#b4adca" stroke-width="4" stroke-dasharray="26 24"/>`)+
 series(22,i=>rect(872,64+i*15,15,15,0,i%2?'white':'#17172d')+rect(887,64+i*15,15,15,0,i%2?'#17172d':'white'))+
 series(n,i=>`<g id="car${i}" class="driver">${at(0,64+(i+.5)*332/n,1.15,car(colors[i]))}</g>`)
}
function field(){
 return rect(0,0,960,460,0,'#155b4b')+series(12,i=>rect(39+i*73,20,74,420,0,i%2?'#329e66':'#3ba970'))+
  '<g fill="none" stroke="#c9e9b9" stroke-width="4"><path d="M66 42H891V417H66ZM480 42V417M66 117H206V342H66M892 117H752V342H892M66 180H19V276H66M892 180H939V276H892"/><circle cx="480" cy="230" r="80"/></g>'+
  series(2,j=>[[120,230],[262,127],[300,305],[400,192],[461,347]].map(([x,y])=>at(j?960-x:x,y,1,dot(0,3,24,'#1b5b49')+dot(0,0,23,'#fff')+dot(0,0,18,j?'#ee654c':'#396dde')+dot(-4,-5,6,'#ffffff44'))).join(''))+
  `<g id="ball" class="driver">${dot(0,3,23,'#163739')+dot(0,0,22,'#fff')+path('M0-10L10-4 7 9H-6L-10-4Z','#24203c')+series(5,i=>dot(19*Math.sin(i*1.257),19*Math.cos(i*1.257),4,'#24203c'))}</g>`
}
export function art(s,image){
 const tile= s.game==='picture'
 const body=tile?image?'':vista(s.motif):s.game==='mountain'?mountain():s.game==='boss'?boss(s.monster):s.game==='race'?race(s.lanes?.length||3):s.game==='football'?field():egg()
 const cols={50:10,100:10,150:15,200:20,300:20}[s.tiles]
 const order=Array.from({length:s.tiles},(_,i)=>i)
 let seed=Math.floor(s.seed*1e8)
 for(let i=order.length-1;i>0;i--){
   seed=(Math.imul(1664525,seed)+1013904223)>>>0
   const j=seed%(i+1);[order[i],order[j]]=[order[j],order[i]]
 }
 return (tile&&image?`<img src="${image}" alt="Dein Bild">`:wrap(body))+(tile?`<div class="tiles" style="grid-template-columns:repeat(${cols},1fr)">${order.map(i=>`<i data-order="${i}" style="--v:${(i*17)%7}"></i>`).join('')}</div>`:'')
}
export function paint(el,s,r){
 if(s.game==='picture')el.querySelectorAll('i').forEach(t=>t.classList.toggle('away',Number(t.dataset.order)<Math.floor(s.tiles*r)))
 if(s.game==='mountain'){
   const line=el.querySelector('#trail'),p=line.getPointAtLength(line.getTotalLength()*r)
   el.querySelector('#walker').setAttribute('transform',`translate(${p.x},${p.y-6})`)
 }
 if(s.game==='boss'){
   el.querySelector('#angry').style.opacity=r>.5?1:0
   el.querySelector('#boss').style.filter=`hue-rotate(${Math.floor(r*4)*24}deg)`
   el.querySelector('#boss').style.opacity=r>=1?.15:1
 }
 if(s.game==='race')s.lanes.forEach(({value},i)=>el.querySelector('#car'+i).style.transform=`translateX(${100+Math.min(1,value/s.target)*753}px)`)
 if(s.game==='football')el.querySelector('#ball').style.transform=`translate(${140+s.football.advance*736}px,${220+Math.sin(s.football.advance*12)*62}px)`
 if(s.game==='egg'){
   el.querySelector('#crack').setAttribute('stroke-dasharray',`${r*100} 101`)
   el.querySelector('#egg').style.opacity=r===1?0:1
 }
}
export function thumb(game,index){
 const s={game,tiles:50,seed:.7,motif:0,monster:0,lanes:[{value:2},{value:5},{value:3}]}
 let svg=art(s).split('<div class="tiles"')[0]
 if(game==='race')svg=svg.replace('xMidYMid slice','xMaxYMid slice').replace(/id="car(\d)"/g,(_,i)=>`transform="translate(${[510,309,620][i]},0)"`)
 if(game==='mountain')svg=svg.replace('id="walker"','transform="translate(491 254) scale(1.6)"')
 if(game==='football')svg=svg.replace('id="ball"','transform="translate(480 230) scale(2)"')
 if(game==='egg')svg=svg.replace('id="crack"','opacity="0"')
 if(game==='picture')svg=svg.replace('</svg>',series(18,i=>rect(i%6*160,Math.floor(i/6)*154,161,155,2,i%2?'#6951c9':'#7863da')).replace(/<rect x="(?:0|320|480|640|800)" y="(?:154|308)"[^>]+>/g,'')+'</svg>')
 return svg.replaceAll('sky','grad'+index).replaceAll('id="','data-mini="').replace('data-mini="grad','id="grad')
}
