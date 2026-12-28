import { codes, type Language } from './copy';

const phrases = {
  heading: ['Import from Suno', 'Importa da Suno', 'Importer depuis Suno', 'Importar desde Suno'],
  hint: [
    'Connect your Suno account via MCP to browse your library and download your songs. Return here and check the connection. You can disconnect at any time.',
    'Collega il tuo account Suno via MCP per consultare la libreria e scaricare i tuoi brani. Torna qui e verifica la connessione. Puoi scollegare Suno in qualsiasi momento.',
    'Connectez votre compte Suno via MCP pour parcourir votre bibliothèque et télécharger vos morceaux. Revenez ici et vérifiez la connexion. Vous pouvez déconnecter Suno à tout moment.',
    'Conecta tu cuenta de Suno por MCP para consultar tu biblioteca y descargar tus canciones. Vuelve aquí y comprueba la conexión. Puedes desconectar Suno en cualquier momento.'
  ],
  privacy: [
    'Imported audio is saved in your private .tape draft. Suno may charge one download credit per song. Studio asks for each credit before spending it.',
    'L’audio importato viene salvato nella bozza privata .tape. Suno può richiedere un credito di download per brano. Studio chiede conferma prima di usare ogni credito.',
    'Les fichiers importés sont enregistrés dans votre brouillon privé .tape. Suno peut demander un crédit de téléchargement par morceau. Studio demande votre accord pour chaque crédit.',
    'El audio importado se guarda en tu borrador privado .tape. Suno puede pedir un crédito de descarga por canción. Studio pide tu confirmación antes de usar cada crédito.'
  ],
  connect: ['Connect Suno', 'Collega Suno', 'Connecter Suno', 'Conectar Suno'],
  check: ['Check connection', 'Verifica connessione', 'Vérifier la connexion', 'Comprobar conexión'],
  disconnect: ['Disconnect Suno', 'Scollega Suno', 'Déconnecter Suno', 'Desconectar Suno'],
  connected: ['Suno connected', 'Suno collegato', 'Suno connecté', 'Suno conectado'],
  disconnected: ['Suno is disconnected. Connect and check again.', 'Suno scollegato. Collegalo e ripeti la verifica.', 'Suno déconnecté. Connectez-le et vérifiez à nouveau.', 'Suno desconectado. Conéctalo y vuelve a comprobarlo.'],
  library: ['Browse Suno library', 'Sfoglia la libreria Suno', 'Parcourir la bibliothèque Suno', 'Explorar biblioteca de Suno'],
  empty: ['No songs found.', 'Nessun brano trovato.', 'Aucun morceau trouvé.', 'No se encontraron canciones.'],
  more: ['More songs', 'Altri brani', 'Plus de morceaux', 'Más canciones'],
  choose: [
    'Add songs in playback order. Preview the plan, then save it before importing audio.',
    'Aggiungi i brani in ordine di ascolto. Apri l’anteprima del piano e salvalo prima di importare l’audio.',
    'Ajoutez les morceaux dans l’ordre de lecture. Prévisualisez le plan et enregistrez-le avant d’importer les fichiers audio.',
    'Añade las canciones en orden de reproducción. Revisa y guarda el plan antes de importar el audio.'
  ],
  plan: ['Preview new plan', 'Anteprima nuovo piano', 'Aperçu du nouveau plan', 'Ver nuevo plan'],
  replace: ['Replace the current preview and clear its local file selections?', 'Sostituire l’anteprima corrente e cancellare le selezioni dei file locali?', 'Remplacer l’aperçu et effacer la sélection des fichiers locaux ?', '¿Sustituir la vista previa y borrar la selección de archivos locales?'],
  format: ['Source format', 'Formato sorgente', 'Format source', 'Formato de origen'],
  import: ['Import selected songs', 'Importa brani selezionati', 'Importer la sélection', 'Importar selección'],
  confirm: [
    'Download the selected songs from Suno and save each one to this private project? Any download credit will need separate approval.',
    'Scaricare i brani selezionati da Suno e salvarli in questo progetto privato? Ogni eventuale credito di download richiederà una conferma separata.',
    'Télécharger la sélection depuis Suno et enregistrer chaque morceau dans ce projet privé ? Chaque crédit nécessitera une confirmation séparée.',
    '¿Descargar de Suno las canciones seleccionadas y guardarlas en este proyecto privado? Cada crédito requiere una confirmación aparte.'
  ],
  approve: [
    'Spend 1 Suno download credit for this song? Cancel to skip it.',
    'Usare 1 credito di download Suno per questo brano? Annulla per saltarlo.',
    'Utiliser 1 crédit de téléchargement Suno pour ce morceau ? Annulez pour le passer.',
    '¿Usar 1 crédito de descarga de Suno para esta canción? Cancela para omitirla.'
  ],
  stop: ['Stop after this song', 'Ferma dopo questo brano', 'Arrêter après ce morceau', 'Parar tras esta canción'],
  skipped: ['Skipped', 'Saltato', 'Ignoré', 'Omitida'],
  saved: ['Audio saved', 'Audio salvato', 'Audio enregistré', 'Audio guardado'],
  failed: ['Import failed. Retry or select a local file.', 'Importazione non riuscita. Riprova o scegli un file locale.', 'Échec de l’import. Réessayez ou choisissez un fichier local.', 'Error al importar. Reintenta o elige un archivo local.'],
  quota: ['No Suno download credits left.', 'Crediti di download Suno esauriti.', 'Crédits de téléchargement Suno épuisés.', 'Sin créditos de descarga de Suno.'],
  permission: ['This song is unavailable for download on this account.', 'Questo account non può scaricare il brano.', 'Ce compte ne peut pas télécharger ce morceau.', 'Esta cuenta no puede descargar la canción.'],
  planRequired: ['This format needs an eligible Suno plan.', 'Questo formato richiede un piano Suno compatibile.', 'Ce format nécessite un abonnement Suno compatible.', 'Este formato requiere un plan de Suno compatible.'],
  rate: ['Suno request limit reached. Try later.', 'Limite di richieste Suno raggiunto. Riprova più tardi.', 'Limite de requêtes Suno atteinte. Réessayez plus tard.', 'Límite de solicitudes de Suno alcanzado. Vuelve a intentarlo más tarde.'],
  processing: ['Suno is preparing this file. Retry shortly.', 'Suno sta preparando il file. Riprova tra poco.', 'Suno prépare le fichier. Réessayez dans un instant.', 'Suno está preparando el archivo. Reintenta en breve.'],
  mismatch: ['Check the audio and duration before attaching manually.', 'Verifica audio e durata prima di allegare il file manualmente.', 'Vérifiez le son et la durée avant de joindre le fichier manuellement.', 'Comprueba el audio y la duración antes de adjuntar el archivo manualmente.'],
} satisfies Record<string, [string, string, string, string]>;

export function sunoCopy(lang: Language) {
  const index = codes.indexOf(lang);
  return Object.fromEntries(Object.entries(phrases).map(([key, values]) => [key, values[index]])) as Record<keyof typeof phrases, string>;
}
