import {titles,topics,levels,difficulties,estimate} from './catalog.mjs'
import {games,defaults,races,monsters,peaks,bonuses,needsGuest} from './game.mjs'
import {animals} from './animals.mjs'
import {art,paint,thumb} from './art.mjs'
import {read,write,socket,demo} from './transport.mjs'
import {createActivityTracker} from '../weekly-challenge.mjs'
const $=id=>document.getElementById(id)
const main=$('main'),nav=$('nav')
const esc=x=>String(x??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]))
const button=(id,label,css='',extra='')=>`<button type="button" data-do="${id}" class="${css}" ${extra}>${label}</button>`
const opts=(pairs,value)=>pairs.map(([k,label])=>`<option value="${esc(k)}" ${k==value?'selected':''}>${esc(label)}</option>`).join('')
const select=(key,label,pairs,value)=>`<label>${label}<select name="${key}" id="${key}">${opts(pairs,value)}</select></label>`
const indexed=list=>list.map((v,i)=>[i,v])
const levelPairs=levels.map((l,i)=>[l,difficulties[i]])
const checked=(key,val,label,on)=>`<label class="check"><input type="checkbox" name="${key}" value="${esc(val)}" ${on?'checked':''}>${esc(label)}</label>`
const params=new URLSearchParams(location.search)
const offline=location.protocol==='file:'||!!globalThis.offlineArena
const beam=params.has('beamer'),guest=params.has('gast')&&!offline
const user=offline||guest||beam?null:read('arena-user',null,'sessionStorage')
const test=!beam&&!guest&&(offline||params.has('test')||!user?.token)
const host=!beam&&!guest&&(test||user?.role==='teacher'),pupil=!test&&user?.role==='pupil'
const linkBack=offline?'':'<a href="./">Zur Plattform</a>'
const key='live-einstellungen-'+(test?'test':'schule')
const tips={
  picture:'Mit jeder Lösung wird ein Stück des Bildes sichtbar. Pausiere zum gemeinsamen Raten.',
  mountain:'Jede richtige Lösung bringt eure Wandergruppe auf dem Bergweg weiter.',
  boss:'Knackt gemeinsam die Energie des Gegners. Fünf Treffer in Serie geben mit Serienbonus einen Spezialangriff.',
  race:'Für jedes Fahrzeug zählt der Punktedurchschnitt pro Person. Wer das Ziel zuerst erreicht, gewinnt.',
  football:'Jedes Viertel des Punkteziels gibt ein Tor. Bei jedem Zeitviertel wehrt ihr einen Angriff ab, wenn ihr gut im Zeitplan liegt.',
  egg:'Welche Tierkarte steckt im Ei? Entdeckt echte Tiere und lernt ihre Namen auf Deutsch, Englisch und Italienisch.'
}
const short=['Kachel für Kachel','Gemeinsam zum Gipfel','Treffer als Team','Auch mit zwei LPs','Angriff und Abwehr','100 echte Tiere']
let c={...defaults(),...read(key,{}),duration:read(key,{})?.duration||60},profiles=[],selection=null,individual={},count=22,
 v={phase:'idle'},net,album={},image='',current='',signature='',lastAt=0,rate=1,join=false,feedback,toastTimer,channel,screenKey,sortKey='points',ascending=false,offlineMessage=false
