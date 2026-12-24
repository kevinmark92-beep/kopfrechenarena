// Die Karte steckt in der Eihülle. Daraus folgt nichts über die Fortpflanzung.
const words=`der Steinbock|the alpine ibex|lo stambecco
das Murmeltier|the marmot|la marmotta
die Gämse|the chamois|il camoscio
der Luchs|the lynx|la lince
der Wolf|the wolf|il lupo
der Braunbär|the brown bear|l’orso bruno
der Rotfuchs|the red fox|la volpe rossa
das Reh|the roe deer|il capriolo
der Rothirsch|the red deer|il cervo
der Dachs|the badger|il tasso
der Igel|the hedgehog|il riccio
der Biber|the beaver|il castoro
das Eichhörnchen|the squirrel|lo scoiattolo
das Wildschwein|the wild boar|il cinghiale
das Kaninchen|the rabbit|il coniglio
der Feldhase|the European hare|la lepre europea
der Maulwurf|the mole|la talpa
die Fledermaus|the bat|il pipistrello
die Maus|the mouse|il topo
der Fischotter|the otter|la lontra
die Kuh|the cow|la mucca
das Pferd|the horse|il cavallo
der Esel|the donkey|l’asino
das Schaf|the sheep|la pecora
die Ziege|the goat|la capra
das Schwein|the pig|il maiale
der Hund|the dog|il cane
die Katze|the cat|il gatto
das Meerschweinchen|the guinea pig|il porcellino d’India
der Hamster|the hamster|il criceto
der Steinadler|the golden eagle|l’aquila reale
der Bartgeier|the bearded vulture|il gipeto
der Uhu|the eagle owl|il gufo reale
die Amsel|the blackbird|il merlo
das Rotkehlchen|the robin|il pettirosso
der Spatz|the sparrow|il passero
der Specht|the woodpecker|il picchio
die Schwalbe|the swallow|la rondine
der Kuckuck|the cuckoo|il cuculo
der Rabe|the raven|il corvo
die Taube|the pigeon|il piccione
die Ente|the duck|l’anatra
der Schwan|the swan|il cigno
die Gans|the goose|l’oca
der Storch|the stork|la cicogna
der Pfau|the peacock|il pavone
der Papagei|the parrot|il pappagallo
der Strauss|the ostrich|lo struzzo
der Pinguin|the penguin|il pinguino
der Flamingo|the flamingo|il fenicottero
die Schlange|the snake|il serpente
die Eidechse|the lizard|la lucertola
das Krokodil|the crocodile|il coccodrillo
das Chamäleon|the chameleon|il camaleonte
die Meeresschildkröte|the sea turtle|la tartaruga marina
der Frosch|the frog|la rana
die Kröte|the toad|il rospo
der Feuersalamander|the fire salamander|la salamandra pezzata
der Axolotl|the axolotl|l’axolotl
der Molch|the newt|il tritone
der Delfin|the dolphin|il delfino
der Blauwal|the blue whale|la balenottera azzurra
der Hai|the shark|lo squalo
der Oktopus|the octopus|il polpo
das Seepferdchen|the seahorse|il cavalluccio marino
die Qualle|the jellyfish|la medusa
der Seestern|the starfish|la stella marina
die Krabbe|the crab|il granchio
die Robbe|the seal|la foca
das Walross|the walrus|il tricheco
die Forelle|the trout|la trota
der Lachs|the salmon|il salmone
die Biene|the bee|l’ape
die Wespe|the wasp|la vespa
der Schmetterling|the butterfly|la farfalla
die Ameise|the ant|la formica
der Marienkäfer|the ladybird|la coccinella
die Libelle|the dragonfly|la libellula
die Spinne|the spider|il ragno
die Schnecke|the snail|la chiocciola
der Elefant|the elephant|l’elefante
der Löwe|the lion|il leone
das Zebra|the zebra|la zebra
die Giraffe|the giraffe|la giraffa
das Nashorn|the rhinoceros|il rinoceronte
das Flusspferd|the hippopotamus|l’ippopotamo
der Gepard|the cheetah|il ghepardo
der Leopard|the leopard|il leopardo
der Gorilla|the gorilla|il gorilla
der Schimpanse|the chimpanzee|lo scimpanzé
der Tiger|the tiger|la tigre
der Schneeleopard|the snow leopard|il leopardo delle nevi
der Grosse Panda|the giant panda|il panda gigante
das Känguru|the kangaroo|il canguro
der Koala|the koala|il koala
das Schnabeltier|the platypus|l’ornitorinco
der Eisbär|the polar bear|l’orso polare
das Rentier|the reindeer|la renna
der Polarfuchs|the arctic fox|la volpe artica
der Narwal|the narwhal|il narvalo`
export const animals=words.split('\n').map(l=>l.split('|'))
export function collectionKey(s){
 if(s.game==='mountain')return 'mountain'+s.peak
 if(s.game==='boss')return 'boss'+s.monster
 if(s.game==='egg')return 'egg'+s.animal
 return s.game
}

export function animalWords(subject,album,portion){
  return animals.flatMap(([translation,en,it],i)=>album===null||Object.hasOwn(album,'egg'+i)?
    [{id:'animal-'+subject+'-'+i,animal:true,word:subject==='english'?en:it,translation,portion,subject}]:[])
}
