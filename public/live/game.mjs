import {levels,topics,estimate,pick,task,matches,forPlayer} from './catalog.mjs'
import {animals,collectionKey} from './animals.mjs'
export const games={picture:'Das geheime Bild',mountain:'Erobert den Calanda',boss:'Bosskampf',race:'Das Klassenrennen',football:'Klassenfussball',egg:'Das geheimnisvolle Ei'}
export const races={solo:'Klasse gegen eine Lehrperson',trio:'Klasse gegen zwei Lehrpersonen',duo:'Klasse gegen Lehrpersonenteam',duel:'Lehrperson gegen Lehrperson',teams:'Zwei Klassenteams'}
export const bonuses={series:'Spezialpunkt nach 5 Richtigen',fever:'15 Sekunden Fiebermodus',spirit:'Teamgeist ab 80 %',surprise:'Überraschungsaufgaben',extra:'15 Sekunden Zeitbonus'}
export const peaks=['Calanda','Piz Beverin','Piz Bernina','Säntis','Matterhorn','Mount Everest']
export const monsters=['Rechenroboter','Vokabelvampir','Grammatikkrake','Einmaleinsriese','Zahlenmonster','Konjugationsdrache','Professor Chaos']
export const needsGuest=c=>c.game==='race'&&['duel','duo','trio'].includes(c.race)
export const defaults=()=>({game:'picture',topics:['small'],duration:120,level:'medium',demand:1,direction:'foreign',target:0,tiles:100,race:'trio',teacher:'Herr Mark',guest:'2. Lehrperson',teacherLevel:'medium',guestLevel:'medium',peak:0,monster:0,bonuses:['series','spirit','fever'],motif:0,team:'6R'})
const clamp=(n,lo,hi,d=lo)=>Number.isInteger(n)&&n>=lo&&n<=hi?n:d
export function settings(raw){
  const c=defaults()
  c.game=Object.hasOwn(games,raw.game)?raw.game:pick(Object.keys(games))
  c.race=Object.hasOwn(races,raw.race)?raw.race:'solo'
  c.topics=Object.keys(topics).filter(k=>raw.topics?.includes(k))
  if(!c.topics.length)throw Error('Wähle mindestens einen Aufgabenbereich.')
  for(const k of ['level','teacherLevel','guestLevel'])if(levels.includes(raw[k]))c[k]=raw[k]
  c.duration=clamp(raw.duration,60,900,120)
  c.target=clamp(raw.target,0,20000)
  c.demand=clamp(raw.demand,0,2,1)
  c.tiles=[50,100,150,200,300].includes(raw.tiles)?raw.tiles:100
  c.peak=clamp(raw.peak,0,peaks.length-1)
  c.monster=clamp(raw.monster,0,monsters.length-1)
  c.motif=clamp(raw.motif,0,2)
  if(raw.direction==='de')c.direction='de'
  for(const k of ['team','teacher','guest'])c[k]=String(raw[k]||'').trim().slice(0,25)||c[k]
  c.bonuses=Object.keys(bonuses).filter(k=>raw.bonuses?.includes(k))
  return c
}
export function create(raw,roster,now=Date.now(),album={}){
  const c=settings(raw),players=[]
  function add(id,name,level,team,adult=false){
    players.push({id,name,level,team,adult,ready:id==='host',total:0,correct:0,streak:0,points:0,active:0,miss:[]})
  }
  const racing=c.game==='race'
  if(!racing||c.race!=='duel')for(const {id,name,level} of roster){
    add(id,name,levels.includes(level)?level:c.level,racing&&c.race==='teams'?players.length%2:0)
  }
  if(!players.length&&!(racing&&c.race==='duel'))throw Error('Wähle Kinder für die Runde aus.')
  if(racing&&c.race!=='teams')add('host',c.teacher,c.teacherLevel,c.race==='duel'?0:1,true)
  if(needsGuest(c))add('guest',c.guest,c.guestLevel,c.race==='trio'?2:1,true)
  const all=animals.map((_,i)=>i),fresh=all.filter(i=>!Object.hasOwn(album,'egg'+i))
  const animal=pick(fresh.length?fresh:all)
  return {id:crypto.randomUUID(),animal,created:now,c,players,phase:'lobby',elapsed:0,limit:c.duration*1000,seed:Math.random(),event:'',until:0,spirit:false,extra:false,fever:false}
}
export const player=(s,id)=>s.players.find(p=>p.id===id)
export const elapsed=(s,now)=>s.elapsed+(s.phase==='play'?Math.max(0,now-s.start):0)
function next(s,p,ms){
  let q
  for(let i=0;i<10;i++){
    q=task(s.c,p)
    if(q.prompt!==p.q?.prompt)break
  }
  if(s.c.bonuses.includes('surprise')&&q.seq%7===0)q.label='★ Doppelpunkt · '+q.label
  p.q=q;p.since=ms
}
function progress(s){
  const players=s.players.filter(p=>p.ready)
  const sum=key=>players.reduce((acc,p)=>acc+p[key],0)
  const points=sum('points'),correct=sum('correct'),total=sum('total')
  const {race,teacher,guest,team}=s.c
  const labels=({solo:[team,teacher],trio:[team,teacher,guest],duo:[team,'LP-Team'],duel:[teacher,guest],teams:['Team Blau','Team Orange']})[race]
  const lanes=s.c.game==='race'?labels.map((name,k)=>{
    const lane=players.filter(p=>p.team===k)
    return {name,value:lane.reduce((acc,p)=>acc+p.points,0)/Math.max(1,lane.length)}
  }):[]
  return {n:players.length,points,correct,total,lanes,value:lanes.length?Math.max(...lanes.map(l=>l.value)):points}
}
function announce(s,text,ms){s.event=text;s.until=ms+3500}
export function football(s,ms){
  const {points}=progress(s)
  const advance=points*4/(s.target||1)
  const attack=ms/s.limit*4
  let against=0
  for(let i=1;i<=Math.floor(attack);i++)if(!s.saves?.[i])against++
  return {goals:Math.floor(advance),against,advance:advance%1,attack:attack%1,half:ms<s.limit/2?1:2}
}
function finish(s,ms){
  const {lanes,points}=progress(s)
  s.elapsed=ms;s.phase='end'
  s.won=points>=s.target
  if(lanes.length){
    const top=Math.max(...lanes.map(l=>l.value))
    const leaders=lanes.filter(l=>l.value===top)
    s.result=leaders.length>1?'Unentschieden':leaders[0].name+' gewinnt!'
    s.won=leaders.length===1&&leaders[0]===lanes[0]
  }else if(s.c.game==='football'){
    const {goals,against}=football(s,ms)
    s.won=goals>against
    s.result=goals===against?'Unentschieden':s.won?'Heimsieg!':'Revanche?'
  }else s.result=s.won?['Bild aufgedeckt!','Gipfel erreicht!','Boss besiegt!','Ziel!','Tor!','Karte entdeckt!'][Object.keys(games).indexOf(s.c.game)]:'Die Zeit ist um'
}
export function tick(s,now){
  if(!s||s.phase!=='play'||now<s.start)return false
  const ms=Math.min(s.limit,elapsed(s,now)), score=progress(s)
  let changed=false
  if(s.c.game==='football'){
    s.saves??={}
    for(let i=1;i<=Math.floor(ms/s.limit*4);i++){
      if(s.saves[i]!==undefined)continue
      s.saves[i]=score.points>=(s.target*i/4)*([.55,.8,1][s.c.demand])
      announce(s,s.saves[i]?'Gehalten!':'Gegentor',ms);changed=true
    }
  }
  if(ms>=s.limit||(s.c.game!=='football'&&score.value>=s.target)){
    finish(s,ms);return true
  }
  return changed
}
export function action(s,id,msg,now=Date.now()){
  if(!s||msg.round!==s.id)throw Error('Diese Runde ist beendet.')
  tick(s,now)
  const p=player(s,id),ms=elapsed(s,now),c=s.c
  if(msg.op==='ready'&&s.phase==='lobby'&&p){p.ready=true;return}
  if(id==='host'&&msg.op!=='answer'){
    switch(msg.op){
      case 'start':{
        if(s.phase!=='lobby')break
        const n=s.players.filter(a=>a.ready&&!a.adult).length
        if(s.players.some(a=>a.adult&&!a.ready))throw Error('Die zweite Lehrperson muss zuerst beitreten.')
        if(!n&&!(c.game==='race'&&c.race==='duel'))throw Error('Noch kein Kind ist bereit.')
        if(c.game==='race'&&c.race==='teams'&&n<2)throw Error('Zwei Teams brauchen mindestens zwei Kinder.')
        let i=0
        for(const a of s.players.filter(a=>a.ready)){
          if(c.game==='race'&&c.race==='teams')a.team=i++%2
          next(s,a,0)
        }
        s.target=c.target||estimate(c,c.game==='race'?1:n)
        s.start=now+3000;s.phase='play';return
      }
      case 'pause':if(s.phase==='play'){s.elapsed=ms;s.phase='pause';return}break
      case 'resume':if(s.phase==='pause'){s.start=now;s.phase='play';return}break
      case 'more':if(['pause','play'].includes(s.phase)){s.limit=Math.min(s.limit+30000,1800000);return}break
      case 'stop':if(s.phase!=='end'){s.phase='cancel';s.elapsed=ms;return}break
    }
    throw Error('Diese Aktion ist gerade nicht möglich.')
  }
  if(msg.op!=='answer'||!p?.ready||s.phase!=='play'||now<s.start||p.q?.seq!==msg.seq||typeof msg.text!=='string'||!msg.text.trim()||msg.text.length>300)throw Error('Diese Eingabe zählt nicht mehr.')
  const q=p.q,ok=matches(q,msg.text,c),spent=Math.min(30000,ms-p.since)
  p.active+=spent;p.total++;p.streak=ok?p.streak+1:0
  let points=0
  const bonus=k=>c.bonuses.includes(k)
  if(ok){
    p.correct++
    points=bonus('fever')&&ms>=c.duration*500&&ms<c.duration*500+15000?2:1
    if(bonus('surprise')&&p.total%7===0)points++
    if(bonus('series')&&p.streak%5===0){points++;announce(s,c.game==='boss'?'Spezialangriff!':'Fünfer-Serie!',ms)}
    if(c.game!=='race'){
      const team=s.players.filter(a=>a.ready)
      p.last=ms
      if(!s.spirit&&bonus('spirit')&&team.filter(a=>ms-a.last<30000).length>=team.length*.8){
        s.spirit=true;points+=Math.ceil(team.length/2);announce(s,'Teamgeist!',ms)
      }
      if(!s.extra&&bonus('extra')&&team.every(a=>a.correct>=2)&&c.game!=='football'){
        s.extra=true;s.limit+=15000;announce(s,'+15 Sekunden',ms)
      }
    }
    p.points+=points
  }else{
    p.miss=[q.prompt+' → '+q.answer,...p.miss].slice(0,4)
  }
  next(s,p,ms)
  tick(s,now)
  return {ok,points,solution:q.answer,subject:q.subject,seq:msg.seq}
}
export function snapshot(s,id,now=Date.now()){
  if(!s)return {phase:'idle'}
  const host=id==='host',screen=id==='screen',p=player(s,id)
  if(!host&&!screen&&(!p||!p.ready&&s.phase!=='lobby'))return {phase:'idle'}
  const ms=elapsed(s,now), c=s.c,score=progress(s)
  const {game,team,tiles,peak,monster,motif}=c
  const v={id:s.id,phase:s.phase,game,team,tiles,peak,monster,motif,seed:s.seed,
    now,ms,wait:s.phase==='play'?Math.max(0,s.start-now):0,limit:s.limit,
    fever:c.bonuses.includes('fever')?c.duration*500:null,
    event:ms<s.until?s.event:'',target:s.target||c.target||estimate(c,game==='race'?1:Math.max(1,score.n)),
    ...score,won:s.won,result:s.result,football:game==='football'?football(s,ms):null}
  if(s.won&&game==="egg")v.animal=s.animal
  if(host){
    v.config=c
    v.roster=s.players.map(({id,name,team,ready,total,correct,active,streak,points,miss,adult})=>({id,name,team,ready,total,correct,active,streak,points,miss,adult}))
  }
  if(p){
    v.me={ready:p.ready,points:p.points,streak:p.streak,total:p.total,correct:p.correct}
    if(s.phase==='play'&&p.ready)v.me.q=forPlayer(p.q)
  }
  return v
}

export function award(s,album,now=Date.now()){
  if(s?.phase!=='end'||s.saved)return false
  s.saved=true
  if(s.won){
    const k=collectionKey({...s,...s.c})
    const item=album[k]??={at:now,wins:0}
    item.wins++
  }
  return s.won
}