const label=s=>s.game==='mountain'?peaks[s.peak]:s.game==='boss'?monsters[s.monster]:games[s.game]
function toast(t){clearTimeout(toastTimer);$('toast').textContent=t;$('toast').hidden=false;toastTimer=setTimeout(()=>$('toast').hidden=true,3800)}
function send(op,body={}){net?.send({op,round:v.id,...body})}
async function api(path,body){
  const res=await fetch('/api/'+path,{headers:{Authorization:'Bearer '+user.token,'Content-Type':'application/json'},method:body?'POST':'GET',body:body?JSON.stringify(body):undefined,cache:'no-store'})
  if(!res.ok)throw Error('Anmeldung abgelaufen. Öffne die Arena über die Lernplattform.')
  return res.json()
}
const tracker=pupil?createActivityTracker({send:slices=>api('weekly-activity',{slices}),update:()=>{}}):null
function track(){tracker?.setSubject(v.phase==='play'&&v.wait===0&&document.visibilityState==='visible'&&document.hasFocus()&&!offlineMessage?v.me?.q?.subject||null:null)}
if(tracker){
  for(const name of ['focus','blur','visibilitychange'])window.addEventListener(name,track)
  for(const name of ['input','pointerdown','keydown'])document.addEventListener(name,()=>tracker.interact())
  window.addEventListener('pagehide',()=>{tracker.setSubject(null);tracker.flush()})
  setInterval(tracker.tick,1000)
}
function controls(){
 nav.innerHTML=beam?'':(host||pupil?button('album','Sammlung'):'')+(host&&!test?'<a href="?test">Testmodus</a>':'')+linkBack
}
function extra(){
 const name=(key,label)=>`<label>${label}<input name="${key}" maxlength="25" value="${esc(c[key])}"></label>`
 if(c.game==='race')return select('race','Wer tritt an?',Object.entries(races),c.race)+(c.race==='teams'?'':name('teacher','Lehrperson 1')+select('teacherLevel','Niveau LP 1',levelPairs,c.teacherLevel))+(needsGuest(c)?name('guest','Lehrperson 2')+select('guestLevel','Niveau LP 2',levelPairs,c.guestLevel):'')
 if(c.game==='picture')return `<div class="pair">${select('tiles','Kacheln',[50,100,150,200,300].map(n=>[n,n]),c.tiles)}${select('motif','Bild',indexed(['Bahn','Segelboot','Saturn']),c.motif)}</div><details><summary>Eigenes Bild</summary><input aria-label="Bilddatei" id="image" type="file" accept="image/png,image/jpeg,image/webp"><p id="imsg">${image?'Eigenes Bild ausgewählt.':'Bleibt in diesem Browser.'}</p>${button('resetImage','Standardbild verwenden','quiet')}</details>`
 if(c.game==='mountain')return select('peak','Gipfel',indexed(peaks),c.peak)
 if(c.game==='boss')return select('monster','Gegner',indexed(monsters),c.monster)
 return ''
}
function collect(){
 const f=$('options')
 if(!f)return
 const d=new FormData(f)
 for(const k of Object.keys(c))if(d.has(k)&&!Array.isArray(c[k]))c[k]=typeof c[k]==='number'?Number(d.get(k)):d.get(k)
 c.topics=d.getAll('topics');c.bonuses=d.getAll('bonuses')
 if(test)count=+d.get('count')
 else{
   selection=d.getAll('kids')
   for(const p of profiles)individual[p.id]=d.get('level'+p.id)
 }
}
function estimateNow(){
 collect()
 const n=test?count:selection.length
 const goal=c.topics.length?(c.target||estimate(c,c.game==='race'?1:Math.max(1,n))):0
 $('ideal').textContent=goal?(c.game==='race'?goal+' Punkte pro Person bis ins Ziel':goal+' Punkte · ca. '+Math.ceil(goal/Math.max(n,1))+' pro Kind'):'Wähle mindestens ein Thema.'
 $('topicsLabel').textContent=c.topics.length===1?topics[c.topics[0]].name:c.topics.length+' Themen ausgewählt'
}
function setup(){
 current='setup';signature='';feedback=null
 c.topics=c.topics.filter(k=>Object.hasOwn(topics,k))
 if(!c.topics.length)c.topics=['small']
 const chosen=selection??profiles.map(p=>p.id)
 const topicsView=Object.entries(titles).map(([subject,title])=>`<b>${title}</b>${Object.entries(topics).filter(([,t])=>t.subject===subject).map(([k,t])=>checked('topics',k,t.name,c.topics.includes(k))).join('')}`).join('')
 main.innerHTML=`<div class="setup"><section class="stack"><div class="intro"><div class="kicker">${test?'Testmodus · Simulierte Klasse':'Lehrpersonenbereich · '+esc(c.team)}</div><h1>Welche Challenge spielt ihr?</h1><p>Wähle eine Spielwelt und stelle die Runde zusammen.</p></div>
 <div class="modes">${Object.entries(games).map(([k,title],i)=>button('choose',`<figure>${thumb(k,i)}</figure><div><b>${title}</b><small>${short[i]}</small></div>`,'mode',`data-game="${k}" aria-pressed="${c.game===k}"`)).join('')}</div>
 <div id="tip" class="tip">${tips[c.game]}</div><div class="spread">${button('random','↻  Zufallsmodus','quiet')}<small>${test?'Keine Einträge in den Lernständen':'Nur berechtigte Profile'}</small></div></section>
 <aside class="panel"><form id="options" class="stack"><div class="spread"><h2>Deine Runde</h2><span class="badge">${test?'Test':esc(c.team)}</span></div>
 ${test?select('count','Simulierte Kinder',[5,10,15,22,30].map(n=>[n,n+' Kinder']),count):`<details><summary>Klasse auswählen · ${profiles.length} Profile</summary><div class="flex">${button('all','Alle','quiet')}${button('none','Keine','quiet')}</div><div class="scroller">${profiles.map(p=>`<div class="spread">${checked('kids',p.id,p.name,chosen.includes(p.id))}<select aria-label="Niveau ${esc(p.name)}" name="level${esc(p.id)}" style="width:108px">${opts([['','Standard'],...levelPairs],individual[p.id])}</select></div>`).join('')}</div></details>`}
 <details id="areas"><summary>Aufgaben · <span id="topicsLabel"></span></summary>${button('emptyTopics','Auswahl aufheben','quiet')}<div class="scroller">${topicsView}</div>${select('direction','Wörter übersetzen', [['foreign','In die Fremdsprache'],['de','Auf Deutsch']],c.direction)}</details>
 <div class="pair">${select('duration','Spieldauer',Array.from({length:15},(_,i)=>[60*(i+1),(i+1)+' Min.']),c.duration)}${select('level','Niveau',levelPairs,c.level)}</div>
 <div id="extra">${extra()}</div>
 <details><summary>Spielziel und Extras</summary>
 ${select('demand','Spielziel',indexed(['Entspannt','Normal','Herausfordernd']),c.demand)}
 <label>Eigenes Ziel (0 = automatisch)<input type="number" name="target" min="0" max="20000" value="${c.target}"></label>
 <label>Klassenname<input name="team" value="${esc(c.team)}" maxlength="25"></label>
 ${Object.entries(bonuses).map(([k,name])=>checked('bonuses',k,name,c.bonuses.includes(k))).join('')}
 <small>Teamgeist und Zeitbonus gelten für gemeinsame Ziele. Beim Fussball bleibt die Dauer fest.</small>
 ${checked('reduce','yes','Animationen reduzieren',document.body.classList.contains('reduce'))}
 ${button('save','Als Vorlage speichern','quiet')}</details>
 <div class="hint" id="ideal"></div><button class="primary wide" type="submit">${test?'Testlobby öffnen':'Zur Lobby'} &nbsp; →</button></form></aside></div>`
 estimateNow()
 $('options').oninput=estimateNow
 $('options').onchange=async e=>{
   const t=e.target
   estimateNow()
   if(t.name==='race')$('extra').innerHTML=extra()
   if(t.name==='reduce')document.body.classList.toggle('reduce',t.checked)
   if(t.id==='image'){
     const file=t.files[0]
     if(!file)return
     try{
       if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>12e6)throw Error()
       const bitmap=await createImageBitmap(file)
       const scale=Math.min(1,1550/bitmap.width,1000/bitmap.height)
       const canvas=document.createElement('canvas')
       canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale)
       canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height)
       bitmap.close()
       image=canvas.toDataURL('image/jpeg',.88)
       $('imsg').textContent='Dein Bild ist bereit.'
     }catch{toast('Wähle ein JPG, PNG oder WebP bis 12 MB.')}
   }
 }
 $('options').onsubmit=e=>{
   e.preventDefault();collect()
   if(!c.topics.length){$('areas').open=true;toast('Wähle einen Aufgabenbereich.');return}
   if(c.game!=='picture')image=''
   send('create',{config:c,ids:test?Array.from({length:count},(_,i)=>'bot'+i):selection,levels:individual})
 }
}
function lobby(s){
 const participants=s.roster||[],children=participants.filter(p=>!p.adult)
 const ready=children.filter(p=>p.ready).length
 const code=s.code?`<div class="tip"><b>Einladung für LP 2</b><div class="code">${esc(s.code)}</div>${button('invite','Gastlink kopieren')}<p>Öffne den Link auf dem zweiten Gerät. Der Code gilt nur für diese Runde.</p></div>`:''
 main.innerHTML=`<div class="room stack"><section class="panel lobby"><figure>${thumb(s.game,'lobby')}</figure><div class="stack">
 <div class="kicker">${test?'Testlobby':'Lobby'} · ${esc(s.team)}</div><h1>${esc(label(s))}</h1>
 <div><div class="big">${host&&children.length?ready+' / '+children.length:s.n}</div><p>${host&&children.length?'Kinder bereit':'Personen bereit'}</p></div>
 ${host?`<div class="hint">${s.target} Punkte ${s.game==='race'?'pro Person':''} · ${s.limit/60000} Min.</div>${button('start','Runde starten →','primary wide',!s.n?'disabled':'')}`:
 beam?'<p>Öffnet die Klassenarena und meldet euch bereit.</p>':s.me?.ready?'<div class="hint">Du bist bereit! Warte auf den Start.</div>':button('ready','Ich bin bereit','primary wide')}
 </div></section>
 ${host?`<div class="spread">${button('stop','Lobby verlassen','quiet danger')}${beamerButton()}</div>${code}<section class="panel stack"><h3>${test?'Simulierte Profile':'Teilnehmende'}</h3><div class="chips">${participants.map(p=>`<span class="chip ${p.ready?'good':''}">${p.ready?'✓ ':''}${esc(p.name)}</span>`).join('')}</div>
 <small>${test?'Die Testklasse spielt selbstständig. Du kannst während der Runde mitmachen oder den Zeitraffer einschalten.':'Beim Start zählen nur bereite Profile. Fehlende Kinder werden automatisch ausgelassen.'}</small></section>`:''}</div>`
}
function beamerButton(){return offline&&v.phase==='lobby'?'':button('beam',offline?'Beameransicht':'Beamerfenster öffnen')}
function setQuestion(s){
 const box=$('task')
 if(!box)return
 const q=s.me?.q
 if(!q||s.phase!=='play'){box.innerHTML='';signature='';return}
 const key=s.id+'-'+q.seq
 if(signature===key)return
 signature=key
 box.innerHTML=`<div class="kicker">${esc(titles[q.subject])} · ${esc(q.label)}</div>${q.passage?`<p>${esc(q.passage)}</p>`:''}<h2>${esc(q.prompt)}</h2>${q.detail?`<b>${esc(q.detail)}</b>`:''}
 ${q.choices?`<div class="flex">${q.choices.map(x=>button('answer',esc(x),'',`data-value="${esc(x)}"`)).join('')}</div>`:`<form id="solve"><input id="input" placeholder="Deine Lösung" aria-label="Deine Lösung" ${q.numeric?'inputmode="numeric"':''} required maxlength="290" autocomplete="off" autocapitalize="off" spellcheck="false"><button class="primary">OK ↵</button></form>`}`
 if($('solve')){
   $('solve').onsubmit=e=>{e.preventDefault();submit($('input').value)}
   $('input').focus({preventScroll:true})
 }
}
function submit(text){
 if(!text.trim()||!v.me?.q||offlineMessage)return
 send('answer',{text,seq:v.me.q.seq})
}
const time=ms=>{const sec=Math.max(0,Math.ceil(ms/1000));return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')}
function animal(i){
 const [de,en,it]=animals[i]
 return `<div class="animal"><div class="kicker">Tierkarte · ${String(i+1).padStart(3,'0')}</div><b>${esc(de)}</b><span lang="en">${esc(en)}</span><span lang="it">${esc(it)}</span></div>`
}
function caption(s,r){
 if(s.game==='mountain')return ['Im Tal','Waldrand','Alphütte','Baumgrenze','Felsiger Aufstieg','Gipfelgrat','Gipfelkreuz!'][Math.floor(r*6)]
 if(s.game==='picture')return Math.floor(s.tiles*r)+' von '+s.tiles+' Feldern aufgedeckt'
 if(s.game==='boss')return Math.max(0,s.target-s.points)+' Energie übrig'
 if(s.game==='race')return s.lanes.map((l,i)=>`<span class="lane" style="--car:${['#18bfc6','#fc7d4d','#ef9ecc'][i]}">${esc(l.name)} · ${l.value.toLocaleString('de-CH',{maximumFractionDigits:2})}</span>`).join('')
 if(s.game==='football')return `${esc(s.team)}   ${s.football.goals} : ${s.football.against}   Gäste · ${s.football.half}. Halbzeit`
 return r===1?'Die Tierkarte ist da!':'Knackt das Ei · '+Math.floor(100*r)+' %'
}
let projected=false
function stage(s,newView){
 const projection=beam||projected, show=host||projection, end=s.phase==='end'
 if(newView){
   signature=''
   window.scrollTo(0,0)
   main.innerHTML=`<section class="stack room" id="${show?'room':'actor'}">
   <div class="spread"><div><div class="kicker">${test?'Testmodus · ':''}${esc(s.team)} · ${s.n} bereit</div><h2>${esc(label(s))}</h2></div><div id="clock"></div></div>
   <div class="spread"><span id="score"></span><b id="percent"></b></div><div class="track"><div id="meter"></div></div>
   ${show?`<div class="frame"><div class="art"><div id="scene" style="position:absolute;inset:0">${art(s,image)}</div><div id="veil"></div><div id="flash"></div></div><div id="caption"></div></div>`:'<div class="centre"><h1 id="veil"></h1><span id="flash"></span></div>'}
   ${!projection&&!end?'<div id="task"></div><div id="feedback" role="status"></div><div id="mine" class="centre sub"></div>':''}
   ${end?`<section class="stack centre panel"><div class="award">${esc(s.result)}</div><p>${s.correct} von ${s.total} richtig · ${Math.round(100*s.correct/(s.total||1))} % · ${s.points-s.correct} Bonuspunkte</p>${!show&&s.animal!=null?animal(s.animal):''}${!show&&s.me?`<b>Dein Beitrag · ${s.me.points} Punkte</b>`:''}</section>`:''}
   <div class="controls" id="buttons"></div><div id="report"></div></section>`
   if(show&&s.won&&end){
     const colors=['#ff7791','#67dcc0','#ffd260','#9379f6']
     $('scene').insertAdjacentHTML('afterend','<div class="fireworks">'+Array.from({length:50},(_,i)=>'<i style="left:'+Math.random()*98+'%;background:'+colors[i%4]+';animation-delay:'+Math.random()*1.4+'s"></i>').join('')+'</div>')
   }
   if(!projection&&host){
     $('buttons').innerHTML=end?button('again','Nochmals spielen','primary')+button('clear','Neue Runde')+button('album','Sammlung'):
     button(s.phase==='pause'?'resume':'pause',s.phase==='pause'?'Weiter':'Pause','primary')+button('more','+30 Sek.')+beamerButton()+
     (test?button('speed',rate===1?'Zeitraffer ×5':'Normales Tempo')+(s.game==='race'&&s.config?.race!=='teams'?'':button('join',join?'Zuschauen':'Mitspielen')):'')+button('stop','Abbrechen','danger')
     if(end)showReport()
   }
   if(projected)$('buttons').innerHTML=button('beam','Zurück zur Steuerung')
   if(beam)main.insertAdjacentHTML('beforeend',button('full','⛶','', 'id="full" aria-label="Vollbild"'))
 }
 const ratio=Math.min(1,s.value/s.target)
 $('score').textContent=s.game==='race'?'Ziel · '+s.target+' Punkte pro Person':s.points+' / '+s.target+' Punkte'
 $('percent').textContent=Math.floor(ratio*100)+' %'
 $('meter').style.width=ratio*100+'%'
 if(show){
  paint($('scene'),s,ratio)
  $('caption').innerHTML=caption(s,ratio)
 }
 if(end&&show&&s.animal!=null)$('veil').innerHTML=animal(s.animal)
 if(!end&&!projection){
  if(s.wait===0)setQuestion(s)
  if(s.me)$('mine').textContent=`Dein Beitrag · ${s.me.points} Punkte · ${s.me.streak} in Folge`
  else $('mine').textContent=''
  if(feedback&&s.me){
    $('feedback').classList.toggle('bad',!feedback.ok)
    $('feedback').textContent=feedback.ok?'Richtig! +'+feedback.points:'Die richtige Lösung war '+feedback.solution
  }
 }
 clock()
}
function clock(){
 if(!$('clock'))return
 const diff=performance.now()-lastAt,s=v
 const wait=Math.max(0,s.wait-diff)
 const running=s.phase==='play'
 const ms=s.ms+(running?Math.max(0,diff-s.wait)*rate:0)
 const left=Math.max(0,s.limit-ms)
 $('clock').textContent=time(left);$('clock').classList.toggle('urgent',left<=20000)
 if(s.phase==='end')return
 if(s.wait&&wait===0){
   s.wait=0;lastAt=performance.now()
   if(!projected)setQuestion(s)
   track()
 }
 $('veil').textContent=offlineMessage?'Verbindung …':wait?Math.ceil(wait/1000):!running?'Pause':left<=0?'Zeit vorbei':''
 $('flash').textContent=s.fever!=null&&ms>=s.fever&&ms<s.fever+15000?'Doppelte Punkte · '+Math.ceil((s.fever+15000-ms)/1000)+' s':s.event||(!wait&&running&&left<20000?'Endspurt!':'')
}
setInterval(clock,100)
function showReport(){
 const head={name:'Profil',total:'Aufgaben',correct:'Richtig',wrong:'Fehler',quote:'Quote',points:'Punkte',active:'Aktiv',avg:'Ø Sek.'}
 const data=v.roster.filter(p=>p.ready).map(p=>({...p,wrong:p.total-p.correct,quote:Math.round(100*p.correct/(p.total||1)),avg:Math.round(p.active/(p.total||1)/100)/10}))
 data.sort((a,b)=>(ascending?1:-1)*(sortKey==='name'?a.name.localeCompare(b.name):a[sortKey]-b[sortKey]))
 $('report').innerHTML=`<details open class="panel"><summary>Private Auswertung</summary><div class="table"><table><thead><tr>${Object.entries(head).map(([k,name])=>`<th>${button('sort',name+(sortKey===k?(ascending?' ↑':' ↓'):''),'',`data-key="${k}"`)}</th>`).join('')}<th>Letzte Fehler und Lösungen</th></tr></thead><tbody>${data.map(p=>`<tr>${Object.keys(head).map(k=>`<td>${k==='active'?time(p[k]):esc(p[k])}${k==='quote'?' %':''}</td>`).join('')}<td>${p.miss.map(esc).join('<br>')}</td></tr>`).join('')}</tbody></table></div></details>`
}
function openAlbum(){
 let modal=$('modal')
 const cards=Object.keys(album).filter(k=>k.startsWith('egg')).map(k=>Number(k.slice(3)))
 const prizes=Object.entries(album).filter(([k])=>!k.startsWith('egg')).map(([k,item])=>`<span class="chip good">${esc(k.startsWith('mountain')?peaks[+k.slice(8)]:k.startsWith('boss')?monsters[+k.slice(4)]:games[k])} · ${item.wins}×</span>`)
 modal.innerHTML=`<div class="stack"><div class="spread"><h2>${test?'Testsammlung':'Unsere Sammlung'}</h2>${button('close','Schliessen')}</div><div class="chips">${prizes.join('')||'<p>Noch keine Trophäen.</p>'}</div>
 <h3>Tieralbum · ${cards.length} / ${animals.length}</h3>${cards.length?`<input id="search" aria-label="Tier suchen" placeholder="Tier suchen"><div id="cards" class="stack">${cards.map(animal).join('')}</div>`:'<p>Knackt gemeinsam das geheimnisvolle Ei und entdeckt die erste Tierkarte.</p>'}</div>`
 modal.showModal()
 if($('search'))$('search').oninput=e=>{for(const card of $('cards').children)card.style.display=card.textContent.toLowerCase().includes(e.target.value.toLowerCase())?'':'none'}
}
function show(s){
 const key=s.phase+'-'+s.id+'-'+projected+'-'+rate+'-'+join
 const changed=current!==key;current=key
 if(s.phase==='idle'||s.phase==='cancel'){
   if(host){if(!document.getElementById('options')){window.scrollTo(0,0);setup()}return}
   main.innerHTML=`<div class="panel stack room centre"><h2>${s.phase==='cancel'?'Runde beendet':'Die Arena ist bereit'}</h2><p>${guest?'Danke fürs Mitspielen!':'Warte auf die nächste Einladung.'}</p>${guest?button('retry','Neuer Code'):''}</div>`
 }else if(s.phase==='lobby'){if(changed)window.scrollTo(0,0);lobby(s)}
 else stage(s,changed)
}
function broadcast(){
 if(!channel||!host)return
 const {config,me,code,roster,album,...safe}=v
 channel.postMessage({state:safe,speed:rate})
}
function receive(msg){
 if(msg.error){toast(msg.error);return}
 if(msg.feedback){feedback=msg.feedback;return}
 if(!msg.state)return
 if(v.id!==msg.state.id)feedback=null
 v=msg.state;if(v.phase==='cancel'||v.phase==='idle')image='';lastAt=performance.now();offlineMessage=false
 rate=msg.speed||1;join=!!msg.join
 if(v.album)album=v.album
 if(v.config)c=v.config
 if(v.phase==='lobby'||v.phase==='idle'||v.phase==='cancel')projected=false
 document.body.classList.toggle('beam',beam||projected)
 show(v);track();broadcast()
}
function project(){
 if(offline){
   if(v.phase==='lobby'){toast('Die Beameransicht ist während der Runde verfügbar.');return}
   projected=!projected;document.body.classList.toggle('beam',projected);show(v);return
 }
 if(!channel){
   screenKey=crypto.randomUUID()
   channel=new BroadcastChannel(screenKey)
   channel.onmessage=()=>{channel.postMessage({image});broadcast()}
 }
 window.open('?beamer='+screenKey,'_blank','noopener,noreferrer')
}
function failure(message,state){
 offlineMessage=true;track();toast(message)
 if(state==='closed'){
   main.innerHTML=`<div class="panel centre"><p>${esc(message)}</p>${guest?button('retry','Code eingeben'):linkBack}</div>`
 }
}
function guestLogin(){
 main.innerHTML=`<form id="guestForm" class="panel room stack"><h2>Als zweite Lehrperson antreten</h2><label>Einladungscode<input id="code" autocomplete="off" maxlength="10" required pattern="[0-9a-fA-F]{10}"></label><button class="primary">Beitreten</button></form>`
 $('guestForm').onsubmit=e=>{e.preventDefault();net?.close();net=socket('guest.'+$('code').value.toUpperCase(),receive,failure)}
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button[data-do]')
 if(!b)return
 const op=b.dataset.do
 switch(op){
  case 'close':$('modal').close();break
  case 'album':openAlbum();break
  case 'beam':project();break
  case 'full':if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.();break
  case 'answer':submit(b.dataset.value);break
  case 'sort':ascending=sortKey===b.dataset.key?!ascending:true;sortKey=b.dataset.key;showReport();break
  case 'resetImage':image='';$('extra').innerHTML=extra();break
  case 'retry':net?.close();write('lp-ticket',null,'sessionStorage');guestLogin();break
  case 'invite':{
    const link=location.origin+location.pathname+'?gast#'+v.code
    try{await navigator.clipboard.writeText(link);toast('Gastlink kopiert.')}catch{prompt('Gastlink',link)}
    break
  }
  case 'save':collect();toast(write(key,c)?'Vorlage für die nächste Runde gespeichert.':'Speichern im Browser nicht möglich.');break
  case 'emptyTopics':case 'none':case 'all':
    document.querySelectorAll('input[name="'+(op==='emptyTopics'?'topics':'kids')+'"]').forEach(el=>el.checked=op==='all');estimateNow();break
  case 'random':case 'choose':
    collect();c.game=b.dataset.game||'random'
    document.querySelectorAll('.mode').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.game===c.game)))
    $('tip').textContent=tips[c.game]||'Die Spielwelt wird beim Öffnen der Lobby ausgelost.'
    $('extra').innerHTML=extra();estimateNow();break
  case 'again':send('create',{config:c,ids:test?Array.from({length:count},(_,i)=>'bot'+i):selection??profiles.map(p=>p.id),levels:individual});break
  case 'speed':send('speed',{speed:rate===1?5:1});break
  case 'stop':if(v.phase==='lobby'||confirm('Diese Runde beenden?'))send(op);break
  default:send(op)
 }
})
async function init(){
 controls()
 if(beam){
   document.body.classList.add('beam')
   channel=new BroadcastChannel(params.get('beamer'))
   channel.onmessage=e=>{if(e.data.image!==undefined)image=e.data.image;else receive(e.data)}
   channel.postMessage('ready');return
 }
 if(guest){
   const code=location.hash.slice(1).toUpperCase()
   history.replaceState(null,'',location.pathname+'?gast')
   const token=/^[A-F0-9]{10}$/.test(code)?'guest.'+code:read('lp-ticket',null,'sessionStorage')
   if(token)net=socket(token,receive,failure)
   else guestLogin()
   return
 }
 if(test){album=read('arena-simulation-album',{});net=demo(receive);setup();return}
 if(host){
   profiles=(await api('live-profiles')).profiles
   for(const [area,name] of Object.entries({verbi:'Verben',esserci:'C’è / ci sono',numeri:'Zahlen',determinativi:'Bestimmte Artikel',indeterminativi:'Unbestimmte Artikel',dimostrativi:'Questo / quello',lettura:'Leseverstehen'}))topics[area]={subject:'italiano',name,seconds:area==='lettura'?28:10}
 }
 net=socket(user.token,receive,failure)
}
init().catch(e=>failure(e.message,'closed'))
