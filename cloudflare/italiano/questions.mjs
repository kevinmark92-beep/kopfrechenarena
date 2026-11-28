Warning: file was declared with const; use let for reassignable variables.
                                                                        

                                  
                                                                        
                       
  

const questions             = [];

const regularEndings = {
  are: ["o","i","a","iamo","ate","ano"],
  ere: ["o","i","e","iamo","ete","ono"],
  ire: ["o","i","e","iamo","ite","ono"],
};
const verbs = [
  ["are","parlare","con la maestra","in italiano"],
  ["are","ascoltare","una canzone","la radio"],
  ["are","guardare","una foto","il film"],
  ["are","cercare","il diario","una matita","cerco cerchi cerca cerchiamo cercate cercano"],
  ["are","studiare","per la verifica","l’italiano","studio studi studia studiamo studiate studiano"],
  ["are","abitare","a Coira","vicino alla scuola"],
  ["are","giocare","a calcio","in cortile","gioco giochi gioca giochiamo giocate giocano"],
  ["are","disegnare","un animale","un fumetto"],
  ["are","preparare","lo zaino","una torta"],
  ["ere","scrivere","una cartolina","sulla lavagna"],
  ["ere","leggere","un fumetto","una lettera"],
  ["ere","prendere","il treno","una penna blu"],
  ["ere","vedere","le montagne","un film"],
  ["ere","mettere","la penna nell’astuccio","il quaderno sul banco"],
  ["ere","rispondere","alla domanda","al telefono"],
  ["ere","correre","in palestra","nel parco"],
  ["ere","ricevere","una cartolina","un regalo"],
  ["ere","vendere","le torte","i biglietti"],
  ["ire","aprire","la porta","l’astuccio"],
  ["ire","dormire","poco","in tenda"],
  ["ire","partire","alle otto","per Poschiavo"],
  ["ire","sentire","un rumore","la musica"],
  ["ire","seguire","il sentiero","le istruzioni"],
  ["ire","servire","il pranzo","la pizza"],
  ["ire","finire","i compiti","il disegno","finisco finisci finisce finiamo finite finiscono"],
  ["ire","capire","la domanda","le regole","capisco capisci capisce capiamo capite capiscono"],
  ["essere","essere","in biblioteca","a scuola","sono sei è siamo siete sono"],
  ["avere","avere","una penna","due libri","ho hai ha abbiamo avete hanno"],
  ["stare","stare","bene","a casa","sto stai sta stiamo state stanno"],
];

const people = ["Io","Tu","Lei","Noi","Voi","Loro"];
const natural = ["Io","Tu","Giulia","Marta e io","Tu e Rocco","Elia e Sara"];
const advanced = ["Io","Tu","Il mio compagno","Mio fratello e io","Tu e tua sorella","Le mie amiche"];

for (const [group, infinitive, phrase, other, list] of verbs) {
  const endings = regularEndings[group                               ];
  const forms = list ? list.split(" ") : endings.map((end) => infinitive.slice(0,-3) + end);
  for (const level of [1, 2, 3]         ) {
    for (let person = 0; person < 6; person++) {
      const subject = (level === 1 ? people : level === 2 ? natural : advanced)[person];
      const solution = forms[person];
      const lead = level === 3 ? (person % 2 ? "Di solito " : "Oggi ") : "";
      const shownSubject = lead && subject !== "Io" && subject !== "Marta e io" ? subject[0].toLowerCase() + subject.slice(1) : subject;
      // After an introductory adverb, sentence-internal pronouns use lower case.
      const sentenceStart = lead ? lead + (subject === "Io" ? "io" : shownSubject) : subject;
      questions.push({
        id: `verb-${infinitive}-${person}-${level}`, area: "verbi", group, level,
        instruction: "Completa con il verbo al presente.", prompt: `${sentenceStart} ___ ${level === 1 ? phrase : other}.`,
        detail: infinitive, answers: [solution],
        choices: level === 1 ? Array.from(new Set([solution, forms[(person + 1) % 6], forms[(person + 3) % 6], forms[(person + 2) % 6]])).slice(0, 3) : undefined,
        topic: group === infinitive ? group : `Verben in −${group}`,
        explanation: `«${subject}» gehört zur Form ${["io","tu","lui/lei","noi","voi","loro"][person]}. Bei «${infinitive}» lautet diese Form «${solution}».`,
      });
    }
  }
}

