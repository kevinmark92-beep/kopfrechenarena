import {localDate} from "./challenge-schedule.mjs";

export const weeklySubjects=[["math","Mathematik"],["english","Englisch"],["italiano","Italiano"]];

export function classTimeProgress(minutes, pupilTimes) {
  const subjects=Object.fromEntries(weeklySubjects.map(([key])=>[key,{done:0,total:0}]));
  let done=0, total=0;
  for(const seconds of pupilTimes) {
    for(const [key] of weeklySubjects) {
      const target=minutes[key]*60;
      const credit=Math.min(target,seconds[key]||0);
      subjects[key].done+=credit;
      subjects[key].total+=target;
      done+=credit;
      total+=target;
    }
  }
  return {done,total,subjects};
}

export function weeklyRemaining(state) {
  return weeklySubjects.map(([key,label])=>({
    key,label,seconds:Math.max(0,state.minutes[key]*60-(state.seconds?.[key]||0))
  })).filter(item=>item.seconds>0);
}

export function nextPupilPractice(assignments, week, now=Date.now()) {
  const today=localDate(now);
  const due=assignments.filter(item=>!item.finished).map(item=>({
    item,day:item.due||localDate(item.created)
  })).filter(({day})=>day<=today).sort((a,b)=>a.day.localeCompare(b.day)||a.item.created-b.item.created);
  if(due.length) return {assignment:due[0].item};
  const remaining=week?.enabled&&!week.closed&&now<week.end
    ? weeklyRemaining(week).sort((a,b)=>b.seconds-a.seconds)[0] : null;
  return {subject:remaining?.key||"math",remaining};
}
