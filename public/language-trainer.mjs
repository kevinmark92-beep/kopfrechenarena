import {animalWords} from "./live/animals.mjs";
let collection={}
export function trainingAlbum(next){collection=next||{}}
function trainingData(subject){
  const original=languageData[subject]
  if(!original)return original
  const extra=animalWords(subject,collection,original.portions.length+1)
  return extra.length?{...original,words:[...original.words,...extra],portions:[...original.portions,"Unsere entdeckten Tiere"]}:original
}
import { createWordGames } from "./word-games.mjs";
import { narration } from "./narration.mjs";
import { checkLanguageAnswer } from "./answer-variants.mjs";
import { languageData, englishGrammar, grammarExample } from "./language-data.mjs";

const modes=[
  ["cards","Karteikarten"],["choice","Auswahl"],["type","Übersetzen"],["listen","Hören und tippen"],
  ["sentence","Sätze schreiben"],["speak","Sätze sprechen"]
];
const shuffle=items=>{
  const next=[...items];
  for(let i=next.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [next[i],next[j]]=[next[j],next[i]];
  }
  return next;
};
const reactions={
  italiano:["🌟 Bravissimo!","🎉 Ottimo!","👏 Ben fatto!","✨ Fantastico!"],
  english:["🌟 Brilliant!","🎉 Well done!","👏 Nice work!","✨ Great job!"]
};
const fastModes=["type","listen"];
export function languagePraise(subject,index=0) {
  return reactions[subject][index%reactions[subject].length];
}

