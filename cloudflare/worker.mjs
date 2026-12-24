export {Classroom} from "./live/room.mjs";
import {prepareWeekly, weeklyProgress, saveWeeklySettings, recordWeeklyActivity} from "./lang/weekly.mjs";
import {prepareLearning, vocabularySettings, wordResults, enrichAssignments, saveWord, addAssignments, generateDay, listSchedules, stopSchedule, clearAssignments} from "./lang/learning.mjs";
import {audioResponse} from "./lang/audio.mjs";
import { italiano, challengeSettings, initializeItaliano } from "./italiano/api.mjs";
import html from "../index.html";
import { Buffer } from "node:buffer";
import { randomBytes, timingSafeEqual, createHash, createCipheriv, createDecipheriv } from "node:crypto";

const retention=14*86_400_000;
const token=(size=24)=>randomBytes(size).toString("base64url");
const hash=value=>createHash("sha256").update(value).digest("hex");
const safeEqual=(x,y)=>timingSafeEqual(Buffer.from(hash(x),"hex"),Buffer.from(hash(y),"hex"));
const schema=[
  `CREATE TABLE IF NOT EXISTS config (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS pupils (id TEXT PRIMARY KEY, name TEXT NOT NULL, normalized TEXT UNIQUE NOT NULL, pin TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, role TEXT NOT NULL, pupil TEXT REFERENCES pupils(id) ON DELETE CASCADE, expires INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS rounds (
  pupil TEXT REFERENCES pupils(id) ON DELETE CASCADE, id TEXT, created INTEGER NOT NULL, data TEXT NOT NULL,
  PRIMARY KEY(pupil,id)
)`,
  `CREATE INDEX IF NOT EXISTS rounds_time ON rounds(created)`,
  `CREATE TABLE IF NOT EXISTS progress (
  pupil TEXT REFERENCES pupils(id) ON DELETE CASCADE, task TEXT, status TEXT NOT NULL, updated INTEGER NOT NULL,
  PRIMARY KEY(pupil,task)
)`,
  `CREATE TABLE IF NOT EXISTS assignments (
  id TEXT PRIMARY KEY, pupil TEXT REFERENCES pupils(id) ON DELETE CASCADE, created INTEGER NOT NULL,
  settings TEXT NOT NULL, finished INTEGER
)`,
  `CREATE TABLE IF NOT EXISTS custom (id TEXT PRIMARY KEY, data TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS attempts (scope TEXT PRIMARY KEY, until INTEGER NOT NULL, count INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS rounds_mode_time ON rounds(json_extract(data,'$.key'),created)`,
  `CREATE INDEX IF NOT EXISTS progress_time ON progress(updated)`,
  `CREATE INDEX IF NOT EXISTS assignments_time ON assignments(created)`
];
const headers={"Cache-Control":"no-store","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer","X-Frame-Options":"DENY"};

