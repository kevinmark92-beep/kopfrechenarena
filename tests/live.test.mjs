import test from 'node:test'
import assert from 'node:assert/strict'
import {action,create,player,snapshot,tick,defaults,needsGuest,games,races} from '../public/live/game.mjs'
import {topics,task,matches,addItalian} from '../public/live/catalog.mjs'
import {questionPool,acceptsAnswer} from '../cloudflare/italiano/questions.mjs'
addItalian(questionPool,acceptsAnswer)
const roster=Array.from({length:30},(_,i)=>({id:'p'+i,name:'Profil '+i}))
const send=(s,id,op,at=0,data={})=>action(s,id,{round:s.id,op,...data},at)
function start(opts={},n=22){
  const s=create({...defaults(),...opts},roster,0)
  for(const p of s.players.filter(a=>a.adult||roster.slice(0,n).some(r=>r.id===a.id)))send(s,p.id,'ready')
  send(s,'host','start')
  return s
}
const answer=(s,id,at=4000,text)=>send(s,id,'answer',at,{seq:player(s,id).q.seq,text:text??player(s,id).q.answer})
test('Lobbyauswahl, Autorisierung, Countdown und Doppelklick',()=>{
 const s=start({duration:60},22)
 assert.equal(snapshot(s,'screen',0).n,22)
 assert.equal(snapshot(s,'p25',0).phase,'idle')
 assert.throws(()=>send(s,'p0','pause',200))
 assert.throws(()=>answer(s,'p1',2500))
 assert.ok(answer(s,'p1').ok)
 assert.throws(()=>send(s,'p1','answer',4100,{seq:1,text:'2'}))
 assert.equal(snapshot(s,'screen',4200).points,1)
})
test('Kein Lösungsfeld, keine private Liste auf der Projektion oder bei anderen Kindern',()=>{
 const s=start()
 assert.equal(snapshot(s,'p0',4000).me.q.answer,undefined)
 assert.equal(snapshot(s,'p0',4000).roster,undefined)
 assert.ok(!JSON.stringify(snapshot(s,'screen',4000)).includes('Profil'))
 assert.equal(snapshot(s,'host',4000).roster.length,30)
})
test('Pause, Verlängerung, Wiederaufnahme und Ende',()=>{
 const s=start({duration:60})
 send(s,'host','pause',5500); assert.throws(()=>answer(s,'p0',6000))
 send(s,'host','more',7000);send(s,'host','resume',50000)
 assert.equal(snapshot(s,'p0',51000).ms,3500)
 assert.equal(answer(s,'p0',51000,'falsch').points,0)
 assert.equal(player(s,'p0').active,3500)
 const restored=JSON.parse(JSON.stringify(s))
 tick(restored,137500)
 assert.equal(restored.phase,'end');assert.throws(()=>answer(restored,'p0',140000))
})
test('Zwei Lehrpersonen und 30 Kinder, Durchschnitt pro Wagen',()=>{
 const s=start({game:'race',race:'trio',bonuses:[]},30)
 for(const p of s.players)answer(s,p.id)
 answer(s,'guest',5000)
 assert.deepEqual(snapshot(s,'screen',5000).lanes.map(l=>l.value),[1,1,2])
})
test('Jeder Aufgabentyp kann gelöst werden',()=>{
 for(const k of Object.keys(topics))for(const level of ['easy','medium','hard']){
  const c={...defaults(),topics:[k],level}
  for(let i=0;i<4;i++){
   const q=task(c,{total:0})
   assert.ok(matches(q,q.answer,c),k+': '+q.prompt)
  }
 }
})
test('Alle Spielvarianten erreichen einen gültigen Endzustand',()=>{
 for(const game of Object.keys(games))for(const race of game==='race'?Object.keys(races):['solo']){
  const s=start({game,race,target:1})
  assert.equal(needsGuest(s.c),Boolean(player(s,'guest')))
  for(const p of s.players.filter(a=>a.ready))if(s.phase==='play')answer(s,p.id)
  tick(s,150000);assert.equal(s.phase,'end');assert.ok(s.result)
 }
})

import {award} from '../public/live/game.mjs'
import {animals,animalWords} from '../public/live/animals.mjs'
test('100 verschiedene Karten, nur echte Freischaltungen im Wortschatz, keine doppelten Belohnungen',()=>{
 const album={}
 assert.equal(animals.length,100)
 for(const i of [0,1,2])assert.equal(new Set(animals.map(row=>row[i])).size,100)
 for(let i=0;i<100;i++){
   const s=create({...defaults(),game:'egg',target:1},roster.slice(0,1),0,album)
   send(s,'p0','ready');send(s,'host','start')
   assert.equal(snapshot(s,'screen',3500).animal,undefined)
   answer(s,'p0')
   assert.ok(award(s,album))
   assert.equal(award(s,album),false)
   assert.equal(Object.keys(album).length,i+1)
 }
 assert.equal(animalWords('english',album,6).length,100)
 assert.equal(animalWords('italiano',{egg0:{}},7)[0].word,'lo stambecco')
})
test('Ein Fehler kostet keine Punkte. Gleiche Spielstände bleiben nach dem Neuladen erhalten.',()=>{
 const s=start({game:'picture',target:23,bonuses:[]})
 assert.equal(snapshot(s,'screen',0).target,23)
 answer(s,'p1');answer(s,'p1',5200,'falsch')
 assert.equal(snapshot(s,'screen',5200).points,1)
 assert.deepEqual(JSON.parse(JSON.stringify(snapshot(s,'p1',5200))),JSON.parse(JSON.stringify(snapshot(JSON.parse(JSON.stringify(s)),'p1',5200))))
})
test('Teamgeist, Serie und Fiebermodus werden nur zur vorgesehenen Zeit ausgelöst',()=>{
 const s=start({game:'boss',target:130,duration:60,bonuses:['spirit','series','fever']},5)
 for(let i=0;i<3;i++)assert.equal(answer(s,'p'+i).points,1)
 assert.equal(answer(s,'p3').points,4)
 assert.equal(answer(s,'p4').points,1)
 for(const at of [6000,8000,12000])answer(s,'p0',at)
 assert.equal(answer(s,'p0',15000).points,2)
 assert.equal(answer(s,'p0',33000).points,2)
 assert.equal(answer(s,'p0',48000).points,1)
})