export function createLanguageTrainer({button,esc,render,focusAnswer,api,showMessage}) {
  let activity=null;
  let recorder=null;
  let recordingUrl="";
  let microphonePending=false;
  let player=null;
  const preferences={italiano:{portions:[1],direction:"foreign"},english:{portions:[1],direction:"foreign"}};
  const game=createWordGames({esc,button,render,api,showMessage,shuffle,speak,praise:languagePraise});
  function releaseAudio() {
    if(recorder?.state==="recording") recorder.stop();
    recorder?.stream.getTracks().forEach(t=>t.stop());
    recorder=null;
    if(recordingUrl) URL.revokeObjectURL(recordingUrl);
    recordingUrl="";
  }
  function clear() {
    activity=null;
    game.clear();
    releaseAudio();
    stopNarration();
  }
  const item=()=>activity.items[activity.index];
  function stopNarration() {
    if(!player) return;
    player.pause();
    player=null;
  }
  async function speak(text,locale) {
    stopNarration();
    const file=narration[locale]?.[text];
    if(!file) {
      showMessage("Für diesen Ausdruck ist keine Aufnahme verfügbar.");
      return;
    }
    const clip=new Audio(new URL(file,import.meta.url));
    player=clip;
    const cantPlay=()=>{
      if(player===clip) {
        player=null;
        showMessage("Die Aufnahme konnte nicht abgespielt werden. Tippe nochmals auf «Anhören».");
      }
    };
    clip.addEventListener("error",cantPlay,{once:true});
    try {await clip.play();} catch {cantPlay();}
  }
  function start(subject, fields) {
    const lc=trainingData(subject);
    const mode=fields.get("mode"),direction=fields.get("direction");
    const portions=fields.getAll("portions").map(Number);
    const grammar=Number(fields.get("grammar"));
    if(portions.some(n=>n>languageData[subject].portions.length)&&["listen","speak","sentence"].includes(mode))
      throw new Error("Für die Tierkarten kannst du Wörter schreiben, auswählen, Lernkarten oder Wortspiele verwenden.");
    if(["memory","falling"].includes(mode)) {
      if(!portions.length) throw new Error("Wähle mindestens eine Portion.");
      preferences[subject]={portions,direction};
      clear();
      game.start(mode,subject,lc.words.filter(word=>portions.includes(word.portion)));
      return;
    }
    let entries;
    if(mode==="grammar") {
      if(subject!=="english"||!englishGrammar[grammar]) return;
      entries=englishGrammar[grammar].tasks.map(([prompt,solution])=>({prompt,solution}));
    } else {
      if(!modes.some(([id])=>id===mode)||!portions.length) throw new Error("Wähle mindestens eine Portion.");
      preferences[subject]={portions,direction};
      entries=["sentence","speak"].includes(mode)
        ? portions.flatMap(n=>lc.sentences[n-1]||[]).map(([prompt,solution])=>({prompt,solution}))
        : lc.words.filter(w=>portions.includes(w.portion));
    }
    if(!entries.length) throw new Error("Für diese Auswahl fehlen Übungen.");
    clear();
    activity={subject,mode,direction:mode==="listen"?"foreign":direction,items:shuffle(entries),index:0,correct:0,feedback:null};
    setChoices();
    render();
    if(fastModes.includes(mode)) focusAnswer();
  }
  function setChoices() {
    if(activity.mode!=="choice"||!item()) return;
    const {subject,direction}=activity;
    const property=direction==="de"?"translation":"word";
    const target=item()[property];
    const options=new Set([target]);
    for(const candidate of shuffle(languageData[subject].words)) {
      if(options.size>=4) break;
      options.add(candidate[property]);
    }
    activity.choices=shuffle([...options]);
  }
  function form(subject) {
    const lc=trainingData(subject),pref=preferences[subject];
    return `<section class="panel stack" id="word-trainer"><h2>Wörtertrainer</h2>
      <form data-form="language-start" class="stack">
        <fieldset><legend>Portionen wählen</legend><div class="portion-grid">
        ${lc.portions.map((name,i)=>`<label><input type="checkbox" name="portions" value="${i+1}" ${pref.portions.includes(i+1)?"checked":""}>
          <span>${esc(name)} <small>· ${lc.words.filter(w=>w.portion===i+1).length} Wörter</small></span></label>`).join("")}
        </div></fieldset>
        <div class="spread">
          <label>Übungsart<select name="mode">${modes.map(([id,label])=>`<option value="${id}">${label}</option>`).join("")}</select></label>
          <label>Richtung für Wörter<select name="direction"><option value="foreign" ${pref.direction==="foreign"?"selected":""}>Deutsch → ${esc(lc.title)}</option>
            <option value="de" ${pref.direction==="de"?"selected":""}>${esc(lc.title)} → Deutsch</option></select></label>
        </div><button type="submit" class="primary">Training starten</button>
        <div class="word-game-launch"><h3>Wörtli spielen</h3><div class="row">
          <button type="submit" data-game="memory">Offenes Memory spielen</button>
          <button type="submit" data-game="falling">Fallende Wörter spielen</button></div></div>
        <p role="alert" class="error-box" hidden></p>
      </form>
      <details><summary>Wortliste ansehen und anhören</summary><div class="spread">
      ${lc.portions.map((name,i)=>`<details><summary>${esc(name)}</summary><ul class="word-list">
        ${lc.words.filter(w=>w.portion===i+1).map(w=>`<li>${w.animal?"":button("Anhören","language-word",w.id,"quiet")} <strong>${esc(w.word)}</strong> · ${esc(w.translation)}</li>`).join("")}</ul></details>`).join("")}</div></details>
    </section>`;
  }
  function grammar() {
    return `<div class="spread">
      ${englishGrammar.map(({title,hint},i)=>`<details class="panel"><summary>${esc(title)}</summary><p>${esc(hint)}</p>
        <form data-form="language-start" class="stack">
          <input name="mode" value="grammar" type="hidden"><input name="grammar" value="${i}" type="hidden">
          <button type="submit" class="primary">Übung starten</button><p role="alert" class="error-box" hidden></p>
        </form></details>`).join("")}</div>`;
  }
  function responseView(feedback,mode) {
    if(!feedback) return "";
    const {correct,answer,example,reaction,variant}=feedback;
    const judged=mode!=="cards"&&(mode!=="sentence"||correct);
    const state=judged?(correct?"correct":"wrong"):"";
    const label=mode==="cards"?"Lösung":correct?(variant?"Richtige Variante!":"Richtig!"):
      mode==="sentence"?"Vergleiche deinen Satz mit dem Beispiel.":"Hier ist die Lösung";
    return `<div class="notice language-feedback" role="status" data-answer-state="${state}">
      ${reaction?`<strong class="language-reaction">${reaction}</strong>`:""}
      <strong>${label}</strong>
      ${answer?`<span>Deine Antwort · ${esc(answer)}</span>`:""}
      ${example?`<span>${correct||mode==="sentence"?"Beispiel":"Lösung"} · ${esc(example)}</span>`:""}</div>`;
  }
  function activeView() {
    if(game.isActive()) return game.view();
    const {mode,items,index,correct,feedback,previous,direction,choices}=activity;
    const current=item();
    if(!current) return `<section class="panel stack"><h2>Training abgeschlossen</h2>
      <p>${["cards","speak","sentence"].includes(mode)?`${items.length} Aufgaben geübt.`:`${correct} von ${items.length} richtig.`}</p>
      ${responseView(previous,mode)}
      ${button("Zurück zu den Übungen","language-close","","primary")}</section>`;
    const word=Boolean(current.word);
    const prompt=mode==="listen"?"Höre genau hin. Welches Wort hörst du?":
      word?(direction==="de"?current.word:current.translation):current.prompt;
    const solution=word?(direction==="de"?current.translation:current.word):current.solution;
    const hearNow=mode==="listen"||(word&&direction==="de");
    const audioButton=current.animal?"":button("Anhören","language-play","","quiet");
    const inputLabel=mode==="grammar"?"Fehlendes Wort":mode==="sentence"?"Dein Satz":"Deine Antwort";
    let controls;
    if(feedback) {
      controls=responseView({...feedback,example:solution},mode)+
        `<div class="row">${audioButton}${button("Weiter","language-next","","primary")}</div>`;
    } else if(mode==="cards") {
      controls=button("Karte umdrehen","language-reveal","","primary");
    } else if(mode==="speak") {
      controls=`<p>Sprich den Satz. Höre deine Aufnahme an und vergleiche mit dem Beispielsatz.</p>
        <div class="row">${button(recorder?.state==="recording"?"Aufnahme stoppen":"Aufnehmen","language-record","","primary")}
        ${button("Beispielsatz zeigen","language-spoken-model")}</div>
        ${recordingUrl?`<audio controls src="${esc(recordingUrl)}"></audio>`:""}
        ${activity.model?`<div class="notice"><strong>${esc(solution)}</strong> ${audioButton}</div>`:""}
        ${button("Weiter","language-next","","quiet")}`;
    } else {
      controls=`<form data-form="language-answer" class="stack"><label>${inputLabel}
        ${choices?`<select name="answer" required><option value="">Wähle die Antwort</option>
           ${choices.map(v=>`<option value="${esc(v)}">${esc(v)}</option>`).join("")}</select>`:
           `<input name="answer" required autocomplete="off" maxlength="250">`}</label>
        <button type="submit" class="primary">Überprüfen</button><p role="alert" class="error-box" hidden></p></form>`;
    }
    return `<section class="panel stack"><div class="row between"><h2>${esc(modes.find(([id])=>id===mode)?.[1]||"Grammar")}</h2>
      <span>${index+1} / ${items.length}</span></div><h3>${esc(prompt)}</h3>
      ${hearNow&&!feedback?audioButton:""}${controls}${responseView(previous,mode)}
      ${button("Abbrechen","language-close","","quiet")}</section>`;
  }
  async function answer(value) {
    const context=activity;
    const current=item();
    if(!current||context.feedback||context.pending||!value.trim()) return;
    const {mode,direction,subject}=context;
    const feedback=checkLanguageAnswer(current,value,{mode,direction,subject});
    feedback.answer=value;
    if(feedback.correct) feedback.reaction=languagePraise(subject,context.correct);
    context.pending=true;
    try {
      if(current.word) await api("word-result",{subject,word:current.id,correct:feedback.correct,assignment:context.assignment,answer:value});
      if(activity!==context) return;
      context.correct+=Number(feedback.correct);
      if(fastModes.includes(mode)) {
        context.previous=feedback;
        advance();
        focusAnswer();
      } else {
        context.feedback=feedback;
        render();
      }
    } finally {context.pending=false;}
  }
  function advance() {
    releaseAudio();
    stopNarration();
    activity.index++;
    activity.feedback=null;
    activity.model=false;
    setChoices();
    render();
  }
  async function record() {
    if(microphonePending) return;
    if(recorder?.state==="recording") {
      recorder.stop();
      recorder.stream.getTracks().forEach(track=>track.stop());
      return;
    }
    if(!navigator.mediaDevices?.getUserMedia||!globalThis.MediaRecorder) {
      showMessage("Die Mikrofonaufnahme ist in diesem Browser nicht verfügbar.");
      return;
    }
    releaseAudio();
    microphonePending=true;
    const context=activity;
    const position=context.index;
    let stream;
    try {
      stream=await navigator.mediaDevices.getUserMedia({audio:true});
      if(activity!==context||activity.index!==position) {
        stream.getTracks().forEach(t=>t.stop());
        return;
      }
      const session=new MediaRecorder(stream);
      recorder=session;
      const parts=[];
      session.ondataavailable=event=>{if(event.data.size) parts.push(event.data);};
      session.onstop=()=>{
        stream.getTracks().forEach(track=>track.stop());
        if(recorder!==session||activity!==context||activity.index!==position) return;
        recordingUrl=URL.createObjectURL(new Blob(parts,{type:session.mimeType}));
        recorder=null;
        render();
      };
      session.start();
      render();
    } catch {
      stream?.getTracks().forEach(t=>t.stop());
      showMessage("Für die Aufnahme braucht die Vorschau Zugriff aufs Mikrofon. Du kannst den Satz auch ohne Aufnahme laut sprechen.");
    } finally {
      microphonePending=false;
    }
  }
  function action(name,value,subject) {
    const lc=trainingData(subject);
    if(name==="language-game-close") {
      clear();render();
      document.querySelector('#word-trainer button[data-game]')?.focus({preventScroll:true});
    } else if(name.startsWith("language-game-")) {
      game.action(name,value);
    } else if(name==="language-word") {
      const word=lc.words.find(w=>w.id===value);
      if(word) speak(word.word,lc.locale);
    } else if(name==="language-close") {
      clear();render();
    } else if(name==="language-next" && item()) {
      advance();
    } else if(name==="language-play" && item()) {
      const entry=item();
      const text=activity.mode==="grammar"?grammarExample(entry.prompt,entry.solution):entry.word||entry.solution;
      return speak(text,lc.locale);
    } else if(name==="language-reveal" && item()) {
      activity.feedback={};render();
    } else if(name==="language-spoken-model" && item()) {
      activity.model=true;render();
      speak(item().solution,lc.locale);
    } else if(name==="language-record" && item()) return record();
  }
  function assigned(entry) {
    clear();
    const subject=entry.settings.subject;
    const items=entry.settings.words.filter(id=>!entry.attempted?.includes(id)).map(id=>languageData[subject].words.find(w=>w.id===id)).filter(Boolean);
    activity={subject,mode:"type",direction:"foreign",items,index:0,correct:0,feedback:null,assignment:entry.id};
    render();
    focusAnswer();
  }
  return {start,assigned,answer,action,clear,grammar,form,activeView,isActive:()=>Boolean(activity)||game.isActive(),
    isPractising:()=>Boolean(activity&&item())||game.isPractising()};
}
