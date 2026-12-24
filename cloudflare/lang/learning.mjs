import {animalWords} from "../../public/live/animals.mjs";
import {initializeItaliano} from "../italiano/api.mjs";
import { languageData } from "../../public/language-data.mjs";
import { checkLanguageAnswer } from "../../public/answer-variants.mjs";

const retention=14*86400000;
const formatDay=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Zurich",year:"numeric",month:"2-digit",day:"2-digit"});
const dateKey=now=>formatDay.format(now);
const wordsById=new Map(Object.entries(languageData).flatMap(([subject,lc])=>lc.words.map(word=>[word.id,{...word,subject}])));
for(const subject of ['english','italiano'])for(const item of animalWords(subject,null,0))wordsById.set(item.id,item);
const randomToken=()=>crypto.randomUUID();
const tables=[
  `CREATE TABLE IF NOT EXISTS vocabulary_attempts (
    id TEXT PRIMARY KEY, pupil TEXT NOT NULL REFERENCES pupils(id) ON DELETE CASCADE,
    word TEXT NOT NULL, correct INTEGER NOT NULL, created INTEGER NOT NULL,
    assignment TEXT REFERENCES assignments(id) ON DELETE CASCADE,
    UNIQUE(pupil,assignment,word))`,
  `CREATE INDEX IF NOT EXISTS vocabulary_time ON vocabulary_attempts(created)`,
  `CREATE INDEX IF NOT EXISTS vocabulary_pupil ON vocabulary_attempts(pupil,created)`,
  `CREATE TABLE IF NOT EXISTS challenge_schedules (
    id TEXT PRIMARY KEY, settings TEXT NOT NULL, members TEXT, repeat TEXT NOT NULL,
    start TEXT NOT NULL, through TEXT, active INTEGER NOT NULL DEFAULT 1)`
];
const prepared=new WeakMap();
export async function prepareLearning(db) {
  if(!prepared.has(db)) prepared.set(db,db.batch(tables.map(sql=>db.prepare(sql))).catch(error=>{
    prepared.delete(db);
    throw error;
  }));
  await prepared.get(db);
}
const sql=(db,statement,...params)=>params.length?db.prepare(statement).bind(...params):db.prepare(statement);

