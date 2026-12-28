const languages = ['en', 'it', 'fr', 'es'];
const copy = {
  search: ['Search endpoints', 'Cerca endpoint', 'Rechercher un endpoint', 'Buscar endpoints'],
  methods: ['All methods', 'Tutti i metodi', 'Toutes les méthodes', 'Todos los métodos'],
  endpoints: ['Endpoints', 'Endpoint', 'Endpoints', 'Endpoints'],
  none: ['No matching endpoints', 'Nessun endpoint trovato', 'Aucun résultat', 'No hay resultados'],
  credentials: ['Set up OAuth and API keys', 'Configura OAuth e le chiavi API', 'Configurer OAuth et les clés API', 'Configurar OAuth y las claves API'],
  params: ['Parameters', 'Parametri', 'Paramètres', 'Parámetros'],
  optional: ['Optional', 'Facoltativo', 'Facultatif', 'Opcional'],
  required: ['Required', 'Obbligatorio', 'Obligatoire', 'Obligatorio'],
  example: ['Example body', 'Corpo di esempio', 'Exemple de corps', 'Ejemplo de cuerpo'],
  schema: ['Schema', 'Schema', 'Schéma', 'Esquema'],
  recordPlay: ['Report an eligible play from an approved player.', 'Segnala un ascolto valido da un lettore autorizzato.', 'Signaler une écoute admissible depuis un lecteur autorisé.', 'Registrar una escucha válida desde un reproductor autorizado.'],
  recordDelivery: ['Report a signed delivery from an authorized node.', 'Segnala una consegna firmata da un nodo autorizzato.', 'Signaler une livraison signée par un nœud autorisé.', 'Registrar una entrega firmada por un nodo autorizado.'],
  recordEvent: ['Report an anonymous event with consent. Web clients must provide a matching Origin.', 'Segnala un evento anonimo con consenso. I client web devono indicare l’origine corretta in Origin.', 'Signaler un événement anonyme avec consentement. Les clients web doivent renseigner l’en-tête Origin correspondant.', 'Registrar un evento anónimo con consentimiento. Los clientes web deben enviar la cabecera Origin correspondiente.'],
  preflight: ['Check whether a browser may send this request.', 'Verifica se il browser può inviare la richiesta.', 'Vérifier si le navigateur peut envoyer cette requête.', 'Comprobar si el navegador puede enviar esta solicitud.'],
  exampleOnly: ['Reference only. This operation cannot be sent here.', 'Solo documentazione. Questa operazione non si può inviare da qui.', 'Documentation uniquement. Cet envoi est désactivé ici.', 'Solo documentación. Esta operación no se puede enviar desde aquí.'],
  send: ['Send request', 'Invia richiesta', 'Envoyer la requête', 'Enviar solicitud'],
  copy: ['Copy', 'Copia', 'Copier', 'Copiar'],
  copied: ['Copied', 'Copiato', 'Copié', 'Copiado'],
  failedCopy: ['Select and copy the code', 'Seleziona e copia il codice', 'Sélectionnez et copiez le code', 'Selecciona y copia el código'],
  response: ['Live response', 'Risposta dal server', 'Réponse du serveur', 'Respuesta del servidor'],
  waiting: ['Waiting for a response…', 'In attesa della risposta…', 'Réponse en attente…', 'Esperando respuesta…'],
  error: ['Request failed. Try again.', 'Richiesta non riuscita. Riprova.', 'Échec de la requête. Réessayez.', 'La solicitud falló. Vuelve a intentarlo.'],
  responses: ['Responses', 'Risposte', 'Réponses', 'Respuestas'],
  headers: ['Headers', 'Intestazioni', 'En-têtes', 'Cabeceras'],
  read: ['Only public GET and HEAD requests can run here.', 'Puoi inviare solo richieste pubbliche GET e HEAD.', 'Seules les requêtes publiques GET et HEAD sont disponibles.', 'Solo se permiten solicitudes públicas GET y HEAD.'],
  empty: ['No response body', 'Nessun corpo nella risposta', 'Réponse sans corps', 'Respuesta sin cuerpo'],
  default: ['Default', 'Predefinito', 'Par défaut', 'Predeterminado'],
  descriptions: [
    'Public nodes, editions and eligible replicas', 'Public cost snapshots. Unavailable sources are null.',
    'Public listens and downloads by period', 'Closed UTC weeks', 'Public counters', 'Accepted',
    'Public aggregate snapshot', 'Anonymous RFC discussion', 'Invalid request', 'Service unavailable',
    'Origin, privacy control or eligibility check failed', 'Rate limit reached', 'Nonce already used',
    'Collection disabled or unknown URL', 'Body exceeds 512 bytes', 'Expected uncompressed JSON',
    'Unchanged', 'Invalid filter combination', 'Read budget exceeded', 'Storage unavailable',
    'Invalid RFC', 'Discussion unavailable',
    'App-specific subject, optional alias and authorized organizations', 'Registered app and environment',
    'Sample catalog in sandbox or public catalog in production', 'Missing or invalid credential',
  ],
};
const descriptions = {
  it: [
    'Nodi pubblici, edizioni e repliche disponibili', 'Costi pubblici. Le fonti non disponibili valgono null.',
    'Ascolti e download pubblici per periodo', 'Settimane UTC concluse', 'Contatori pubblici', 'Accettata',
    'Dati pubblici aggregati', 'Discussione RFC anonima', 'Richiesta non valida', 'Servizio non disponibile',
    'Controllo di origine, privacy o idoneità non superato', 'Limite di richieste raggiunto', 'Nonce già utilizzato',
    'Raccolta disattivata o URL sconosciuto', 'Corpo oltre 512 byte', 'È richiesto JSON non compresso',
    'Invariato', 'Combinazione di filtri non valida', 'Limite di letture superato', 'Archivio non disponibile',
    'RFC non valida', 'Discussione non disponibile',
    'Identificativo specifico per l’app, alias facoltativo e organizzazioni autorizzate', 'App registrata e ambiente',
    'Catalogo di esempio in sandbox o catalogo pubblico in produzione', 'Credenziale assente o non valida',
  ],
  fr: [
    'Nœuds publics, éditions et répliques disponibles', 'Coûts publics. Les sources indisponibles valent null.',
    'Écoutes et téléchargements publics par période', 'Semaines UTC terminées', 'Compteurs publics', 'Acceptée',
    'Données publiques agrégées', 'Discussion RFC anonyme', 'Requête invalide', 'Service indisponible',
    'Échec du contrôle d’origine, de confidentialité ou d’éligibilité', 'Limite de requêtes atteinte', 'Nonce déjà utilisé',
    'Collecte désactivée ou URL inconnue', 'Corps supérieur à 512 octets', 'JSON non compressé attendu',
    'Sans modification', 'Combinaison de filtres invalide', 'Limite de lectures dépassée', 'Stockage indisponible',
    'RFC invalide', 'Discussion indisponible',
    'Identifiant propre à l’application, alias facultatif et organisations autorisées', 'Application enregistrée et environnement',
    'Catalogue de test en bac à sable ou catalogue public en production', 'Identifiant absent ou invalide',
  ],
  es: [
    'Nodos públicos, ediciones y réplicas disponibles', 'Costes públicos. Las fuentes no disponibles tienen valor null.',
    'Escuchas y descargas públicas por periodo', 'Semanas UTC finalizadas', 'Contadores públicos', 'Aceptada',
    'Datos públicos agregados', 'Debate RFC anónimo', 'Solicitud no válida', 'Servicio no disponible',
    'Error de origen, privacidad o elegibilidad', 'Límite de solicitudes alcanzado', 'Nonce ya utilizado',
    'Recopilación desactivada o URL desconocida', 'Cuerpo de más de 512 bytes', 'Se esperaba JSON sin comprimir',
    'Sin cambios', 'Combinación de filtros no válida', 'Límite de lecturas superado', 'Almacenamiento no disponible',
    'RFC no válida', 'Debate no disponible',
    'Identificador específico de la aplicación, alias opcional y organizaciones autorizadas', 'Aplicación registrada y entorno',
    'Catálogo de prueba en el entorno de pruebas o catálogo público en producción', 'Credencial ausente o no válida',
  ],
};

export function labels(lang) {
  const index = Math.max(0, languages.indexOf(lang));
  const { descriptions: original, ...ui } = copy;
  const labels = /** @type {Record<keyof typeof ui, string>} */ (
    Object.fromEntries(Object.entries(ui).map(([key, text]) => [key, text[index]]))
  );
  return { ...labels, describe: text => descriptions[lang]?.[original.indexOf(text)] ?? text };
}
