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

const zurichHour=new Intl.DateTimeFormat("de-CH",{timeZone:"Europe/Zurich",hour:"2-digit",hourCycle:"h23"});
export function pupilGreeting(now=Date.now()) {
  const hour=Number(zurichHour.formatToParts(now).find(part=>part.type==="hour").value);
  if(hour<11) return "Guten Morgen";
  if(hour<14) return "Hallo";
  if(hour<18) return "Guten Nachmittag";
  return "Guten Abend";
}

const motivations=[
  "Brain online. Jetzt wird gelevelt. 🧠",
  "Heute reicht ein kleiner Move. Morgen merkst du den Unterschied. ⚡",
  "Noch nicht gecheckt? Dein Gehirn lädt gerade das Update. 🔄",
  "Der erste Versuch ist Warm-up. Gib dir noch einen. 🔥",
  "Fehler entdeckt? Starker Move. Jetzt weisst du, was du üben kannst. 🎯",
  "Gönn deinem Gehirn eine Runde. Das nächste Level wartet. 🚀",
  "Kurz üben, kurz stolz sein. Verdient. ✨",
  "Endgegner gefunden? Erst mal eine Mini-Runde zum Aufwärmen. 🎮",
  "Du hast geübt, obwohl du keinen Bock hattest? Respekt. 🙌",
  "Ein Wörtli mehr als gestern? Das ist schon ein Level-up. 📈",
  "Wenn’s klemmt, geh einen Schritt zurück. Auch Profis machen das. 🧩",
  "Dein Gehirn kann mehr, als es dir am Montagmorgen erzählt. 😎",
  "Gib dir fünf Minuten. Danach entscheidest du, ob du weitermachst. ⏱️",
  "Heute mal das üben, was du sonst wegklickst? Mutiger Move. 💪",
  "GG geht auch an alle, die sich nochmals an die gleiche Aufgabe wagen. 🏅",
  "Einmal probiert ist besser als dreimal gedacht: «Später.» 👀",
  "Atmen, überlegen, nochmal probieren. Stabiler Plan. 🌱",
  "Du hast dir den Aha-Moment selbst erspielt. Nice. 💡",
  "Klingt noch komisch? Sag’s nochmal. Dein Ohr lernt mit. 🎧",
  "Spoiler: Die Übung, die heute nervt, kann dir morgen leichtfallen. 🏆"
];

export function pupilMotivation(previous) {
  const choices=motivations.filter(quote=>quote!==previous);
  return choices[Math.floor(Math.random()*choices.length)];
}
