import {languageData,englishGrammar} from '../language-data.mjs'
import {checkLanguageAnswer} from '../answer-variants.mjs'
import {makeQuestion} from './math.mjs'

export const pick = values => values[Math.floor(Math.random()*values.length)]
export const levels = ['easy','medium','hard']
export const difficulties = ['Leicht','Mittel','Knifflig']
export const titles = {math:'Mathematik',english:'Englisch',italiano:'Italienisch'}
export const topics = {}
for(const [i,k] of ['small','large','multiplication','division','addition','subtraction'].entries()){
  topics[k]={subject:'math',name:['Kleines 1×1','Grosses 1×1','Multiplikation','Division','Addition','Subtraktion'][i],seconds:[5,7,10,9,8,8][i]}
}
for(const subject of ['english','italiano']){
  const lang=languageData[subject]
  lang.portions.forEach((name,i)=>{
    topics[subject+i]={subject,name,seconds:10,words:lang.words.filter(w=>w.portion===i+1)}
  })
  topics[subject+'Sentences']={subject,name:'Sätze übersetzen',seconds:21,pairs:lang.sentences.flat()}
}
englishGrammar.forEach(({title,tasks},i)=>topics['enGrammar'+i]={subject:'english',name:title,pairs:tasks,seconds:9})
export function addItalian(pool,accepts){
  for(const [area,name] of Object.entries({verbi:'Verben',esserci:'C’è / ci sono',numeri:'Zahlen',determinativi:'Bestimmte Artikel',indeterminativi:'Unbestimmte Artikel',dimostrativi:'Questo / quello',lettura:'Leseverstehen'})){
    const items=pool.filter(q=>q.area===area)
    if(items.length)topics[area]={subject:'italiano',name,items,accepts,seconds:area==='lettura'?28:10}
  }
}
export function estimate(c,n) {
  const seconds=c.topics.reduce((sum,t)=>sum+topics[t].seconds,0)/c.topics.length
  const pace=[.78,1,1.35][levels.indexOf(c.level)]
  return Math.max(1,Math.round(n*c.duration/seconds/pace*[.55,.78,1][c.demand]))
}
export function task(c,p){
  const topic=pick(c.topics), t=topics[topic], level=p.level||c.level
  const q={topic,subject:t.subject,label:t.name,seq:p.total+1}
  if(t.subject==='math'){
    const item=makeQuestion({topic,level,rows:[]})
    return {...q,prompt:item.text,answer:String(item.answer),numeric:true}
  }
  if(t.items){
    const filtered=t.items.filter(x=>x.level===levels.indexOf(level)+1)
    const item=pick(filtered.length?filtered:t.items)
    return {...q,ref:item.id,label:item.instruction,prompt:item.prompt,detail:item.detail,passage:item.passage?.text,choices:item.choices?.slice().sort(()=>Math.random()-.5),answer:item.answers[0]}
  }
  if(t.pairs){
    const [prompt,answer]=pick(t.pairs)
    return {...q,prompt,answer}
  }
  const item=pick(t.words),de=c.direction==='de'
  const key=de?'translation':'word',answer=item[key]
  const choices=level==='easy'?[answer,...[...new Set(t.words.map(w=>w[key]))].filter(w=>w!==answer).sort(()=>Math.random()-.5).slice(0,3)].sort(()=>Math.random()-.5):undefined
  return {...q,prompt:de?item.word:item.translation,answer,word:item.id,label:de?'Auf Deutsch':t.subject==='english'?'Auf Englisch':'Auf Italienisch',choices}
}
export function matches(q,answer,c){
  if(!answer.trim())return false
  if(q.numeric)return answer.replace(/[\s’']/g,'')===q.answer
  const t=topics[q.topic]
  if(q.ref)return t.accepts(t.items.find(i=>i.id===q.ref),answer)
  const item=q.word?t.words.find(i=>i.id===q.word):{solution:q.answer}
  return answer===q.answer||checkLanguageAnswer(item,answer,{subject:q.subject,direction:c.direction,mode:q.word?'type':'sentence'}).correct
}
export function forPlayer(q){
  const {prompt,detail,passage,choices,label,subject,numeric,seq}=q
  return {prompt,detail,passage,choices,label,subject,numeric,seq}
}
