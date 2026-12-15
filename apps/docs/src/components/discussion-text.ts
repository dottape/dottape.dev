import type { Language } from '../i18n/languages';

const copy = {
  loginTitle: ['Sign in to DotTape', 'Accedi a DotTape', 'Se connecter à DotTape', 'Accede a DotTape'],
  trackRights: [
    'RFC 0006 proposes checking permissions for each track. If one beat is licensed for streaming only, the full tape cannot be offered for download.',
    'La RFC 0006 propone di verificare i permessi per ogni traccia. Se un beat è autorizzato solo in streaming, il download della cassetta completa resta bloccato.',
    'La RFC 0006 propose de vérifier les droits de chaque piste. Si un beat est réservé à la diffusion en ligne, le téléchargement de la cassette entière reste bloqué.',
    'La RFC 0006 propone verificar los permisos de cada pista. Si una base solo permite la escucha en línea, se bloquea la descarga de la cinta completa.',
  ],
  decisions: ['Decision register', 'Registro delle decisioni', 'Registre des décisions', 'Registro de decisiones'],
  certificate: ['Proposed certificate', 'Certificato proposto', 'Certificat proposé', 'Certificado propuesto'],
  experimental: ['Experimental v0.1', 'v0.1 sperimentale', 'v0.1 expérimentale', 'v0.1 experimental'],
  proposal: ['Proposal', 'Proposta', 'Proposition', 'Propuesta'],
  review: ['v0.2 proposal', 'Proposta v0.2', 'Proposition v0.2', 'Propuesta v0.2'],
  network: [
    'Optional network proposal', 'Proposta facoltativa per la rete',
    'Proposition facultative pour le réseau', 'Propuesta opcional para la red'
  ],
  poll: ['Advisory vote', 'Voto consultivo', 'Vote consultatif', 'Voto consultivo'],
  pollHint: [
    'One vote per account for this RFC. You can change or withdraw it. Only totals are public.',
    'Un voto per account su questa RFC. Puoi cambiarlo o ritirarlo. Sono pubblici solo i totali.',
    'Un vote par compte pour cette RFC. Vous pouvez le modifier ou le retirer. Seuls les totaux sont publics.',
    'Un voto por cuenta para esta RFC. Puedes cambiarlo o retirarlo. Solo se publican los totales.'
  ],
  support: ['Support', 'Favorevole', 'Pour', 'A favor'],
  revise: ['Needs revision', 'Da rivedere', 'À réviser', 'Requiere revisión'],
  oppose: ['Oppose', 'Contrario', 'Contre', 'En contra'],
  withdraw: ['Withdraw vote', 'Ritira il voto', 'Retirer le vote', 'Retirar el voto'],
  voted: ['Vote saved.', 'Voto registrato.', 'Vote enregistré.', 'Voto registrado.'],
  withdrawn: ['Vote withdrawn.', 'Voto ritirato.', 'Vote retiré.', 'Voto retirado.'],
  localConsent: [
    'I agree to publish my alias and comment on DotTape.',
    'Accetto di pubblicare pseudonimo e commento su DotTape.',
    'J’accepte de publier mon pseudonyme et mon commentaire sur DotTape.',
    'Acepto publicar mi seudónimo y mi comentario en DotTape.'
  ],
  unavailable: ['Comments are unavailable at the moment.', 'I commenti non sono disponibili al momento.', 'Les commentaires sont momentanément indisponibles.', 'Los comentarios no están disponibles en este momento.'],
  community: ['All reviews', 'Tutte le consultazioni', 'Toutes les consultations', 'Todas las consultas'],
  draft: ['Write a reply', 'Prepara una risposta', 'Préparer une réponse', 'Prepara una respuesta'],
  draftHint: [
    'One example is enough. Copy your reply and send it back to whoever invited you. No account needed.',
    'Basta un esempio. Copia la risposta e mandala a chi ti ha invitato. Non serve un account.',
    'Un exemple suffit. Copiez votre réponse et envoyez-la à la personne qui vous a invité. Aucun compte requis.',
    'Basta un ejemplo. Copia tu respuesta y envíala a quien te invitó. No necesitas una cuenta.',
  ],
  tried: ['My example or test', 'Il mio esempio o la mia prova', 'Mon exemple ou mon essai', 'Mi ejemplo o prueba'],
  expected: ['What I expected', 'Cosa mi aspettavo', 'Ce que j’attendais', 'Qué esperaba'],
  observed: ['What happened or what I’d change', 'Cos’è successo o cosa cambierei', 'Résultat ou modification proposée', 'Qué pasó o qué cambiaría'],
  draftPrivacy: [
    'DotTape does not save or send this draft. Leave out personal details, private links and contracts.',
    'DotTape non salva né invia questa bozza. Evita dati personali, link privati e contratti.',
    'DotTape n’enregistre ni n’envoie ce brouillon. Évitez les données personnelles, les liens privés et les contrats.',
    'DotTape no guarda ni envía este borrador. Omite datos personales, enlaces privados y contratos.',
  ],
  copyDraft: ['Copy reply', 'Copia risposta', 'Copier la réponse', 'Copiar respuesta'],
  copied: ['Copied. Paste it into your message.', 'Risposta copiata. Incollala nel messaggio.', 'Réponse copiée. Collez-la dans votre message.', 'Respuesta copiada. Pégala en tu mensaje.'],
  manual: ['Select and copy the text below.', 'Seleziona e copia il testo qui sotto.', 'Sélectionnez et copiez le texte ci-dessous.', 'Selecciona y copia el texto de abajo.'],
  issue: ['Open the public GitHub discussion', 'Apri la discussione pubblica su GitHub', 'Ouvrir la discussion publique sur GitHub', 'Abrir el debate público en GitHub'],
  newIssue: ['Start a public issue on GitHub', 'Apri una segnalazione pubblica su GitHub', 'Ouvrir un ticket public sur GitHub', 'Abrir una incidencia pública en GitHub'],
  noScript: ['Copy the fields by hand and include the RFC number.', 'Copia i campi a mano e indica il numero della RFC.', 'Copiez les champs à la main avec le numéro de la RFC.', 'Copia los campos a mano e incluye el número de la RFC.'],
  empty: ['No comments yet.', 'Ancora nessun commento.', 'Aucun commentaire pour le moment.', 'Todavía no hay comentarios.'],
  pilot: [
    'Sign in to vote. Your first sign-in creates an account. Your email stays private.',
    'Accedi per votare. Il primo accesso crea un account. La tua email resta privata.',
    'Connectez-vous pour voter. La première connexion crée un compte. Votre adresse reste privée.',
    'Inicia sesión para votar. El primer acceso crea una cuenta. Tu correo se mantiene privado.'
  ],
  accessTitle: ['Join the discussion', 'Partecipa alla discussione', 'Participer à la discussion', 'Participa en el debate'],
  profileTitle: ['Your account', 'Il tuo account', 'Votre compte', 'Tu cuenta'],
  login: [
    'Sign in to vote, comment or report a post. Your first email code sign-in creates a DotTape account. Your alias is public. Your email stays private.',
    'Accedi per votare, commentare o segnalare un intervento. Al primo accesso con codice email crei un account DotTape. Lo pseudonimo è pubblico. La tua email resta privata.',
    'Connectez-vous pour voter, commenter ou signaler un message. La première connexion par code reçu par e-mail crée un compte DotTape. Votre pseudonyme est public. Votre adresse reste privée.',
    'Inicia sesión para votar, comentar o denunciar un mensaje. El primer acceso con código por correo crea una cuenta de DotTape. Tu seudónimo es público. Tu correo se mantiene privado.'
  ],
  github: ['Sign in with GitHub', 'Accedi con GitHub', 'Se connecter avec GitHub', 'Iniciar sesión con GitHub'],
  linkGithub: ['Link GitHub', 'Collega GitHub', 'Associer GitHub', 'Vincular GitHub'],
  linkWallet: ['Link wallet', 'Collega il wallet', 'Associer un portefeuille', 'Vincular cartera'],
  linkMethods: ['Link another sign-in method', 'Collega un altro metodo di accesso', 'Associer un autre mode de connexion', 'Vincular otro método de acceso'],
  reauthenticate: [
    'Link an account within 10 minutes of signing in. If more time has passed, sign out and sign back in first.',
    'Collega un account entro 10 minuti dall’accesso. Se è passato più tempo, esci e accedi di nuovo.',
    'Associez un compte dans les 10 minutes suivant la connexion. Passé ce délai, déconnectez-vous puis reconnectez-vous.',
    'Vincula una cuenta en los 10 minutos posteriores al inicio de sesión. Si ha pasado más tiempo, cierra la sesión y vuelve a entrar.'
  ],
  linkNotice: [
    'After linking, sign in with GitHub next time to post directly under your GitHub username.',
    'Dopo il collegamento, al prossimo accesso usa GitHub per pubblicare direttamente con il tuo nome utente GitHub.',
    'Une fois le compte associé, connectez-vous avec GitHub la prochaine fois pour publier sous votre nom d’utilisateur GitHub.',
    'Después de vincular tu cuenta, inicia sesión con GitHub la próxima vez para publicar directamente con tu nombre de usuario de GitHub.'
  ],
  wallet: ['Sign in with a wallet', 'Accedi con un wallet', 'Se connecter avec un portefeuille', 'Iniciar sesión con una cartera'],
  walletNotice: [
    'DotTape assigns a public alias when you create an account with a wallet.',
    'Se crei un account con un wallet, DotTape ti assegna uno pseudonimo pubblico.',
    'Si vous créez un compte avec un portefeuille, DotTape vous attribue un pseudonyme public.',
    'Si creas una cuenta con una cartera, DotTape te asigna un seudónimo público.'
  ],
  walletConsent: [
    'I agree to share my address privately with DotTape and sign an authentication message on Base Sepolia. No transaction will be sent.',
    'Accetto di condividere il mio indirizzo in privato con DotTape e di firmare un messaggio di autenticazione su Base Sepolia. Non verrà inviata alcuna transazione.',
    'J’accepte de partager mon adresse en privé avec DotTape et de signer un message d’authentification sur Base Sepolia. Aucune transaction ne sera envoyée.',
    'Acepto compartir mi dirección de forma privada con DotTape y firmar un mensaje de autenticación en Base Sepolia. No se enviará ninguna transacción.'
  ],
  walletMissing: [
    'Open this page in a browser with an Ethereum wallet.',
    'Apri questa pagina in un browser con un wallet Ethereum.',
    'Ouvrez cette page dans un navigateur équipé d’un portefeuille Ethereum.',
    'Abre esta página en un navegador con una cartera de Ethereum.'
  ],
  walletNetwork: [
    'Select Base Sepolia (84532) in your wallet and try again.',
    'Seleziona Base Sepolia (84532) nel wallet e riprova.',
    'Sélectionnez Base Sepolia (84532) dans votre portefeuille et réessayez.',
    'Selecciona Base Sepolia (84532) en tu cartera e inténtalo de nuevo.'
  ],
  walletFailed: [
    'Wallet verification was cancelled or failed. Check your account and try again.',
    'Verifica del wallet annullata o non riuscita. Controlla l’account e riprova.',
    'Vérification du portefeuille annulée ou échouée. Vérifiez votre compte et réessayez.',
    'La verificación de la cartera se canceló o falló. Comprueba tu cuenta e inténtalo de nuevo.'
  ],
  walletLinked: ['Wallet linked.', 'Wallet collegato.', 'Portefeuille associé.', 'Cartera vinculada.'],
  alreadyLinked: [
    'This sign-in method is already linked to an account.',
    'Questo metodo di accesso è già collegato a un account.',
    'Ce mode de connexion est déjà associé à un compte.',
    'Este método de acceso ya está vinculado a una cuenta.'
  ],
  unauthorized: ['Sign in again to continue.', 'Accedi di nuovo per continuare.', 'Reconnectez-vous pour continuer.', 'Vuelve a iniciar sesión para continuar.'],
  direct: [
    'With GitHub sign-in your comments go directly to the public GitHub discussion under your own username.',
    'Se accedi con GitHub, i commenti vengono pubblicati direttamente nella discussione pubblica su GitHub con il tuo nome utente.',
    'Si vous vous connectez avec GitHub, vos commentaires sont publiés directement dans la discussion publique sur GitHub sous votre nom d’utilisateur.',
    'Si accedes con GitHub, tus comentarios se publican directamente en la discusión pública de GitHub con tu nombre de usuario.'
  ],
  imports: [
    'Comments from GitHub appear here after moderation. Reporting a comment hides it on DotTape pending review.',
    'I commenti da GitHub appaiono qui dopo la moderazione. Una segnalazione nasconde il commento su DotTape in attesa di verifica.',
    'Les commentaires de GitHub apparaissent ici après modération. Un signalement masque le commentaire sur DotTape en attendant son examen.',
    'Los comentarios de GitHub aparecen aquí tras la moderación. Una denuncia oculta el comentario en DotTape hasta que se revise.'
  ],
  onGithub: ['View on GitHub', 'Vedi su GitHub', 'Voir sur GitHub', 'Ver en GitHub'],
  replyTo: ['In reply to', 'In risposta a', 'En réponse à', 'En respuesta a'],
  reply: ['Reply on GitHub', 'Risposta su GitHub', 'Réponse sur GitHub', 'Respuesta en GitHub'],
  email: ['Email address', 'Indirizzo email', 'Adresse e-mail', 'Correo electrónico'],
  send: ['Send a code', 'Invia codice', 'Envoyer un code', 'Enviar código'],
  change: ['Change email or request a new code', 'Cambia email o richiedi un nuovo codice', 'Changer d’adresse ou demander un nouveau code', 'Cambiar correo o pedir otro código'],
  code: ['Six-digit code sent by email (10 minutes)', 'Codice di sei cifre ricevuto via email (10 minuti)', 'Code à six chiffres reçu par e-mail (10 minutes)', 'Código de seis cifras recibido por correo (10 minutos)'],
  alias: ['Public alias', 'Pseudonimo pubblico', 'Pseudonyme public', 'Seudónimo público'],
  rules: [
    'Use 2–32 letters, digits, spaces, dots, underscores or hyphens. Start with a letter or digit. Existing accounts keep their original alias.',
    'Usa da 2 a 32 caratteri tra lettere, numeri, spazi, punti, trattini e trattini bassi. Inizia con una lettera o un numero. Gli account esistenti conservano lo pseudonimo originale.',
    'Utilisez 2 à 32 lettres, chiffres, espaces, points, tirets ou traits de soulignement. Commencez par une lettre ou un chiffre. Les comptes existants conservent leur pseudonyme.',
    'Usa entre 2 y 32 letras, dígitos, espacios, puntos, guiones o guiones bajos. Empieza por una letra o un dígito. Las cuentas existentes conservan su seudónimo.'
  ],
  verify: ['Verify and sign in', 'Verifica e accedi', 'Vérifier et se connecter', 'Verificar e iniciar sesión'],
  logout: ['Sign out', 'Esci', 'Se déconnecter', 'Cerrar sesión'],
  body: ['Your comment (up to 2,000 characters)', 'Il tuo commento (massimo 2.000 caratteri)', 'Votre commentaire (2 000 caractères maximum)', 'Tu comentario (máximo 2.000 caracteres)'],
  notice: [
    'OpenAI checks your alias and comment. Comments that pass appear automatically. Moderators review doubtful or reported comments. Keep private details and contracts out of the discussion.',
    'OpenAI controlla pseudonimo e commento. I commenti che superano il controllo appaiono automaticamente. I moderatori esaminano i casi dubbi e le segnalazioni. Non inserire dati privati o contratti.',
    'OpenAI vérifie votre pseudonyme et votre commentaire. Les commentaires acceptés paraissent automatiquement. Les modérateurs examinent les cas douteux et les signalements. Évitez les données privées et les contrats.',
    'OpenAI revisa tu seudónimo y tu comentario. Los comentarios que pasan el control aparecen automáticamente. Los moderadores revisan los casos dudosos y las denuncias. Evita incluir datos privados o contratos.'
  ],
  consent: [
    'I agree to publish my alias and comment on DotTape and allow the DotTape bot to copy them to GitHub Discussions.',
    'Accetto di pubblicare pseudonimo e commento su DotTape e autorizzo il bot di DotTape a copiarli su GitHub Discussions.',
    'J’accepte de publier mon pseudonyme et mon commentaire sur DotTape et j’autorise le robot de DotTape à les copier sur GitHub Discussions.',
    'Acepto publicar mi seudónimo y mi comentario en DotTape y autorizo al bot de DotTape a copiarlos en GitHub Discussions.'
  ],
  githubConsent: [
    'I agree to publish this comment on DotTape and in public GitHub Discussions using my own GitHub account.',
    'Accetto di pubblicare questo commento su DotTape e in una discussione pubblica su GitHub con il mio account GitHub.',
    'J’accepte de publier ce commentaire sur DotTape et dans une discussion publique sur GitHub avec mon propre compte GitHub.',
    'Acepto publicar este comentario en DotTape y en una discusión pública en GitHub con mi propia cuenta de GitHub.'
  ],
  post: ['Post comment', 'Pubblica commento', 'Publier le commentaire', 'Publicar comentario'],
  queue: ['Moderation queue', 'Coda di moderazione', 'File de modération', 'Cola de moderación'],
  report: ['Report', 'Segnala', 'Signaler', 'Denunciar'],
  approve: ['Approve', 'Approva', 'Approuver', 'Aprobar'],
  reject: ['Reject', 'Rifiuta', 'Refuser', 'Rechazar'],
  pending: ['Awaiting review', 'In attesa di revisione', 'En attente de modération', 'Pendiente de revisión'],
  published: ['Comment published.', 'Commento pubblicato.', 'Commentaire publié.', 'Comentario publicado.'],
  reported: ['Reported', 'Segnalato', 'Signalé', 'Denunciado'],
  reviewed: ['Decision saved.', 'Decisione salvata.', 'Décision enregistrée.', 'Decisión guardada.'],
  invalid_code: ['Invalid or expired code.', 'Codice non valido o scaduto.', 'Code incorrect ou expiré.', 'Código no válido o caducado.'],
  invalid_email: ['Check your email address.', 'Controlla l’indirizzo email.', 'Vérifiez votre adresse e-mail.', 'Comprueba tu correo.'],
  rate_limited: ['Too many attempts. Try again later.', 'Troppi tentativi. Riprova più tardi.', 'Trop de tentatives. Réessayez plus tard.', 'Demasiados intentos. Inténtalo más tarde.'],
  failed: ['Could not complete the request. Refresh before trying again.', 'Richiesta non riuscita. Aggiorna la pagina prima di riprovare.', 'Échec de la demande. Actualisez la page avant de réessayer.', 'No se pudo completar la solicitud. Actualiza la página antes de intentarlo de nuevo.'],
} satisfies Record<string, [string, string, string, string]>;

export type DiscussionCopy = Record<keyof typeof copy, string>;

export function discussionText(lang: Language): DiscussionCopy {
  const index = { en: 0, it: 1, fr: 2, es: 3 }[lang];
  return Object.fromEntries(Object.entries(copy).map(([key, values]) => [key, values[index]])) as DiscussionCopy;
}
