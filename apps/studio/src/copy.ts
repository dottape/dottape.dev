export const languages = { en: 'English', it: 'Italiano', fr: 'Français', es: 'Español' };
export type Language = keyof typeof languages;
export const codes = Object.keys(languages) as Language[];
export const path = (lang: Language) => lang === 'en' ? '/' : '/' + lang + '/';

const phrases = {
  edition: ['Edition', 'Edizione', 'Édition', 'Edición'],
  sequence: ['Track order', 'Ordine dei brani', 'Ordre des pistes', 'Orden de pistas'],
  export: ['Export', 'Esportazione', 'Exportation', 'Exportación'],
  language: ['Language', 'Lingua', 'Langue', 'Idioma'],
  heading: ['Make a tape.', 'Crea una cassetta.', 'Créez une cassette.', 'Crea una cinta.'],
  intro: [
    'Give it a name, arrange your songs on two sides and download a .tape file.',
    'Dalle un nome, disponi i brani sui due lati e scarica il file .tape.',
    'Donnez-lui un nom, répartissez vos morceaux sur les deux faces et téléchargez le fichier .tape.',
    'Ponle un nombre, reparte tus canciones entre las dos caras y descarga el archivo .tape.'
  ],
  local: ['Audio stays on this device', 'L’audio resta sul dispositivo', 'L’audio reste sur cet appareil', 'El audio se queda en este dispositivo'],
  title: ['Tape title', 'Titolo della cassetta', 'Titre de la cassette', 'Título de la cinta'],
  untitled: ['Untitled', 'Senza titolo', 'Sans titre', 'Sin título'],
  artist: ['Artist or publisher', 'Artista o etichetta', 'Artiste ou label', 'Artista o sello'],
  name: ['Your name or alias', 'Nome o pseudonimo', 'Nom ou pseudonyme', 'Nombre o seudónimo'],
  length: ['Length', 'Durata', 'Durée', 'Duración'],
  perSide: ['min per side', 'min per lato', 'min par face', 'min por cara'],
  audio: ['Audio quality', 'Qualità audio', 'Qualité audio', 'Calidad de audio'],
  stereo: ['Music · v0.1 WAV', 'Musica · v0.1 WAV', 'Musique · v0.1 WAV', 'Música · v0.1 WAV'],
  mono: ['Mono · v0.1 WAV', 'Mono · v0.1 WAV', 'Mono · v0.1 WAV', 'Mono · v0.1 WAV'],
  portable: ['Stereo · Opus v0.2 (test)', 'Stereo · Opus v0.2 (test)', 'Stéréo · Opus v0.2 (test)', 'Estéreo · Opus v0.2 (prueba)'],
  portableHint: [
    'Up to 90 min in stereo on a C90. Opus compression reduces quality. Open it in Playground or Unstream. Older v0.1 players cannot read it.',
    'Fino a 90 min in stereo su una C90. La compressione Opus riduce la qualità. Apri il file nel Playground o in Unstream. I vecchi lettori v0.1 non lo leggono.',
    'Jusqu’à 90 min en stéréo sur une C90. La compression Opus réduit la qualité. Ouvrez le fichier dans le Playground ou Unstream. Les anciens lecteurs v0.1 ne le lisent pas.',
    'Hasta 90 min en estéreo en una C90. La compresión Opus reduce la calidad. Abre el archivo en Playground o Unstream. Los reproductores antiguos v0.1 no lo leen.'
  ],
  portableNote: [
    'Local test only. A temporary key seals this file. It does not verify the artist or grant distribution rights.',
    'Solo per prove locali. Una chiave temporanea firma il file. Non verifica l’artista e non concede diritti di distribuzione.',
    'Essai local uniquement. Une clé temporaire signe le fichier. Elle ne vérifie pas l’artiste et ne donne aucun droit de diffusion.',
    'Solo para pruebas locales. Una clave temporal firma el archivo. No verifica al artista ni concede derechos de distribución.'
  ],
  portableDone: ['Experimental file created.', 'File sperimentale creato.', 'Fichier expérimental créé.', 'Archivo experimental creado.'],
  unavailable: ['Opus export unavailable in this browser.', 'Questo browser non supporta l’esportazione Opus.', 'Export Opus indisponible dans ce navigateur.', 'Este navegador no permite exportar a Opus.'],
  settings: ['Export options', 'Opzioni di esportazione', 'Options d’export', 'Opciones de exportación'],
  auto: ['Automatic', 'Automatico', 'Automatique', 'Automático'],
  automatic: [
    'Drop in WAV, MP3 or other supported audio. Studio converts each track on this device.',
    'Aggiungi WAV, MP3 o altri file audio supportati. Studio converte ogni brano sul dispositivo.',
    'Ajoutez des WAV, MP3 ou autres fichiers audio compatibles. Studio convertit chaque morceau sur cet appareil.',
    'Añade WAV, MP3 u otros archivos de audio compatibles. Studio convierte cada canción en este dispositivo.'
  ],
  quality: [
    'Automatic uses WAV for v0.1 players. If it gets too large, Studio switches to experimental stereo Opus when available. Choose mono for long tapes on v0.1 players.',
    'In automatico Studio usa WAV per i lettori v0.1. Se il file è troppo grande passa a Opus stereo sperimentale, quando disponibile. Per le cassette lunghe sui lettori v0.1 scegli mono.',
    'En mode automatique, Studio utilise le WAV pour les lecteurs v0.1. Si le fichier est trop grand, il passe à Opus stéréo expérimental si disponible. Choisissez mono pour les longues cassettes sur les lecteurs v0.1.',
    'En modo automático, Studio usa WAV para los reproductores v0.1. Si el archivo es demasiado grande, cambia a Opus estéreo experimental si está disponible. Para cintas largas en los reproductores v0.1 elige mono.'
  ],
  side: ['Side', 'Lato', 'Face', 'Cara'],
  left: ['left', 'disponibili', 'disponibles', 'disponibles'],
  over: ['over', 'in eccesso', 'en trop', 'de más'],
  add: ['Add tracks', 'Aggiungi brani', 'Ajouter des morceaux', 'Añadir canciones'],
  drop: ['or drop audio here', 'o trascina qui l’audio', 'ou déposez les fichiers ici', 'o arrastra aquí el audio'],
  source: [
    'Download before leaving. Closing this page discards your draft.',
    'Scarica la cassetta prima di uscire. Quando chiudi la pagina perdi la bozza.',
    'Téléchargez la cassette avant de quitter la page. Fermer cette page efface le brouillon.',
    'Descarga la cinta antes de salir. Al cerrar la página se pierde el borrador.'
  ],
  track: ['Track title', 'Titolo del brano', 'Titre du morceau', 'Título de la canción'],
  listen: ['Listen', 'Ascolta', 'Écouter', 'Escuchar'],
  stop: ['Stop', 'Ferma', 'Arrêter', 'Parar'],
  up: ['Move up', 'Sposta su', 'Monter', 'Subir'],
  down: ['Move down', 'Sposta giù', 'Descendre', 'Bajar'],
  move: ['Move to side', 'Sposta sul lato', 'Déplacer vers la face', 'Mover a la cara'],
  remove: ['Remove', 'Rimuovi', 'Retirer', 'Quitar'],
  download: ['Download .tape', 'Scarica .tape', 'Télécharger le .tape', 'Descargar .tape'],
  need: [
    'Add at least one track to each side.',
    'Aggiungi almeno un brano per lato.',
    'Ajoutez au moins un morceau par face.',
    'Añade al menos una canción a cada cara.'
  ],
  titles: ['Fill in all titles and the artist name.', 'Inserisci tutti i titoli e il nome dell’artista.', 'Indiquez les titres et le nom de l’artiste.', 'Completa los títulos y el nombre del artista.'],
  time: ['Move a track or choose a longer tape.', 'Sposta un brano o scegli una cassetta più lunga.', 'Déplacez un morceau ou choisissez une cassette plus longue.', 'Mueve una canción o elige una cinta más larga.'],
  working: ['Preparing audio…', 'Preparazione audio…', 'Préparation audio…', 'Preparando el audio…'],
  limit: ['Studio limit reached. Try a shorter track or remove one.', 'Hai raggiunto il limite di Studio. Prova un brano più corto o rimuovine uno.', 'Limite de Studio atteinte. Essayez un morceau plus court ou retirez-en un.', 'Has alcanzado el límite de Studio. Prueba con una canción más corta o quita una.'],
  inputLimit: ['Choose a file up to 256 MiB.', 'Scegli un file fino a 256 MiB.', 'Choisissez un fichier de 256 Mio maximum.', 'Elige un archivo de hasta 256 MiB.'],
  error: ['Could not read this recording. Try a mono or stereo WAV.', 'Impossibile leggere il brano. Prova un WAV mono o stereo.', 'Lecture impossible. Essayez un WAV mono ou stéréo.', 'No se pudo leer el audio. Prueba con un WAV mono o estéreo.'],
  failed: ['Could not create the file. Check your tracks.', 'Creazione non riuscita. Controlla i brani.', 'Création impossible. Vérifiez les morceaux.', 'No se pudo crear el archivo. Revisa las canciones.'],
  ready: ['Ready to download.', 'Pronta da scaricare.', 'Prête à télécharger.', 'Lista para descargar.'],
  done: ['File created. Open it in Playground to listen.', 'File creato. Aprilo nel Playground per ascoltarlo.', 'Fichier créé. Ouvrez-le dans le Playground pour l’écouter.', 'Archivo creado. Ábrelo en Playground para escucharlo.'],
  note: [
    'Each download creates an unsigned edition. The artist name is saved as publisher. Check permissions before sharing.',
    'Ogni download crea un’edizione senza firma. Il nome indicato identifica chi pubblica. Verifica i permessi prima di condividerla.',
    'Chaque téléchargement crée une édition sans signature. Le nom saisi désigne la personne qui publie. Vérifiez les autorisations avant tout partage.',
    'Cada descarga crea una edición sin firma. El nombre indicado identifica a quien publica. Comprueba los permisos antes de compartirla.'
  ],
  noscript: ['Enable JavaScript to create a tape in your browser.', 'Attiva JavaScript per creare una cassetta nel browser.', 'Activez JavaScript pour créer une cassette dans le navigateur.', 'Activa JavaScript para crear una cinta en el navegador.'],
  privacy: ['Privacy', 'Privacy', 'Confidentialité', 'Privacidad'],
  size: ['Audio size', 'Spazio audio', 'Taille audio', 'Tamaño del audio'],
};
export function copy(lang: Language) {
  const index = codes.indexOf(lang);
  return Object.fromEntries(Object.entries(phrases).map(([key, values]) => [key, values[index]])) as Record<keyof typeof phrases, string>;
}
