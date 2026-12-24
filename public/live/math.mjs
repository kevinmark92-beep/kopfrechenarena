// Derselbe Aufgabengenerator für Einzeltraining und Klassenarena.
const fmt = number => String(number).replace(/\B(?=(\d{3})+(?!\d))/g,"’");
const range = (min,max) => Array.from({length:max-min+1},(_,i)=>min+i);
const rowsFor = key => key === "small" ? range(1,10) : range(11,20);
function questionText(q, reveal=false) {
  const operands = {a:q.a, b:q.b, result:q.result};
  if (!reveal) operands[q.blank] = null;
  const display = value => value === null ? "□" : fmt(value);
  return `${display(operands.a)} ${q.op} ${display(operands.b)} = ${display(operands.result)}`;
}
function questionId(q) {
  const symmetric = (q.op === "×" || q.op === "+") && q.blank === "result";
  return symmetric ? [q.op,Math.min(q.a,q.b),Math.max(q.a,q.b),q.blank].join("|") : [q.op,q.a,q.b,q.blank].join("|");
}
function makeQuestion(settings, random=Math.random) {
  const pick=list=>list[Math.floor(random()*list.length)];
  const randomInt=(low,high)=>Math.floor(random()*(high-low+1))+low;
  const area = settings.topic === "mix" ? pick(settings.mix) : settings.topic;
  const level = settings.level;
  let a,b,result,op,blank="result",row=null,tip,way;
  if (area === "small" || area === "large") {
    row = pick(settings.rows.length ? settings.rows : rowsFor(area));
    a = row;
    b = level === "easy" ? pick([1,2,5,10]) : randomInt(1, area === "large" && level === "hard" ? 20 : 10);
    op = "×";
    if (level === "hard" && random() < .45) blank = "b";
  } else if (area === "multiplication") {
    op = "×";
    if (level === "easy") [a,b] = [randomInt(2,9),10*randomInt(2,9)];
    if (level === "medium") [a,b] = [randomInt(11,69),randomInt(2,9)];
    if (level === "hard") {
      a = pick([11,15,19,20,21,25,49,50,75,99,125]);
      b = randomInt(12,48);
    }
  } else if (area === "division") {
    op = ":";
    if (level === "easy") b = randomInt(2,10);
    if (level === "medium") b = randomInt(2,9);
    if (level === "hard") b = pick([12,14,15,16,20,24,25,40,50]);
    result = randomInt(2, level === "easy" ? 10 : 50);
    if (level === "medium") result = pick([randomInt(11,29),randomInt(3,9)*10]);
    a = b * result;
  } else {
    op = area === "addition" ? "+" : "−";
    const place = level === "hard" ? 1000 : 1;
    const cap = level === "medium" ? 10000 : 1000;
    a = randomInt(Math.round(cap*.29),Math.round(cap*.64))*place;
    if (level === "hard") b = pick([randomInt(12,260)*place,(randomInt(1,3)*100+pick([1,2,8,9,98,99]))*place]);
    else b = randomInt(Math.round(cap*.06),Math.round(cap*.35));
    if (op === "+" && level === "hard") b = Math.min(b,1000000-a);
    if (op === "−" && a <= b) [a,b] = a === b ? [a+place,b] : [b,a];
  }
  const f = fmt;
  if (op === "×") {
    result = a*b;
    const base = a >= 10 && (a % 10 !== 0 || b < 10) ? a : b;
    const factor = base === a ? b : a;
    const ten = base >= 11 ? Math.round(base/10)*10 : base >= 6 ? 5 : base >= 3 ? 2 : 1;
    const rest = base-ten;
    if (blank === "b") {
      tip = `Welche Zahl ergibt mit ${f(a)} multipliziert ${f(result)}? Denke an die Umkehraufgabe.`;
      way = `${f(result)} : ${f(a)} = ${f(b)}. Probe: ${f(a)} × ${f(b)} = ${f(result)}.`;
    } else if (a === 1 || b === 1) {
      tip = "Beim Multiplizieren mit 1 bleibt der andere Faktor gleich.";
      way = `${f(a)} × ${f(b)} = ${f(result)}.`;
    } else if (rest === 0) {
      tip = ten >= 10 ? `Rechne zuerst ${f(ten/10)} × ${f(factor)} und nimm das Ergebnis mal 10.` : "Nutze die passende Einmaleinsreihe.";
      way = ten >= 10 ? `${f(ten/10)} × ${f(factor)} = ${f(ten/10*factor)}. Das mal 10 ergibt ${f(result)}.` : `${f(a)} × ${f(b)} = ${f(result)}.`;
    } else {
      tip = a === 25 && b%4 === 0 ? "Viermal 25 ergibt 100. Bilde Vierergruppen." : `Rechne zuerst ${f(ten)} × ${f(factor)} und ${rest<0?"ziehe den Unterschied ab":"rechne den Rest dazu"}.`;
      way = `${f(ten)} × ${f(factor)} = ${f(ten*factor)}. Dann ${rest<0?"−":"+"} ${f(Math.abs(rest)*factor)} = ${f(result)}.`;
    }
  } else if (op === ":") {
    tip = `Drehe die Rechnung um. Welche Zahl mal ${f(b)} ergibt ${f(a)}?`;
    way = `${f(b)} × ${f(result)} = ${f(a)}. Also ${f(a)} : ${f(b)} = ${f(result)}.`;
  } else {
    result = op === "+" ? a+b : a-b;
    const place = level === "hard" ? 100000 : level === "medium" ? 1000 : 100;
    let near = Math.round(b/place)*place || place/10;
    if (op === "−" && near > a) near = Math.max(place/10,Math.floor(b/place)*place);
    const midway = op === "+" ? a+near : a-near;
    const diff = result-midway;
    tip = `Rechne mit ${f(near)} statt ${f(b)} und gleiche danach den Unterschied aus.`;
    way = `${f(a)} ${op} ${f(near)} = ${f(midway)}.` + (diff ? ` Dann ${diff<0?"−":"+"} ${f(Math.abs(diff))} = ${f(result)}.` : "");
  }
  const q = {area,row,a,b,result,op,blank,tip,way};
  q.answer = q[blank]; q.text = questionText(q); q.id = questionId(q);
  return q;
}
function nextQuestion(settings, used) {
  let random=Math.random;
  if(Number.isInteger(settings.seed)) {
    let state=(settings.seed ^ Math.imul(used.length+1,0x9e3779b9))>>>0;
    random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
  }
  const recent = new Set(used.slice(-6).map(q=>q.id));
  let q;
  for(let attempt=0;attempt<60;attempt++) {
    q=makeQuestion(settings,random);
    if (!recent.has(q.id)) return q;
    if (attempt>30 && used.at(-1)?.id !== q.id) return q;
  }
  return q;
}
export {questionText,makeQuestion,nextQuestion};
