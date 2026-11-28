import {normalizeAnswer} from "./language-data.mjs";

const englishWords = {
  clothes:["clothing"], "t-shirt":["t shirt","tee","tee shirt","tee-shirt"],
  jumper:["sweater","pullover"], trousers:["pants"], trainers:["sneakers","tennis shoes","athletic shoes"],
  tie:["necktie"], jewellery:["jewelry"], bag:["handbag"], "second-hand":["second hand","secondhand","pre-owned","preowned","used"],
  "charity shop":["thrift shop","thrift store","charity store"], checked:["checkered","chequered","check-patterned"],
  spotted:["polka-dot","polka dot","dotted"], stylish:["fashionable"], tight:["tight-fitting"],
  "trendsetter":["trend-setter","trend setter"], some:["a few","several"]
};
const italianWords = {
  "la cattedra":["il tavolo dell'insegnante"], "il televisore/la televisione":["la tv"],
  "entrare":["andare dentro"], "finire":["terminare","concludere"], "indovinare":["tirare a indovinare"],
  "gli appunti":["le annotazioni"], "la materia":["la materia scolastica","la disciplina"],
  "scegliere":["selezionare"], "a terra":["per terra","sul pavimento"],
  "aperto":["aperta"], "chiuso":["chiusa"], "colorato":["colorata","variopinto","variopinta"],
  "contrario":["contraria","opposto","opposta"], "destra":["a destra"],"sinistra":["a sinistra"],"difficile":["arduo","ardua"],
  "lontano":["lontana","distante"], "vicino":["vicina","nelle vicinanze"], "pieno":["piena"], "diverso":["diversa","differente"],
  "la mattina":["il mattino"], "nostro":["nostra","nostri","nostre"], "pronto":["pronta"], "visitare":["andare a trovare"],
  "comodo":["comoda"], "famoso":["famosa","celebre"], "la foto":["la fotografia"], "qui":["qua"],
  "secondo":["seconda"], "terzo":["terza"], "seduto":["seduta"], "stesso":["stessa","il medesimo","la medesima"]
};
const germanWords = {
  clothes:["Kleider","Klamotten"], jumper:["Pulli"], trousers:["Hosen"], trainers:["Sportschuhe","Sneaker"],
  "tie":["Schlips"], "hat":["Kappe"], consumption:["Verbrauch"], "second-hand":["gebraucht","Secondhand"],
  "charity shop":["Second-Hand-Laden","Second-Hand-Shop","Secondhandshop","Wohltätigkeitsladen"],
  checked:["mit Karomuster"], striped:["mit Streifen"], spotted:["mit Punkten"], stylish:["stilvoll","trendig"],
  "la cattedra":["Pult","Lehrertisch"], "l'aula":["Schulzimmer","Unterrichtsraum"], "lo zaino":["Schulrucksack"],
  "la squadra":["Team"], "l'orologio":["Wanduhr"], "l'esame":["Test","Examen"], "la caramella":["Täfeli"],
  "scolastico":["schulisch","zur Schule gehörend"], "a terra":["auf dem Boden"], "colorato":["farbig"],
  "lontano":["entfernt","fern"], "vicino":["nahe"], "diverso":["unterschiedlich","verschieden"],
  "famoso":["bekannt"], "seduto":["sitzend","im Sitzen"], "stesso":["die gleiche","die gleiche Person","der gleiche","dasselbe"]
};
const englishSentences={
  "I'm wearing a blue jacket today.":["Today I'm wearing a blue jacket.","I am wearing a blue jacket today.","Today I am wearing a blue jacket."],
  "I often wear jeans.":["Often I wear jeans.","I wear jeans often."],
  "She is wearing black trainers.":["She is wearing black sneakers.","She is wearing black athletic shoes.","She wears black trainers.","She wears black sneakers.","She wears black tennis shoes."],
  "I need a bag.":["I need a handbag."],
  "Mia is wearing a red scarf.":["Mia wears a red scarf."],
  "The skirt is checked.":["The skirt has a checked pattern.","The skirt has a checkered pattern."],
  "These trousers are tight.":["These pants are tight.","This pair of trousers is tight.","This pair of pants is tight."],
  "Your striped shirt looks stylish.":["Your striped shirt looks fashionable."],
  "He buys his clothes second-hand.":["He buys second-hand clothes.","He buys used clothes.","He buys his clothes used."],
  "Our school doesn't have a uniform.":["There is no uniform at our school.","We don't have a school uniform."],
  "I shop at the charity shop.":["I shop at a charity shop.","I shop at a thrift shop.","I shop at the thrift shop.","I shop at the thrift store.","I shop at a thrift store.","I buy things at the charity shop.","I buy things at the thrift store."],
  "I need some new T-shirts.":["I need a few new T-shirts.","I need several new T-shirts."],
  "I want to buy something.":["I'd like to buy something.","I would like to buy something."],
  "There is something in my bag.":["Something is in my bag."]
};
const italianSentences={
  "Nell'aula c'è un armadio.":["C'è un armadio nell'aula.","In aula c'è un armadio.","C'è un armadio in aula."],
  "La borsa è sulla sedia.":["La borsa sta sulla sedia.","Sulla sedia c'è la borsa."],
  "La finestra è a sinistra del quadro.":["A sinistra del quadro c'è la finestra.","La finestra si trova a sinistra del quadro."],
  "Apro la porta.":["Io apro la porta."],
  "L'esame è facile.":["L'esame è semplice."],
  "Disegniamo un quadro.":["Noi disegniamo un quadro.","Disegniamo un disegno.","Facciamo un disegno."],
  "Risolvo un esercizio di matematica.":["Io risolvo un esercizio di matematica.","Risolvo un problema di matematica."],
  "I miei appunti sono sul tavolo.":["Sul tavolo ci sono i miei appunti."],
  "Scegli una materia.":["Scegli una materia scolastica.","Scegli una disciplina."],
  "La porta è chiusa.":["La porta sta chiusa."],
  "La biblioteca è vicina.":["La biblioteca è qui vicino.","La biblioteca si trova qui vicino."],
  "D'estate vado al parco.":["In estate vado al parco.","Vado al parco d'estate.","Vado al parco in estate."],
  "Il pranzo è pronto.":["È pronto il pranzo."],
  "Mangio l'insalata senza pane.":["Io mangio l'insalata senza pane.","Mangio insalata senza pane."],
  "Mio fratello dorme.":["Mio fratello sta dormendo."],
  "L'animale è qui.":["L'animale è qua.","Qui c'è l'animale."],
  "La foto è famosa.":["La fotografia è famosa.","La foto è celebre."]
};
const spelling = {
  jewelry:"jewellery", color:"colour", colorful:"colourful", favorite:"favourite", favorites:"favourites",
  checkered:"checked", chequered:"checked", gray:"grey"
};
const germanKey=text=>normalizeAnswer(text).replace(/ß/g,"ss").replace(/^(der|die|das|ein|eine) /,"");
const englishKey=text=>normalizeAnswer(text)
  .replace(/\bt[ -]shirts?\b/g, match=>match.endsWith("s")?"t-shirts":"t-shirt")
  .replace(/\bsecond[ -]?hand\b/g,"second-hand")
  .replace(/\bi'm\b/g,"i am").replace(/\b(she|he|it|there)'s\b/g,"$1 is")
  .replace(/\bdon't\b/g,"do not").replace(/\bdoesn't\b/g,"does not")
  .replace(/\b[a-z]+\b/g,word=>Object.hasOwn(spelling,word)?spelling[word]:word);

export function checkLanguageAnswer(item, answer, {subject, direction, mode}) {
  const german=Boolean(item.word&&direction==="de");
  const example=item.word?(german?item.translation:item.word):item.solution;
  let aliases;
  let key;
  if(item.word) {
    const dictionary=german?germanWords:subject==="english"?englishWords:italianWords;
    aliases=dictionary[item.word]||[];
    key=german?germanKey:subject==="english"?s=>englishKey(s).replace(/^(a|an|the) /,""):normalizeAnswer;
  } else {
    aliases=mode==="sentence"?(subject==="english"?englishSentences:italianSentences)[example]||[]:[];
    key=subject==="english"?englishKey:normalizeAnswer;
  }
  const examples=item.word?example.split(/\s*[/,]\s*/):[example];
  const correct=[...examples,...aliases].some(candidate=>key(candidate)===key(answer));
  return {correct,example,variant:correct&&!examples.some(candidate=>normalizeAnswer(candidate)===normalizeAnswer(answer))};
}
