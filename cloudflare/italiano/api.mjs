import {startTestItaliano,answerTestItaliano} from "./test-mode.mjs";
import { normalizeAnswer } from "../../public/language-data.mjs";
import { areas, levels, verbGroups, theory, conjugation } from "./curriculum.mjs";
import { acceptsAnswer, publicQuestion, questionPool, questionsById, shuffled } from "./questions.mjs";

export async function initializeItaliano(db) {
  await db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS italiano_runs (
      id TEXT PRIMARY KEY, pupil TEXT NOT NULL REFERENCES pupils(id) ON DELETE CASCADE,
      unit INTEGER NOT NULL, area TEXT NOT NULL, created INTEGER NOT NULL, questions TEXT NOT NULL,
      assignment TEXT UNIQUE REFERENCES assignments(id) ON DELETE CASCADE)`),
    db.prepare(`CREATE TABLE IF NOT EXISTS italiano_answers (
      run TEXT NOT NULL REFERENCES italiano_runs(id) ON DELETE CASCADE,
      position INTEGER NOT NULL, answer TEXT NOT NULL, correct INTEGER NOT NULL,
      PRIMARY KEY(run, position))`),
    db.prepare(`CREATE TABLE IF NOT EXISTS italiano_settings (area TEXT PRIMARY KEY, enabled INTEGER NOT NULL)`)
  ]);
}
export async function italiano({route, body, identity, query, db, token, bad, retention}) {
  if (route==="italiano-test-answer") return answerTestItaliano(body,bad);
  await initializeItaliano(db);
  const cutoff = Date.now() - retention;
  const saved = await query("SELECT * FROM italiano_settings").all();
  const active = Object.fromEntries(areas.map(({id}) => [id, id !== "ripasso"]));
  for (const row of saved.results) active[row.area] = Boolean(row.enabled);
  if (route === "italiano-data") {
    const teacher = identity.role === "teacher";
    const rows = await query(`SELECT r.pupil, r.area, COUNT(a.position) AS total, SUM(a.correct) AS correct
      FROM italiano_runs r JOIN italiano_answers a ON a.run=r.id
      WHERE r.unit=3 AND r.created>? AND (? OR r.pupil=?) GROUP BY r.pupil,r.area`,
      cutoff, Number(teacher), identity.pupil ?? "").all();
    const mistakes = teacher ? await query(`SELECT r.pupil, r.questions, a.position
      FROM italiano_runs r JOIN italiano_answers a ON a.run=r.id
      WHERE r.unit=3 AND r.created>? AND a.correct=0`,cutoff).all() : {results:[]};
    const counts = new Map();
    for (const row of mistakes.results) {
      const topic=questionsById.get(JSON.parse(row.questions)[row.position])?.topic;
      if (!topic) continue;
      const key=JSON.stringify([row.pupil,topic]);
      counts.set(key,(counts.get(key)||0)+1);
    }
    const errors=[...counts].map(([key,count])=>{
      const [pupil,topic]=JSON.parse(key);
      return {pupil,topic,count};
    }).sort((a,b)=>b.count-a.count);
    return {areas, levels, verbGroups, theory, conjugation, active, scores:rows.results, errors};
  }
  if (route === "italiano-toggle" && identity.role === "teacher") {
    if (!Object.hasOwn(active,body.area) || typeof body.enabled !== "boolean") bad("Ungültiger Themenbereich.");
    await query("INSERT OR REPLACE INTO italiano_settings VALUES (?,?)",body.area,Number(body.enabled)).run();
    return {};
  }
  if (route==="italiano-test-start") return startTestItaliano(body,active,bad);
  if (!identity.pupil) bad("Diese Übung benötigt ein Kinderkonto.");
  if (route === "italiano-start") {
    const assignment = body.assignment ? await query(
      "SELECT * FROM assignments WHERE id=? AND pupil=? AND created>? AND finished IS NULL",
      body.assignment,identity.pupil,cutoff).first() : null;
    if (body.assignment && !assignment) bad("Diese Challenge ist nicht mehr offen.");
    const settings = assignment ? JSON.parse(assignment.settings) : body;
    if (assignment && settings.subject !== "italiano") bad("Ungültige Challenge.");
    const {area, level, group} = settings;
    if (!Object.hasOwn(active,area) || (!active[area] && !assignment) ||
        ![1,2,3].includes(level) || !verbGroups.some(([id]) => id === group)) bad("Wähle ein verfügbares Thema.");
    let pool = questionPool.filter(q => q.level === level &&
      (q.area === area || (area === "misto" && active[q.area])) &&
      (area !== "verbi" || group === "tutti" || q.group === group));
    if (area === "ripasso") {
      const errors = await query(`SELECT a.position, r.questions, a.correct FROM italiano_answers a
        JOIN italiano_runs r ON r.id=a.run WHERE r.pupil=? AND r.created>?
        ORDER BY r.created,a.position`,identity.pupil,cutoff).all();
      const latest = new Map(errors.results.map(row => [JSON.parse(row.questions)[row.position], row.correct]));
      pool = [...latest].filter(([,correct]) => !correct).map(([id]) => questionsById.get(id)).filter(Boolean);
    }
    const ids = assignment ? settings.questions : shuffled(pool).slice(0,10).map(q => q.id);
    if (!ids?.length) bad("Für diese Auswahl sind keine Aufgaben offen.");
    const id = token();
    await query("INSERT OR IGNORE INTO italiano_runs VALUES (?,?,?,?,?,?,?)",
      id,identity.pupil,3,area,Date.now(),JSON.stringify(ids),assignment?.id ?? null).run();
    const run = assignment ? await query("SELECT * FROM italiano_runs WHERE assignment=?",assignment.id).first() :
      {id, questions:JSON.stringify(ids)};
    const state = await query("SELECT COUNT(*) AS position, COALESCE(SUM(correct),0) AS score FROM italiano_answers WHERE run=?",run.id).first();
    return {id:run.id, ...state, total:ids.length, question:state.position < ids.length ? publicQuestion(questionsById.get(JSON.parse(run.questions)[state.position])) : null};
  }
  if (route === "italiano-answer") {
    const run = await query("SELECT * FROM italiano_runs WHERE id=? AND pupil=? AND created>?",body.id,identity.pupil,cutoff).first();
    const ids = run && JSON.parse(run.questions);
    const position = body.position;
    if (!ids || !Number.isInteger(position) || !ids[position] || typeof body.answer !== "string" || !body.answer.trim() || body.answer.length>350) bad("Ungültige Antwort.");
    const question = questionsById.get(ids[position]);
    const correct = Number(acceptsAnswer(question,body.answer));
    const statements = [query(`INSERT OR IGNORE INTO italiano_answers
      SELECT ?,?,?,? WHERE ?=(SELECT COUNT(*) FROM italiano_answers WHERE run=?)`,
      run.id,position,body.answer,correct,position,run.id)];
    if (run.assignment && position === ids.length-1) statements.push(query(`UPDATE assignments SET finished=?
      WHERE id=? AND finished IS NULL AND EXISTS(SELECT 1 FROM italiano_answers WHERE run=? AND position=?)`,
      Date.now(),run.assignment,run.id,position));
    await db.batch(statements);
    const stored = await query("SELECT correct FROM italiano_answers WHERE run=? AND position=?",run.id,position).first();
    if (!stored) bad("Bitte beantworte zuerst die vorhergehende Aufgabe.");
    const solution=question.answers[0];
    return {correct:Boolean(stored.correct), solution, variant:Boolean(stored.correct)&&normalizeAnswer(body.answer)!==normalizeAnswer(solution), explanation:question.explanation,
      next:ids[position+1] ? publicQuestion(questionsById.get(ids[position+1])) : null};
  }
  bad("Diese Aktion ist nicht verfügbar.");
}

export function challengeSettings(body, bad) {
  const {area, level, group} = body;
  if (!areas.some(item => item.id === area && item.id !== "ripasso") ||
      ![1,2,3].includes(level) || !verbGroups.some(([id]) => id === group)) bad("Wähle ein Thema für die Challenge.");
  const pool = questionPool.filter(q => q.level === level && (area === "misto" || q.area === area) &&
    (area !== "verbi" || group === "tutti" || q.group === group));
  if (!pool.length) bad("Für diese Auswahl fehlen Aufgaben.");
  return {subject:"italiano",unit:3,area,level,group,questions:shuffled(pool).slice(0,10).map(q => q.id)};
}