const places = [
  ["Sulla cattedra","una cartella","tre fogli"],
  ["Nello zaino","un temperino","due merende"],
  ["In palestra","un canestro","molti palloni"],
  ["Nel cortile","una fontana","dieci alberi"],
  ["Nell’astuccio","un evidenziatore","quattro pennarelli"],
  ["In biblioteca","una rivista","due dizionari"],
  ["Vicino alla porta","una sedia","tre giacche"],
  ["Sul muro","un orologio","cinque fotografie"],
  ["In segreteria","una stampante","due computer"],
  ["Nel giardino","un gatto","molte farfalle"],
  ["Davanti alla scuola","una fermata","quattro biciclette"],
  ["Nella mensa","una finestra","tanti tavoli"],
  ["Sotto la sedia","una borsa","due scarpe"],
  ["Sullo scaffale","un atlante","sei cartelline"],
];
for (const [index, [place, singular, plural]] of places.entries()) {
  for (const level of [1,2,3]         ) {
    for (const isPlural of [false,true]) {
      for (const negative of [false,true]) {
        const noun = isPlural ? plural : singular;
        const base = isPlural ? "ci sono" : "c’è";
        const answer = negative && level === 3 ? `non ${base}` : base;
        const prefix = negative ? (level === 3 ? "Attenzione, " : "") : "";
        const subject = prefix ? place[0].toLowerCase() + place.slice(1) : place;
        questions.push({
          id: `ce-${index}-${level}-${Number(isPlural)}-${Number(negative)}`,
          area: "esserci", level, answers: [answer],
          instruction: negative && level === 3 ? "Completa con la forma negativa." : "Completa con c’è o ci sono.",
          prompt: `${prefix}${subject} ${negative && level !== 3 ? "non " : ""}___ ${noun}.`,
          choices: level < 3 ? ["c’è", "ci sono"] : undefined,
          topic: negative ? "Verneinung mit non" : isPlural ? "ci sono (Plural)" : "c’è (Singular)",
          explanation: `«${noun}» steht im ${isPlural ? "Plural" : "Singular"}. Dazu passt «${base}».${negative ? " In der Verneinung steht non davor." : ""}`,
        });
      }
    }
  }
}

const smallNumbers = ["zero","uno","due","tre","quattro","cinque","sei","sette","otto","nove","dieci","undici","dodici","tredici","quattordici","quindici","sedici","diciassette","diciotto","diciannove"];
const tens = ["","","venti","trenta","quaranta","cinquanta","sessanta","settanta","ottanta","novanta"];

function spell(n        , omitCentoVowel         )         {
  if (n === 1_000_000) return "un milione";
  if (n < 20) return smallNumbers[n];
  if (n < 100) {
    const last = n % 10;
    const decade = tens[Math.floor(n / 10)];
    return (last === 1 || last === 8 ? decade.slice(0,-1) : decade) + (last === 0 ? "" : spell(last, omitCentoVowel));
  }
  if (n < 1_000) {
    const first = Math.floor(n / 100);
    const last = n % 100;
    const prefix = (first === 1 ? "" : smallNumbers[first]) + "cento";
    return (omitCentoVowel && (last === 8 || (last >= 80 && last <= 89)) ? prefix.slice(0, -1) : prefix)
      + (last === 0 ? "" : spell(last, omitCentoVowel));
  }
  const first = Math.floor(n / 1_000);
  const last = n % 1_000;
  return (first === 1 ? "mille" : spell(first, omitCentoVowel) + "mila") + (last === 0 ? "" : spell(last, omitCentoVowel));
}

