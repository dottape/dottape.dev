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
    'Arrange songs on two sides, design the cover and booklet, then download your .tape file.',
    'Disponi i brani sui due lati, crea la copertina e il libretto e scarica il file .tape.',
    'Répartissez les morceaux sur les deux faces, créez la pochette et le livret, puis téléchargez le fichier .tape.',
    'Reparte las canciones entre las dos caras, diseña la portada y el libreto y descarga el archivo .tape.'
  ],
  local: ['Audio, images and text stay on this device', 'Audio, immagini e testi restano sul dispositivo', 'Audio, images et textes restent sur cet appareil', 'El audio, las imágenes y los textos se quedan en este dispositivo'],
  design: ['Artwork & booklet', 'Grafiche e libretto', 'Visuels et livret', 'Diseño y libreto'],
  designIntro: [
    'Optional. Add your own PNGs or generate a matching cover, spine and labels from the title and artist. Studio keeps any images you add.',
    'Facoltativo. Aggiungi i tuoi PNG o genera copertina, dorso ed etichette coordinati dal titolo e dal nome dell’artista. Studio conserva le immagini che hai aggiunto.',
    'Facultatif. Ajoutez vos PNG ou générez une couverture, un dos et des étiquettes assortis à partir du titre et du nom de l’artiste. Studio conserve les images que vous ajoutez.',
    'Opcional. Añade tus PNG o genera una portada, un lomo y etiquetas a juego con el título y el nombre del artista. Studio conserva las imágenes que añadas.'
  ],
  designLimits: [
    'Non-interlaced 8-bit RGB or RGBA PNG. Up to 4096 px per side, 8 MP and 8 MiB per image. Up to 32 images and 32 MiB in total.',
    'PNG RGB o RGBA a 8 bit senza interlacciamento. Massimo 4096 px per lato, 8 MP e 8 MiB per immagine. Fino a 32 immagini e 32 MiB in totale.',
    'PNG RVB ou RVBA 8 bits non entrelacé. Maximum 4 096 px par côté, 8 Mpx et 8 Mio par image. Jusqu’à 32 images et 32 Mio au total.',
    'PNG RGB o RGBA de 8 bits sin entrelazado. Máximo 4096 px por lado, 8 MP y 8 MiB por imagen. Hasta 32 imágenes y 32 MiB en total.'
  ],
  designOpus: [
    'Illustrated Opus tapes need a portable-alpha2 reader. Open them in Playground.',
    'Le cassette Opus illustrate richiedono un lettore portable-alpha2. Aprile nel Playground.',
    'Les cassettes Opus illustrées nécessitent un lecteur portable-alpha2. Ouvrez-les dans le Playground.',
    'Las cintas Opus ilustradas requieren un reproductor portable-alpha2. Ábrelas en Playground.'
  ],
  ink: ['Ink colour', 'Colore dell’inchiostro', 'Couleur de l’encre', 'Color de la tinta'],
  generate: ['Generate artwork', 'Genera grafiche', 'Générer les visuels', 'Generar diseño'],
  cover: ['Front cover', 'Copertina', 'Couverture', 'Portada'],
  back: ['Back cover', 'Retro', 'Quatrième de couverture', 'Contraportada'],
  spine: ['Spine', 'Dorso', 'Dos', 'Lomo'],
  labelA: ['Side A label', 'Etichetta lato A', 'Étiquette face A', 'Etiqueta de la cara A'],
  labelB: ['Side B label', 'Etichetta lato B', 'Étiquette face B', 'Etiqueta de la cara B'],
  fullFace: ['Full cassette face', 'Facciata intera della cassetta', 'Face entière de la cassette', 'Cara completa de la cinta'],
  addImage: ['Add PNG', 'Aggiungi PNG', 'Ajouter un PNG', 'Añadir PNG'],
  replaceImage: ['Replace PNG', 'Sostituisci PNG', 'Remplacer le PNG', 'Sustituir PNG'],
  removeImage: ['Remove image', 'Rimuovi immagine', 'Retirer l’image', 'Quitar imagen'],
  alt: ['Image description', 'Descrizione dell’immagine', 'Description de l’image', 'Descripción de la imagen'],
  booklet: ['Booklet', 'Libretto', 'Livret', 'Libreto'],
  addPage: ['Add page', 'Aggiungi pagina', 'Ajouter une page', 'Añadir página'],
  page: ['Page', 'Pagina', 'Page', 'Página'],
  pageTitle: ['Page title', 'Titolo della pagina', 'Titre de la page', 'Título de la página'],
  pageText: ['Page text', 'Testo della pagina', 'Texte de la page', 'Texto de la página'],
  pageKind: ['Page type', 'Tipo di pagina', 'Type de page', 'Tipo de página'],
  pageImage: ['Page image', 'Immagine della pagina', 'Image de la page', 'Imagen de la página'],
  linkTrack: ['Link to', 'Collega a', 'Associer à', 'Vincular a'],
  wholeTape: ['Whole tape', 'Intera cassetta', 'Cassette entière', 'Toda la cinta'],
  notes: ['Notes', 'Note', 'Notes', 'Notas'],
  lyrics: ['Lyrics', 'Testo del brano', 'Paroles', 'Letra'],
  credits: ['Credits', 'Crediti', 'Crédits', 'Créditos'],
  thanks: ['Thanks', 'Ringraziamenti', 'Remerciements', 'Agradecimientos'],
  artwork: ['Illustration', 'Illustrazione', 'Illustration', 'Ilustración'],
  preview: ['Preview', 'Anteprima', 'Aperçu', 'Vista previa'],
  needCover: ['Add a front cover or generate artwork.', 'Aggiungi una copertina o genera le grafiche.', 'Ajoutez une couverture ou générez les visuels.', 'Añade una portada o genera el diseño.'],
  needLabels: ['Add labels for both sides A and B.', 'Aggiungi le etichette di entrambi i lati A e B.', 'Ajoutez les étiquettes des faces A et B.', 'Añade las etiquetas de las caras A y B.'],
  needAlt: ['Describe each image.', 'Descrivi ogni immagine.', 'Décrivez chaque image.', 'Describe cada imagen.'],
  needPage: ['Give each page a title and text.', 'Inserisci titolo e testo per ogni pagina.', 'Ajoutez un titre et du texte à chaque page.', 'Añade un título y texto a cada página.'],
  badImage: ['Invalid PNG. Check the image limits.', 'PNG non valido. Controlla i limiti delle immagini.', 'PNG non valide. Vérifiez les limites des images.', 'PNG no válido. Revisa los límites de las imágenes.'],
  imageLimit: ['Use up to 32 images and 32 MiB in total.', 'Usa al massimo 32 immagini e 32 MiB in totale.', 'Limitez-vous à 32 images et 32 Mio au total.', 'Usa como máximo 32 imágenes y 32 MiB en total.'],
  needEdition: [
    'Enter the tape title and artist to generate artwork.',
    'Inserisci il titolo della cassetta e il nome dell’artista per generare le grafiche.',
    'Indiquez le titre de la cassette et le nom de l’artiste pour générer les visuels.',
    'Introduce el título de la cinta y el nombre del artista para generar el diseño.'
  ],
  removedTrack: [
    'The linked track was removed. Link the page to another track or choose the whole tape.',
    'Il brano collegato è stato rimosso. Collega la pagina a un altro brano o scegli l’intera cassetta.',
    'Le morceau associé a été retiré. Associez la page à un autre morceau ou choisissez la cassette entière.',
    'Se ha quitado la canción vinculada. Vincula la página a otra canción o elige toda la cinta.'
  ],
  bookletGuide: [
    'Add up to 32 pages of notes, lyrics, credits, thanks or illustrations. Give each page a title and text. You can add an image, link the page to a track and change the reading order.',
    'Aggiungi fino a 32 pagine di note, testi, crediti, ringraziamenti o illustrazioni. Inserisci titolo e testo per ogni pagina. Puoi aggiungere un’immagine, collegare la pagina a un brano e cambiare l’ordine di lettura.',
    'Ajoutez jusqu’à 32 pages de notes, de paroles, de crédits, de remerciements ou d’illustrations. Donnez un titre et du texte à chaque page. Vous pouvez ajouter une image, associer la page à un morceau et modifier l’ordre de lecture.',
    'Añade hasta 32 páginas de notas, letras, créditos, agradecimientos o ilustraciones. Pon un título y texto en cada página. Puedes añadir una imagen, vincular la página a una canción y cambiar el orden de lectura.'
  ],
  coverGuide: [
    'Illustrated tapes need a front cover and a description for each image. The back cover and spine are optional. If you add labels, include both sides. Each image can fill the label area or the entire cassette face.',
    'Le cassette illustrate richiedono una copertina e una descrizione per ogni immagine. Retro e dorso sono facoltativi. Se aggiungi le etichette, includi entrambi i lati. Ogni immagine può coprire l’etichetta o l’intera facciata della cassetta.',
    'Les cassettes illustrées exigent une couverture et une description par image. La quatrième de couverture et le dos sont facultatifs. Si vous ajoutez des étiquettes, prévoyez les deux faces. Chaque image peut couvrir l’étiquette ou la face entière de la cassette.',
    'Las cintas ilustradas requieren una portada y una descripción para cada imagen. La contraportada y el lomo son opcionales. Si añades etiquetas, incluye ambas caras. Cada imagen puede cubrir la etiqueta o toda la cara de la cinta.'
  ],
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
    'Up to 90 min in stereo on a C90. Opus compression reduces quality. Open it in Playground. Older v0.1 players cannot read it.',
    'Fino a 90 min in stereo su una C90. La compressione Opus riduce la qualità. Apri il file nel Playground. I vecchi lettori v0.1 non lo leggono.',
    'Jusqu’à 90 min en stéréo sur une C90. La compression Opus réduit la qualité. Ouvrez le fichier dans le Playground. Les anciens lecteurs v0.1 ne le lisent pas.',
    'Hasta 90 min en estéreo en una C90. La compresión Opus reduce la calidad. Abre el archivo en Playground. Los reproductores antiguos v0.1 no lo leen.'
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
  size: ['Media size', 'Spazio dei contenuti', 'Taille des médias', 'Tamaño de los archivos multimedia'],
};
export function copy(lang: Language) {
  const index = codes.indexOf(lang);
  return Object.fromEntries(Object.entries(phrases).map(([key, values]) => [key, values[index]])) as Record<keyof typeof phrases, string>;
}
