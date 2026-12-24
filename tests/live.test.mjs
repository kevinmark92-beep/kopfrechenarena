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
