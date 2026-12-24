import {languageData, normalizeAnswer} from "./language-data.mjs";
import {checkLanguageAnswer} from "./answer-variants.mjs";

const fallTime=11000;
const memoryMode="memory", fallMode="falling";
const clean=text=>normalizeAnswer(text).replace(/^(der|die|das|ein|eine) /,"");

function similarity(a,b) {
  a=clean(a);b=clean(b);
  const chunks=new Set([...a].slice(0,-1).map((letter,i)=>letter+a[i+1]));
  const overlap=[...new Set([...b].slice(0,-1).map((letter,i)=>letter+b[i+1]))].filter(pair=>chunks.has(pair)).length;
  return overlap*3+Number(a[0]===b[0])*2-Math.abs(a.length-b.length)*.15;
}
export function fallingChoices(word, vocabulary, shuffle) {
  const pool=shuffle(vocabulary.filter(option=>option.id!==word.id &&
    !option.translation.split(/\s*[/,]\s*/).some(answer=>checkLanguageAnswer(word,answer,{subject:"",direction:"de",mode:"choice"}).correct)));
  const ranked=pool.map(option=>({option,rank:similarity(word.translation,option.translation)+Number(word.portion===option.portion)*1.7}))
    .sort((a,b)=>b.rank-a.rank);
  const used=new Set([clean(word.translation)]);
  const choices=[word];
  for(const {option} of ranked) {
    if(choices.length===4) break;
    if(!used.has(clean(option.translation))) {choices.push(option);used.add(clean(option.translation));}
  }
  return shuffle(choices);
}

