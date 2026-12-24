import {create,action,tick,snapshot,award} from './game.mjs'
import {topics} from './catalog.mjs'
export const read=(key,fallback=null,store='localStorage')=>{try{return JSON.parse(window[store].getItem(key))??fallback}catch{return fallback}}
export const write=(key,val,store='localStorage')=>{try{window[store].setItem(key,JSON.stringify(val));return true}catch{return false}}
export function socket(token,receive,status){
  let sock,tries=0,closing=false,timer
  function connect(){
    const scheme=location.protocol==='https:'?'wss:':'ws:'
    sock=new WebSocket(scheme+'//'+location.host+'/api/live',['arena-v1',token])
    sock.onmessage=e=>{
      const msg=JSON.parse(e.data)
      if(msg.ticket){token='guest.'+msg.ticket;write('lp-ticket',token,'sessionStorage')}
      tries=0
      receive(msg)
    }
    sock.onclose=({code})=>{
      if(closing)return
      if(code===4001||tries>=5||token.startsWith('guest.')&&token.length<20){status('Bitte melde dich erneut an.','closed');return}
      status('Verbindung unterbrochen. Neuer Versuch …')
      timer=setTimeout(connect,Math.min(10000,800*2**tries++)+Math.random()*400)
    }
  }
  connect()
  return {send(msg){if(sock.readyState===1)sock.send(JSON.stringify(msg));else status('Verbindung wird hergestellt …')},
    close(){closing=true;clearTimeout(timer);sock.close()}}
}
// Die Simulation hat keinen Netzwerkpfad. Sie verwendet den gleichen Zustandsautomaten wie der Worker.
export function demo(receive){
  let s=null,album=read('arena-simulation-album',{}),speed=1,virtual=Date.now(),wall=Date.now(),scheduled={},join=false
  const actor=()=>s?.players.some(p=>p.id==='host')?'host':join?'bot0':null
  function report(){
    if(award(s,album))write('arena-simulation-album',album)
    const v=snapshot(s,'host',virtual)
    if(actor()==='bot0'&&v.roster?.length)v.me=snapshot(s,'bot0',virtual).me
    v.album=album
    receive({state:v,speed,join})
  }
  function step(){
    const now=Date.now()
    const dt=Math.min(2000,now-wall)
    wall=now
    virtual+=dt*(s?.phase==='play'&&virtual>=s.start?speed:1)
    if(!s||s.phase!=='play'||virtual<s.start)return
    let changed=tick(s,virtual)
    for(const p of s.players){
      if(!p.ready||p.id===actor()||s.phase!=='play')continue
      if(!scheduled[p.id])scheduled[p.id]=virtual+Math.random()*3600/speed**.2
      if(scheduled[p.id]>virtual)continue
      const pace=topics[p.q.topic].seconds*1000*(p.level==='hard'?1.45:p.level==='easy'?.73:1)
      action(s,p.id,{op:'answer',round:s.id,seq:p.q.seq,text:Math.random()<.84?p.q.answer:'?'},virtual)
      scheduled[p.id]=virtual+pace*(.6+Math.random()*.65)
      changed=true
    }
    if(changed)report()
  }
  setInterval(step,120)
  return {send(msg){
    try{
      step()
      if(msg.op==='create'){
        s=create(msg.config,msg.ids.map((id,i)=>({id,name:'Profil '+(i+1),level:msg.levels[id]})),virtual,album)
        for(const p of s.players)p.ready=true
        scheduled={};join=false;speed=1
      }else if(msg.op==='speed'){speed=msg.speed}
      else if(msg.op==='join'){join=!join}
      else if(msg.op==='clear'){s=null}
      else{
        const res=action(s,msg.op==='answer'?actor():'host',msg,virtual)
        if(res)receive({feedback:res})
      }
      report()
    }catch(e){receive({error:e.message})}
  }}
}