function makeApi(db,env) {
  const query=(sql,...parameters)=>db.prepare(sql).bind(...parameters);
  const getConfig=async key=>(await query("SELECT value FROM config WHERE key=?",key).first())?.value;
  const encryptionKey=Buffer.from(env.ARENA_PIN_KEY,"hex");

  function encrypt(pin) {
    const iv=randomBytes(12);
    const cipher=createCipheriv("aes-256-gcm",encryptionKey,iv);
    const encrypted=Buffer.concat([cipher.update(pin,"utf8"),cipher.final()]);
    return [iv,cipher.getAuthTag(),encrypted].map(val=>val.toString("hex")).join(".");
  }
  function decrypt(stored) {
    const [iv, tag, encrypted]=stored.split(".").map(part=>Buffer.from(part,"hex"));
    const cipher=createDecipheriv("aes-256-gcm",encryptionKey,iv);
    cipher.setAuthTag(tag);
    return Buffer.concat([cipher.update(encrypted),cipher.final()]).toString("utf8");
  }
  class RequestError extends Error {
    constructor(status,message) { super(message); this.status=status; }
  }
  const bad = message => {throw new RequestError(400,message);};
  async function checkAttempts(scope,limit) {
    const now=Date.now();
    const state=await query(`INSERT INTO attempts VALUES (?,?,1)
      ON CONFLICT(scope) DO UPDATE SET
        count=CASE WHEN attempts.until<=? THEN 1 ELSE attempts.count+1 END,
        until=CASE WHEN attempts.until<=? THEN excluded.until ELSE attempts.until END
      RETURNING count`,scope,now+900_000,now,now).first();
    if(state.count>limit) throw new RequestError(429,"Zu viele Anmeldeversuche. Versuche es in 15 Minuten erneut.");
  }
  async function newSession(role,pupil=null) {
    const value=token(32);
    await query("INSERT INTO sessions VALUES (?,?,?,?)",hash(value),role,pupil,Date.now()+(role==="teacher"?8:12)*3_600_000).run();
    return value;
  }
  async function session(req) {
    const key=req.headers.get("Authorization")?.match(/^Bearer ([\w-]{43})$/)?.[1];
    const id=key?hash(key):null;
    const value=id && await query("SELECT * FROM sessions WHERE token=? AND expires>?",id,Date.now()).first();
    if(!value) throw new RequestError(401,"Bitte melde dich erneut an.");
    return value;
  }
  async function jsonBody(req) {
    let length=0;
    const chunks=[];
    for await (const chunk of (req.body ?? [])) {
      length+=chunk.length;
      if(length>150_000) throw new RequestError(413,"Die Anfrage ist zu gross.");
      chunks.push(chunk);
    }
    try {
      const body=JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
      if(!body || typeof body!=="object" || Array.isArray(body)) bad("Ungültige Eingabe.");
      return body;
    } catch {bad("Ungültige Eingabe.");}
  }
  const areas=["small","large","multiplication","division","addition","subtraction"];
  function validateSettings(s) {
    if(!s || ![...areas,"mix"].includes(s.topic) || !["easy","medium","hard"].includes(s.level)
        || ![0,30,60,120,180,300].includes(s.duration) || (s.duration===180 && s.level!=="hard")
        || !Array.isArray(s.rows) || !Array.isArray(s.mix)) bad("Wähle eine vollständige Übung aus.");
    const rows=[...new Set(s.rows)].sort((a,b)=>a-b);
    const mix=areas.filter(key=>s.mix.includes(key));
    if (["small","large"].includes(s.topic)) {
      const min=s.topic==="small"?1:11;
      if(!rows.length || rows.some(n=>!Number.isInteger(n)||n<min||n>min+9)) bad("Ungültige Reihe.");
    } else if(rows.length) bad("Ungültige Reihe.");
    if(s.topic==="mix" ? mix.length<2 : mix.length>0) bad("Ungültiger Rechenmix.");
    return {topic:s.topic,level:s.level,duration:s.duration,rows,mix};
  }
  function modeKey(s) {return JSON.stringify([s.topic,s.level,s.duration,s.rows,s.mix]);}
  function validateItem(item,settings) {
    if(!item || !item.q || !Array.isArray(item.attempts) || !item.attempts.length ||
      item.attempts.length>(settings.duration?1:2) || item.attempts.some(a=>typeof a!=="boolean") ||
      (item.attempts.length>1 && item.attempts[0])) bad("Ungültige Antworten.");
    const {area,row,op,a,b,blank,result}=item.q;
    const expectedArea=settings.topic==="mix"?settings.mix:[settings.topic];
    const operators={small:"×",large:"×",multiplication:"×",division:":",addition:"+",subtraction:"−"};
    const calculation=op==="×"?a*b:op==="+"?a+b:op==="−"?a-b:a/b;
    if(!expectedArea.includes(area) || op!==operators[area] || ![a,b,result].every(n=>Number.isSafeInteger(n)&&n>0&&n<=1_000_000) ||
       result!==calculation || !["result","b"].includes(blank)) bad("Ungültige Rechnung.");
    if(["small","large"].includes(area)) {
      const min=area==="small"?1:11;
      if(row!==a || a<min || a>min+9 || (settings.rows.length&&!settings.rows.includes(row))) bad("Ungültige Reihe.");
    } else if(row!==null) bad("Ungültige Reihe.");
    return {q:{area,row,op,a,b,blank,result},attempts:item.attempts};
  }
  function scoreRound(payload) {
    const settings=validateSettings(payload.settings);
    const {duration}=settings;
    if(!Array.isArray(payload.items) || payload.items.length>(duration?240:10) || (!duration&&payload.items.length!==10)) bad("Die Runde ist unvollständig.");
    const items=payload.items.map(item=>validateItem(item,settings));
    const total=items.length;
    let first=0,solved=0,base=0,streak=0,best=0;
    for(const {attempts} of items) {
      if(attempts[0]) first++;
      if(attempts.includes(true)) solved++;
      base+=attempts.reduce((sum,attempt)=>sum+(attempt?100:-50),0);
      streak=attempts[0]?streak+1:0;
      best=Math.max(streak,best);
    }
    const bonus=first===total && total>=10 ? Math.round(base*.1) : 0;
    const active=Math.max(0,Math.min(duration||600,Number(payload.active)||0));
    const elapsed=duration || Math.min(3600,Math.max(active,Number(payload.elapsed)||active));
    return {settings,key:modeKey(settings),items,total,first,solved,base,best,bonus,points:base+bonus,active,elapsed};
  }
  async function listRounds(pupil=null) {
    const cutoff=Date.now()-retention;
    const rows=pupil
      ? await query("SELECT * FROM rounds WHERE pupil=? AND created>? ORDER BY created DESC",pupil,cutoff).all()
      : await query("SELECT * FROM rounds WHERE created>? ORDER BY created DESC",cutoff).all();
    return rows.results.map(row=>({...JSON.parse(row.data),pupil:row.pupil,id:row.id,created:row.created}));
  }
  async function assignments(pupil=null) {
    const cutoff=Date.now()-retention;
    const rows=pupil
      ? await query("SELECT * FROM assignments WHERE pupil=? AND created>? ORDER BY created DESC",pupil,cutoff).all()
      : await query("SELECT * FROM assignments WHERE created>? ORDER BY created DESC",cutoff).all();
    return enrichAssignments(db,rows.results,pupil);
  }
  async function progress(pupil=null) {
    const cutoff=Date.now()-retention;
    const rows=pupil
      ? await query("SELECT * FROM progress WHERE pupil=? AND updated>? ORDER BY updated DESC",pupil,cutoff).all()
      : await query("SELECT * FROM progress WHERE updated>? ORDER BY updated DESC",cutoff).all();
    return rows.results;
  }
  async function customs() {
    const {results}=await query("SELECT data FROM custom ORDER BY rowid").all();
    return results.map(row=>JSON.parse(row.data));
  }
  async function profiles() {
    const {results}=await query("SELECT id,name,pin FROM pupils ORDER BY name COLLATE NOCASE").all();
    return results.map(row=>({...row,pin:decrypt(row.pin)}));
  }
  async function rankings(settings,pupil) {
    const key=modeKey(settings);
    const {results}=await query(`SELECT r.pupil,p.name,r.created,
      json_extract(r.data,'$.points') AS points,json_extract(r.data,'$.first') AS first,
      json_extract(r.data,'$.elapsed') AS elapsed
      FROM rounds r JOIN pupils p ON p.id=r.pupil
      WHERE json_extract(r.data,'$.key')=? AND r.created>?
        AND json_extract(r.data,'$.total')>0`,key,Date.now()-retention).all();
    const scores=new Map();
    const fastest=new Map();
    for(const round of results) {
      const entry={id:round.pupil, name:round.name,points:round.points,first:round.first,elapsed:round.elapsed,created:round.created};
      const old=scores.get(round.pupil);
      if(!old || entry.points>old.points || (entry.points===old.points && entry.created<old.created)) scores.set(round.pupil,entry);
      if(!settings.duration && round.points>=500 && (!fastest.has(round.pupil)||entry.elapsed<fastest.get(round.pupil).elapsed)) fastest.set(round.pupil,entry);
    }
    const ordered=[...scores.values()].sort((a,b)=>b.points-a.points || a.created-b.created).map((entry,i)=>({...entry,place:i+1}));
    const fastestEntry=[...fastest.values()].sort((a,b)=>a.elapsed-b.elapsed)[0];
    const {place, points}=ordered.find(entry=>entry.id===pupil) || {};
    return {count:ordered.length,place:place??null,best:points??null,
      entries:ordered.filter((entry,i)=>i<5||entry.id===pupil).map(({id,name,points,place})=>({own:id===pupil,name,points,place})),
      fastest:fastestEntry?{name:fastestEntry.name,elapsed:fastestEntry.elapsed}:null};
  }
  const normalizedName = input => String(input||"").trim().normalize("NFC").toLocaleLowerCase("de-CH");
  const clean = (input, max) => String(input||"").trim().slice(0,max);

  async function api(req,url) {
    const route=url.pathname.slice(5);
    if(req.method==="GET" && route==="status") return {setup:false};
    const body=req.method==="POST"?await jsonBody(req):{};
    if(req.method==="POST" && route==="teacher-login") {
      const scope="teacher:"+hash(req.headers.get("CF-Connecting-IP")||"");
      await checkAttempts(scope,12);
      if(typeof body.password!=="string" || body.password.length!==64 ||
         !safeEqual(body.password,env.ARENA_TEACHER_PASSWORD)) throw new RequestError(401,"Das Passwort stimmt nicht.");
      await db.batch([
        query("INSERT OR IGNORE INTO config VALUES ('classKey',?)",token()),
        query("INSERT OR IGNORE INTO config VALUES ('keyCheck',?)",hash(encryptionKey)),
        query("DELETE FROM attempts WHERE scope=?",scope)
      ]);
      return {token:await newSession("teacher"),role:"teacher",name:"Herr Mark"};
    }
    if(req.method==="POST" && route==="pupil-login") {
      const classKey=await getConfig("classKey");
      if(!classKey || !safeEqual(String(body.classKey||""),classKey)) throw new RequestError(401,"Öffne bitte den Klassenlink auf deiner Loginkarte.");
      const name=normalizedName(body.name);
      const scope="pupil:"+hash(name);
      await checkAttempts(scope,12);
      await checkAttempts("class:"+hash(req.headers.get("CF-Connecting-IP")||""),180);
      const pupil=await query("SELECT * FROM pupils WHERE normalized=?",name).first();
      if(!pupil || !/^\d{4}$/.test(String(body.pin||"")) || !safeEqual(decrypt(pupil.pin),String(body.pin))) {
        throw new RequestError(401,"Vorname oder Zahlencode stimmt nicht.");
      }
      await query("DELETE FROM attempts WHERE scope=?",scope).run();
      return {token:await newSession("pupil",pupil.id),role:"pupil",name:pupil.name,id:pupil.id};
    }
    if(route==="live" && req.method==="GET" && req.headers.get("Upgrade")?.toLowerCase()==="websocket") {
      if(req.headers.get("Origin")!==url.origin) throw new RequestError(403,"Quelle ungültig.");
      const [protocol,cred=""]=String(req.headers.get("Sec-WebSocket-Protocol")||"").split(/,\s*/);
      if(protocol!=="arena-v1") bad("Ungültige Verbindung.");
      const classKey=await getConfig("classKey");
      if(!classKey||!env.CLASSROOM) throw new RequestError(503,"Die Klassenarena ist noch nicht eingerichtet.");
      let access;
      if(/^guest\.[A-F0-9]{10}$|^guest\.[a-f0-9-]{36}$/.test(cred)){
        await checkAttempts("live:"+hash(req.headers.get("CF-Connecting-IP")||""),60);
        access={id:"guest",key:cred.slice(6),expires:Date.now()+7200000};
      } else {
        const current=await session({headers:new Headers({Authorization:"Bearer "+cred})});
        if(!current.pupil&&current.role!=="teacher") throw new RequestError(403,"Kein Zugang.");
        access={id:current.role==="teacher"?"host":current.pupil,expires:current.expires};
      }
      const room=env.CLASSROOM.getByName(hash(classKey));
      return room.fetch("https://private.invalid/live",{headers:{Upgrade:"websocket","Sec-WebSocket-Protocol":"arena-v1","X-Room-Role":JSON.stringify(access)}});
    }
    const identity=await session(req);
    if(route==="live-profiles"&&req.method==="GET"&&identity.role==="teacher"){
      const {results}=await query("SELECT id,name FROM pupils ORDER BY name COLLATE NOCASE").all();
      return {profiles:results};
    }
    if(route==="live-album"&&req.method==="GET"&&env.CLASSROOM){
      const key=await getConfig("classKey");
      if(!key)return {};
      return env.CLASSROOM.getByName(hash(key)).fetch("https://private.invalid/album",{headers:{"X-Collection":"yes"} }).then(r=>r.json());
    }
    if(req.method==="POST" && route==="logout") {
      await query("DELETE FROM sessions WHERE token=?",identity.token).run();
      return {};
    }
    if(req.method==="GET" && route==="teacher") {
      if(identity.role!=="teacher") throw new RequestError(403,"Diese Ansicht ist für die Lehrperson bestimmt.");
      await prepareLearning(db);
      const [pupilProfiles,rounds,taskProgress,assigned,custom,classKey,words,schedules]=await Promise.all([
        profiles(),listRounds(),progress(),assignments(),customs(),getConfig("classKey"),wordResults(db),listSchedules(db)
      ]);
      return {profiles:pupilProfiles,rounds,progress:taskProgress,assignments:assigned,custom,classKey,wordResults:words,schedules};
    }
    if(req.method==="GET" && route==="pupil" && identity.pupil) {
      await prepareLearning(db);
      const [rounds,taskProgress,assigned,custom,words]=await Promise.all([
        listRounds(identity.pupil),progress(identity.pupil),assignments(identity.pupil),customs(),wordResults(db,identity.pupil)
      ]);
      return {rounds,progress:taskProgress,assignments:assigned,custom,wordResults:words};
    }
    if(req.method==="GET" && route==="weekly-challenge") return weeklyProgress(db,identity);
    if(req.method==="POST" && route==="weekly-settings" && identity.role==="teacher") {
      await saveWeeklySettings(db,body,bad);
      return weeklyProgress(db,identity);
    }
    if(req.method==="POST" && route==="weekly-activity" && identity.pupil) {
      await recordWeeklyActivity(db,identity,body,bad);
      return {};
    }
    if(req.method==="POST" && ["italiano-test-start","italiano-test-answer"].includes(route)) {
      if(identity.role!=="teacher") throw new RequestError(403,"Diese Ansicht ist für die Lehrperson bestimmt.");
      return italiano({route,body,identity,query,db,token,bad,retention});
    }
    if((req.method==="GET" && route==="italiano-data") ||
      (req.method==="POST" && ["italiano-start","italiano-answer","italiano-toggle"].includes(route))) {
      return italiano({route,body,identity,query,db,token,bad,retention});
    }
    if(req.method!=="POST") throw new RequestError(404,"Diese Seite gibt es nicht.");
    if(route==="word-result" && identity.pupil) {
      await prepareLearning(db);
      return saveWord(db,identity.pupil,body,bad);
    }
    if(route==="rank" && identity.pupil) return rankings(validateSettings(body.settings),identity.pupil);
    if(route==="round" && identity.pupil) {
      if(!/^[\w-]{10,70}$/.test(String(body.id))) bad("Ungültige Runde.");
      const stored=await query("SELECT data FROM rounds WHERE pupil=? AND id=?",identity.pupil,body.id).first();
      const result=stored?JSON.parse(stored.data):scoreRound(body);
      if(!stored && result.total) {
        const now=Date.now();
        const change=[query("INSERT OR IGNORE INTO rounds VALUES (?,?,?,?)",identity.pupil,body.id,now,JSON.stringify(result))];
        if(typeof body.assignment==="string") {
          change.push(query(`UPDATE assignments SET finished=?
            WHERE id=? AND pupil=? AND finished IS NULL AND created>?
              AND json_remove(settings,'$.seed','$.assignmentGroup','$.assignmentDue')=? AND EXISTS (SELECT 1 FROM rounds WHERE pupil=? AND id=? AND data=?)`,
            now,body.assignment,identity.pupil,now-retention,JSON.stringify(result.settings),
            identity.pupil,body.id,JSON.stringify(result)));
        }
        await db.batch(change);
        const saved=await query("SELECT data FROM rounds WHERE pupil=? AND id=?",identity.pupil,body.id).first();
        if(saved) {
          const persisted=JSON.parse(saved.data);
          return {result:persisted,rank:await rankings(persisted.settings,identity.pupil)};
        }
      }
      return {result,rank:await rankings(result.settings,identity.pupil)};
    }
    if(route==="progress" && identity.pupil) {
      const {id,status}=body;
      if(!["begun","solved"].includes(status) || typeof id!=="string" ||
         !(/^(k0[1-9]|k[1-5]\d|k6[0-4])$/.test(id) || await query("SELECT 1 FROM custom WHERE id=?",id).first())) bad("Unbekannte Zusatzaufgabe.");
      await query(`INSERT INTO progress VALUES (?,?,?,?)
        ON CONFLICT(pupil,task) DO UPDATE SET status=excluded.status,updated=excluded.updated
        WHERE progress.status!='solved'`,identity.pupil,id,status,Date.now()).run();
      return {};
    }
    if(identity.role!=="teacher") throw new RequestError(403,"Diese Ansicht ist für die Lehrperson bestimmt.");
    if(route==="new-pupil") {
      const name=clean(body.name,50);
      const pin=String(body.pin||"");
      if(!name||!/^\d{4}$/.test(pin)) bad("Gib einen Vornamen und einen vierstelligen Zahlencode ein.");
      if(await query("SELECT 1 FROM pupils WHERE normalized=?",normalizedName(name)).first()) bad("Der Vorname ist bereits vergeben. Ergänze bei Bedarf einen Buchstaben.");
      await query("INSERT INTO pupils VALUES (?,?,?,?)",token(),name,normalizedName(name),encrypt(pin)).run();
      return {};
    }
    if(route==="remove-pupil") {
      await query("DELETE FROM pupils WHERE id=?",String(body.id||"")).run();
      return {};
    }
    if(route==="clear-assignments") {
      if(body.confirm!==true||typeof body.stopSchedules!=="boolean") bad("Bestätige das Löschen aller Aufträge.");
      await clearAssignments(db,body.stopSchedules);
      return {};
    }
    if(route==="stop-schedule") {
      await prepareLearning(db);
      await stopSchedule(db,body.id);
      return {};
    }
    if(route==="assign") {
      await prepareLearning(db);
      const settings=body.settings?.kind==="vocab"?vocabularySettings(body.settings,bad):
        body.settings?.subject==="italiano"?challengeSettings(body.settings,bad):validateSettings(body.settings);
      if(body.challenge===true && !settings.subject) settings.seed=randomBytes(4).readUInt32LE();
      if(settings.level==="hard" && [30,60].includes(settings.duration)) {
        bad("Für knifflige Übungen sind 120 Sekunden, 3 Minuten oder der Modus ohne Zeitdruck verfügbar.");
      }
      const ids=Array.isArray(body.ids)?[...new Set(body.ids)].slice(0,100):[];
      if(!ids.length || ids.some(id=>typeof id!=="string")) bad("Wähle mindestens ein Kind aus.");
      const candidates=JSON.stringify(ids);
      const {count}=await query("SELECT COUNT(*) AS count FROM pupils WHERE id IN (SELECT value FROM json_each(?))",candidates).first();
      if(count!==ids.length) bad("Wähle mindestens ein Kind aus.");
      await addAssignments(db,settings,body,ids,bad);
      return {};
    }
    if(route==="new-task") {
      const prompt=clean(body.prompt,700), way=clean(body.way,700);
      const answers=clean(body.answer,160).split("|").map(s=>s.trim()).filter(Boolean);
      if(!prompt||!way||!answers.length) bad("Gib Aufgabe, Antwort und Lösungsweg ein.");
      const id=token();
      const task={id,prompt,answers,way,options:[],type:clean(body.type,40)||"Klassenaufgabe",
        title:clean(body.title,80)||"Neue Herausforderung",hint:clean(body.hint,400)||"Lies die Aufgabe nochmals und suche einen einfachen ersten Schritt."};
      await query("INSERT INTO custom VALUES (?,?)",id,JSON.stringify(task)).run();
      return {};
    }
    throw new RequestError(404,"Diese Seite gibt es nicht.");
  }

  return api;
}

