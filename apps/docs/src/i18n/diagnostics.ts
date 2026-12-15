import type { Language } from './languages';

// Keep the parser and worker language-neutral. Match only known messages at the UI boundary.
const messages = {
  "Unsupported sideCapacityMs. Expected C30, C60 or C90.": ["Capacità non supportata. Scegli C30, C60 o C90.", "Capacité non prise en charge. Choisissez C30, C60 ou C90.", "Capacidad no admitida. Elige C30, C60 o C90."],
  "Animated PNG is unsupported: {}.": ["PNG animato non supportato: {}.", "PNG animé non pris en charge : {}.", "PNG animado no admitido: {}."],
  "Archive exceeds 256 MiB.": ["L’archivio supera 256 MiB.", "L’archive dépasse 256 Mio.", "El archivo supera los 256 MiB."],
  "Artwork exceeds 8 MiB per image or 32 MiB in total.": ["La grafica supera 8 MiB per immagine o 32 MiB complessivi.", "Les visuels dépassent 8 Mio par image ou 32 Mio au total.", "Las imágenes superan 8 MiB por imagen o 32 MiB en total."],
  "Byte length mismatch for {}.": ["Dimensione in byte errata per {}.", "Taille en octets incorrecte pour {}.", "Tamaño en bytes incorrecto para {}."],
  "Conflicting ZIP path.": ["Percorso ZIP in conflitto.", "Conflit de chemin ZIP.", "Conflicto de rutas ZIP."],
  "Could not inspect this file.": ["Impossibile esaminare questo file.", "Impossible d’examiner ce fichier.", "No se pudo examinar este archivo."],
  "Duplicate audio path: {}.": ["Percorso audio duplicato: {}.", "Chemin audio en double : {}.", "Ruta de audio duplicada: {}."],
  "Duplicate credit ID.": ["ID duplicato nei crediti.", "Identifiant de crédit en double.", "ID de crédito duplicado."],
  "Duplicate image path: {}.": ["Percorso immagine duplicato: {}.", "Chemin d’image en double : {}.", "Ruta de imagen duplicada: {}."],
  "Duplicate key in {}: {}.": ["Chiave duplicata in {}: {}.", "Clé en double dans {} : {}.", "Clave duplicada en {}: {}."],
  "Duplicate or conflicting ZIP path.": ["Percorso ZIP duplicato o in conflitto.", "Chemin ZIP en double ou en conflit.", "Ruta ZIP duplicada o en conflicto."],
  "Expected 1 to 256 files.": ["Sono ammessi da 1 a 256 file.", "Il faut entre 1 et 256 fichiers.", "Se requieren entre 1 y 256 archivos."],
  "Expected 1\u201332 booklet pages.": ["Il libretto deve avere da 1 a 32 pagine.", "Le livret doit contenir de 1 à 32 pages.", "El cuadernillo debe tener entre 1 y 32 páginas."],
  "Expected 1\u201332 design images.": ["La grafica deve includere da 1 a 32 immagini.", "Il faut entre 1 et 32 images.", "Se requieren entre 1 y 32 imágenes."],
  "Expected a complete ZIP archive without a comment.": ["È richiesto un archivio ZIP completo senza commenti.", "Une archive ZIP complète sans commentaire est requise.", "Se requiere un archivo ZIP completo sin comentarios."],
  "Expected a publicPerformance flag.": ["È richiesto un valore booleano per publicPerformance.", "Une valeur booléenne est requise pour publicPerformance.", "Se requiere un valor booleano para publicPerformance."],
  "Expected a single ZIP disk with matching file counts.": ["Lo ZIP deve risiedere su un solo disco con conteggi dei file coerenti.", "Le ZIP doit tenir sur un seul disque et les nombres de fichiers doivent concorder.", "El ZIP debe ocupar un único disco y los recuentos de archivos deben coincidir."],
  "Expected distinct author keys.": ["Le chiavi degli autori devono essere distinte.", "Les clés des auteurs doivent être distinctes.", "Las claves de autor deben ser distintas."],
  "Expected exactly two sides, A and B.": ["Sono richiesti esattamente due lati, A e B.", "Il faut exactement deux faces, A et B.", "Se requieren exactamente dos caras, A y B."],
  "Expected non-interlaced 8-bit RGB or RGBA PNG: {}.": ["È richiesto un PNG RGB o RGBA a 8 bit non interlacciato: {}.", "Un PNG RVB ou RVBA de 8 bits non entrelacé est requis : {}.", "Se requiere un PNG RGB o RGBA de 8 bits sin entrelazar: {}."],
  "Expected one signature per credit.": ["È richiesta una firma per ciascun credito.", "Une signature est requise par crédit.", "Se requiere una firma por crédito."],
  "Expected unencrypted ZIP STORE files without data descriptors.": ["Sono richiesti file ZIP STORE non cifrati e senza descrittori dati.", "Les fichiers ZIP STORE doivent être non chiffrés et sans descripteurs de données.", "Se requieren archivos ZIP STORE sin cifrar y sin descriptores de datos."],
  "Expected up to 256 credits.": ["Sono ammessi al massimo 256 crediti.", "Le nombre de crédits est limité à 256.", "Se admiten hasta 256 créditos."],
  "Invalid Ed25519 {}.": ["Valore Ed25519 non valido: {}.", "Valeur Ed25519 incorrecte : {}.", "Valor Ed25519 no válido: {}."],
  "Invalid Unicode in {}.": ["Unicode non valido in {}.", "Unicode incorrect dans {}.", "Unicode no válido en {}."],
  "Invalid ZIP directory bounds.": ["Limiti della directory ZIP non validi.", "Limites du répertoire ZIP incorrectes.", "Límites del directorio ZIP no válidos."],
  "Invalid ZIP directory record.": ["Voce della directory ZIP non valida.", "Entrée du répertoire ZIP incorrecte.", "Entrada del directorio ZIP no válida."],
  "Invalid ZIP filename length.": ["Lunghezza del nome file ZIP non valida.", "Longueur de nom de fichier ZIP incorrecte.", "Longitud de nombre de archivo ZIP no válida."],
  "Invalid asset ID.": ["ID della risorsa non valido.", "Identifiant de ressource incorrect.", "ID de recurso no válido."],
  "Invalid design image ID.": ["ID dell’immagine non valido.", "Identifiant d’image incorrect.", "ID de imagen no válido."],
  "Invalid or truncated PNG: {}.": ["PNG non valido o troncato: {}.", "PNG incorrect ou tronqué : {}.", "PNG no válido o truncado: {}."],
  "Invalid signature for {}.": ["Firma non valida per {}.", "Signature incorrecte pour {}.", "Firma no válida para {}."],
  "Invalid, overlapping or non-contiguous ZIP entry.": ["Voce ZIP non valida, sovrapposta o non contigua.", "Entrée ZIP incorrecte, superposée ou non contiguë.", "Entrada ZIP no válida, superpuesta o no contigua."],
  "Local ZIP extra fields are unsupported.": ["Campi aggiuntivi ZIP locali non supportati.", "Champs ZIP locaux supplémentaires non pris en charge.", "No se admiten campos adicionales locales del ZIP."],
  "Local ZIP filename does not match the directory.": ["Il nome file locale non corrisponde alla directory ZIP.", "Le nom du fichier local ne correspond pas au répertoire ZIP.", "El nombre de archivo local no coincide con el directorio ZIP."],
  "Local ZIP header does not match the directory.": ["L’intestazione locale non corrisponde alla directory ZIP.", "L’en-tête local ne correspond pas au répertoire ZIP.", "La cabecera local no coincide con el directorio ZIP."],
  "Missing audio file: {}.": ["File audio mancante: {}.", "Fichier audio manquant : {}.", "Falta el archivo de audio: {}."],
  "Missing image file: {}.": ["File immagine mancante: {}.", "Fichier image manquant : {}.", "Falta el archivo de imagen: {}."],
  "Missing proofs/authors.json for credited keys.": ["Manca proofs/authors.json per le chiavi nei crediti.", "Le fichier proofs/authors.json manque pour les clés créditées.", "Falta proofs/authors.json para las claves de los créditos."],
  "Only regular files are allowed.": ["Sono ammessi solo file ordinari.", "Seuls les fichiers ordinaires sont admis.", "Solo se admiten archivos normales."],
  "Only safe integer literals are allowed in {}.": ["In {} sono ammessi solo interi rappresentabili senza perdita.", "Seuls les entiers représentables sans perte sont admis dans {}.", "Solo se admiten enteros seguros en {}."],
  "design.faceTypes requires design.labels.": ["design.faceTypes richiede design.labels.", "design.faceTypes nécessite design.labels.", "design.faceTypes requiere design.labels."],
  "design.faceTypes.{} must be label or full.": ["design.faceTypes.{} deve essere label o full.", "design.faceTypes.{} doit valoir label ou full.", "design.faceTypes.{} debe ser label o full."],
  "design.spindles requires at least one full face.": ["design.spindles richiede almeno un lato con grafica completa.", "design.spindles exige au moins une face entièrement illustrée.", "design.spindles requiere al menos una cara con ilustración completa."],
  "design.spindles.{} requires a full face.": ["design.spindles.{} richiede una grafica completa.", "design.spindles.{} exige une face entièrement illustrée.", "design.spindles.{} requiere una cara con ilustración completa."],
  "design.spindles.{} requires two separate circles inside the PNG, ordered left to right.": ["design.spindles.{} richiede due cerchi separati dentro il PNG, da sinistra a destra.", "design.spindles.{} exige deux cercles séparés dans le PNG, de gauche à droite.", "design.spindles.{} requiere dos círculos separados dentro del PNG, de izquierda a derecha."],
  "Only the illustrated profile requires and accepts a design.": ["Solo il profilo illustrated richiede e accetta la grafica.", "Seul le profil illustrated exige et accepte des visuels.", "Solo el perfil illustrated requiere y admite diseño gráfico."],
  "PNG dimensions exceed the allowed range: {}.": ["Dimensioni PNG fuori dai limiti: {}.", "Dimensions du PNG hors limites : {}.", "Dimensiones PNG fuera de rango: {}."],
  "SHA-256 mismatch for {}.": ["Impronta SHA-256 non corrispondente per {}.", "Empreinte SHA-256 incorrecte pour {}.", "El hash SHA-256 no coincide para {}."],
  "Side A must precede Side B.": ["Il lato A deve precedere il lato B.", "La face A doit précéder la face B.", "La cara A debe preceder a la cara B."],
  "Signatures must follow credit order.": ["Le firme devono seguire l’ordine dei crediti.", "Les signatures doivent suivre l’ordre des crédits.", "Las firmas deben seguir el orden de los créditos."],
  "The archive contains undeclared files.": ["L’archivio contiene file non dichiarati.", "L’archive contient des fichiers non déclarés.", "El archivo contiene ficheros sin declarar."],
  "The design contains unused images.": ["La grafica contiene immagini inutilizzate.", "La conception contient des images inutilisées.", "El diseño contiene imágenes sin usar."],
  "The manifest contains unused assets.": ["Il manifest contiene risorse inutilizzate.", "Le manifeste contient des ressources inutilisées.", "El manifiesto contiene recursos sin usar."],
  "The signed edition digest differs from the manifest.": ["L’impronta firmata dell’edizione differisce da quella del manifest.", "L’empreinte signée de l’édition diffère de celle du manifeste.", "La huella firmada de la edición difiere de la del manifiesto."],
  "This browser cannot verify PNG artwork.": ["Questo browser non può verificare le immagini PNG.", "Ce navigateur ne peut pas vérifier les images PNG.", "Este navegador no puede verificar imágenes PNG."],
  "Unable to decode PNG artwork: {}.": ["Impossibile decodificare l’immagine PNG: {}.", "Impossible de décoder l’image PNG : {}.", "No se pudo decodificar la imagen PNG: {}."],
  "Unable to verify Ed25519. Check the key and browser support.": ["Verifica Ed25519 non riuscita. Controlla la chiave e il supporto del browser.", "Vérification Ed25519 impossible. Vérifiez la clé et la compatibilité du navigateur.", "No se pudo verificar Ed25519. Comprueba la clave y la compatibilidad del navegador."],
  "Unexpected bytes before the ZIP directory.": ["Byte inattesi prima della directory ZIP.", "Octets inattendus avant le répertoire ZIP.", "Bytes inesperados antes del directorio ZIP."],
  "Unexpected bytes in the ZIP directory.": ["Byte inattesi nella directory ZIP.", "Octets inattendus dans le répertoire ZIP.", "Bytes inesperados en el directorio ZIP."],
  "Unknown field in {}: {}.": ["Campo sconosciuto in {}: {}.", "Champ inconnu dans {} : {}.", "Campo desconocido en {}: {}."],
  "Unsafe ZIP filename.": ["Nome file ZIP non sicuro.", "Nom de fichier ZIP dangereux.", "Nombre de archivo ZIP no seguro."],
  "Unsupported profile. Expected self-contained or illustrated.": ["Profilo non supportato. Usa self-contained o illustrated.", "Profil non pris en charge. Utilisez self-contained ou illustrated.", "Perfil no admitido. Usa self-contained o illustrated."],
  "Unsupported version. Check the version in manifest.json.": ["Versione non supportata. Controlla la versione in manifest.json.", "Version non prise en charge. Vérifiez la version dans manifest.json.", "Versión no compatible. Comprueba la versión en manifest.json."],
  "Web Crypto requires a secure browser context (HTTPS or localhost).": ["Web Crypto richiede un contesto sicuro (HTTPS o localhost).", "Web Crypto nécessite un contexte sécurisé (HTTPS ou localhost).", "Web Crypto requiere un contexto seguro (HTTPS o localhost)."],
  "ZIP extra fields, comments and additional disks are unsupported.": ["Campi aggiuntivi, commenti e dischi multipli ZIP non supportati.", "Les champs supplémentaires, commentaires et disques multiples ZIP ne sont pas pris en charge.", "No se admiten campos adicionales, comentarios ni varios discos ZIP."],
  "maxCopies exceeds the 32-bit limit.": ["maxCopies supera il limite di 32 bit.", "maxCopies dépasse la limite de 32 bits.", "maxCopies supera el límite de 32 bits."],
  "{} duration differs from the audio.": ["La durata di {} non coincide con l’audio.", "La durée de {} diffère de celle de l’audio.", "La duración de {} difiere del audio."],
  "{} exceeds 1 MiB.": ["{} supera 1 MiB.", "{} dépasse 1 Mio.", "{} supera 1 MiB."],
  "{} exceeds its capacity.": ["{} supera la capacità.", "{} dépasse sa capacité.", "{} supera su capacidad."],
  "{} exceeds the nesting limit.": ["{} supera il limite di annidamento.", "{} dépasse la limite d’imbrication.", "{} supera el límite de anidamiento."],
  "{} has an unknown kind.": ["Tipo sconosciuto per {}.", "Type inconnu pour {}.", "Tipo desconocido en {}."],
  "{} must be a 16-bit PCM WAV with a standard 44-byte header.": ["{} deve essere un WAV PCM a 16 bit con intestazione standard di 44 byte.", "{} doit être un WAV PCM de 16 bits avec un en-tête standard de 44 octets.", "{} debe ser un WAV PCM de 16 bits con cabecera estándar de 44 bytes."],
  "{} must be a non-empty string.": ["{} deve essere una stringa non vuota.", "{} doit être une chaîne non vide.", "{} debe ser una cadena no vacía."],
  "{} must be a positive safe integer.": ["{} deve essere un intero positivo rappresentabile senza perdita.", "{} doit être un entier positif représentable sans perte.", "{} debe ser un entero positivo seguro."],
  "{} must be an object.": ["{} deve essere un oggetto.", "{} doit être un objet.", "{} debe ser un objeto."],
  "{} must be valid UTF-8 JSON without a BOM.": ["{} deve essere JSON UTF-8 valido senza BOM.", "{} doit être un JSON UTF-8 valide sans BOM.", "{} debe ser JSON UTF-8 válido sin BOM."],
  "{} must contain 1\u20134096 items.": ["{} deve contenere da 1 a 4096 elementi.", "{} doit contenir entre 1 et 4096 éléments.", "{} debe contener entre 1 y 4096 elementos."],
  "{} must list distinct modes.": ["{} deve elencare modalità distinte.", "{} doit énumérer des modes distincts.", "{} debe enumerar modos distintos."],
  "{} must reference a local PNG file in artwork/.": ["{} deve indicare un file PNG locale in artwork/.", "{} doit désigner un fichier PNG local dans artwork/.", "{} debe apuntar a un archivo PNG local en artwork/."],
  "{} must reference a local WAV file in audio/.": ["{} deve indicare un file WAV locale in audio/.", "{} doit désigner un fichier WAV local dans audio/.", "{} debe apuntar a un archivo WAV local en audio/."],
  "{} must reference a track or introduction by side and zero-based index.": ["{} deve indicare un brano o un’introduzione con lato e indice a partire da zero.", "{} doit désigner une piste ou une introduction par face et indice à partir de zéro.", "{} debe indicar una pista o introducción por cara e índice desde cero."],
  "{} references an unknown asset.": ["{} indica una risorsa sconosciuta.", "{} désigne une ressource inconnue.", "{} apunta a un recurso desconocido."],
  "{} references an unknown image.": ["{} indica un’immagine sconosciuta.", "{} désigne une image inconnue.", "{} apunta a una imagen desconocida."],
  "{} silence cannot have a title or asset.": ["Il silenzio in {} non può avere titolo o risorsa.", "Le silence dans {} ne peut avoir ni titre ni ressource.", "El silencio en {} no puede tener título ni recurso."],
  "Missing {}.": ["Manca {}.", "Il manque {}.", "Falta {}."],
} as const;