export function italianNumber(n        , omitCentoVowel = true) {
  const written = spell(n, omitCentoVowel);
  return n > 3 && n % 10 === 3 && n % 100 !== 13 ? written.slice(0, -1) + "é" : written;
}
function formatNumber(n        ) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "’"); }
const numberSets = [
  [24,31,38,43,67,82,100,125,147,180,201,208,270,340,400,430,503,610,675,710,830,900,985,1000,2000,3000,4000],
  [107,188,281,317,486,607,718,805,943,999,1120,1500,2300,3080,4160,5710,6425,7803,8200,9001,10500,13718,18003,23772,49080,61001,95030,99009],
  [102036,105803,127148,139608,201913,223605,267474,310043,362581,389017,428516,537123,580318,608042,683271,715080,741241,801903,861180,908089,932105,964027,999999,1000000],
];
for (const [index, numbers] of numberSets.entries()) {
  const level = (index + 1)         ;
  for (const [i, number] of numbers.entries()) {
    const answer = italianNumber(number);
    const other = italianNumber(number, false);
    const reverse = level === 2 && i % 4 === 3;
    const difference = number > 100 ? 10 : 1;
    questions.push({
      id: `numero-${number}-${level}`, area: "numeri", level, numeric: reverse,
      instruction: reverse ? "Scrivi il numero in cifre." : level === 1 ? "Scegli il numero scritto in lettere." : "Scrivi il numero in lettere.",
      prompt: reverse ? answer : formatNumber(number),
      answers: reverse ? [String(number)] : Array.from(new Set([answer,other])),
      choices: level === 1 ? [answer, italianNumber(number + difference), italianNumber(number - difference)] : undefined,
      topic: number >= 100_000 ? "Hunderttausender und Million" : number >= 1_000 ? "Tausender" : number >= 100 ? "Hunderter" : "Zehner",
      explanation: `${formatNumber(number)} heisst «${answer}».${number === 1_000_000 ? " Bei un milione bleiben die Wörter getrennt." : number >= 2_000 ? " Die Tausender erkennst du an −mila." : ""}`,
    });
  }
}

                                                 
const nouns                               = [
  ["mc","diario","diari"],["mc","cestino","cestini"],["mc","temperino","temperini"],["mc","dizionario","dizionari"],
  ["mc","pennarello","pennarelli"],["mc","righello","righelli"],["mc","fumetto","fumetti"],["mc","tavolo","tavoli"],["mc","cartello","cartelli"],
  ["ms","zaino","zaini"],["ms","scontrino","scontrini"],["ms","scaffale","scaffali"],["ms","spettacolo","spettacoli"],
  ["ms","scambio","scambi"],["ms","gnomo","gnomi"],["ms","psicologo","psicologi"],["ms","xilofono","xilofoni"],["ms","zoccolo","zoccoli"],
  ["mv","astuccio","astucci"],["mv","orologio","orologi"],["mv","albero","alberi"],["mv","ombrello","ombrelli"],
  ["mv","aereo","aerei"],["mv","autobus","autobus"],["mv","atlante","atlanti"],["mv","armadio","armadi"],["mv","indovinello","indovinelli"],
  ["fc","cartella","cartelle"],["fc","chiave","chiavi"],["fc","lavagna","lavagne"],["fc","lavagnetta","lavagnette"],["fc","sedia","sedie"],
  ["fc","fotografia","fotografie"],["fc","squadra","squadre"],["fc","merenda","merende"],["fc","bicicletta","biciclette"],
  ["fv","isola","isole"],["fv","idea","idee"],["fv","aula","aule"],["fv","uscita","uscite"],["fv","aquila","aquile"],
  ["fv","arancia","arance"],["fv","immagine","immagini"],["fv","amica","amiche"],["fv","edizione","edizioni"],
];

const artForms = {
  determinativi: { mc:["il","i"], ms:["lo","gli"], mv:["l’","gli"], fc:["la","le"], fv:["l’","le"] },
  indeterminativi: { mc:["un","dei"], ms:["uno","degli"], mv:["un","degli"], fc:["una","delle"], fv:["un’","delle"] },
};
const artChoices = {
  determinativi: [["il","lo","la","l’"],["i","gli","le"]],
  indeterminativi: [["un","uno","una","un’"],["dei","degli","delle"]],
};
const near = { mc:["questo","questi"],ms:["questo","questi"],mv:["questo","questi"],fc:["questa","queste"],fv:["questa","queste"] };
const far = { mc:["quel","quei"],ms:["quello","quegli"],mv:["quell’","quegli"],fc:["quella","quelle"],fv:["quell’","quelle"] };
const farChoices = [["quel","quello","quella","quell’"],["quei","quegli","quelle"]];

