export const languages = { en: 'English', it: 'Italiano', fr: 'Français', es: 'Español' };
export type Language = keyof typeof languages;
export const codes = Object.keys(languages) as Language[];
export const path = (lang: Language) => lang === 'en' ? '/' : '/' + lang + '/';
export const playerUrl = (lang: Language) => 'https://unstream.app' + (lang === 'en' ? '/?lang=en' : path(lang));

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
  local: ['Export on this device', 'Esportazione sul dispositivo', 'Export sur cet appareil', 'Exportación en este dispositivo'],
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
  designPortable: [
    'Illustrated tapes need a portable-alpha2 reader. Open them in Playground.',
    'Le cassette illustrate richiedono un lettore portable-alpha2. Aprile nel Playground.',
    'Les cassettes illustrées nécessitent un lecteur portable-alpha2. Ouvrez-les dans le Playground.',
    'Las cintas ilustradas requieren un reproductor portable-alpha2. Ábrelas en Playground.'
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
  audio: ['Audio · v0.2', 'Audio · v0.2', 'Audio · v0.2', 'Audio · v0.2'],
  flac: ['FLAC · lossless', 'FLAC · senza perdita', 'FLAC · sans perte', 'FLAC · sin pérdida'],
  portableHint: [
    'Open your tape in Playground or another player that supports DotTape v0.2.',
    'Apri la cassetta nel Playground o in un altro lettore compatibile con DotTape v0.2.',
    'Ouvrez la cassette dans le Playground ou un autre lecteur compatible avec DotTape v0.2.',
    'Abre la cinta en Playground o en otro reproductor compatible con DotTape v0.2.'
  ],
  privateMode: ['Private listening', 'Ascolto privato', 'Écoute privée', 'Escucha privada'],
  distributionMode: ['Prepare for distribution', 'Prepara per la distribuzione', 'Préparer la distribution', 'Preparar para distribución'],
  privateHint: [
    'This file allows local playback only. Exporting never uploads or publishes your tape.',
    'Il file consente solo l’ascolto locale. L’esportazione non carica né pubblica la tua cassetta.',
    'Ce fichier permet uniquement l’écoute locale. L’export ne met jamais votre cassette en ligne.',
    'El archivo solo permite la escucha local. La exportación nunca sube ni publica tu cinta.'
  ],
  distributionHint: [
    'Studio saves a file for review on this device. To keep the same edition, export again in this tab changing only the audio format.',
    'Studio salva sul dispositivo un file da sottoporre a revisione. Per mantenere la stessa edizione, esporta di nuovo in questa scheda cambiando solo il formato audio.',
    'Studio enregistre un fichier à examiner sur cet appareil. Pour garder la même édition, exportez à nouveau dans cet onglet en changeant uniquement le format audio.',
    'Studio guarda en este dispositivo un archivo para revisión. Para mantener la misma edición, exporta de nuevo en esta pestaña cambiando solo el formato de audio.'
  ],
  rights: [
    'I have permission to offer every work, recording, image and text on this tape for download.',
    'Ho il permesso di offrire per il download tutte le opere, le registrazioni, le immagini e i testi della cassetta.',
    'Je suis autorisé à proposer au téléchargement chaque œuvre, enregistrement, image et texte de cette cassette.',
    'Tengo permiso para ofrecer en descarga todas las obras, grabaciones, imágenes y textos de la cinta.'
  ],
  stream: [
    'I also have permission to stream the entire tape (optional).',
    'Ho anche il permesso di trasmettere in streaming l’intera cassetta (facoltativo).',
    'Je suis aussi autorisé à diffuser toute la cassette en streaming (facultatif).',
    'También tengo permiso para transmitir la cinta completa en streaming (opcional).'
  ],
  needRights: [
    'Confirm download permission or choose private listening.',
    'Conferma i permessi per il download o scegli l’ascolto privato.',
    'Confirmez les droits de téléchargement ou choisissez l’écoute privée.',
    'Confirma los permisos de descarga o elige la escucha privada.'
  ],
  prepared: [
    'File ready for review. Nothing has been published.',
    'File pronto per la revisione. Nessuna pubblicazione effettuata.',
    'Fichier prêt pour examen. Rien n’a été publié.',
    'Archivo listo para revisión. No se ha publicado nada.'
  ],
  portableNote: [
    'A temporary key signs the file. The signature cannot verify the artist or distribution rights.',
    'Una chiave temporanea firma il file. La firma non verifica l’identità dell’artista né i diritti di distribuzione.',
    'Une clé temporaire signe le fichier. La signature ne vérifie ni l’identité de l’artiste ni les droits de diffusion.',
    'Una clave temporal firma el archivo. La firma no verifica la identidad del artista ni los derechos de distribución.'
  ],
  portableDone: ['Experimental file created.', 'File sperimentale creato.', 'Fichier expérimental créé.', 'Archivo experimental creado.'],
  playInUnstream: ['Play in Unstream', 'Ascolta su Unstream', 'Écouter sur Unstream', 'Escuchar en Unstream'],
  listenSteps: [
    'In Unstream, choose “Open .tape” and select the file you just downloaded. Press “Insert tape”, then “Play”.',
    'Su Unstream scegli “Apri .tape” e seleziona il file appena scaricato. Premi “Inserisci” e poi “Riproduci”.',
    'Dans Unstream, choisissez « Ouvrir .tape » et sélectionnez le fichier téléchargé. Appuyez sur « Insérer », puis sur « Lecture ».',
    'En Unstream, elige «Abrir .tape» y selecciona el archivo que acabas de descargar. Pulsa «Insertar» y luego «Reproducir».',
  ],
  unavailable: [
    'Opus is unavailable in this browser. Studio will use FLAC.',
    'Opus non è disponibile in questo browser. Studio userà FLAC.',
    'Opus est indisponible dans ce navigateur. Studio utilisera FLAC.',
    'Opus no está disponible en este navegador. Studio usará FLAC.'
  ],
  unsupported: [
    'Studio needs a secure browser with Ed25519 support and either Opus or FLAC audio.',
    'Studio richiede una connessione sicura e un browser che supporti Ed25519 e almeno uno tra Opus e FLAC.',
    'Studio nécessite une connexion sécurisée et un navigateur compatible avec Ed25519 et Opus ou FLAC.',
    'Studio necesita una conexión segura y un navegador compatible con Ed25519 y con Opus o FLAC.'
  ],
  inputs: [
    'Add WAV, MP3 or other supported files. Studio converts them to 48 kHz stereo on this device.',
    'Aggiungi WAV, MP3 o altri file supportati. Studio li converte in stereo a 48 kHz su questo dispositivo.',
    'Ajoutez des WAV, MP3 ou autres fichiers compatibles. Studio les convertit en stéréo à 48 kHz sur cet appareil.',
    'Añade WAV, MP3 u otros archivos compatibles. Studio los convierte a estéreo de 48 kHz en este dispositivo.'
  ],
  quality: [
    'Opus uses lossy compression to fit a full C90. FLAC preserves every converted sample but can reach 256 MiB sooner.',
    'Opus comprime con perdita per far spazio a una C90 intera. FLAC conserva ogni campione convertito, ma può raggiungere prima il limite di 256 MiB.',
    'Opus utilise une compression avec perte pour faire tenir une C90 entière. FLAC conserve chaque échantillon converti, mais peut atteindre plus vite la limite de 256 Mio.',
    'Opus usa compresión con pérdida para que quepa una C90 entera. FLAC conserva cada muestra convertida, pero puede alcanzar antes el límite de 256 MiB.'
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
  cloudSource: [
    'Download your tape or save your project before leaving. Closing this page discards unsaved changes.',
    'Scarica la cassetta o salva il progetto prima di uscire. Se chiudi la pagina perdi le modifiche non salvate.',
    'Téléchargez la cassette ou enregistrez le projet avant de quitter la page. Les modifications non enregistrées seront perdues.',
    'Descarga la cinta o guarda el proyecto antes de salir. Al cerrar la página perderás los cambios sin guardar.'
  ],
  track: ['Track title', 'Titolo del brano', 'Titre du morceau', 'Título de la canción'],
  listen: ['Listen', 'Ascolta', 'Écouter', 'Escuchar'],
  stop: ['Stop', 'Ferma', 'Arrêter', 'Parar'],
  up: ['Move up', 'Sposta su', 'Monter', 'Subir'],
  down: ['Move down', 'Sposta giù', 'Descendre', 'Bajar'],
  move: ['Move to side', 'Sposta sul lato', 'Déplacer vers la face', 'Mover a la cara'],
  remove: ['Remove', 'Rimuovi', 'Retirer', 'Quitar'],
  download: ['Download .tape', 'Scarica .tape', 'Télécharger le .tape', 'Descargar .tape'],
  feedback: [
    'How was Studio? Tell us on Product Hunt',
    'Che ne pensi di Studio? Raccontacelo su Product Hunt',
    'Votre avis sur Studio ? Dites-le sur Product Hunt',
    '¿Qué te ha parecido Studio? Cuéntanoslo en Product Hunt',
  ],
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
  noscript: ['Enable JavaScript to create a tape in your browser.', 'Attiva JavaScript per creare una cassetta nel browser.', 'Activez JavaScript pour créer une cassette dans le navigateur.', 'Activa JavaScript para crear una cinta en el navegador.'],
  privacy: ['Privacy', 'Privacy', 'Confidentialité', 'Privacidad'],
  size: ['Media size', 'Spazio dei contenuti', 'Taille des médias', 'Tamaño de los archivos multimedia'],
};
export function copy(lang: Language) {
  const index = codes.indexOf(lang);
  return Object.fromEntries(Object.entries(phrases).map(([key, values]) => [key, values[index]])) as Record<keyof typeof phrases, string>;
}
