Warning: file was declared with const; use let for reassignable variables.
export const areas = [
  { id: "verbi", title: "I verbi al presente", hint: "Coniuga i verbi al presente.", hue: "mint", icon: "verb" },
  { id: "esserci", title: "C’è e ci sono", hint: "Completa le frasi al singolare e al plurale.", hue: "blue", icon: "pin" },
  { id: "numeri", title: "I numeri", hint: "Scrivi i numeri fino a un milione.", hue: "peach", icon: "number" },
  { id: "determinativi", title: "Gli articoli determinativi", hint: "Scegli tra il, lo, la e le altre forme.", hue: "lilac", icon: "type" },
  { id: "indeterminativi", title: "Gli articoli indeterminativi", hint: "Abbina i nomi agli articoli.", hue: "pink", icon: "layers" },
  { id: "dimostrativi", title: "I dimostrativi", hint: "Usa questo e quello nelle loro forme.", hue: "mint", icon: "hand" },
  { id: "lettura", title: "Lettura", hint: "Leggi un testo e rispondi alle domande.", hue: "blue", icon: "book" },
  { id: "misto", title: "Allenamento misto", hint: "Preparati alla verifica dell’Unità 3.", hue: "peach", icon: "shuffle" },
  { id: "ripasso", title: "Missione di ripasso", hint: "Riprova gli esercizi che ti hanno messo in difficoltà.", hue: "lilac", icon: "repeat" },
]         ;

export const verbGroups = [
  ["tutti", "Misto"], ["are", "−are"], ["ere", "−ere"], ["ire", "−ire"],
  ["essere", "essere"], ["avere", "avere"], ["stare", "stare"],
]         ;

export const levels = [
  { id: 1, title: "Con aiuto", description: "Mit Auswahl und kurzen Sätzen" },
  { id: 2, title: "Da solo", description: "Selbstständig mit vertrauten Beispielen" },
  { id: 3, title: "Sfida", description: "Anspruchsvollere Sätze und eigene Antworten" },
]         ;

export const theory                           = {
  verbi: [
    "Welches Subjekt gehört zum Verb? Io (ich), tu (du), lui/lei (er/sie), noi (wir), voi (ihr), loro (sie). Ein einzelner Name steht für lui oder lei. Mehrere Namen stehen für loro.",
    "Entferne bei regelmässigen Verben −are, −ere oder −ire und hänge die passende Endung an. In der Tabelle stehen die Formen immer in der Reihenfolge io, tu, lui/lei, noi, voi, loro.",
    "Essere (sein), avere (haben) und stare (sich befinden / sich fühlen) haben eigene Formen."
  ],
  esserci: [
    "C’è verwendest du vor einem Nomen im Singular: Sul banco c’è un quaderno.",
    "Ci sono verwendest du vor einem Nomen im Plural: Sul banco ci sono tre quaderni.",
    "Für die Verneinung stellst du non direkt davor: non c’è und non ci sono."
  ],
  numeri: [
    "Zahlen bis 999’999 schreibst du als ein Wort. Vor uno und otto verlieren die Zehner ihren letzten Vokal, zum Beispiel ventuno und trentotto.",
    "100 heisst cento, 1’000 heisst mille. Bei mehreren Tausend verwendest du −mila, zum Beispiel tremilaseicento.",
    "833 heisst ottocentotrentatré. Zusammengesetzte Zahlen, die auf tre enden, erhalten den Akzent é. 1’000’000 schreibst du getrennt: un milione."
  ],
  determinativi: [
    "Bestimmte Artikel entsprechen der, die oder das. Wähle die Form nach Geschlecht, Anzahl und Wortanfang.",
    "Männlich: il / i vor den meisten Konsonanten, lo / gli vor z, s + Konsonant, gn, ps oder x, l’ / gli vor einem Vokal.",
    "Weiblich: la / le vor einem Konsonanten, l’ / le vor einem Vokal."
  ],
  indeterminativi: [
    "Unbestimmte Artikel entsprechen im Singular ein oder eine. Die Pluralformen dei, degli und delle drücken eine unbestimmte Menge aus.",
    "Männlich: un auch vor einem Vokal. Uno steht vor z, s + Konsonant, gn, ps oder x. Im Plural wird il zu dei und lo oder l’ zu degli.",
    "Weiblich: una vor einem Konsonanten, un’ vor einem Vokal. Im Plural steht immer delle."
  ],
  dimostrativi: [
    "Questo (dieser hier) zeigt auf etwas in der Nähe. Verwende questo, questa, questi, queste. Vor einem Vokal sind quest’ und die volle Singularform möglich.",
    "Quello (jener dort) zeigt auf etwas weiter weg. Seine Formen richten sich vor einem Nomen nach dem bestimmten Artikel: il → quel, lo → quello, l’ → quell’, la → quella, i → quei, gli → quegli, le → quelle.",
    "Beispiele: qui questo pallone, queste carte. Là quel pallone, quegli alberi, quelle carte."
  ],
  lettura: [
    "Lies zuerst die Frage und suche dann im Text nach Namen, Orten, Zahlen oder Wörtern wie perché und quando.",
    "Bei einer offenen Frage reicht eine kurze, verständliche Antwort auf Italienisch."
  ],
  misto: [
    "Wie in der Probeprüfung kombinierst du Verbformen, c’è und ci sono, Zahlen, Artikel sowie Leseverstehen. Du kannst die Regeln der einzelnen Bereiche jederzeit nachschlagen."
  ],
  ripasso: [
    "Hier erscheinen offene Fehler aus deinen Trainings. Mit einer richtigen Antwort schliesst du den Fehler für diese Aufgabe ab."
  ]
};

export const conjugation = [
  ["−are", "parlare", "parlo", "parli", "parla", "parliamo", "parlate", "parlano"],
  ["−ere", "vendere", "vendo", "vendi", "vende", "vendiamo", "vendete", "vendono"],
  ["−ire", "partire", "parto", "parti", "parte", "partiamo", "partite", "partono"],
  ["essere", "essere", "sono", "sei", "è", "siamo", "siete", "sono"],
  ["avere", "avere", "ho", "hai", "ha", "abbiamo", "avete", "hanno"],
  ["stare", "stare", "sto", "stai", "sta", "stiamo", "state", "stanno"],
];

                                                
                                                                
                              
                              
                                                                                    
                                                                                 
                    
  
                                                                         
                                                                                                                            
                            
                                                                                                                             
                                                           
  
                                               
                                                                                                                    