function nounReason(kind          , plural        ) {
  const gender = kind.startsWith("m") ? "männlich" : "weiblich";
  const start = kind.endsWith("v") ? "einem Vokal" : kind === "ms" ? "z, s + Konsonant, gn, ps oder x" : "einem gewöhnlichen Konsonanten";
  return `${gender}, ${plural ? "Plural" : "Singular"}, beginnt mit ${start}`;
}

for (const [idx, [kind, one, many]] of nouns.entries()) {
  for (const level of [1,2,3]         ) {
    for (const plural of [0,1]) {
      const word = plural ? many : one;
      for (const area of ["determinativi","indeterminativi"]         ) {
        const answer = artForms[area][kind][plural];
        const definite = area === "determinativi";
        const prompt = level === 3
          ? definite ? (plural ? `___ ${word} sono qui.` : `___ ${word} è qui.`)
            : (plural ? `Nell’aula ci sono ___ ${word}.` : `Nell’aula c’è ___ ${word}.`)
          : word;
        questions.push({
          id: `${area}-${idx}-${plural}-${level}`, area, level, prompt, answers: [answer],
          detail: one === many ? (plural ? "plurale" : "singolare") : undefined,
          instruction: level === 1 ? "Scegli l’articolo giusto." : level === 2 ? `Abbina il nome a un articolo ${definite ? "determinativo" : "indeterminativo"}.` : `Completa con l’articolo ${definite ? "determinativo" : "indeterminativo"}.`,
          choices: level < 3 ? artChoices[area][plural] : undefined,
          topic: plural ? "Pluralformen" : kind.endsWith("v") ? "Singular vor Vokal" : kind === "ms" ? "Singular vor z, s + Konsonant usw." : "Singular vor Konsonant",
          explanation: `«${word}» ist ${nounReason(kind, plural)}. Dazu passt «${answer}».`,
        });
      }
      for (const close of [true,false]) {
        const answer = (close ? near : far)[kind][plural];
        const place = close ? "qui" : "là";
        const choices = close ? [near.mc[plural], near.fc[plural], ...farChoices[plural]].filter((item) => item !== answer).slice(0,2) : farChoices[plural].filter((item) => item !== answer);
        questions.push({
          id: `dim-${idx}-${plural}-${level}-${Number(close)}`, area: "dimostrativi", level,
          instruction: level === 3 ? "Completa con la forma giusta di questo o quello." : "Scegli la forma giusta.",
          prompt: level === 3 ? `Guarda ${place}: ${plural ? "ci sono" : "c’è"} ___ ${word}.` : `___ ${word} ${place}`,
          detail: one === many ? (plural ? "plurale" : "singolare") : undefined,
          answers: close && !plural && kind.endsWith("v") ? [answer,"quest’"] : [answer],
          choices: level < 3 ? [answer, ...choices] : undefined,
          topic: close ? "questo und seine Formen" : plural ? "quello im Plural" : "quello im Singular",
          explanation: `«${place}» zeigt auf etwas ${close ? "in der Nähe" : "weiter weg"}. «${word}» ist ${nounReason(kind, plural)}. Deshalb passt «${answer}».`,
        });
      }
    }
  }
}

                
                              
                                            
                                     
  

