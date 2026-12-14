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
  'Inspired by the audio cassette,': ['Ispirato alla musicassetta,', 'Inspiré de la cassette audio,', 'Inspirado en el casete,'],
  'gives artists and curators two finite sides to tell a story.': [
    'offre ad artisti e curatori due lati di durata limitata per raccontare una storia.',
    'offre aux artistes et aux personnes qui composent des sélections deux faces de durée limitée pour raconter une histoire.',
    'ofrece a artistas y a quienes seleccionan la música dos caras de duración limitada para contar una historia.',
  ],
  'Making a concept album or a mixtape means choosing what’s essential. When Side A ends, the choice is yours. Turn it over, listen again or let the last song linger.': [
    'Creare un concept album o un mixtape significa scegliere l’essenziale. Quando finisce il lato A, decidi tu se girare la cassetta, riascoltare o lasciare che l’ultima canzone risuoni ancora.',
    'Composer un album concept ou une mixtape, c’est choisir l’essentiel. À la fin de la face A, à vous de retourner la cassette, de réécouter ou de laisser résonner la dernière chanson.',
    'Crear un álbum conceptual o una mixtape significa elegir lo esencial. Al terminar la cara A, tú decides si le das la vuelta, vuelves a escucharla o dejas que resuene la última canción.',
  ],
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
  'How a concept album and a mixtape tell their stories.': ['Come un concept album e un mixtape raccontano le loro storie.', 'Comment un album concept et une mixtape racontent leur histoire.', 'Cómo cuentan sus historias un álbum conceptual y una mixtape.'],
  'Domain model': ['Modello di dominio', 'Modèle de domaine', 'Modelo de dominio'],
  'Follow a song from an artist’s album to a new mix.': ['Segui una canzone dall’album di un artista a un nuovo mix.', 'Suivez une chanson de l’album de l’artiste à un nouveau mix.', 'Sigue una canción desde el álbum del artista hasta una nueva mezcla.'],
  'Example & fixtures': ['Esempio e dati di prova', 'Exemple et jeux de test', 'Ejemplo y datos de prueba'],
  'Why a pause counts as part of the music.': ['Perché anche una pausa fa parte della musica.', 'Pourquoi une pause fait partie de la musique.', 'Por qué una pausa también forma parte de la música.'],
  'Decision register': ['Registro delle decisioni', 'Registre des décisions', 'Registro de decisiones'],
  'See what’s settled and what’s open.': ['Cosa è stato deciso e cosa resta da definire.', 'Ce qui est décidé et ce qui reste à débattre.', 'Qué se ha decidido y qué sigue pendiente.'],
  'Project': ['Progetto', 'Projet', 'Proyecto'],
  'Contributors': ['Chi contribuisce', 'Contributeurs', 'Colaboradores'],
  'Governance': ['Governance', 'Gouvernance', 'Gobernanza'],
  'Inspired by the audio cassette, DotTape is an open music format for original albums and curated mixtapes. Tell a story across Side A and Side B.': [
    'DotTape è un formato musicale aperto ispirato alla musicassetta per album originali e mixtape. Racconta una storia tra lato A e lato B.',
    'DotTape est un format musical ouvert inspiré de la cassette audio, pour les albums originaux et les mixtapes. Racontez une histoire entre la face A et la face B.',
    'DotTape es un formato musical abierto inspirado en el casete para álbumes originales y mixtapes. Cuenta una historia entre la cara A y la cara B.',
  ],
} as const;

export const siteText = (lang: Language) => (key: keyof typeof labels) =>
  lang === 'en' ? key : labels[key][{ it: 0, fr: 1, es: 2 }[lang]];
