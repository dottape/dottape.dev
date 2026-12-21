import type { Language } from './languages';

// The 18 founding RFCs have fixed numeric post IDs in the DotTape board.
export function rfcDiscussion(rfc: string) {
  return 'https://community.dottape.dev/p/' + Number(rfc);
}

const labels = {
  'Vote and comment': ['Vota e commenta', 'Voter et commenter', 'Vota y comenta'],
  'Community discussions': ['Discussioni della community', 'Discussions de la communauté', 'Debates de la comunidad'],
  'Create a tape': ['Crea una cassetta', 'Créer une cassette', 'Crear una cinta'],
  'Main': ['Principale', 'Navigation principale', 'Principal'],
  'Community': ['Community', 'Communauté', 'Comunidad'],
  'Privacy notice': ['Informativa privacy', 'Politique de confidentialité', 'Aviso de privacidad'],
  'How to participate': ['Come partecipare', 'Comment participer', 'Cómo participar'],
  'Open discussion': ['Discussione aperta', 'Discussion ouverte', 'Debate abierto'],
  'Read RFC 0006': ['Leggi la RFC 0006', 'Lire la RFC 0006', 'Lee la RFC 0006'],
  'Discuss on Openheard': ['Discuti su Openheard', 'Participer sur Openheard', 'Participa en Openheard'],
  'One beat is cleared for streaming only. What should the buyer see before paying for the tape?': [
    'Un beat è autorizzato solo in streaming. Cosa dovrebbe vedere chi acquista la cassetta prima di pagare?',
    'Un beat est réservé à la diffusion en ligne. Que doit voir la personne qui achète la cassette avant de payer ?',
    'Una base solo permite la escucha en línea. ¿Qué debería ver quien compra la cinta antes de pagar?',
  ],
  'Manifesto': ['Manifesto', 'Manifeste', 'Manifiesto'],
  'Open questions': ['Questioni aperte', 'Questions ouvertes', 'Preguntas abiertas'],
  'Specification': ['Specifica', 'Spécification', 'Especificación'],
  'Developers': ['Sviluppatori', 'Développeurs', 'Desarrolladores'],
  'Developer portal': ['Portale sviluppatori', 'Portail développeurs', 'Portal para desarrolladores'],
  'Changelog': ['Novità', 'Nouveautés', 'Novedades'],
  'Roadmap': ['Piano di lavoro', 'Feuille de route', 'Hoja de ruta'],
  'Draft': ['Bozza', 'Projet', 'Borrador'],
  'Open music format': ['Formato musicale aperto', 'Format musical ouvert', 'Formato musical abierto'],
  'One story.': ['Una storia.', 'Une histoire.', 'Una historia.'],
  'Two sides.': ['Due lati.', 'Deux faces.', 'Dos caras.'],
  'The art of': ['L’arte di', 'L’art de', 'El arte de'],
  'choosing.': ['scegliere.', 'choisir.', 'elegir.'],
  'Leaving': ['Chi parte', 'À bord', 'Quien se va'],
  'Staying': ['Chi resta', 'Sur le quai', 'Quien se queda'],
  'Read the manifesto': ['Leggi il manifesto', 'Lire le manifeste', 'Leer el manifiesto'],
  'Explore the draft': ['Esplora la bozza', 'Explorer le projet', 'Explorar el borrador'],
  'Harbour Lights, front and side views. Side A follows the one who leaves. Side B follows the one who stays.': [
    'Harbour Lights, vista frontale e laterale. Il lato A segue chi parte. Il lato B segue chi resta.',
    'Harbour Lights, vues de face et de profil. La face A suit la personne qui part. La face B suit celle qui reste.',
    'Harbour Lights, vistas frontal y lateral. La cara A sigue a quien se va. La cara B sigue a quien se queda.',
  ],
  'Compact cassette': ['Musicassetta', 'Cassette audio', 'Casete compacto'],
  'Ref. only · mm': ['Indicativo · mm', 'Indicatif · mm', 'Referencia · mm'],
  'Document index': ['Indice dei documenti', 'Index des documents', 'Índice de documentos'],
  'Why choosing what to leave out matters.': ['Perché conta anche ciò che lasci fuori.', 'Pourquoi ce qu’on laisse de côté compte aussi.', 'Por qué también importa lo que dejas fuera.'],
  'Domain model': ['Modello di dominio', 'Modèle de domaine', 'Modelo de dominio'],
  'Follow a song from an artist’s album to a new mix.': ['Segui una canzone dall’album di un artista a un nuovo mix.', 'Suivez une chanson de l’album de l’artiste à un nouveau mix.', 'Sigue una canción desde el álbum del artista hasta una nueva mezcla.'],
  'Example & fixtures': ['Esempio e dati di prova', 'Exemple et jeux de test', 'Ejemplo y datos de prueba'],
  'Why a pause counts as part of the music.': ['Perché anche una pausa fa parte della musica.', 'Pourquoi une pause fait partie de la musique.', 'Por qué una pausa también forma parte de la música.'],
  'Decision register': ['Registro delle decisioni', 'Registre des décisions', 'Registro de decisiones'],
  'See what’s settled and what’s open.': ['Cosa è stato deciso e cosa resta da definire.', 'Ce qui est décidé et ce qui reste à débattre.', 'Qué se ha decidido y qué sigue pendiente.'],
  'Project': ['Progetto', 'Projet', 'Proyecto'],
  'Contributors': ['Chi contribuisce', 'Contributeurs', 'Colaboradores'],
  'Governance': ['Governance', 'Gouvernance', 'Gobernanza'],
  'DotTape is an open music format for albums and mixtapes. Choose each song with care. Hear how the story unfolds across two sides.': [
    'DotTape è un formato musicale aperto per album e mixtape. Scegli ogni brano con cura. Ascolta come si sviluppa la storia tra lato A e lato B.',
    'DotTape est un format musical ouvert pour les albums et les mixtapes. Choisissez chaque morceau avec soin. Écoutez l’histoire se déployer sur deux faces.',
    'DotTape es un formato musical abierto para álbumes y mixtapes. Elige cada canción con cuidado. Escucha cómo se desarrolla la historia a lo largo de las dos caras.',
  ],
} as const;

export const siteText = (lang: Language) => (key: keyof typeof labels) =>
  lang === 'en' ? key : labels[key][{ it: 0, fr: 1, es: 2 }[lang]];
