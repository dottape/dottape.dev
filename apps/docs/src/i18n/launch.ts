import type { Language } from './languages';

export const productHuntUrl = 'https://www.producthunt.com/products/dottape';

const copy = {
  en: {
    title: 'DotTape — Make a digital mixtape',
    description: 'Make a two-sided digital mixtape with a cover and booklet, play an example in Unstream and reserve your DotTape username.',
    headline: 'One story. Two sides.', format: 'Open digital cassette format',
    intro: 'Pick the opening track. Decide where to flip the tape. Add a cover and a booklet, then give someone a single .tape file.',
    make: 'Make a tape', listen: 'Play the demo',
    claim: 'Claim your .tape identity', join: 'Help shape DotTape',
    productHunt: 'DotTape on Product Hunt',
    invitation: 'What should happen when you flip a tape halfway through a song? Bring a listening story, share an experiment or help test a proposal.',
    discussion: 'Discuss the RFCs', roadmap: 'Follow the roadmap', ideas: 'Suggest an idea',
    showcase: 'Share a creation', openFormat: 'Read the v0.2 draft', developers: 'Compare implementations',
  },
  it: {
    title: 'DotTape — Crea una compilation digitale',
    description: 'Crea una cassetta digitale a due lati con copertina e libretto, ascolta un esempio su Unstream e prenota il tuo nome utente DotTape.',
    headline: 'Una storia. Due lati.', format: 'Formato aperto per cassette digitali',
    intro: 'Scegli il brano di apertura. Decidi quando girare la cassetta. Aggiungi copertina e libretto, poi regala a qualcuno un unico file .tape.',
    make: 'Crea una cassetta', listen: 'Ascolta la demo',
    claim: 'Scegli la tua identità .tape', join: 'Contribuisci a DotTape',
    productHunt: 'DotTape su Product Hunt',
    invitation: 'Cosa dovrebbe succedere quando giri la cassetta a metà di un brano? Racconta un’esperienza di ascolto, condividi un esperimento o prova una delle proposte.',
    discussion: 'Discuti le RFC', roadmap: 'Segui la roadmap', ideas: 'Proponi un’idea',
    showcase: 'Condividi una creazione', openFormat: 'Leggi la bozza v0.2', developers: 'Confronta le implementazioni',
  },
  fr: {
    title: 'DotTape — Créez une compilation numérique',
    description: 'Créez une cassette numérique à deux faces avec sa pochette et son livret, écoutez un exemple sur Unstream et réservez votre identifiant DotTape.',
    headline: 'Une histoire. Deux faces.', format: 'Format ouvert de cassette numérique',
    intro: 'Choisissez le premier morceau et le moment de retourner la cassette. Ajoutez une pochette et un livret, puis offrez le tout dans un seul fichier .tape.',
    make: 'Créer une cassette', listen: 'Écouter la démo',
    claim: 'Choisissez votre identité .tape', join: 'Participez à DotTape',
    productHunt: 'DotTape sur Product Hunt',
    invitation: 'Que devrait-il se passer si vous retournez la cassette au milieu d’un morceau ? Racontez une écoute, partagez une expérience ou testez une proposition.',
    discussion: 'Discuter des RFC', roadmap: 'Suivre la feuille de route', ideas: 'Proposer une idée',
    showcase: 'Partager une création', openFormat: 'Lire la version préliminaire v0.2', developers: 'Comparer les implémentations',
  },
  es: {
    title: 'DotTape — Crea una recopilación digital',
    description: 'Crea una cinta digital de dos caras con portada y libreto, escucha un ejemplo en Unstream y reserva tu nombre de usuario en DotTape.',
    headline: 'Una historia. Dos caras.', format: 'Formato abierto de casete digital',
    intro: 'Elige la primera canción. Decide cuándo darle la vuelta a la cinta. Añade una portada y un libreto, y regala todo en un solo archivo .tape.',
    make: 'Crear una cinta', listen: 'Escuchar la demo',
    claim: 'Elige tu identidad .tape', join: 'Participa en DotTape',
    productHunt: 'DotTape en Product Hunt',
    invitation: '¿Qué debería pasar si das la vuelta a la cinta en mitad de una canción? Cuéntanos tu experiencia, comparte un experimento o prueba una propuesta.',
    discussion: 'Debatir las RFC', roadmap: 'Seguir la hoja de ruta', ideas: 'Proponer una idea',
    showcase: 'Compartir una creación', openFormat: 'Leer el borrador v0.2', developers: 'Comparar implementaciones',
  },
};
export const launchText = (lang: Language) => copy[lang];
