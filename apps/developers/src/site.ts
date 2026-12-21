export const languages = ['en','it','fr','es'] as const;
export type Language = typeof languages[number];
export const prefix = (lang:Language) => lang === 'en' ? '/' : '/' + lang + '/';
export const guides = ['prepare-a-tape','build-a-player','tapekit-swift','tapekit-kotlin','tapekit-qt','account-kit','public-catalog','run-a-node','register-an-app'];
export const copy = {
  en: ['Build with', 'Read a cassette, build a player or connect your app to the open music format.', 'Guides', 'My apps', 'Start building', 'Try the API', 'On this page', 'Skip to content', 'Read the specification', 'Explore the public API and send read-only requests without signing in.', 'First request', 'All guides', 'Language'],
  it: ['Sviluppa con', 'Leggi una cassetta, crea un lettore o collega la tua app al formato musicale aperto.', 'Guide', 'Le mie app', 'Inizia da qui', 'Prova le API', 'In questa pagina', 'Vai al contenuto', 'Leggi la specifica', 'Esplora le API pubbliche e invia richieste di sola lettura senza accedere.', 'Prima richiesta', 'Tutte le guide', 'Lingua'],
  fr: ['Créer avec', 'Lisez une cassette, créez un lecteur ou connectez votre application au format musical ouvert.', 'Guides', 'Mes applications', 'Premiers pas', 'Tester l’API', 'Sur cette page', 'Aller au contenu', 'Lire la spécification', 'Explorez l’API publique et envoyez des requêtes en lecture seule sans connexion.', 'Première requête', 'Tous les guides', 'Langue'],
  es: ['Crea con', 'Lee una cinta, crea un reproductor o conecta tu aplicación al formato musical abierto.', 'Guías', 'Mis aplicaciones', 'Primeros pasos', 'Probar la API', 'En esta página', 'Ir al contenido', 'Leer la especificación', 'Explora la API pública y envía solicitudes de solo lectura sin iniciar sesión.', 'Primera solicitud', 'Todas las guías', 'Idioma'],
};