export function createWordGames({esc,button,render,api,showMessage,shuffle,speak,praise}) {
  let game=null, clock=null;
  const now=()=>performance.now();
  const overlay=()=>document.querySelector("[data-word-game]");
  function stopClock() {clearInterval(clock);clock=null;}
  function clear() {stopClock();game=null;}
  function start(mode,subject,words) {
    clear();
    const lc=languageData[subject], seen=new Set();
    const pairs=shuffle(words).filter(word=>{
      const translation=clean(word.translation);
      if(seen.has(translation)) return false;
      seen.add(translation);return true;
    }).slice(0,mode===memoryMode?8:10);
    if(mode===memoryMode&&pairs.length<2) throw new Error("Wähle mindestens zwei verschiedene Wörtli.");
    if(!pairs.length) throw new Error("Wähle mindestens eine Portion.");
    game={mode,subject,pairs,started:now(),recorded:new Set(),hit:new Set(),index:0,points:0,moves:0,
      chosen:null,feedback:"",wrong:[],result:null,reduced:matchMedia("(prefers-reduced-motion: reduce)").matches};
    if(mode===memoryMode) {
      game.cards=shuffle(pairs.flatMap(word=>[{key:word.id+":word",word, side:"word"},{key:word.id+":de",word,side:"de"}]));
    } else {
      setDrop(lc);
    }
    render();overlay()?.focus();tick();
    clock=setInterval(tick,60);
  }
  function setDrop(lc) {
    game.options=fallingChoices(game.pairs[game.index],lc.words,shuffle);
    game.dropStarted=now();
    game.pausedAt=null;
    game.result=null;
  }
  function timing() {
    const elapsed=(game.pausedAt??now())-game.dropStarted;
    return Math.min(1,Math.max(0,elapsed/fallTime));
  }
  function tick() {
    if(!game||game.done) return;
    const node=overlay();
    if(!node) return;
    if(game.mode===memoryMode) {
      const time=node.querySelector("[data-game-time]");
      if(time) time.textContent=Math.floor((now()-game.started)/1000)+" s";
    } else if(!game.result) {
      const progress=timing();
      node.querySelector("[data-drop-track]")?.style.setProperty("--drop-progress",progress);
      const time=node.querySelector("[data-game-time]");
      if(time) time.textContent=Math.ceil(fallTime*(1-progress)/1000)+" s";
      if(progress>=1) finishDrop(null);
    }
  }
  function log(word,correct) {
    if(game.recorded.has(word.id)) return;
    game.recorded.add(word.id);
    void api("word-result",{subject:game.subject,word:word.id,correct}).catch(()=>showMessage("Das Spielergebnis konnte nicht gespeichert werden."));
  }
  function selectCard(key) {
    const card=game.cards.find(c=>c.key===key);
    if(!card||game.hit.has(card.word.id)) return;
    game.wrong=[];
    if(!game.chosen||game.chosen.key===key) {
      game.chosen=game.chosen?null:card;
      game.feedback="";
    } else {
      const first=game.chosen;
      game.moves++;
      const correct=first.word.id===card.word.id&&first.side!==card.side;
      log(first.word,correct);
      if(correct) {
        game.hit.add(card.word.id);
        game.feedback=praise(game.subject,game.hit.size-1);
      } else {
        game.feedback="Diese beiden gehören nicht zusammen.";
        game.wrong=[first.key,card.key];
      }
      game.chosen=null;
      if(game.hit.size===game.pairs.length) {
        game.done=true;game.elapsed=Math.floor((now()-game.started)/1000);stopClock();
      }
    }
    render();
    const node=overlay();
    const cardAgain=Array.from(node?.querySelectorAll('button[data-action="language-game-card"]:not(:disabled)')||[])
      .find(c=>c.dataset.value===key);
    (cardAgain||node?.querySelector('.word-game-board button:not(:disabled)')||node?.querySelector('button[data-action="language-game-close"]'))?.focus({preventScroll:true});
  }
  function finishDrop(id) {
    if(game.result||game.pausedAt!==null) return;
    const word=game.pairs[game.index];
    const beforeDeadline=timing()<1;
    const correct=beforeDeadline&&id===word.id;
    log(word,correct);
    game.points+=Number(correct);
    game.result={correct,expired:!beforeDeadline,progress:timing()};
    render();
    overlay()?.querySelector('button[data-action="language-game-next"]')?.focus({preventScroll:true});
  }
  function memoryView() {
    return `<div class="word-game-meta"><strong>${game.hit.size} / ${game.pairs.length} Paare</strong>
      <span>Zeit <span data-game-time>${Math.floor((now()-game.started)/1000)} s</span></span>
      <span>${game.moves} Versuche</span></div>
      <p class="word-game-message ${game.feedback.includes("!")?"language-reaction":""}" role="status">${esc(game.feedback||"Wähle ein Wort und dann seine Übersetzung.")}</p>
      <div class="word-game-board">${game.cards.map(({key,word,side})=>{
        const matched=game.hit.has(word.id), chosen=game.chosen?.key===key;
        return button(esc(side==="word"?word.word:word.translation),"language-game-card",key,
          `word-game-card card-${side}${matched?" is-matched":""}${game.wrong.includes(key)?" is-wrong":""}`,
          `aria-pressed="${chosen}" ${matched?"disabled":""}`);
      }).join("")}</div>`;
  }
  function dropView() {
    const word=game.pairs[game.index], result=game.result;
    return `<div class="word-game-meta"><strong>Wort ${game.index+1} / ${game.pairs.length}</strong>
      <span>${game.points} richtig</span><span><span data-game-time>${Math.ceil(fallTime*(1-(result?.progress??timing()))/1000)} s</span></span>
      ${!result?button(game.pausedAt===null?"Pause":"Weiter spielen","language-game-pause","","quiet"):""}</div>
      <div class="word-game-prompt"><h3>${esc(word.word)}</h3>${game.pairs[game.index].animal?"":button("Anhören","language-game-hear","","quiet")}</div>
      ${result?`<div class="notice word-game-result" role="status" data-answer-state="${result.correct?"correct":"wrong"}">
        <strong class="${result.correct?"language-reaction":""}">${result.correct?praise(game.subject,game.points-1):result.expired?"Die Zeit ist abgelaufen.":"Das war eine andere Übersetzung."}</strong>
        <p>${esc(word.word)} · ${esc(word.translation)}</p>
        ${button(game.index+1===game.pairs.length?"Ergebnis zeigen":"Nächstes Wort","language-game-next","","primary")}</div>`:
      `<p>Wähle die passende Übersetzung, bevor die Karten unten ankommen.</p>
      <div class="word-drop-field ${game.reduced?"reduced-drop":""}"><div class="word-drop-track" data-drop-track style="--drop-progress:${timing()}">
        <div class="word-drop-options">${game.options.map(option=>button(esc(option.translation),"language-game-drop",option.id,
          "word-game-card card-de",game.pausedAt===null?"":"disabled")).join("")}</div>
      </div></div>`}`;
  }
  function view() {
    const memory=game.mode===memoryMode, lc=languageData[game.subject];
    return `<section tabindex="-1" data-word-game class="word-game-screen" role="dialog" aria-modal="true" aria-labelledby="word-game-title">
      <div class="word-game-shell stack"><div class="row between"><div><p class="eyebrow">${esc(lc.title)}</p>
      <h2 id="word-game-title">${memory?"Offenes Memory":"Fallende Wörter"}</h2></div>
      ${button("Spiel verlassen","language-game-close","","quiet")}</div>
      ${game.done?`<div class="panel stack word-game-end"><h3>🎉 Runde geschafft!</h3>
        <p>${memory?`${game.pairs.length} Paare in ${game.elapsed} Sekunden und ${game.moves} Versuchen.`:`${game.points} von ${game.pairs.length} richtig.`}</p>
        ${button("Zurück zum Wörtertrainer","language-game-close","","primary")}</div>`:memory?memoryView():dropView()}</div></section>`;
  }
  function action(name,value) {
    if(!game) return;
    const lc=languageData[game.subject];
    if(name==="language-game-card"&&!game.done) selectCard(value);
    if(name==="language-game-drop"&&!game.done) finishDrop(value);
    if(name==="language-game-hear") void speak(game.pairs[game.index].word,lc.locale);
    if(name==="language-game-next"&&game.result) {
      if(++game.index===game.pairs.length) {game.done=true;stopClock();}
      else setDrop(lc);
      render();overlay()?.focus();
    }
    if(name==="language-game-pause"&&!game.result) {
      if(game.pausedAt===null) game.pausedAt=now();
      else {game.dropStarted+=now()-game.pausedAt;game.pausedAt=null;}
      render();
      overlay()?.querySelector('button[data-action="language-game-pause"]')?.focus();
    }
  }
  return {start,clear,action,view,isActive:()=>Boolean(game),
    isPractising:()=>Boolean(game&&!game.done&&(game.mode===memoryMode||(!game.result&&game.pausedAt===null)))};
}