export function vocabularySettings(input,bad) {
  const words=languageData[input.subject]?.words;
  const portions=Array.isArray(input.portions)?[...new Set(input.portions)]:[input.portion];
  const selected=Array.isArray(input.words)?[...new Set(input.words)]:[];
  if(!words||!portions.length||!portions.every(p=>Number.isInteger(p)&&words.some(w=>w.portion===p))||
     !selected.length||!selected.every(id=>words.some(w=>w.id===id&&portions.includes(w.portion)))) {
    bad("Wähle mindestens ein Wort aus den gewählten Portionen.");
  }
  for(let i=selected.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [selected[i],selected[j]]=[selected[j],selected[i]];
  }
  return {subject:input.subject,kind:"vocab",portions,words:selected};
}
export async function wordResults(db,pupil=null) {
  const cutoff=Date.now()-retention;
  const where=pupil?"created>? AND pupil=?":"created>?";
  const params=pupil?[cutoff,pupil]:[cutoff];
  const sums=await sql(db,`SELECT pupil,word,COUNT(*) total,SUM(correct) correct FROM vocabulary_attempts
    WHERE ${where} GROUP BY pupil,word`,...params).all();
  const recent=new Map();
  if(pupil) {
    const history=await sql(db,`SELECT word,correct,created FROM (
      SELECT word,correct,created,ROW_NUMBER() OVER (PARTITION BY word ORDER BY created DESC,id DESC) pos
      FROM vocabulary_attempts WHERE ${where}
    ) WHERE pos<=6 ORDER BY created`,...params).all();
    for(const row of history.results) {
      if(!recent.has(row.word)) recent.set(row.word,[]);
      recent.get(row.word).push({at:row.created,correct:row.correct===1});
    }
  }
  return sums.results.filter(row=>wordsById.has(row.word)).map(row=>({
    ...row,subject:wordsById.get(row.word).subject,recent:recent.get(row.word)
  }));
}
export async function enrichAssignments(db,rows,pupil) {
  const answers=new Map();
  const {results}=pupil
    ? await sql(db,"SELECT assignment,word,correct FROM vocabulary_attempts WHERE created>? AND pupil=? AND assignment IS NOT NULL",Date.now()-retention,pupil).all()
    : await sql(db,"SELECT assignment,word,correct FROM vocabulary_attempts WHERE created>? AND assignment IS NOT NULL",Date.now()-retention).all();
  for(const row of results) {
    if(!answers.has(row.assignment)) answers.set(row.assignment,{});
    answers.get(row.assignment)[row.word]=row.correct===1;
  }
  const withSettings=rows.map(row=>({...row,settings:JSON.parse(row.settings)}));
  const grammarResults=new Map();
  if(withSettings.some(row=>row.settings.subject==="italiano"&&!row.settings.words)) {
    await initializeItaliano(db);
    const {results}=await sql(db,`SELECT r.assignment, COUNT(a.position) AS attempted,
      COALESCE(SUM(a.correct),0) AS correct, json_array_length(r.questions) AS total
      FROM italiano_runs r LEFT JOIN italiano_answers a ON a.run=r.id
      WHERE r.assignment IS NOT NULL AND r.created>? AND (? IS NULL OR r.pupil=?)
      GROUP BY r.id`,Date.now()-retention,pupil??null,pupil??null).all();
    for(const {assignment,...result} of results) grammarResults.set(assignment,result);
  }
  return withSettings.map(row=>{
    const settings=row.settings;
    const {assignmentGroup,assignmentDue,...training}=settings;
    const wordAnswers=answers.get(row.id)||{};
    return {...row,settings:training,group:assignmentGroup,due:assignmentDue,
      attempted:Object.keys(wordAnswers),wordAnswers,result:grammarResults.get(row.id)};
  });
}
export async function saveWord(db,pupil,body,bad) {
  const word=wordsById.get(body.word);
  if(!word||word.subject!==body.subject||typeof body.correct!=="boolean") bad("Dieses Wort gehört nicht zur Übung.");
  let assignment=null;
  let correct=body.correct;
  let settings;
  const now=Date.now();
  if(body.assignment) {
    assignment=await sql(db,"SELECT id,settings,finished FROM assignments WHERE id=? AND pupil=? AND created>?",body.assignment,pupil,now-retention).first();
    if(!assignment||assignment.finished) bad("Diese Challenge ist nicht mehr offen.");
    settings=JSON.parse(assignment.settings);
    if(settings.kind!=="vocab"||settings.subject!==body.subject||!settings.words.includes(word.id)||
       typeof body.answer!=="string"||body.answer.length>250) bad("Die Antwort gehört nicht zu dieser Challenge.");
    correct=checkLanguageAnswer(word,body.answer,{subject:word.subject,direction:"foreign",mode:"type"}).correct;
  }
  const statements=[sql(db,"INSERT OR IGNORE INTO vocabulary_attempts VALUES (?,?,?,?,?,?)",
    randomToken(),pupil,word.id,Number(correct),now,assignment?.id??null)];
  if(assignment) statements.push(sql(db,`UPDATE assignments SET finished=? WHERE id=? AND pupil=? AND finished IS NULL
    AND (SELECT COUNT(*) FROM vocabulary_attempts WHERE pupil=? AND assignment=?)>=?`,
    now,assignment.id,pupil,pupil,assignment.id,settings.words.length));
  await db.batch(statements);
  return {correct};
}
async function insertAssignments(db,group,settings,ids,created,due=null,schedule=null) {
  const stored={...settings,assignmentGroup:group};
  if(due) stored.assignmentDue=due;
  await sql(db,`INSERT OR IGNORE INTO assignments (id,pupil,created,settings)
    SELECT ? || ':' || pupils.id,pupils.id,?,? FROM pupils
    WHERE (? IS NULL OR pupils.id IN (SELECT value FROM json_each(?)))
      AND (? IS NULL OR EXISTS (SELECT 1 FROM challenge_schedules
        WHERE id=? AND active=1 AND start<=? AND (through IS NULL OR through>=?)))`,
    group,created,JSON.stringify(stored),ids,ids,schedule,schedule,due,due).run();
}
export async function addAssignments(db,settings,body,ids,bad) {
  const now=Date.now();
  const today=dateKey(now);
  const repeat=body.repeat;
  const key=randomToken();
  if(repeat!=="daily"&&repeat!=="weekdays") return insertAssignments(db,key,settings,JSON.stringify(ids),now);
  const through=body.through||null;
  if(through&&(!/^\d{4}-\d{2}-\d{2}$/.test(through)||through<today||!Number.isFinite(Date.parse(through)))) {
    bad("Das Enddatum muss heute oder später liegen.");
  }
  await sql(db,`INSERT INTO challenge_schedules (id,settings,members,repeat,start,through)
    VALUES (?,?,?,?,?,?)`,key,JSON.stringify(settings),body.all?null:JSON.stringify(ids),repeat,today,through).run();
  await generateDay(db,today,now);
}
export async function generateDay(db,day=dateKey(Date.now()),now=Date.now()) {
  const weekday=new Date(day+"T00:00:00Z").getUTCDay();
  const {results}=await sql(db,`SELECT * FROM challenge_schedules
    WHERE active=1 AND start<=? AND (through IS NULL OR through>=?) AND (repeat='daily' OR ?=1)`,
    day,day,Number(weekday>0&&weekday<6)).all();
  for(const row of results) {
    const group=row.id+":"+day;
    const settings=JSON.parse(row.settings);
    if(!settings.subject) settings.seed=[...group].reduce((value,char)=>(Math.imul(31,value)+char.charCodeAt(0))>>>0,0);
    await insertAssignments(db,group,settings,row.members,now,day,row.id);
  }
}
export async function listSchedules(db) {
  const {results}=await sql(db,"SELECT * FROM challenge_schedules WHERE active=1 ORDER BY start DESC").all();
  return results.map(row=>({id:row.id,settings:JSON.parse(row.settings),ids:row.members&&JSON.parse(row.members),
    repeat:row.repeat,through:row.through,active:true}));
}
export async function stopSchedule(db,id) {
  await sql(db,"UPDATE challenge_schedules SET active=0 WHERE id=?",String(id||"")).run();
}

export async function clearAssignments(db,stopSchedules,now=Date.now()) {
  await prepareLearning(db);
  await initializeItaliano(db);
  const today=dateKey(now);
  const tomorrow=new Date(Date.parse(today)+86400000).toISOString().slice(0,10);
  const scheduleUpdate=stopSchedules
    ? sql(db,"UPDATE challenge_schedules SET active=0 WHERE active=1")
    : sql(db,"UPDATE challenge_schedules SET start=? WHERE active=1 AND start<=?",tomorrow,today);
  await db.batch([
    scheduleUpdate,
    sql(db,"UPDATE vocabulary_attempts SET assignment=NULL WHERE assignment IS NOT NULL"),
    sql(db,"UPDATE italiano_runs SET assignment=NULL WHERE assignment IS NOT NULL"),
    sql(db,"DELETE FROM assignments")
  ]);
}