const readings            = [
  {
    title: "La foto di gruppo",
    text: "Oggi la classe di Rocco fa una foto nel cortile. Ci sono ventidue alunni. Rocco porta una maglia verde e sta vicino all’albero. Nina è vicino a lui, con un cappello giallo. Il maestro scatta la foto alle dieci. Dopo la foto, Nina torna in aula perché ha dimenticato il diario sul banco.",
    facts: [
      ["Dove fanno la foto?", "Nel cortile.", "In palestra.", "In biblioteca."],
      ["Quanti alunni ci sono?", "Ventidue.", "Dodici.", "Venti."],
      ["Che cosa porta Nina?", "Un cappello giallo.", "Una maglia verde.", "Un cappello rosso."],
      ["A che ora scatta la foto il maestro?", "Alle dieci.", "Alle nove.", "Alle undici."],
    ],
    open: ["Perché Nina torna in aula?", "Perché ha dimenticato il diario.", [["diario"],["dimenticato","lasciato","prendere","cercare","riprendere"]]],
  },
  {
    title: "Martedì in biblioteca",
    text: "Il martedì, dopo la lezione di scienze, Lia va in biblioteca con suo cugino. Lia cerca un fumetto, suo cugino cerca un dizionario. Oggi restano lì fino alle quattro. Poi prendono l’autobus, perché fuori piove e le loro biciclette sono a casa.",
    facts: [
      ["Quando va Lia in biblioteca?", "Il martedì.", "Il lunedì.", "Il venerdì."],
      ["Con chi va Lia?", "Con suo cugino.", "Con sua sorella.", "Con la maestra."],
      ["Che cosa cerca Lia?", "Un fumetto.", "Un dizionario.", "Un quaderno."],
      ["Fino a che ora restano in biblioteca?", "Fino alle quattro.", "Fino alle cinque.", "Fino alle tre."],
    ],
    open: ["Perché prendono l’autobus?", "Perché piove e le biciclette sono a casa.", [["piove","pioggia","bicicletta","biciclette"]]],
  },
  {
    title: "Una gita a Poschiavo",
    text: "Sabato la famiglia di Gaia parte alle otto per Poschiavo. Sul treno Gaia legge una rivista e suo fratello guarda le montagne. A pranzo mangiano dei panini in un parco. Nel pomeriggio visitano un museo invece di andare al lago, perché fa troppo freddo.",
    facts: [
      ["Quando parte la famiglia?", "Sabato.", "Domenica.", "Venerdì."],
      ["Dove va la famiglia?", "A Poschiavo.", "A Coira.", "A Lugano."],
      ["Che cosa legge Gaia?", "Una rivista.", "Una lettera.", "Un libro."],
      ["Dove mangiano i panini?", "In un parco.", "Sul treno.", "Al museo."],
    ],
    open: ["Perché visitano il museo invece di andare al lago?", "Perché fa troppo freddo.", [["freddo"]]],
  },
  {
    title: "Il torneo di scuola",
    text: "A Coira, la scuola di Bruno organizza un torneo di calcio nel cortile. La squadra di Bruno ha sei giocatori. La partita inizia alle due, dopo il pranzo. Bruno osserva la prima partita dalla panchina perché gli fa male il piede. La sua amica Dina gioca e segna due gol.",
    facts: [
      ["Quale sport fanno?", "Calcio.", "Pallavolo.", "Pallacanestro."],
      ["Quanti giocatori ha la squadra?", "Sei.", "Quattro.", "Otto."],
      ["Quando inizia la partita?", "Alle due.", "A mezzogiorno.", "Alle tre."],
      ["Quanti gol segna Dina?", "Due.", "Tre.", "Uno."],
    ],
    open: ["Perché Bruno osserva dalla panchina?", "Perché gli fa male il piede.", [["piede"],["male","dolore","fatto","dolorante"]]],
  },
  {
    title: "La festa di Nino",
    text: "Mercoledì è il compleanno di Nino. Nino compie dodici anni e invita cinque amici a casa. Sul tavolo ci sono una torta alle mele, arance e dei biscotti. All’inizio i ragazzi giocano in giardino. Dopo la merenda entrano in casa perché comincia a piovere.",
    facts: [
      ["Quando è il compleanno?", "Mercoledì.", "Martedì.", "Giovedì."],
      ["Quanti anni compie Nino?", "Dodici.", "Undici.", "Tredici."],
      ["Quanti amici invita?", "Cinque.", "Quattro.", "Sei."],
      ["Dove giocano all’inizio?", "In giardino.", "In cucina.", "In camera."],
    ],
    open: ["Perché entrano in casa dopo la merenda?", "Perché comincia a piovere.", [["piovere","piove","pioggia"]]],
  },
  {
    title: "Il diario rosso",
    text: "Il giovedì Camilla arriva a scuola alle otto. Nello zaino ci sono due quaderni e una scatola di matite, ma il diario non c’è. Prima della lezione Camilla va in biblioteca. Il bibliotecario ha trovato il diario rosso sul tavolo, vicino alle riviste. Camilla dice grazie e torna in aula.",
    facts: [
      ["A che ora arriva Camilla?", "Alle otto.", "Alle nove.", "Alle sette."],
      ["Che cosa manca nello zaino?", "Il diario.", "Un quaderno.", "Le matite."],
      ["Di che colore è il diario?", "Rosso.", "Verde.", "Blu."],
      ["Chi ha trovato il diario?", "Il bibliotecario.", "La maestra.", "Una compagna."],
    ],
    open: ["Dove ha trovato il diario il bibliotecario? Indica un dettaglio.", "Sul tavolo, vicino alle riviste.", [["tavolo","riviste"]]],
  },
  {
    title: "Il mercatino",
    text: "Venerdì pomeriggio le classi di Ada e Luca preparano un mercatino. Ada mette tre torte sul suo tavolo. Luca vende delle cartoline: ognuna costa due franchi. All’inizio il mercatino è in cortile. Alle quattro si spostano in palestra perché fuori c’è molto vento.",
    facts: [
      ["Quando c’è il mercatino?", "Venerdì pomeriggio.", "Sabato mattina.", "Venerdì mattina."],
      ["Quante torte prepara Ada per il tavolo?", "Tre.", "Due.", "Quattro."],
      ["Che cosa vende Luca?", "Cartoline.", "Libri.", "Torte."],
      ["Quanto costa una cartolina?", "Due franchi.", "Un franco.", "Quattro franchi."],
    ],
    open: ["Perché si spostano in palestra?", "Perché fuori c’è molto vento.", [["vento"]]],
  },
  {
    title: "Il club del mercoledì",
    text: "Ogni mercoledì Sara e suo fratello vanno a un club di disegno. Il club inizia alle tre e mezza. Di solito Sara disegna animali, ma oggi deve preparare un cartello per la biblioteca. Usa solo il nero perché il pennarello blu è nell’astuccio di suo fratello, che oggi è malato.",
    facts: [
      ["Quale giorno vanno al club?", "Mercoledì.", "Giovedì.", "Venerdì."],
      ["A che ora inizia il club?", "Alle tre e mezza.", "Alle due e mezza.", "Alle quattro."],
      ["Che cosa disegna oggi Sara?", "Un cartello.", "Un animale.", "Una montagna."],
      ["Quale colore usa oggi?", "Il nero.", "Il blu.", "Il verde."],
    ],
    open: ["Perché oggi Sara non usa il pennarello blu?", "È nell’astuccio di suo fratello, che è malato.", [["astuccio","fratello","malato"]]],
  },
  {
    title: "Un sabato al museo",
    text: "Sabato alle nove Alma incontra Nico davanti al museo. Nella prima sala ci sono fotografie di montagna. Nella seconda sala ci sono dei filmati sugli animali. Alma e Nico restano nella seconda sala perché vogliono vedere il filmato sulle aquile. Alla fine passano dal negozio e comprano due cartoline.",
    facts: [
      ["Quando si incontrano Alma e Nico?", "Sabato alle nove.", "Sabato alle dieci.", "Domenica alle nove."],
      ["Dove si incontrano?", "Davanti al museo.", "In stazione.", "Davanti alla scuola."],
      ["Che cosa c’è nella prima sala?", "Fotografie di montagna.", "Un filmato sulle aquile.", "Un negozio."],
      ["Che cosa comprano alla fine?", "Due cartoline.", "Un libro.", "Due fotografie."],
    ],
    open: ["Perché restano nella seconda sala?", "Per vedere il filmato sulle aquile.", [["aquile","aquila"],["filmato","video","film","vedere","guardare"]]],
  },
  {
    title: "Una mattina in classe",
    text: "Elisa arriva in classe con un nuovo astuccio. Dentro ci sono cinque pennarelli, una gomma e un righello. La prima lezione è italiano e la maestra chiede di scrivere una domanda sul quaderno. Elisa usa una penna di Marta, perché nel suo astuccio ci sono colori ma non c’è una penna.",
    facts: [
      ["Che cosa ha Elisa di nuovo?", "Un astuccio.", "Un quaderno.", "Uno zaino."],
      ["Quanti pennarelli ci sono?", "Cinque.", "Tre.", "Sei."],
      ["Qual è la prima lezione?", "Italiano.", "Matematica.", "Musica."],
      ["Che cosa chiede la maestra di scrivere?", "Una domanda.", "Tre nomi.", "Una storia."],
    ],
    open: ["Perché Elisa usa una penna di Marta?", "Perché Elisa non ha una penna nell’astuccio.", [["penna"],["non","senza","manca","mancava","dimenticato"]]],
  },
  {
    title: "Le prove per il concerto",
    text: "La classe di Teo prepara un concerto per le famiglie. Le prove sono il lunedì e il giovedì, dopo le lezioni. Teo canta con Irene. Nel gruppo ci sono anche due chitarre e un flauto. Oggi la classe prova nell’aula di musica perché in palestra c’è una lezione di ginnastica.",
    facts: [
      ["Per chi preparano il concerto?", "Per le famiglie.", "Per i vicini.", "Per la squadra di calcio."],
      ["Quando fanno le prove?", "Il lunedì e il giovedì.", "Il martedì e il giovedì.", "Il lunedì e il venerdì."],
      ["Chi canta con Teo?", "Irene.", "Una maestra.", "Nessuno."],
      ["Quante chitarre ci sono?", "Due.", "Tre.", "Una."],
    ],
    open: ["Perché oggi fanno le prove nell’aula di musica?", "Perché in palestra c’è una lezione di ginnastica.", [["ginnastica","sport","educazione fisica"]]],
  },
  {
    title: "La merenda al parco",
    text: "Domenica Nora e Yari vanno al parco dopo pranzo. Nora porta delle mele e Yari porta un panino. Sotto un albero vedono un cane piccolo con un collare blu. Il cane aspetta la sua padrona vicino a una panchina. Nora e Yari mangiano vicino alla fontana perché le panchine sono bagnate.",
    facts: [
      ["Quando vanno al parco?", "Domenica dopo pranzo.", "Sabato dopo pranzo.", "Domenica prima di pranzo."],
      ["Che cosa porta Nora?", "Delle mele.", "Un panino.", "Delle arance."],
      ["Di che colore è il collare?", "Blu.", "Rosso.", "Verde."],
      ["Dove mangiano Nora e Yari?", "Vicino alla fontana.", "Sulla panchina.", "A casa."],
    ],
    open: ["Perché mangiano vicino alla fontana?", "Perché le panchine sono bagnate.", [["bagnate","bagnata","bagnato","piovuto"]]],
  },
];

