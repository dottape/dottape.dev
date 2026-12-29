import { codes, type Language } from './copy';

export const mcpEndpoint = 'https://api.dottape.dev/mcp';
export const profileLinks = 'https://account.dottape.dev/links';
export const organizations = 'https://account.dottape.dev/organizations';

const phrases = {
  projects: ['Projects', 'Progetti', 'Projets', 'Proyectos'],
  summary: ['JSON plans · Private drafts · MCP', 'Piani JSON · Bozze private · MCP', 'Plans JSON · Brouillons privés · MCP', 'Planes JSON · Borradores privados · MCP'],
  local: ['Local plan', 'Piano locale', 'Plan local', 'Plan local'],
  savePlan: ['Save just the plan', 'Salva solo il piano', 'Enregistrer le plan seul', 'Guardar solo el plan'],
  confirmPlan: [
    'Save the plan, booklet text and any Suno IDs as a new private project? No audio will be transferred.',
    'Salvare il piano, il libretto e gli eventuali ID Suno come nuovo progetto privato? Nessun file audio verrà trasferito.',
    'Enregistrer le plan, le livret et les éventuels identifiants Suno dans un nouveau projet privé ? Aucun fichier audio ne sera transféré.',
    '¿Guardar el plan, el libreto y los identificadores de Suno en un nuevo proyecto privado? No se transferirá ningún archivo de audio.'
  ],
  importHint: [
    'Open a two-sided JSON plan and match each track to an audio file. No account needed.',
    'Apri un piano JSON a due lati e abbina ogni brano a un file audio. Non serve un account.',
    'Ouvrez un plan JSON à deux faces et associez un fichier audio à chaque piste. Aucun compte requis.',
    'Abre un plan JSON de dos caras y asocia cada pista a un archivo de audio. No necesitas una cuenta.'
  ],
  importPlan: ['Import JSON', 'Importa JSON', 'Importer le JSON', 'Importar JSON'],
  saved: ['Private drafts', 'Bozze private', 'Brouillons privés', 'Borradores privados'],
  accountHint: [
    'Sign in with your .tape account in a new tab. Return here and load your private projects.',
    'Accedi con il tuo account .tape in una nuova scheda. Torna qui e carica i tuoi progetti privati.',
    'Connectez-vous avec votre compte .tape dans un nouvel onglet. Revenez ici et chargez vos projets privés.',
    'Accede con tu cuenta .tape en una pestaña nueva. Vuelve aquí y carga tus proyectos privados.'
  ],
  signIn: ['Sign in', 'Accedi', 'Connexion', 'Iniciar sesión'],
  signOut: ['Sign out', 'Esci', 'Déconnexion', 'Cerrar sesión'],
  profileLinksHint: [
    'Choose which websites, music and social profiles appear on your personal .tape profile or your organizations’ profiles. Your tape credits stay the same.',
    'Scegli quali siti e profili musicali e social rendere pubblici sul tuo profilo .tape o su quelli delle tue organizzazioni. I crediti della cassetta restano invariati.',
    'Choisissez les sites et les profils musicaux et sociaux à rendre publics sur votre profil .tape ou ceux de vos organisations. Les crédits de la cassette restent inchangés.',
    'Elige qué sitios web y perfiles musicales y sociales mostrar públicamente en tu perfil de .tape o en los de tus organizaciones. Los créditos de la cinta no cambian.'
  ],
  profileLinks: ['Profile links', 'Link dei profili', 'Liens des profils', 'Enlaces de perfiles'],
  organizations: ['Organizations', 'Organizzazioni', 'Organisations', 'Organizaciones'],
  fetch: ['Load projects', 'Carica progetti', 'Charger les projets', 'Cargar proyectos'],
  refresh: ['Refresh', 'Aggiorna elenco', 'Actualiser', 'Actualizar lista'],
  useMcp: ['Plan with Codex, Claude or ChatGPT', 'Pianifica con Codex, Claude o ChatGPT', 'Préparer un plan avec Codex, Claude ou ChatGPT', 'Planificar con Codex, Claude o ChatGPT'],
  mcpHint: [
    'Connect this DotTape server in your assistant to read and create private plans. To choose tracks from Suno, connect Suno separately in the same assistant. Review each access request. You choose the recordings in Studio. DotTape MCP cannot access audio files or publish a tape.',
    'Collega questo server DotTape nel tuo assistente per leggere e creare piani privati. Per scegliere brani da Suno, collega Suno separatamente nello stesso assistente. Controlla ogni richiesta di accesso. Scegli i file audio in Studio. Il server MCP di DotTape non può accedere ai file audio né pubblicare cassette.',
    'Connectez ce serveur DotTape à votre assistant pour lire et créer des plans privés. Pour choisir des morceaux sur Suno, connectez Suno séparément au même assistant. Vérifiez chaque demande d’accès. Choisissez les fichiers audio dans Studio. Le serveur MCP de DotTape ne peut ni accéder aux fichiers audio ni publier de cassette.',
    'Conecta este servidor de DotTape a tu asistente para leer y crear planes privados. Para elegir canciones de Suno, conecta Suno por separado en el mismo asistente. Revisa cada solicitud de acceso. Elige los archivos de audio en Studio. El servidor MCP de DotTape no puede acceder a los archivos de audio ni publicar cintas.'
  ],
  connections: ['Manage connections', 'Gestisci connessioni', 'Gérer les connexions', 'Gestionar conexiones'],
  creator: ['Creator profile', 'Profilo del creatore', 'Profil de création', 'Perfil de creador'],
  noCreator: ['No profile', 'Nessun profilo', 'Aucun profil', 'Sin perfil'],
  linked: ['Linked profile', 'Profilo associato', 'Profil associé', 'Perfil vinculado'],
  link: ['Link to draft', 'Associa alla bozza', 'Associer au brouillon', 'Vincular al borrador'],
  unlink: ['Unlink profile', 'Scollega profilo', 'Dissocier le profil', 'Desvincular perfil'],
  confirmLink: [
    'Change the private profile for this draft? The credits and files will stay the same.',
    'Modificare il profilo privato associato a questa bozza? I crediti e i file resteranno invariati.',
    'Modifier le profil privé de ce brouillon ? Les crédits et les fichiers resteront inchangés.',
    '¿Cambiar el perfil privado de este borrador? Los créditos y archivos se mantendrán.'
  ],
  credit: ['Use name as publisher', 'Usa il nome nei crediti', 'Utiliser ce nom pour le crédit', 'Usar el nombre en los créditos'],
  manage: ['Create or edit a profile', 'Crea o modifica un profilo', 'Créer ou modifier un profil', 'Crear o editar un perfil'],
  creatorHint: [
    'Link a profile when saving or choose a saved draft to link it without audio. Credits stay separate.',
    'Associa un profilo al salvataggio o scegli una bozza per collegarlo anche senza audio. I crediti restano separati.',
    'Associez un profil à l’enregistrement ou choisissez un brouillon pour le lier sans audio. Les crédits restent distincts.',
    'Vincula un perfil al guardar o elige un borrador para vincularlo sin audio. Los créditos se mantienen aparte.'
  ],
  kind: ['Type', 'Tipo', 'Type', 'Tipo'],
  artist: ['Artist', 'Artista', 'Artiste', 'Artista'],
  maker: ['Creator', 'Creatore', 'Créateur', 'Creador'],
  name: ['Display name', 'Nome visualizzato', 'Nom affiché', 'Nombre visible'],
  bio: ['Bio (optional)', 'Biografia (facoltativa)', 'Bio (facultative)', 'Biografía (opcional)'],
  create: ['Create profile', 'Crea profilo', 'Créer le profil', 'Crear perfil'],
  edit: ['Update profile', 'Aggiorna profilo', 'Modifier le profil', 'Actualizar perfil'],
  deleteProfile: ['Delete profile', 'Elimina profilo', 'Supprimer le profil', 'Eliminar perfil'],
  remove: ['Delete', 'Elimina', 'Supprimer', 'Eliminar'],
  choose: ['Choose a project', 'Scegli un progetto', 'Choisir un projet', 'Elige un proyecto'],
  empty: ['No saved projects', 'Nessun progetto salvato', 'Aucun projet enregistré', 'Sin proyectos guardados'],
  preview: ['Preview', 'Anteprima', 'Aperçu', 'Vista previa'],
  current: ['Open project', 'Progetto aperto', 'Projet ouvert', 'Proyecto abierto'],
  save: ['Save as new', 'Salva come nuovo', 'Enregistrer une copie', 'Guardar como nuevo'],
  update: ['Update project', 'Aggiorna progetto', 'Mettre à jour le projet', 'Actualizar proyecto'],
  open: ['Open in editor', 'Apri nell’editor', 'Ouvrir dans l’éditeur', 'Abrir en el editor'],
  cancel: ['Cancel', 'Annulla', 'Annuler', 'Cancelar'],
  busy: ['Working…', 'Operazione in corso…', 'Opération en cours…', 'Operación en curso…'],
  waiting: [
    'Wait for the editor to finish, then try again.',
    'Attendi che l’editor termini e riprova.',
    'Attendez la fin du traitement dans l’éditeur, puis réessayez.',
    'Espera a que termine el editor y vuelve a intentarlo.'
  ],
  attached: ['File saved', 'File salvato', 'Fichier enregistré', 'Archivo guardado'],
  match: [
    'Choose the missing recordings. Studio checks their actual duration when you open the project.',
    'Scegli le registrazioni mancanti. Studio verifica la durata effettiva quando apri il progetto.',
    'Choisissez les enregistrements manquants. Studio vérifie leur durée réelle à l’ouverture du projet.',
    'Elige las grabaciones que faltan. Studio comprueba la duración real al abrir el proyecto.'
  ],
  replace: [
    'Replace your unsaved changes with this project?',
    'Sostituire le modifiche non salvate con questo progetto?',
    'Remplacer vos modifications non enregistrées par ce projet ?',
    '¿Sustituir los cambios sin guardar por este proyecto?'
  ],
  upload: [
    'Save this private project to your account and upload all attached originals, including audio, images and booklet text?',
    'Salvare questo progetto privato nel tuo account e caricare tutti gli originali allegati, inclusi audio, immagini e testi del libretto?',
    'Enregistrer ce projet privé dans votre compte et transférer tous les originaux joints, y compris les enregistrements, images et textes du livret ?',
    '¿Guardar este proyecto privado en tu cuenta y subir todos los originales adjuntos, incluidos el audio, las imágenes y los textos del libreto?'
  ],
  overwrite: [
    'Replace this saved project, including its booklet, and upload new or changed audio and images?',
    'Sostituire questo progetto salvato, incluso il libretto, e caricare audio e immagini nuovi o modificati?',
    'Remplacer ce projet enregistré, y compris le livret, et transférer les enregistrements et images ajoutés ou modifiés ?',
    '¿Sustituir este proyecto guardado, incluido el libreto, y subir los archivos de audio e imágenes nuevos o modificados?'
  ],
  saveError: [
    'Could not save this draft. Check the project details and booklet links.',
    'Impossibile salvare la bozza. Controlla i dati del progetto e i collegamenti del libretto.',
    'Impossible d’enregistrer ce brouillon. Vérifiez le projet et les liens du livret.',
    'No se pudo guardar el borrador. Revisa los datos del proyecto y los enlaces del libreto.'
  ],
  confirmDelete: [
    'Permanently delete this item from your account?',
    'Eliminare definitivamente questo elemento dal tuo account?',
    'Supprimer définitivement cet élément de votre compte ?',
    '¿Eliminar definitivamente este elemento de tu cuenta?'
  ],
  savedOk: ['Private project saved.', 'Progetto privato salvato.', 'Projet privé enregistré.', 'Proyecto privado guardado.'],
  opened: ['Opened for private listening.', 'Aperto per l’ascolto privato.', 'Ouvert pour une écoute privée.', 'Abierto para escucha privada.'],
  updated: ['Changes saved.', 'Modifiche salvate.', 'Modifications enregistrées.', 'Cambios guardados.'],
  deleted: ['Deleted.', 'Eliminazione completata.', 'Suppression effectuée.', 'Eliminado.'],
  signedOut: [
    'Signed out. The current draft remains in this tab.',
    'Hai effettuato la disconnessione. La bozza resta aperta in questa scheda.',
    'Vous êtes déconnecté. Le brouillon reste dans cet onglet.',
    'Has cerrado la sesión. El borrador sigue en esta pestaña.'
  ],
  auth: ['Sign in and load projects again.', 'Accedi e ricarica i progetti.', 'Connectez-vous et rechargez les projets.', 'Inicia sesión y vuelve a cargar los proyectos.'],
  conflict: [
    'The saved version changed or this profile is in use. Refresh the list before trying again. Save a new copy to keep your edits.',
    'La versione salvata è cambiata o il profilo è in uso. Aggiorna l’elenco e riprova. Salva una copia per conservare le modifiche.',
    'La version enregistrée a changé ou ce profil est utilisé. Actualisez la liste et réessayez. Enregistrez une copie pour conserver vos modifications.',
    'La versión guardada ha cambiado o el perfil está en uso. Actualiza la lista y vuelve a intentarlo. Guarda una copia para conservar los cambios.'
  ],
  quota: ['Upload limit reached. Check the file sizes.', 'Limite di caricamento raggiunto. Controlla le dimensioni dei file.', 'Limite de transfert atteinte. Vérifiez la taille des fichiers.', 'Se alcanzó el límite de carga. Revisa el tamaño de los archivos.'],
  invalid: [
    'Choose a valid JSON plan with a title, two nonempty sides within capacity and no file references.',
    'Scegli un piano JSON valido con titolo, due lati non vuoti entro i limiti di durata e nessun riferimento a file.',
    'Choisissez un plan JSON valide avec un titre, deux faces non vides respectant la durée et aucune référence à des fichiers.',
    'Elige un plan JSON válido con título, dos caras con contenido dentro de la duración permitida y sin referencias a archivos.'
  ],
  loadError: [
    'Could not open this project. Check the recordings, images and available space.',
    'Impossibile aprire il progetto. Controlla le registrazioni, le immagini e lo spazio disponibile.',
    'Impossible d’ouvrir ce projet. Vérifiez les enregistrements, les images et l’espace disponible.',
    'No se pudo abrir el proyecto. Revisa las grabaciones, las imágenes y el espacio disponible.'
  ],
  failed: [
    'Could not complete the request. Check the connection and try again.',
    'Richiesta non riuscita. Verifica la connessione e riprova.',
    'Impossible de terminer la demande. Vérifiez la connexion et réessayez.',
    'No se pudo completar la solicitud. Comprueba la conexión e inténtalo de nuevo.'
  ],
} satisfies Record<string, [string, string, string, string]>;

export function workspaceCopy(lang: Language) {
  const index = codes.indexOf(lang);
  return Object.fromEntries(Object.entries(phrases).map(([key, values]) => [key, values[index]])) as Record<keyof typeof phrases, string>;
}
