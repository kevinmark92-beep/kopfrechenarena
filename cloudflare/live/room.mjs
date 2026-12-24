import {DurableObject} from 'cloudflare:workers'
import {action,create,snapshot,award,needsGuest,tick} from '../../public/live/game.mjs'
import {addItalian} from '../../public/live/catalog.mjs'
import {questionPool,acceptsAnswer} from '../italiano/questions.mjs'
addItalian(questionPool,acceptsAnswer)

const lifetime=2*3600_000
function send(ws,data){try{ws.send(JSON.stringify(data))}catch{}}
const isOver=s=>!s||s.phase==='end'||s.phase==='cancel'
export class Classroom extends DurableObject{
  constructor(ctx,env){
    super(ctx,env)
    this.sql=ctx.storage.sql
    this.sql.exec('CREATE TABLE IF NOT EXISTS arena(id INTEGER PRIMARY KEY, body TEXT NOT NULL)')
    this.album=JSON.parse(this.sql.exec("SELECT body FROM arena WHERE id=2").toArray()[0]?.body||"{}")
    this.s=JSON.parse(this.sql.exec('SELECT body FROM arena WHERE id=1').toArray()[0]?.body||'null')
  }
  persist(){
    if(award(this.s,this.album))this.sql.exec("INSERT OR REPLACE INTO arena VALUES(2,?)",JSON.stringify(this.album))
    if(this.s)this.sql.exec('INSERT OR REPLACE INTO arena VALUES(1,?)',JSON.stringify(this.s))
    else this.sql.exec('DELETE FROM arena WHERE id=1')
  }
  async schedule(){
    const s=this.s
    if(!s)return
    const expiry=s.created+lifetime
    await this.ctx.storage.setAlarm(Math.min(expiry,s.phase==='play'?s.start+s.limit-s.elapsed:expiry))
  }
  refresh(now){
    if(this.s&&now>=this.s.created+lifetime){this.s=null;this.persist();return true}
    if(tick(this.s,now)){this.persist();return true}
    return false
  }
  async alarm(){
    if(this.refresh(Date.now()))this.publish()
    await this.schedule()
  }
  view(ws,now){
    const {id,expires,guestRound}=ws.deserializeAttachment()
    if(now>=expires||id==='guest'&&this.s?.id!==guestRound){ws.close(4001,'Bitte erneut anmelden');return}
    const v=snapshot(this.s,id,now)
    if(id!=='guest'&&['idle','end','cancel'].includes(v.phase))v.album=this.album
    if(id==='host'&&v.phase==='lobby'&&this.s.code)v.code=this.s.code
    send(ws,{state:v})
  }
  publish(){
    const now=Date.now()
    for(const ws of this.ctx.getWebSockets())this.view(ws,now)
  }
  async fetch(req){
    if(req.headers.get("X-Collection")==="yes")return Response.json(this.album)
    const now=Date.now()
    this.refresh(now)
    const session=JSON.parse(req.headers.get('X-Room-Role'))
    let ticket
    if(session.id==='guest'){
      const s=this.s
      if(!s||isOver(s)||(!s.code&&!s.ticket)||!needsGuest(s.c))return new Response(null,{status:403})
      if(s.code&&session.key===s.code&&s.phase==='lobby'){
        s.code=null;s.ticket=ticket=crypto.randomUUID()
        this.persist()
      }else if(!s.ticket||session.key!==s.ticket)return new Response(null,{status:403})
      delete session.key
      session.guestRound=s.id
    }
    const [client,ws]=Object.values(new WebSocketPair())
    this.ctx.acceptWebSocket(ws)
    ws.serializeAttachment(session)
    if(ticket)send(ws,{ticket})
    this.view(ws,now)
    return new Response(null,{status:101,webSocket:client,headers:{'Sec-WebSocket-Protocol':'arena-v1'}})
  }
  async webSocketMessage(ws,raw){
    const {id,guestRound,expires}=ws.deserializeAttachment()
    if(Date.now()>expires||id==='guest'&&guestRound!==this.s?.id){ws.close(4001);return}
    if(typeof raw!=='string'||raw.length>16000){ws.close(1009);return}
    try{
      const msg=JSON.parse(raw)
      if(this.refresh(Date.now()))this.publish()
      if(msg.op==='create'&&id==='host'){
        const roster=(await this.env.DB.prepare('SELECT id,name FROM pupils ORDER BY name').all()).results
        if(!isOver(this.s))throw Error('Eine Runde ist bereits offen.')
        const selected=roster.filter(p=>msg.ids.includes(p.id)).map(p=>({...p,level:msg.levels?.[p.id]}))
        this.s=create(msg.config,selected,Date.now(),this.album)
        if(needsGuest(this.s.c))this.s.code=crypto.randomUUID().replaceAll('-','').slice(0,10).toUpperCase()
      }else if(msg.op==='clear'&&id==='host'&&isOver(this.s)&&this.s?.id===msg.round){
        this.s=null
      }else{
        const feedback=action(this.s,id,msg)
        if(feedback)send(ws,{feedback})
      }
      this.persist()
      if(msg.op!=='answer'&&msg.op!=='ready'||isOver(this.s)||this.s.extra&&!this.s.rescheduled){
        if(this.s?.extra)this.s.rescheduled=true
        await this.schedule()
      }
      this.publish()
    }catch(err){
      send(ws,{error:err.message?.length<100&&!err.message.includes('SQL')?err.message:'Aktion nicht möglich.'})
      this.view(ws,Date.now())
    }
  }
  webSocketClose(ws){try{ws.close(1000)}catch{}}
}