for (const [index, { title, text, facts, open }] of readings.entries()) {
  const passage = { title, text };
  for (const [i, [prompt, answer, ...distractors]] of facts.entries()) {
    const level = i < 2 ? 1 : 2;
    questions.push({
      id: `lettura-${index}-${i}`, area: "lettura", level, passage,
      instruction: "Leggi il testo e scegli la risposta.", prompt, answers: [answer],
      choices: [answer, ...distractors], topic: i < 2 ? "Gezielt Informationen finden" : "Details im Text verstehen",
      explanation: `Die gesuchte Information im Text führt zur Antwort «${answer}».`,
    });
  }
  const [prompt, solution, accepts] = open;
  questions.push({
    id: `lettura-${index}-aperta`, area: "lettura", level: 3, passage,
    instruction: "Rispondi in italiano. Basta una frase breve.", prompt, answers: [solution],
    accepts, topic: "Offene Fragen auf Italienisch beantworten",
    explanation: `Vergleiche deine Antwort mit dem passenden Textdetail. Eine mögliche Antwort lautet: «${solution}»`,
  });
}

export const questionPool = questions;
export const questionsById = new Map(questions.map((question) => [question.id, question]));

export function shuffled   (values              ) {
  const copy = [...values];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const normal = (value        ) => value.toLocaleLowerCase("it")
  .normalize("NFC").trim().replace(/[‘’`´ʼ]/g, "'").replace(/\s*'\s*/g, "'")
  .replace(/\s+/g, " ").replace(/[.!?]+$/, "");

export function acceptsAnswer(question          , value        ) {
  const answer = normal(value);
  if (question.numeric) return question.answers.includes(answer.replace(/[ '’.,]/g, ""));
  if (question.answers.some((solution) => normal(solution) === answer)) return true;
  if (!question.accepts) return false;
  const words = answer.replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  const canonicalWords = words.normalize("NFD").replace(/\p{Diacritic}/gu, "");
  return question.accepts.every((alternatives) =>
    alternatives.some((term) => ` ${canonicalWords} `.includes(` ${term} `)),
  );
}

export function publicQuestion(question          )                 {
  const { id, area, level, instruction, prompt, detail, passage, choices, numeric } = question;
  return { id, area, level, instruction, prompt, detail, passage, numeric, choices: choices && shuffled(choices) };
}
