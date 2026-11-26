import http from "node:http";
import { randomBytes, scrypt, timingSafeEqual, createHash, createCipheriv, createDecipheriv } from "node:crypto";
import { createReadStream, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { DatabaseSync } from "node:sqlite";

const scryptAsync = promisify(scrypt);
const root = dirname(fileURLToPath(import.meta.url));
const host = process.env.HOST || "127.0.0.1";
const port = Number(process.env.PORT || 8787);
const configuredOrigin = process.env.FRONTEND_ORIGIN ? new URL(process.env.FRONTEND_ORIGIN).origin : null;
const dbPath = resolve(process.env.ARENA_DB || resolve(root,"private","arena.sqlite"));
mkdirSync(dirname(dbPath),{recursive:true,mode:0o700});
process.umask(0o077);
const db = new DatabaseSync(dbPath);
db.exec(`
  PRAGMA journal_mode=WAL;
  PRAGMA foreign_keys=ON;
  PRAGMA secure_delete=ON;
  CREATE TABLE IF NOT EXISTS config (key TEXT PRIMARY KEY, value TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS pupils (id TEXT PRIMARY KEY, name TEXT NOT NULL, normalized TEXT UNIQUE NOT NULL, pin TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, role TEXT NOT NULL, pupil TEXT REFERENCES pupils(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS rounds (
    pupil TEXT REFERENCES pupils(id) ON DELETE CASCADE, id TEXT, created INTEGER NOT NULL, data TEXT NOT NULL,
    PRIMARY KEY(pupil,id)
  );
  CREATE INDEX IF NOT EXISTS rounds_time ON rounds(created);
  CREATE TABLE IF NOT EXISTS progress (
    pupil TEXT REFERENCES pupils(id) ON DELETE CASCADE, task TEXT, status TEXT NOT NULL, updated INTEGER NOT NULL,
    PRIMARY KEY(pupil,task)
  );
  CREATE TABLE IF NOT EXISTS assignments (
    id TEXT PRIMARY KEY, pupil TEXT REFERENCES pupils(id) ON DELETE CASCADE, created INTEGER NOT NULL,
    settings TEXT NOT NULL, finished INTEGER
  );
  CREATE TABLE IF NOT EXISTS custom (id TEXT PRIMARY KEY, data TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS attempts (scope TEXT PRIMARY KEY, until INTEGER NOT NULL, count INTEGER NOT NULL);
`);
const getConfig = key => db.prepare("SELECT value FROM config WHERE key=?").get(key)?.value;
const setConfig = (key,value) => db.prepare("INSERT OR REPLACE INTO config VALUES (?,?)").run(key,value);
const token = (size=24) => randomBytes(size).toString("base64url");
const hash = value => createHash("sha256").update(value).digest("hex");
const safeEqual = (x,y) => timingSafeEqual(Buffer.from(hash(x),"hex"),Buffer.from(hash(y),"hex"));
const day = 86_400_000;
const retention = 14*day;
const setupKey = process.env.ARENA_SETUP_KEY;
if (!getConfig("teacher") && (!setupKey || setupKey.length<20)) {
  console.error("Setze ARENA_SETUP_KEY auf einen privaten Zufallswert mit mindestens 20 Zeichen.");
  process.exit(1);
}
const encryptionKey = process.env.ARENA_PIN_KEY ? Buffer.from(process.env.ARENA_PIN_KEY,"hex") : null;
if (encryptionKey?.length !== 32 || !/^[a-f0-9]{64}$/i.test(process.env.ARENA_PIN_KEY || "")) {
  console.error("Setze ARENA_PIN_KEY auf einen stabilen privaten Schlüssel aus 64 Hex-Zeichen.");
  process.exit(1);
}
if (!getConfig("classKey")) setConfig("classKey",token());
const keyCheck = hash(encryptionKey);
if (getConfig("keyCheck") && !safeEqual(getConfig("keyCheck"),keyCheck)) {
  console.error("Der PIN-Schlüssel stimmt nicht mit der Datenbank überein.");
  process.exit(1);
}
if (!getConfig("keyCheck")) setConfig("keyCheck",keyCheck);

function prune() {
  const now = Date.now();
  db.prepare("DELETE FROM rounds WHERE created<=?").run(now-retention);
  db.prepare("DELETE FROM progress WHERE updated<=?").run(now-retention);
  db.prepare("DELETE FROM assignments WHERE created<=?").run(now-retention);
  db.prepare("DELETE FROM sessions WHERE expires<=?").run(now);
  db.prepare("DELETE FROM attempts WHERE until<=?").run(now);
}
prune();
setInterval(()=>{
  prune();
  db.exec("PRAGMA wal_checkpoint(TRUNCATE)");
},60_000).unref();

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
function checkAttempts(scope,limit) {
  const now=Date.now();
  const state=db.prepare("SELECT until,count FROM attempts WHERE scope=?").get(scope);
  if(state?.until>now && state.count>=limit) throw new RequestError(429,"Zu viele Anmeldeversuche. Versuche es in 15 Minuten erneut.");
  db.prepare("INSERT OR REPLACE INTO attempts VALUES (?,?,?)").run(scope,state?.until>now?state.until:now+900_000,state?.until>now?state.count+1:1);
}
function newSession(role,pupil=null) {
  const value=token(32);
  db.prepare("INSERT INTO sessions VALUES (?,?,?,?)").run(hash(value),role,pupil,Date.now()+(role==="teacher"?8:12)*3_600_000);
  return value;
}
function session(req,role) {
  const key=req.headers.authorization?.match(/^Bearer ([\w-]{43})$/)?.[1];
  const id=key?hash(key):null;
  const value=id && db.prepare("SELECT * FROM sessions WHERE token=? AND expires>?").get(id,Date.now());
  if(!value) throw new RequestError(401,"Bitte melde dich erneut an.");
  if(role && value.role!==role) throw new RequestError(403,"Diese Ansicht ist für die Lehrperson bestimmt.");
  return value;
}
async function jsonBody(req) {
  let length=0;
  const chunks=[];
  for await (const chunk of req) {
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
      || ![0,30,60,120,180].includes(s.duration) || (s.duration===180 && s.level!=="hard")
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
const listRounds = (pupil=null) => {
  const rows=pupil?db.prepare("SELECT * FROM rounds WHERE pupil=? ORDER BY created DESC").all(pupil)
    :db.prepare("SELECT * FROM rounds ORDER BY created DESC").all();
  return rows.map(row=>({...JSON.parse(row.data),pupil:row.pupil,id:row.id,created:row.created}));
};
const assignments = (pupil=null) => {
  const rows=pupil?db.prepare("SELECT * FROM assignments WHERE pupil=? ORDER BY created DESC").all(pupil)
    :db.prepare("SELECT * FROM assignments ORDER BY created DESC").all();
  return rows.map(row=>({...row,settings:JSON.parse(row.settings)}));
};
const progress = pupil => pupil?
  db.prepare("SELECT * FROM progress WHERE pupil=? ORDER BY updated DESC").all(pupil):
  db.prepare("SELECT * FROM progress ORDER BY updated DESC").all();
const customs = () => db.prepare("SELECT data FROM custom").all().map(row=>JSON.parse(row.data));
const profiles = () => db.prepare("SELECT id,name,pin FROM pupils ORDER BY name COLLATE NOCASE").all()
  .map(row=>({...row,pin:decrypt(row.pin)}));
function rankings(settings,pupil) {
  const key=modeKey(settings);
  const names=new Map(db.prepare("SELECT id,name FROM pupils").all().map(p=>[p.id,p.name]));
  const scores=new Map();
  const fastest=new Map();
  for(const round of listRounds()) {
    if(round.key!==key || !round.total) continue;
    const entry={id:round.pupil, name:names.get(round.pupil),points:round.points,first:round.first,elapsed:round.elapsed,created:round.created};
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
const configResponse = () => ({setup:!getConfig("teacher")});
const normalizedName = input => String(input||"").trim().normalize("NFC").toLocaleLowerCase("de-CH");
const clean = (input, max) => String(input||"").trim().slice(0,max);

async function api(req,url) {
  const route=url.pathname.slice(5);
  if (req.method==="GET" && route==="status") return configResponse();
  const body=req.method==="POST"?await jsonBody(req):{};
  if(req.method==="POST" && route==="setup") {
    checkAttempts("setup:"+hash(req.socket.remoteAddress||""),15);
    if (getConfig("teacher")) throw new RequestError(409,"Das Lehrpersonenkonto ist eingerichtet.");
    if (!setupKey || !safeEqual(String(body.setup||""),setupKey)) throw new RequestError(401,"Der Einrichtungsschlüssel stimmt nicht.");
    const password=String(body.password||"");
    if(password.length<12||password.length>180) bad("Das Passwort braucht 12 bis 180 Zeichen.");
    const salt=token();
    const secret=(await scryptAsync(password,salt,64)).toString("hex");
    if(getConfig("teacher")) throw new RequestError(409,"Das Lehrpersonenkonto ist eingerichtet.");
    setConfig("teacher",salt+"."+secret);
    return {token:newSession("teacher"),role:"teacher",name:"Herr Mark"};
  }
  if(req.method==="POST" && route==="teacher-login") {
    const scope="teacher:"+hash(req.socket.remoteAddress||"");
    checkAttempts(scope,12);
    const [salt,secret]=String(getConfig("teacher")||"").split(".");
    if(!salt || typeof body.password!=="string" || body.password.length>180 ||
       !safeEqual((await scryptAsync(body.password,salt,64)).toString("hex"),secret)) throw new RequestError(401,"Das Passwort stimmt nicht.");
    db.prepare("DELETE FROM attempts WHERE scope=?").run(scope);
    return {token:newSession("teacher"),role:"teacher",name:"Herr Mark"};
  }
  if(req.method==="POST" && route==="pupil-login") {
    if(!safeEqual(String(body.classKey||""),getConfig("classKey"))) throw new RequestError(401,"Öffne bitte den Klassenlink auf deiner Loginkarte.");
    const name=normalizedName(body.name);
    const scope="pupil:"+hash(name);
    checkAttempts(scope,12);
    checkAttempts("class:"+hash(req.socket.remoteAddress||""),180);
    const pupil=db.prepare("SELECT * FROM pupils WHERE normalized=?").get(name);
    if(!pupil || !/^\d{4}$/.test(String(body.pin||"")) || !safeEqual(decrypt(pupil.pin),String(body.pin))) {
      throw new RequestError(401,"Vorname oder Zahlencode stimmt nicht.");
    }
    db.prepare("DELETE FROM attempts WHERE scope=?").run(scope);
    return {token:newSession("pupil",pupil.id),role:"pupil",name:pupil.name,id:pupil.id};
  }
  const identity=session(req);
  if(req.method==="POST" && route==="logout") {
    db.prepare("DELETE FROM sessions WHERE token=?").run(identity.token);
    return {};
  }
  if(req.method==="GET" && route==="teacher") {
    session(req,"teacher");
    return {profiles:profiles(),rounds:listRounds(),progress:progress(),assignments:assignments(),custom:customs(),classKey:getConfig("classKey")};
  }
  if(req.method==="GET" && route==="pupil" && identity.pupil) return {rounds:listRounds(identity.pupil),progress:progress(identity.pupil),assignments:assignments(identity.pupil),custom:customs()};
  if(req.method!=="POST") throw new RequestError(404,"Diese Seite gibt es nicht.");
  if(route==="rank" && identity.pupil) return rankings(validateSettings(body.settings),identity.pupil);
  if(route==="round" && identity.pupil) {
    if(!/^[\w-]{10,70}$/.test(String(body.id))) bad("Ungültige Runde.");
    const stored=db.prepare("SELECT data FROM rounds WHERE pupil=? AND id=?").get(identity.pupil,body.id);
    const result=stored?JSON.parse(stored.data):scoreRound(body);
    if(!stored && result.total) {
      const now=Date.now();
      db.exec("BEGIN");
      try {
        db.prepare("INSERT INTO rounds VALUES (?,?,?,?)").run(identity.pupil,body.id,now,JSON.stringify(result));
        if(body.assignment) {
          const task=db.prepare("SELECT * FROM assignments WHERE id=? AND pupil=? AND finished IS NULL").get(body.assignment,identity.pupil);
          if(task && modeKey(JSON.parse(task.settings))===result.key) db.prepare("UPDATE assignments SET finished=? WHERE id=?").run(now,task.id);
        }
        db.exec("COMMIT");
      } catch(error) {db.exec("ROLLBACK");throw error;}
    }
    return {result,rank:rankings(result.settings,identity.pupil)};
  }
  if(route==="progress" && identity.pupil) {
    const {id,status}=body;
    if(!["begun","solved"].includes(status) || typeof id!=="string" ||
       !(/^(k0[1-9]|k[1-5]\d|k6[0-4])$/.test(id) || db.prepare("SELECT 1 FROM custom WHERE id=?").get(id))) bad("Unbekannte Zusatzaufgabe.");
    db.prepare(`INSERT INTO progress VALUES (?,?,?,?)
      ON CONFLICT(pupil,task) DO UPDATE SET status=excluded.status,updated=excluded.updated
      WHERE progress.status!='solved'`).run(identity.pupil,id,status,Date.now());
    return {};
  }
  session(req,"teacher");
  if(route==="new-pupil") {
    const name=clean(body.name,50);
    const pin=String(body.pin||"");
    if(!name||!/^\d{4}$/.test(pin)) bad("Gib einen Vornamen und einen vierstelligen Zahlencode ein.");
    if(db.prepare("SELECT 1 FROM pupils WHERE normalized=?").get(normalizedName(name))) bad("Der Vorname ist bereits vergeben. Ergänze bei Bedarf einen Buchstaben.");
    db.prepare("INSERT INTO pupils VALUES (?,?,?,?)").run(token(),name,normalizedName(name),encrypt(pin));
    return {};
  }
  if(route==="remove-pupil") {
    db.prepare("DELETE FROM pupils WHERE id=?").run(String(body.id||""));
    return {};
  }
  if(route==="assign") {
    const settings=validateSettings(body.settings);
    if(settings.level==="hard" && [30,60].includes(settings.duration)) {
      bad("Für knifflige Übungen sind 120 Sekunden, 3 Minuten oder der Modus ohne Zeitdruck verfügbar.");
    }
    const ids=Array.isArray(body.ids)?[...new Set(body.ids)].slice(0,100):[];
    if(!ids.length || ids.some(id=>typeof id!=="string"||!db.prepare("SELECT 1 FROM pupils WHERE id=?").get(id))) bad("Wähle mindestens ein Kind aus.");
    const query=db.prepare("INSERT INTO assignments VALUES (?,?,?,?,NULL)");
    db.exec("BEGIN");
    try {
      for(const id of ids) query.run(token(),id,Date.now(),JSON.stringify(settings));
      db.exec("COMMIT");
    } catch(error) {db.exec("ROLLBACK");throw error;}
    return {};
  }
  if(route==="new-task") {
    const prompt=clean(body.prompt,700), way=clean(body.way,700);
    const answers=clean(body.answer,160).split("|").map(s=>s.trim()).filter(Boolean);
    if(!prompt||!way||!answers.length) bad("Gib Aufgabe, Antwort und Lösungsweg ein.");
    const id=token();
    const task={id,prompt,answers,way,options:[],type:clean(body.type,40)||"Klassenaufgabe",
      title:clean(body.title,80)||"Neue Herausforderung",hint:clean(body.hint,400)||"Lies die Aufgabe nochmals und suche einen einfachen ersten Schritt."};
    db.prepare("INSERT INTO custom VALUES (?,?)").run(id,JSON.stringify(task));
    return {};
  }
  throw new RequestError(404,"Diese Seite gibt es nicht.");
}

const server=http.createServer({requestTimeout:20_000,headersTimeout:10_000},async(req,res)=>{
  res.setHeader("X-Content-Type-Options","nosniff");
  res.setHeader("Referrer-Policy","no-referrer");
  res.setHeader("X-Frame-Options","DENY");
  try {
    const url=new URL(req.url,"http://arena.local");
    if((url.pathname==="/" || url.pathname==="/index.html") && ["GET","HEAD"].includes(req.method)) {
      res.setHeader("Content-Type","text/html; charset=utf-8");
      if (req.method==="HEAD") return res.end();
      const stream=createReadStream(resolve(root,"docs","index.html"));
      stream.on("error",()=>{res.statusCode=500;res.end();});
      return stream.pipe(res);
    }
    if(!url.pathname.startsWith("/api/")) throw new RequestError(404,"Diese Seite gibt es nicht.");
    res.setHeader("Cache-Control","no-store");
    res.setHeader("Content-Type","application/json; charset=utf-8");
    const expected = (process.env.PUBLIC_API_ORIGIN && new URL(process.env.PUBLIC_API_ORIGIN).origin) || null;
    const origin=req.headers.origin;
    if (origin) {
      const isLocal=(!expected && !configuredOrigin && origin==="http://"+req.headers.host);
      if(origin!==configuredOrigin && origin!==expected && !isLocal) throw new RequestError(403,"Diese Webseite ist für das Training nicht freigegeben.");
      res.setHeader("Access-Control-Allow-Origin",origin);
      res.setHeader("Vary","Origin");
    }
    if(req.method==="OPTIONS") {
      res.writeHead(204,{"Access-Control-Allow-Headers":"Content-Type, Authorization","Access-Control-Allow-Methods":"GET, POST, OPTIONS"});
      return res.end();
    }
    if(!["GET","POST"].includes(req.method)) throw new RequestError(405,"Diese Aktion ist nicht verfügbar.");
    prune();
    return res.end(JSON.stringify(await api(req,url)));
  } catch(error) {
    if(!error.status) console.error(error);
    res.setHeader("Content-Type","application/json; charset=utf-8");
    res.statusCode=error.status||500;
    return res.end(JSON.stringify({error:error.status?error.message:"Der Server konnte die Anfrage nicht abschliessen."}));
  }
});
server.listen(port,host,()=>console.log(`Kopfrechenarena hört auf http://${host}:${port}`));