export function diagnostic(message: string, language: Language): string {
  if (language === 'en') return message;
  const i = { it: 0, fr: 1, es: 2 }[language];
  if (Object.hasOwn(messages, message)) return messages[message as keyof typeof messages][i];
  for (const [pattern, translation] of Object.entries(messages)) {
    if (!pattern.includes('{}')) continue;
    const parts = pattern.split('{}');
    const start = parts[0];
    const end = parts.at(-1)!;
    if (!message.startsWith(start) || !message.endsWith(end)) continue;
    const value = message.slice(start.length, -end.length);
    const separator = parts.length === 3 ? value.indexOf(parts[1]) : -1;
    if (parts.length === 3 && separator < 0) continue;
    const fields = separator < 0 ? [value] : [value.slice(0, separator), value.slice(separator + parts[1].length)];
    fields[0] = fields[0]
      .replace(/^Side ([AB])/, ['Lato $1', 'Face $1', 'Cara $1'][i])
      .replace(/^Booklet page (\d+)/, ['Pagina $1 del libretto', 'Page $1 du livret', 'Página $1 del cuadernillo'][i])
      .replace(/, item (\d+)/, [', elemento $1', ', élément $1', ', elemento $1'][i]);
    return translation[i].replaceAll('{}', () => fields.shift()!);
  }
  return message;
}
