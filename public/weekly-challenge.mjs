const subjects=[["math","Mathematik"],["english","Englisch"],["italiano","Italiano"]];
const days=["Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag","Sonntag"];
const dateLabel=new Intl.DateTimeFormat("de-CH",{timeZone:"Europe/Zurich",weekday:"long",day:"numeric",month:"long",hour:"2-digit",minute:"2-digit"});
const timeText=seconds=>`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,"0")}`;

export function weeklyPupilPanel(state,esc) {
  if(!state?.enabled) return "";
  const description=state.closed?"Frist abgelaufen":"Bis "+dateLabel.format(state.end);
  return `<section class="panel stack weekly-panel" aria-labelledby="weekly-title">
    <div class="row between"><h2 id="weekly-title">Wochenziel der 6R</h2><small>${esc(description)}</small></div>
    <div class="weekly-subjects">${subjects.map(([key,label])=>{
      const total=state.minutes[key]*60, elapsed=state.seconds[key]||0, remaining=Math.max(0,total-elapsed);
      return `<div class="weekly-subject"><strong>${label}</strong>
        <progress aria-label="Wochenziel ${label}" max="${total}" value="${Math.min(elapsed,total)}"></progress>
        <span><strong>${timeText(elapsed)} / ${timeText(total)}</strong> min</span>
        <small>${remaining?`Noch ${timeText(remaining)} min`:"Geschafft ✓"}</small></div>`;
    }).join("")}</div>
    <div class="row between weekly-class"><p><strong>${state.completed} / ${state.required} Kinder</strong> haben alle drei Ziele erreicht.</p>
      ${state.complete?`<strong class="language-reaction">🌟 Persönliches Ziel erreicht!</strong>`:""}</div>
    ${state.prize?`<p><strong>Klassenpreis</strong> · ${esc(state.prize)}</p>`:""}
    ${state.ready?`<p class="language-reaction">🎉 GG, 6R! Ihr habt das Klassenziel geknackt!</p>`:""}
    ${state.closed&&!state.ready?`<p>Am Montag startet die nächste Woche.</p>`:""}
  </section>`;
}

export function weeklyTeacherPanel(state,esc) {
  if(!state?.settings) return "";
  const {settings}=state;
  return `<section class="panel stack weekly-panel" aria-labelledby="teacher-weekly-title">
    <div class="row between"><h2 id="teacher-weekly-title">Wochenziel der Klasse</h2><small>${settings.enabled?
      (state.closed?"Frist abgelaufen":"Aktiv bis "+esc(dateLabel.format(state.end))):"Ausgeschaltet"}</small></div>
    <p><strong>${state.completed} / ${state.required} Kinder</strong> haben alle Fachziele erreicht.
      ${state.ready?" 🎉":""}</p>
    <details><summary>Einstellungen</summary>
      <form data-form="weekly-settings" class="stack">
        <label><input name="enabled" type="checkbox" ${settings.enabled?"checked":""}> Wochenziel anzeigen und Zeit erfassen</label>
        <div class="spread">${subjects.map(([key,label])=>`<label>${label} (Minuten)
          <input name="${key}" type="number" min="1" max="60" value="${settings.minutes[key]}" required></label>`).join("")}</div>
        <div class="spread"><label>Frist am<select name="endDay">${days.map((label,i)=>
          `<option value="${i+1}" ${settings.endDay===i+1?"selected":""}>${label}</option>`).join("")}</select></label>
          <label>Uhrzeit<input name="endTime" type="time" value="${esc(settings.endTime)}" required></label></div>
        <label>Kinder fürs Klassenziel <input name="required" type="number" min="1" max="100" placeholder="Ganze Klasse" value="${settings.required??""}"></label>
        <small>Leer lassen, wenn alle angemeldeten Kinder das Ziel erreichen sollen. Bei Absenzen kannst du die Zielzahl anpassen.</small>
        <label>Klassenpreis <input name="prize" maxlength="180" value="${esc(settings.prize)}" placeholder="z. B. 15 Minuten Klassenspiel"></label>
        <small>Die Einstellungen gelten ab sofort und wiederholen sich jede Woche. Die neue Woche beginnt am Montag.</small>
        <button class="primary" type="submit">Wochenziel speichern</button><p role="alert" class="error-box" hidden></p>
      </form>
    </details>
    ${state.children.length?`<details><summary>Fortschritt pro Kind</summary><div class="overflow"><table>
      <thead><tr><th>Kind</th>${subjects.map(([,label])=>`<th>${label}</th>`).join("")}<th>Ziel</th></tr></thead>
      <tbody>${state.children.map(child=>`<tr><th scope="row">${esc(child.name)}</th>${subjects.map(([key])=>
        `<td>${timeText(child.seconds[key]||0)} min</td>`).join("")}<td>${child.complete?"Erreicht":"Offen"}</td></tr>`).join("")}</tbody>
      </table></div></details>`:""}
  </section>`;
}

export function createActivityTracker({send,update,now=Date.now}) {
  const idleMs=30000;
  let current=null;
  let sample=now(), lastInput=0, lastFlush=sample;
  let pending=[],sending=false,generation=0;
  function trackUntil(at) {
    if(current&&at>=sample&&at-sample<=8000) {
      let from=Math.floor(sample/1000);
      const end=Math.floor(Math.min(at,lastInput+idleMs)/1000);
      while(from<end) {
        const tail=pending.at(-1);
        if(tail?.[0]===current&&tail[2]===from&&tail[2]-tail[1]<15) {
          tail[2]=Math.min(end,tail[1]+15);
          from=tail[2];
        } else {
          const until=Math.min(end,from+15);
          pending.push([current,from,until]);from=until;
        }
      }
    }
    sample=at;
  }
  function setSubject(subject) {
    if(subject===current) return;
    const at=now();
    trackUntil(at);
    current=subject;
    lastInput=subject?at:0;
    void flush();
  }
  function interact() {
    if(!current) return;
    const at=now();
    trackUntil(at);
    sample=at;
    lastInput=at;
  }
  async function flush() {
    if(sending) return;
    const expire=Math.floor(now()/1000)-105;
    pending=pending.filter(span=>span[2]>expire);
    if(!pending.length) return;
    sending=true;
    const batch=pending.splice(0,8);
    const epoch=generation;
    lastFlush=now();
    try {const data=await send(batch);if(epoch===generation) update(data);}
    catch {if(epoch===generation) pending=[...batch,...pending];}
    finally {sending=false;}
  }
  function tick() {
    const at=now();
    trackUntil(at);
    if(at-lastFlush>=10000) void flush();
  }
  function reset() {generation++;current=null;sample=now();lastInput=0;pending=[];}
  return {setSubject,interact,tick,flush,reset};
}
