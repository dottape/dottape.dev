import type { Language } from './languages';

type Home = {
  kits: string;
  summary: string;
  motivation: string;
  audience: string;
  purpose: string;
  roles: { artists: [string, string]; curators: [string, string]; listeners: [string, string] };
  sides: string;
  departure: string;
  reply: string;
  independence: string;
  portability: string;
};

export const home: Record<Language, Home> = {
  en: {
    kits: 'Developer kits',
    summary: 'You can listen for hours without choosing a single song. You can know a song by heart and never have heard the album.',
    motivation: 'We started DotTape because choosing music takes practice, at any age. And because some stories only come through when you listen to the whole record.',
    audience: 'For anyone who loves music.',
    purpose: 'Having a lifetime of music within reach is a gift. When an algorithm always picks the next song, we get fewer chances to trust our own ears. A .tape gives an album or a mixtape a fixed amount of time. What we do with it is up to us.',
    roles: {
      artists: ['Artists', 'You wrote a concept album. You spent months getting the transition between two songs just right. Let people hear the album in that order, with the silence you left between songs and the words you put in the booklet.'],
      curators: ['Curators', 'A mixtape for an audience of one counts too. You have four minutes left and two songs you love. You play them both again, thinking of the person you’re making the tape for. Which one says what you wanted to tell them?'],
      listeners: ['Listeners', 'You decide which record gets your evening. Follow it from the first note to the last and you might hear a familiar song differently. When it ends, you decide what comes next.'],
    },
    sides: 'A .tape is a digital cassette. You have 15, 30 or 45 minutes on each side to shape an album or a mixtape. On Harbour Lights, turning the tape changes who tells the story.',
    departure: 'Side A of Harbour Lights ends on the ferry. A guitar plays a few notes, then the ship’s horn sounds.',
    reply: 'You hear the same horn from the pier, much further away. The person who stayed behind sings the guitar melody. Now you hear the words they couldn’t say at the dock.',
    independence: 'A record can outlive a shop.',
    portability: 'We chose an independent open standard so artists can take their work to another distributor and listeners can choose a compatible player. The songs, artwork, lyrics and credits travel together in one file.',
  },
  it: {
    kits: 'Kit per sviluppatori',
    summary: 'Puoi ascoltare musica per ore senza scegliere un solo brano. E conoscere a memoria una canzone senza aver mai ascoltato il disco.',
    motivation: 'DotTape nasce perché scegliere è una capacità che si coltiva, a ogni età. E perché certe storie le scopri solo ascoltando un disco dall’inizio alla fine.',
    audience: 'Per chi ama la musica.',
    purpose: 'Avere tutta questa musica a portata di mano è una conquista. Se a scegliere la prossima canzone è sempre un algoritmo, quando coltiviamo il nostro gusto? Con .tape un album o un mixtape ha un tempo definito. Come usarlo torna a dipendere da noi.',
    roles: {
      artists: ['Per gli artisti', 'Hai scritto un concept album. Per mesi hai lavorato al passaggio fra due brani. Chi ascolta può scoprire il disco nell’ordine che hai pensato, con il silenzio che hai lasciato tra due canzoni e le parole che hai affidato al libretto.'],
      curators: ['Per i curatori', 'Anche un mixtape dedicato a una sola persona è un gesto di cura. Ti restano quattro minuti e due canzoni che ami. Le riascolti pensando a lei. Quale dice quello che vorresti dirle?'],
      listeners: ['Per chi ascolta', 'Decidi tu a quale disco dedicare la serata. Se lo segui dalla prima all’ultima nota, persino la canzone che conosci a memoria può cambiare significato. Quando finisce, sta a te decidere cosa viene dopo.'],
    },
    sides: 'Come su una musicassetta, hai 15, 30 o 45 minuti per lato. In Harbour Lights, quando giri la cassetta cambia la voce che racconta la storia.',
    departure: 'Il lato A di Harbour Lights finisce a bordo del traghetto. Una chitarra accenna una melodia, poi suona la sirena.',
    reply: 'Dal molo senti la stessa sirena, ora lontana. Chi è rimasto canta la melodia della chitarra. Adesso quella melodia ha le parole che mancavano al saluto.',
    independence: 'Un disco può durare più del negozio che lo vende.',
    portability: 'Abbiamo scelto uno standard aperto e indipendente perché gli artisti possano cambiare distributore e chi ascolta possa scegliere il proprio lettore compatibile. Le canzoni, la copertina, i testi e i crediti viaggiano insieme in un solo file.',
  },
  fr: {
    kits: 'Kits de développement',
    summary: 'On peut écouter de la musique pendant des heures sans choisir un seul morceau. Et connaître une chanson par cœur sans avoir jamais écouté l’album.',
    motivation: 'Nous avons créé DotTape parce que la capacité de choisir se cultive à tout âge. Et parce que certaines histoires se révèlent quand on écoute un disque du début à la fin.',
    audience: 'Pour qui aime la musique.',
    purpose: 'Avoir tant de musique à portée de main est une chance. Si un algorithme choisit toujours le morceau suivant, quand apprend-on à faire confiance à son oreille ? Avec .tape, un album ou une mixtape a une durée limitée. À nous de décider comment employer ce temps.',
    roles: {
      artists: ['Pour les artistes', 'Vous avez écrit un album concept. Vous avez passé des mois à travailler la transition entre deux morceaux. Votre public peut découvrir le disque dans l’ordre que vous avez imaginé, avec le silence entre deux chansons et les mots que vous avez confiés au livret.'],
      curators: ['Pour qui compose une mixtape', 'Une mixtape peut s’adresser à une seule personne. Il reste quatre minutes et vous aimez deux chansons. Vous les réécoutez en pensant à la personne à qui vous destinez la cassette. Laquelle lui dira ce que vous vouliez lui dire ?'],
      listeners: ['Pour qui écoute', 'À vous de choisir le disque auquel vous consacrerez la soirée. En l’écoutant de la première à la dernière note, vous entendrez peut-être autrement cette chanson que vous connaissez par cœur. À la fin, vous décidez de la suite.'],
    },
    sides: 'Une .tape est une cassette numérique. Vous avez 15, 30 ou 45 minutes par face pour composer un album ou une mixtape. Dans Harbour Lights, quand vous retournez la cassette, le récit change de voix.',
    departure: 'La face A de Harbour Lights se termine à bord du ferry. Une guitare esquisse une mélodie, puis la sirène retentit.',
    reply: 'Depuis le quai, on entend la même sirène, au loin. La personne restée à terre chante la mélodie de la guitare. Elle y met les mots qui lui ont manqué au moment du départ.',
    independence: 'Un disque peut survivre à la boutique qui le vend.',
    portability: 'Nous avons choisi un standard ouvert et indépendant pour que les artistes puissent changer de distributeur et que le public puisse choisir son lecteur compatible. Les chansons, la pochette, les paroles et les crédits voyagent dans un même fichier.',
  },
  es: {
    kits: 'Kits de desarrollo',
    summary: 'Puedes escuchar música durante horas sin elegir una sola canción. Y saberte de memoria un tema sin haber escuchado nunca el disco.',
    motivation: 'DotTape nació porque la capacidad de elegir se cultiva a cualquier edad. Y porque hay historias que solo descubres al escuchar un disco de principio a fin.',
    audience: 'Para quienes aman la música.',
    purpose: 'Tener tanta música al alcance de la mano es una conquista. Si un algoritmo elige siempre la siguiente canción, ¿cuándo cultivamos nuestro propio gusto? Con .tape, un álbum o una mixtape tiene una duración limitada. En nuestras manos está decidir cómo aprovechar ese tiempo.',
    roles: {
      artists: ['Para artistas', 'Has escrito un álbum conceptual. Has dedicado meses a la transición entre dos canciones. Tu público puede descubrir el disco en el orden que imaginaste, con el silencio que dejaste entre dos canciones y las palabras que escribiste en el libreto.'],
      curators: ['Para quienes preparan mixtapes', 'Una mixtape puede estar dedicada a una sola persona. Te quedan cuatro minutos y dos canciones que te encantan. Vuelves a escucharlas pensando en la persona para la que preparas la cinta. ¿Cuál de las dos le dice lo que querías decirle?'],
      listeners: ['Para quienes escuchan', 'Tú eliges a qué disco dedicar la tarde. Si lo escuchas de la primera a la última nota, hasta esa canción que te sabes de memoria puede cobrar otro sentido. Cuando termina, tú decides qué viene después.'],
    },
    sides: 'Una .tape es un casete digital. Tienes 15, 30 o 45 minutos por cara para dar forma a un álbum o a una mixtape. En Harbour Lights, al darle la vuelta a la cinta cambia la voz que cuenta la historia.',
    departure: 'La cara A de Harbour Lights termina a bordo del ferry. Una guitarra esboza una melodía y luego suena la sirena.',
    reply: 'Desde el muelle oyes la misma sirena, ahora lejana. Quien se quedó canta la melodía de la guitarra con las palabras que no encontró al despedirse.',
    independence: 'Un disco puede durar más que la tienda que lo vende.',
    portability: 'Elegimos un estándar abierto e independiente para que los artistas puedan cambiar de distribuidora y quienes escuchan puedan elegir su reproductor compatible. Las canciones, la portada, las letras y los créditos viajan en un solo archivo.',
  },
};
