import { codes, type Language } from '../i18n/languages';

const copy = {
  title: ['Claim your .tape identity', 'Scegli la tua identità .tape', 'Choisissez votre identité .tape', 'Elige tu identidad .tape'],
  intro: [
    'Your @username is unique to your DotTape account. Several people can share a display name. Other services may use different usernames.',
    'Il tuo @nomeutente è unico su DotTape. Più persone possono avere lo stesso nome visualizzato. Altri servizi possono usare nomi utente diversi.',
    'Votre @identifiant est unique sur DotTape. Plusieurs personnes peuvent avoir le même nom affiché. D’autres services peuvent utiliser des identifiants différents.',
    'Tu @usuario es único en DotTape. Varias personas pueden compartir el nombre visible. Otros servicios pueden usar nombres de usuario distintos.'
  ],
  persona: [
    'This username is personal. To reserve a different name for an artist or creator, even if you work alone, go to',
    'Questo nome utente è personale. Per riservare un nome diverso come artista o creator, anche se lavori da solo, vai su',
    'Cet identifiant est personnel. Pour réserver un autre nom en tant qu’artiste ou créateur, même en solo, ouvrez',
    'Este nombre de usuario es personal. Para reservar otro nombre como artista o creador, aunque trabajes en solitario, ve a'
  ],
  organizations: ['Organizations', 'Organizzazioni', 'Organisations', 'Organizaciones'],
  optional: [
    'You can create and play tapes without an account.',
    'Puoi creare e ascoltare cassette senza un account.',
    'Vous pouvez créer et écouter des cassettes sans compte.',
    'Puedes crear y escuchar cintas sin una cuenta.'
  ],
  limit: [
    'One username per account. Once you confirm, you can’t change it yourself.',
    'Un solo nome utente per account. Dopo la conferma non potrai cambiarlo autonomamente.',
    'Un seul identifiant par compte. Une fois confirmé, vous ne pourrez plus le modifier vous-même.',
    'Un nombre de usuario por cuenta. Una vez confirmado, no podrás cambiarlo por tu cuenta.'
  ],
  username: ['Username', 'Nome utente', 'Identifiant', 'Nombre de usuario'],
  rules: [
    'Use 3–24 letters (a–z), digits or underscores. Start with a letter. The @ is optional. We save letters in lowercase.',
    'Usa da 3 a 24 lettere (a–z), cifre o trattini bassi. Inizia con una lettera. La @ è facoltativa. Salviamo le lettere in minuscolo.',
    'Utilisez 3 à 24 lettres (a–z), chiffres ou tirets bas. Commencez par une lettre. Le @ est facultatif. Les lettres sont enregistrées en minuscules.',
    'Usa de 3 a 24 letras (a–z), números o guiones bajos. Empieza por una letra. La @ es opcional. Guardamos las letras en minúsculas.'
  ],
  next: ['Continue', 'Continua', 'Continuer', 'Continuar'],
  edit: ['Choose another name', 'Scegli un altro nome', 'Choisir un autre identifiant', 'Elegir otro nombre'],
  emailHint: [
    'Verify your email to sign in or create a DotTape account. You’ll confirm the username separately.',
    'Verifica l’email per accedere o creare un account DotTape. Confermerai il nome utente in un passaggio separato.',
    'Vérifiez votre adresse e-mail pour vous connecter ou créer un compte DotTape. Vous confirmerez votre identifiant séparément.',
    'Verifica tu correo para acceder o crear una cuenta de DotTape. Confirmarás el nombre de usuario por separado.'
  ],
  confirm: ['Confirm username', 'Conferma nome utente', 'Confirmer l’identifiant', 'Confirmar nombre de usuario'],
  claimed: ['Your DotTape username', 'Il tuo nome utente DotTape', 'Votre identifiant DotTape', 'Tu nombre de usuario de DotTape'],
  retry: ['Try again', 'Riprova', 'Réessayer', 'Reintentar'],
  busy: ['Please wait…', 'Attendi…', 'Un instant…', 'Espera un momento…'],
  unavailable: [
    'Usernames are temporarily unavailable. Please try again later.',
    'I nomi utente sono temporaneamente non disponibili. Riprova più tardi.',
    'Les identifiants sont momentanément indisponibles. Réessayez plus tard.',
    'Los nombres de usuario no están disponibles temporalmente. Inténtalo más tarde.'
  ],
  taken: [
    'That username is taken. Choose another.',
    'Nome utente già in uso. Scegline un altro.',
    'Cet identifiant est déjà pris. Choisissez-en un autre.',
    'Ese nombre de usuario ya está en uso. Elige otro.'
  ],
  reserved: [
    'That username is reserved. Choose another.',
    'Nome utente riservato. Scegline un altro.',
    'Cet identifiant est réservé. Choisissez-en un autre.',
    'Ese nombre de usuario está reservado. Elige otro.'
  ],
  profile: ['Roles and contact details (optional)', 'Ruoli e contatti (facoltativi)', 'Rôles et coordonnées (facultatifs)', 'Roles y contacto (opcional)'],
  publicLinks: ['Choose which website, music and social links to show', 'Scegli quali link al sito e ai profili musicali e social mostrare', 'Choisir les liens vers le site et les profils musicaux et sociaux à publier', 'Elegir qué enlaces al sitio y a los perfiles musicales y sociales mostrar'],
  private: [
    'Only you and the DotTape team can see these details. You won’t be added to a newsletter.',
    'Solo tu e il team DotTape potete vedere questi dati. Non ti iscriveremo ad alcuna newsletter.',
    'Seuls vous et l’équipe DotTape pouvez voir ces informations. Vous ne serez inscrit à aucune newsletter.',
    'Solo tú y el equipo de DotTape podéis ver estos datos. No te suscribiremos a ningún boletín.'
  ],
  roles: ['Choose any that apply', 'Scegli uno o più ruoli', 'Choisissez un ou plusieurs rôles', 'Elige uno o varios roles'],
  listener: ['Listener', 'Ascoltatore', 'Auditeur', 'Oyente'],
  creator: ['Creator', 'Creator', 'Créateur', 'Creador'],
  artist: ['Artist', 'Artista', 'Artiste', 'Artista'],
  curator: ['Curator', 'Curatore', 'Programmateur musical', 'Curador musical'],
  label: ['Record label', 'Etichetta', 'Label', 'Sello discográfico'],
  designer: ['Designer', 'Designer', 'Designer', 'Diseñador'],
  developer: ['Developer', 'Sviluppatore', 'Développeur', 'Desarrollador'],
  node_operator: ['Node operator', 'Gestore di un nodo', 'Opérateur de nœud', 'Operador de nodo'],
  other: ['Other', 'Altro', 'Autre', 'Otro'],
  contactEmail: ['Contact email', 'Email di contatto', 'E-mail de contact', 'Correo de contacto'],
  contactUrl: ['Website or profile (HTTPS)', 'Sito o profilo (HTTPS)', 'Site ou profil (HTTPS)', 'Sitio web o perfil (HTTPS)'],
  save: ['Save changes', 'Salva modifiche', 'Enregistrer', 'Guardar cambios'],
  clear: ['Clear fields', 'Svuota i campi', 'Vider les champs', 'Vaciar campos'],
  saved: ['Changes saved.', 'Modifiche salvate.', 'Modifications enregistrées.', 'Cambios guardados.'],
  invalidProfile: [
    'Check your roles, contact email and website. Links must start with https://.',
    'Controlla i ruoli, l’email di contatto e il sito. I link devono iniziare con https://.',
    'Vérifiez les rôles, l’adresse e-mail et le site. Les liens doivent commencer par https://.',
    'Revisa los roles, el correo de contacto y el sitio web. Los enlaces deben empezar por https://.'
  ],
  noScript: [
    'Enable JavaScript to claim a username.',
    'Attiva JavaScript per scegliere un nome utente.',
    'Activez JavaScript pour choisir un identifiant.',
    'Activa JavaScript para elegir un nombre de usuario.'
  ],
} satisfies Record<string, [string, string, string, string]>;

export function claimText(lang: Language) {
  const index = codes.indexOf(lang);
  return Object.fromEntries(Object.entries(copy).map(([key, values]) => [key, values[index]])) as Record<keyof typeof copy, string>;
}