async function registeredKey(db,initialize) {
  const statement=db.prepare("SELECT value FROM config WHERE key='keyCheck'");
  try {
    return await statement.first();
  } catch(error) {
    if(!initialize || !String(error).includes("no such table: config")) throw error;
    await db.batch(schema.map(sql=>db.prepare(sql)));
    return statement.first();
  }
}
export default {
  async fetch(request,env) {
    const url=new URL(request.url);
    if(url.pathname.startsWith("/narration/")) return audioResponse(request,url.pathname);
    if(!url.pathname.startsWith("/api/")) {
      if(!["/","/index.html"].includes(url.pathname)) return new Response("Nicht gefunden",{status:404,headers});
      if(!["GET","HEAD"].includes(request.method)) return new Response(null,{status:405,headers});
      return new Response(request.method==="HEAD"?null:html,{headers:{...headers,"Content-Type":"text/html; charset=utf-8"}});
    }
    try {
      const origin=request.headers.get("Origin");
      if(origin && origin!==url.origin) return Response.json({error:"Diese Webseite ist für das Training nicht freigegeben."},{status:403,headers});
      if(!["GET","POST"].includes(request.method)) return Response.json({error:"Diese Aktion ist nicht verfügbar."},{status:405,headers});
      if(!env.DB || ![env.ARENA_PIN_KEY,env.ARENA_TEACHER_PASSWORD].every(value=>/^[a-f0-9]{64}$/i.test(value||""))) {
        return Response.json({error:"Die Datenbank oder die Zugangsschlüssel fehlen."},{status:503,headers});
      }
      const key=await registeredKey(env.DB,url.pathname==="/api/status" && request.method==="GET");
      if(key && !safeEqual(key.value,hash(Buffer.from(env.ARENA_PIN_KEY,"hex")))) {
        return Response.json({error:"Der PIN-Schlüssel passt nicht zur Datenbank."},{status:503,headers});
      }
      const result=await makeApi(env.DB,env)(request,url);
      return result instanceof Response?result:Response.json(result,{headers});
    } catch(error) {
      if(!error.status) console.error(error);
      return Response.json({error:error.status?error.message:"Der Server konnte die Anfrage nicht abschliessen."},{status:error.status||500,headers});
    }
  },
  async scheduled(_event,env) {
    const key=await registeredKey(env.DB,true);
    if(!key) return;
    const now=Date.now();
    await initializeItaliano(env.DB);
    await prepareLearning(env.DB);
    await generateDay(env.DB);
    await prepareWeekly(env.DB);
    await env.DB.batch([
      env.DB.prepare("DELETE FROM weekly_activity WHERE at<=?").bind(Math.floor((now-retention)/1000)),
      env.DB.prepare("DELETE FROM weekly_activity_totals WHERE minute<?").bind(Math.floor((now-retention)/60000)),
      env.DB.prepare("DELETE FROM vocabulary_attempts WHERE created<=?").bind(now-retention),
      env.DB.prepare("DELETE FROM italiano_runs WHERE created<=?").bind(now-retention),
      env.DB.prepare("DELETE FROM rounds WHERE created<=?").bind(now-retention),
      env.DB.prepare("DELETE FROM progress WHERE updated<=?").bind(now-retention),
      env.DB.prepare("DELETE FROM assignments WHERE created<=?").bind(now-retention),
      env.DB.prepare("DELETE FROM sessions WHERE expires<=?").bind(now),
      env.DB.prepare("DELETE FROM attempts WHERE until<=?").bind(now)
    ]);
  }
};
