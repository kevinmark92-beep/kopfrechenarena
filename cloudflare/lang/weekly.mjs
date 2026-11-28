import {classTimeProgress} from "../../public/pupil-overview.mjs";

const subjects=["math","english","italiano"];
const zone="Europe/Zurich";
const day=86400000;
const dateFormatter=new Intl.DateTimeFormat("en-CA",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"});
const offsetFormatter=new Intl.DateTimeFormat("en",{timeZone:zone,timeZoneName:"shortOffset"});
export const defaults={enabled:true,minutes:{math:5,english:5,italiano:5},endDay:5,endTime:"18:00",required:null,prize:""};
const ready=new WeakMap();
const statement=(db,sql,...values)=>values.length?db.prepare(sql).bind(...values):db.prepare(sql);

export async function prepareWeekly(db) {
  if(!ready.has(db)) ready.set(db,db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS weekly_activity (
      pupil TEXT NOT NULL REFERENCES pupils(id) ON DELETE CASCADE,
      at INTEGER NOT NULL, subject TEXT NOT NULL CHECK(subject IN ('math','english','italiano')),
      PRIMARY KEY(pupil,at))`),
    db.prepare("CREATE INDEX IF NOT EXISTS weekly_activity_time ON weekly_activity(at)"),
    db.prepare(`CREATE TABLE IF NOT EXISTS weekly_activity_totals (
      pupil TEXT NOT NULL REFERENCES pupils(id) ON DELETE CASCADE,
      minute INTEGER NOT NULL, subject TEXT NOT NULL, seconds INTEGER NOT NULL,
      PRIMARY KEY(pupil,minute,subject))`),
    db.prepare("CREATE INDEX IF NOT EXISTS weekly_totals_time ON weekly_activity_totals(minute)"),
    db.prepare(`CREATE TRIGGER IF NOT EXISTS weekly_count_activity AFTER INSERT ON weekly_activity BEGIN
      INSERT INTO weekly_activity_totals VALUES (NEW.pupil,NEW.at/60,NEW.subject,1)
      ON CONFLICT(pupil,minute,subject) DO UPDATE SET seconds=seconds+1;
    END`)
  ]).catch(error=>{ready.delete(db);throw error;}));
  await ready.get(db);
}

function offset(ms) {
  const label=offsetFormatter.formatToParts(ms).find(p=>p.type==="timeZoneName").value;
  const match=label.match(/GMT([+-])(\d+)(?::(\d+))?/);
  return match?(match[1]==="+"?1:-1)*(Number(match[2])*60+Number(match[3]||0))*60000:0;
}
function localToUtc(ms) {
  const first=ms-offset(ms);
  return ms-offset(first);
}
export function weekBounds(now,settings) {
  const date=Object.fromEntries(dateFormatter.formatToParts(now).map(p=>[p.type,p.value]));
  const civil=Date.UTC(Number(date.year),Number(date.month)-1,Number(date.day));
  const monday=civil-((new Date(civil).getUTCDay()+6)%7)*day;
  const [hours,min]=settings.endTime.split(":").map(Number);
  return {start:localToUtc(monday),nextStart:localToUtc(monday+7*day),end:localToUtc(monday+(settings.endDay-1)*day+(hours*60+min)*60000)};
}

async function settingsFor(db) {
  const row=await statement(db,"SELECT value FROM config WHERE key=?","weeklyChallenge").first();
  return row?JSON.parse(row.value):defaults;
}
function hasGoal(seconds,settings) {
  return subjects.every(subject=>(seconds[subject]||0)>=settings.minutes[subject]*60);
}
export async function weeklyProgress(db,identity,now=Date.now()) {
  await prepareWeekly(db);
  const settings=await settingsFor(db);
  const range=weekBounds(now,settings);
  const teacher=identity.role==="teacher";
  if(!teacher&&!settings.enabled) return {enabled:false};
  const [roster,activity]=await Promise.all([
    statement(db,teacher?"SELECT id,name FROM pupils ORDER BY normalized":"SELECT id FROM pupils").all(),
    statement(db,`SELECT pupil,subject,SUM(seconds) AS seconds FROM weekly_activity_totals
      WHERE minute>=? AND minute<? GROUP BY pupil,subject`,Math.ceil(range.start/60000),Math.ceil(Math.min(now,range.end)/60000)).all()
  ]);
  const counts=new Map(roster.results.map(child=>[child.id,{}]));
  for(const row of activity.results) {
    if(counts.has(row.pupil)) counts.get(row.pupil)[row.subject]=row.seconds;
  }
  const classSize=roster.results.length;
  const required=settings.required??classSize;
  const completed=[...counts.values()].filter(seconds=>hasGoal(seconds,settings)).length;
  const own=counts.get(identity.pupil)||{};
  return {enabled:settings.enabled,minutes:settings.minutes,prize:settings.prize,
    ...range,closed:now>=range.end,classSize,required,completed,
    classProgress:classTimeProgress(settings.minutes,counts.values()),ready:required>0&&completed>=required,
    ...(teacher?{settings,children:roster.results.map(child=>({name:child.name,seconds:counts.get(child.id),complete:hasGoal(counts.get(child.id),settings)}))}:
      {seconds:own,complete:hasGoal(own,settings)})};
}

export async function saveWeeklySettings(db,body,bad) {
  await prepareWeekly(db);
  const minutes=Object.fromEntries(subjects.map(subject=>[subject,body.minutes?.[subject]]));
  if(typeof body.enabled!=="boolean"||
     !subjects.every(subject=>Number.isInteger(minutes[subject])&&minutes[subject]>=1&&minutes[subject]<=60)||
     ![1,2,3,4,5,6,7].includes(body.endDay)||typeof body.endTime!=="string"||!/^([01]\d|2[0-3]):[0-5]\d$/.test(body.endTime)||
     (body.required!==null&&(!Number.isInteger(body.required)||body.required<1||body.required>100))||
     typeof body.prize!=="string"||body.prize.length>180) bad("Prüfe die Minuten, die Frist und die Klassenzielzahl.");
  const {enabled,endDay,endTime,required}=body;
  const value=JSON.stringify({enabled,minutes,endDay,endTime,required,prize:body.prize.trim()});
  await statement(db,"INSERT INTO config VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value","weeklyChallenge",value).run();
}

export async function recordWeeklyActivity(db,identity,body,bad,now=Date.now()) {
  await prepareWeekly(db);
  if(!Array.isArray(body.slices)||!body.slices.length||body.slices.length>12) bad("Ungültige Übungszeit.");
  const wall=Math.floor(now/1000);
  if(!(await settingsFor(db)).enabled) return;
  const slices=[];
  let count=0;
  for(const [subject,start,end] of body.slices.filter(Array.isArray)) {
    if(!subjects.includes(subject)||!Number.isSafeInteger(start)||!Number.isSafeInteger(end)||
       end<=start||end-start>20||end>wall+5) bad("Ungültige Übungszeit.");
    const from=Math.max(wall-120,start);
    const until=Math.min(wall,end);
    if(until<=from) continue;
    count+=until-from;
    slices.push([subject,from,until]);
  }
  if(count>120) bad("Ungültige Übungszeit.");
  if(!slices.length) return;
  await statement(db,`INSERT OR IGNORE INTO weekly_activity(pupil,at,subject)
    SELECT ?, CAST(json_extract(span.value,'$[1]') AS INTEGER)+offsets.n, json_extract(span.value,'$[0]')
    FROM json_each(?) span
    CROSS JOIN (WITH RECURSIVE nums(n) AS (VALUES(0) UNION ALL SELECT n+1 FROM nums WHERE n<19) SELECT n FROM nums) offsets
    WHERE CAST(json_extract(span.value,'$[1]') AS INTEGER)+offsets.n < CAST(json_extract(span.value,'$[2]') AS INTEGER)`,
    identity.pupil,JSON.stringify(slices)).run();
}
