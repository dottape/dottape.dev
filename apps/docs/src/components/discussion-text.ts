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
  noScript: ['Copy the fields by hand and include the RFC number.', 'Copia i campi a mano e indica il numero della RFC.', 'Copiez les champs à la main avec le numéro de la RFC.', 'Copia los campos a mano e incluye el número de la RFC.'],
  accessTitle: ['Join the discussion', 'Partecipa alla discussione', 'Participer à la discussion', 'Participa en el debate'],
  github: ['Sign in with GitHub', 'Accedi con GitHub', 'Se connecter avec GitHub', 'Iniciar sesión con GitHub'],
  unauthorized: ['Sign in again to continue.', 'Accedi di nuovo per continuare.', 'Reconnectez-vous pour continuer.', 'Vuelve a iniciar sesión para continuar.'],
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
  approve: ['Approve', 'Approva', 'Approuver', 'Aprobar'],
  reject: ['Reject', 'Rifiuta', 'Refuser', 'Rechazar'],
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
