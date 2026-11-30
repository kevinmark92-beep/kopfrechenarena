import {normalizeAnswer} from "../../public/language-data.mjs";
import {verbGroups} from "./curriculum.mjs";
import {acceptsAnswer,publicQuestion,questionPool,questionsById,shuffled} from "./questions.mjs";

export function startTestItaliano(settings,active,bad) {
  const {area,group,level,questions,position=0,score=0}=settings||{};
  if(!Object.hasOwn(active,area)||(!active[area]&&!questions)||![1,2,3].includes(level)||
    !verbGroups.some(([id])=>id===group)) bad("Wähle ein verfügbares Thema.");
  const ids=questions||shuffled(questionPool.filter(q=>q.level===level&&
    (q.area===area||(area==="misto"&&active[q.area]))&&
    (area!=="verbi"||group==="tutti"||q.group===group))).slice(0,10).map(q=>q.id);
  if(!Array.isArray(ids)||!ids.length||ids.length>10||!ids.every(id=>questionsById.has(id))) {
    bad("Für diese Auswahl sind keine Aufgaben offen.");
  }
  if(!Number.isInteger(position)||position<0||position>=ids.length||!Number.isInteger(score)||score<0||score>position) {
    bad("Bitte öffne den Auftrag erneut.");
  }
  return {id:ids,position,total:ids.length,score,question:publicQuestion(questionsById.get(ids[position]))};
}

export function answerTestItaliano({id,position,answer},bad) {
  const question=Array.isArray(id)&&id.length<=10&&Number.isInteger(position)&&questionsById.get(id[position]);
  if(!question||typeof answer!=="string"||!answer.trim()||answer.length>350) bad("Ungültige Antwort.");
  const correct=acceptsAnswer(question,answer),solution=question.answers[0];
  const next=questionsById.get(id[position+1]);
  return {correct,solution,variant:correct&&normalizeAnswer(answer)!==normalizeAnswer(solution),explanation:question.explanation,
    next:next?publicQuestion(next):null};
}
