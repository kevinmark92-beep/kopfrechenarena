import {italianoWords} from "./italiano-words.mjs";
import {englishWords, englishPortions, englishGrammar} from "./english-words.mjs";
export {englishGrammar};

export function grammarExample(prompt, solution) {
  return prompt.replace(/\s*\([^()]*\)\s*$/,"").replace("___",solution);
}

const italianSentences = [
  [["Im Klassenzimmer gibt es einen Schrank.","Nell'aula c'è un armadio."],
   ["Die Tasche ist auf dem Stuhl.","La borsa è sulla sedia."],["Das Fenster ist links vom Bild.","La finestra è a sinistra del quadro."]],
  [["Ich öffne die Tür.","Apro la porta."],["Die Prüfung ist einfach.","L'esame è facile."],["Wir zeichnen ein Bild.","Disegniamo un quadro."]],
  [["Ich löse eine Matheaufgabe.","Risolvo un esercizio di matematica."],
   ["Meine Notizen sind auf dem Tisch.","I miei appunti sono sul tavolo."],["Wähle ein Schulfach.","Scegli una materia."]],
  [["Die Tür ist geschlossen.","La porta è chiusa."],["Das Fenster ist offen.","La finestra è aperta."],["Die Bibliothek ist in der Nähe.","La biblioteca è vicina."]],
  [["Im Sommer gehe ich in den Park.","D'estate vado al parco."],["Das Mittagessen ist fertig.","Il pranzo è pronto."],["Ich esse den Salat ohne Brot.","Mangio l'insalata senza pane."]],
  [["Mein Bruder schläft.","Mio fratello dorme."],["Das Tier ist hier.","L'animale è qui."],["Das Foto ist berühmt.","La foto è famosa."]]
];
const englishSentences = [
  [["Ich trage heute eine blaue Jacke.","I'm wearing a blue jacket today."],
   ["Ich trage oft Jeans.","I often wear jeans."],["Sie trägt schwarze Turnschuhe.","She is wearing black trainers."]],
  [["Ich brauche eine Tasche.","I need a bag."],["Mia trägt einen roten Schal.","Mia is wearing a red scarf."],["Wo ist deine Sonnenbrille?","Where are your sunglasses?"]],
  [["Der Rock ist kariert.","The skirt is checked."],["Diese Hose ist eng.","These trousers are tight."],["Dein gestreiftes Hemd sieht modisch aus.","Your striped shirt looks stylish."]],
  [["Er kauft seine Kleidung aus zweiter Hand.","He buys his clothes second-hand."],
   ["Unsere Schule hat keine Uniform.","Our school doesn't have a uniform."],["Ich kaufe im Secondhandladen ein.","I shop at the charity shop."]],
  [["Ich brauche einige neue T-Shirts.","I need some new T-shirts."],
   ["Ich möchte etwas kaufen.","I want to buy something."],["In meiner Tasche ist etwas.","There is something in my bag."]]
];

function vocabulary(lang, portions) {
  return portions.flatMap((words,p) => words.map(([word,translation],i)=>({
    id:`${lang}-${p+1}-${i+1}`,portion:p+1,word,translation
  })));
}
export const languageData = {
  italiano:{title:"Italiano",unit:"Unità 3",locale:"it-IT",words:vocabulary("it",italianoWords),
    portions:italianoWords.map((_,i)=>"Porzione "+(i+1)),sentences:italianSentences},
  english:{title:"Englisch",unit:"Unit 2 · Trends and fashion",locale:"en-GB",words:vocabulary("en",englishWords),
    portions:englishPortions,sentences:englishSentences}
};

export function normalizeAnswer(text) {
  return text.toLowerCase().normalize("NFC").trim().replace(/[‘’]/g,"'").replace(/[‐‑–]/g,"-")
    .replace(/\s+/g," ").replace(/\s*'\s*/g,"'").replace(/[.!?]+$/,"");
}
