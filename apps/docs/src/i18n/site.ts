import type { Language } from './languages';

const labels = {
  'Main': ['Principale', 'Navigation principale', 'Principal'],
  'Manifesto': ['Manifesto', 'Manifeste', 'Manifiesto'],
  'Specification': ['Specifica', 'Spécification', 'Especificación'],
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
  'View full-size drawing of the Harbour Lights cassette': ['Ingrandisci il disegno della cassetta Harbour Lights', 'Agrandir le dessin de la cassette Harbour Lights', 'Ampliar el dibujo del casete Harbour Lights'],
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
