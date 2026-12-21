import type { pages } from '../../content.mjs';
import type { Language } from './languages';

const descriptions = {
  privacy: [
    'Find out what stays on your device, what DotTape processes when you visit or participate, and how to exercise your privacy rights.',
    'Scopri cosa resta sul tuo dispositivo, quali dati tratta DotTape quando visiti il sito o partecipi e come esercitare i tuoi diritti.',
    'Découvrez ce qui reste sur votre appareil, les données que DotTape traite lors de vos visites et contributions et comment exercer vos droits.',
    'Descubre qué queda en tu dispositivo, qué datos trata DotTape cuando visitas el sitio o participas y cómo ejercer tus derechos.',
  ],
  community: [
    'Vote on track rights with the DotTape community, comment on GitHub or try a proposal about private tapes, credits or playback without an account.',
    'Vota con la community di DotTape sui diritti delle tracce, commenta su GitHub o prova senza account una proposta su cassette private, crediti e ascolto.',
    'Votez sur les droits des pistes avec la communauté DotTape, commentez sur GitHub ou testez sans compte une proposition sur les cassettes privées ou l’écoute.',
    'Vota sobre los derechos de las pistas con la comunidad de DotTape, comenta en GitHub o prueba sin cuenta una propuesta sobre cintas privadas o reproducción.',
  ],
  'spec/v0.2': [
    'Read the current DotTape v0.2 draft. Explore Opus and FLAC audio, exact frame counts and signed editions, then test playback in other players.',
    'Leggi la bozza attuale di DotTape v0.2. Esplora l’audio Opus e FLAC, il conteggio esatto dei frame e le edizioni firmate, poi prova altri lettori.',
    'Consultez la version de travail actuelle de DotTape v0.2. Découvrez l’audio Opus et FLAC, le décompte des trames et les éditions signées.',
    'Lee el borrador actual de DotTape v0.2. Explora el audio Opus y FLAC, el recuento exacto de tramas y las ediciones firmadas, y prueba otros reproductores.',
  ],
  'spec/v0.1': [
    'DotTape v0.2 supersedes this draft. Consult the v0.1 archive to check compatibility with existing PCM WAV tapes and their timing rules.',
    'La v0.2 sostituisce questa bozza. Consulta la v0.1 in archivio per verificare la compatibilità con le cassette PCM WAV e le regole di durata.',
    'La v0.2 remplace ce projet. Consultez la v0.1 archivée pour vérifier la compatibilité avec les cassettes PCM WAV et leurs règles de durée.',
    'La v0.2 sustituye a este borrador. Consulta la v0.1 archivada para comprobar la compatibilidad con los casetes PCM WAV y sus reglas de duración.',
  ],
  manifesto: [
    'Why give an album two sides and a time limit? The DotTape manifesto explores the choices behind a record you can keep or give away.',
    'Perché dare a un album due lati e un limite di tempo? Il manifesto di DotTape racconta le scelte dietro un disco da conservare o regalare.',
    'Pourquoi donner à un album deux faces et une durée limitée ? Le manifeste de DotTape explore les choix qui façonnent un disque à garder ou à offrir.',
    '¿Por qué darle a un álbum dos caras y un límite de tiempo? El manifiesto de DotTape explora las decisiones que dan forma a un disco para guardar o regalar.',
  ],
  artists: [
    'See how artists can keep an album’s sequence, artwork and credits together in DotTape, and explore a proposal for funding the next session.',
    'Scopri come riunire sequenza dei brani, grafica e crediti di un album in DotTape e leggi la proposta per finanziare la prossima sessione in studio.',
    'Découvrez comment réunir l’ordre des titres, la pochette et les crédits d’un album dans DotTape, puis une piste pour financer la prochaine séance.',
    'Descubre cómo reunir el orden de las pistas, la portada y los créditos de un álbum en DotTape y una propuesta para financiar la próxima sesión.',
  ],
  curators: [
    'Make a mixtape for your sister’s first morning in a new city. See how the order of the songs and the turn between sides shape the story.',
    'Prepara un mixtape per la prima mattina di tua sorella in una nuova città. Scopri come l’ordine dei brani e il cambio di lato raccontano una storia.',
    'Composez une mixtape pour le premier matin de votre sœur dans une nouvelle ville. L’ordre des morceaux et le changement de face racontent une histoire.',
    'Prepara una mixtape para la primera mañana de tu hermana en una ciudad nueva. El orden de las canciones y el cambio de cara cuentan una historia.',
  ],
  listeners: [
    'Hear Low Water on a mixtape, then at the end of Side A of Harbour Lights. Discover what the next track adds to a song you already know.',
    'Ascolta Low Water in un mixtape e poi alla fine del lato A di Harbour Lights. Scopri cosa aggiunge il brano successivo a una canzone che già conosci.',
    'Écoutez Low Water sur une mixtape, puis à la fin de la face A de Harbour Lights. Découvrez ce que le titre suivant révèle de cette chanson familière.',
    'Escucha Low Water en una mixtape y al final de la cara A de Harbour Lights. Descubre qué aporta la siguiente pista a una canción que ya conoces.',
  ],
  listen: [
    'Play On the way home in Unstream. Flip the demo tape at 00:20 to hear Side B answer four notes on Side A, or try your own .tape file.',
    'Ascolta On the way home con Unstream. Gira la cassetta demo a 00:20 per sentire la risposta alle quattro note del lato A o prova un tuo file .tape.',
    'Écoutez On the way home avec Unstream. Retournez la cassette à 00:20 pour entendre la réponse aux quatre notes de la face A ou essayez votre fichier .tape.',
    'Escucha On the way home con Unstream. Gira la cinta a los 00:20 para oír la respuesta a las cuatro notas de la cara A o prueba tu archivo .tape.',
  ],
  principles: [
    'Explore the principles behind DotTape, from two sides of limited duration and creative control over each edition to portability across players.',
    'Scopri i principi di DotTape, dai due lati di durata limitata al controllo creativo su ogni edizione e alla possibilità di cambiare lettore.',
    'Découvrez les principes de DotTape, de la durée limitée des deux faces à la liberté de concevoir chaque édition et de changer de lecteur.',
    'Conoce los principios de DotTape, desde las dos caras de tiempo limitado hasta el control creativo de cada edición y la libertad de cambiar de reproductor.',
  ],
  glossary: [
    'Look up DotTape terms for recordings, tracks, sides and editions, along with the vocabulary of authorship, federation and file validation.',
    'Consulta i termini di DotTape per registrazioni, tracce, lati ed edizioni e le definizioni relative ad autori, federazione e validazione dei file.',
    'Retrouvez les termes de DotTape pour les enregistrements, pistes, faces et éditions, ainsi que le vocabulaire de la fédération et de la validation.',
    'Consulta los términos de DotTape para grabaciones, pistas, caras y ediciones, junto con las definiciones de autoría, federación y validación de archivos.',
  ],
  'domain-model': [
    'Follow one recording through an album and a mixtape to see how DotTape models editions, revisions, authorship, ownership and playback.',
    'Segui una registrazione tra un album e un mixtape per capire come DotTape distingue edizioni, revisioni, paternità, proprietà e riproduzione.',
    'Suivez un enregistrement d’un album à une mixtape pour comprendre comment DotTape distingue éditions, révisions, attribution, propriété et lecture.',
    'Sigue una grabación en un álbum y una mixtape para entender cómo distingue DotTape ediciones, revisiones, la autoría, la propiedad y la reproducción.',
  ],
  governance: [
    'Read how DotTape decisions are made, which review process is proposed and what remains open about federation stewardship and licensing.',
    'Scopri come si prendono le decisioni in DotTape, quale processo di revisione è proposto e quali questioni restano aperte su federazione e licenze.',
    'Découvrez comment se prennent les décisions de DotTape, le processus de révision proposé et les questions ouvertes sur la fédération et les licences.',
    'Conoce cómo se toman las decisiones en DotTape, el proceso de revisión propuesto y las cuestiones pendientes sobre la federación y las licencias.',
  ],
  'open-finance': [
    'Review DotTape’s expenses and the proposed cost of covering minting fees for the first 100,000 certified cassette copies. Download the public expense ledger.',
    'Consulta le spese di DotTape e la stima per coprire il mint delle prime 100.000 copie certificate delle cassette. Scarica il rendiconto pubblico.',
    'Consultez les dépenses de DotTape et le coût estimé de la création des jetons pour les 100 000 premières copies certifiées. Téléchargez le registre public.',
    'Consulta los gastos de DotTape y el coste estimado de cubrir la acuñación de las primeras 100.000 copias certificadas. Descarga el registro público.',
  ],
  'open-analytics': [
    'Follow public plays and downloads from the first event in Open Analytics Live. Explore charts for tapes, tracks and credited authors.',
    'Segui ascolti e download pubblici dal primo evento in Open Analytics Live. Esplora i grafici per cassette, brani e autori accreditati.',
    'Suivez les écoutes et téléchargements publics dès le premier événement avec Open Analytics Live. Explorez les graphiques par cassette, piste et auteur crédité.',
    'Sigue las escuchas y descargas públicas desde el primer evento con Open Analytics Live. Explora gráficos por casete, pista y autor acreditado.',
  ],
  contributors: [
    'Meet the creator of DotTape and learn how a translation, a listening note or a test case can help improve the draft.',
    'Conosci il creatore di DotTape e scopri come una traduzione, una nota di ascolto o un caso di test possono migliorare la bozza.',
    'Découvrez le créateur de DotTape et comment une traduction, une note d’écoute ou un cas de test peuvent aider à améliorer le projet de spécification.',
    'Conoce al creador de DotTape y descubre cómo una traducción, una nota de escucha o un caso de prueba pueden mejorar el borrador.',
  ],
  'founding-contributors': [
    'Meet DotTape’s Founding Contributors. Adana’s question about playing a tape led to a new button in Studio after each download.',
    'Scopri i Founding Contributors di DotTape. Una domanda di Adana su come ascoltare una cassetta ha portato a un nuovo pulsante in Studio dopo il download.',
    'Découvrez les Founding Contributors de DotTape. Une question d’Adana sur l’écoute d’une cassette a donné lieu à un nouveau bouton dans Studio après le téléchargement.',
    'Conoce a los Founding Contributors de DotTape. Una pregunta de Adana sobre cómo escuchar una cinta dio lugar a un nuevo botón en Studio tras la descarga.',
  ],
  roadmap: [
    'Follow DotTape milestones for the format, playback and developer tools. See what is available today and what still needs community review.',
    'Segui le tappe di DotTape per il formato, la riproduzione e gli strumenti di sviluppo. Scopri cosa è disponibile e cosa è ancora in discussione.',
    'Suivez les étapes de DotTape pour le format, la lecture et les outils de développement. Découvrez les nouveautés et les propositions en discussion.',
    'Sigue los hitos de DotTape para el formato, la reproducción y las herramientas de desarrollo. Consulta las novedades y las propuestas en debate.',
  ],
  changelog: [
    'Explore recent DotTape releases, from developer guides and app registration to optional reports in Studio and Playground.',
    'Scopri le novità di DotTape, dalle guide e dalla registrazione delle app ai dati facoltativi di Studio e Playground.',
    'Découvrez les nouveautés de DotTape, des guides et de l’enregistrement des applications aux rapports facultatifs de Studio et Playground.',
    'Descubre las novedades de DotTape, desde las guías y el registro de aplicaciones hasta los informes opcionales de Studio y Playground.',
  ],
  decisions: [
    'See which parts of DotTape v0.2 are approved for prototypes and which questions still need community review and interoperability tests.',
    'Scopri quali parti di DotTape v0.2 sono approvate per i prototipi e quali richiedono ancora il confronto con la community e test di interoperabilità.',
    'Découvrez les choix validés pour les prototypes DotTape v0.2 et les questions qui nécessitent encore un examen communautaire et des essais d’interopérabilité.',
    'Consulta qué partes de DotTape v0.2 se aprobaron para los prototipos y qué cuestiones requieren revisión de la comunidad y pruebas de interoperabilidad.',
  ],
  'adr/0001': [
    'ADR 0001 records why DotTape publishes its documentation with Astro while keeping the specification in canonical Markdown files.',
    'L’ADR 0001 spiega perché DotTape pubblica la documentazione con Astro e conserva la specifica in file Markdown come fonte canonica.',
    'L’ADR 0001 explique pourquoi DotTape publie sa documentation avec Astro et conserve les fichiers Markdown comme source de référence de la spécification.',
    'El ADR 0001 explica por qué DotTape publica la documentación con Astro y conserva la especificación en archivos Markdown como fuente canónica.',
  ],
  'adr/0002': [
    'ADR 0002 explains why the experimental .tape file contains its own resources and treats references to external resources as a separate proposal.',
    'L’ADR 0002 spiega perché il file .tape sperimentale contiene le proprie risorse e riserva i riferimenti a risorse esterne a una proposta separata.',
    'L’ADR 0002 explique pourquoi le fichier .tape expérimental contient ses ressources et traite les références externes dans une proposition distincte.',
    'El ADR 0002 explica por qué el archivo .tape experimental contiene sus propios recursos y deja las referencias externas para una propuesta aparte.',
  ],
  'adr/0003': [
    'ADR 0003 compares NEAR and Base for proposed DotTape copy certificates. No network has been adopted and no contract has been deployed.',
    'L’ADR 0003 confronta NEAR e Base per la proposta di certificare le copie DotTape. Nessuna rete è stata adottata e nessun contratto è stato distribuito.',
    'L’ADR 0003 compare NEAR et Base pour la certification envisagée des copies DotTape. Aucun réseau n’a été retenu et aucun contrat n’a été déployé.',
    'El ADR 0003 compara NEAR y Base para la propuesta de certificar copias de DotTape. No se ha adoptado ninguna red ni se ha desplegado ningún contrato.',
  ],
  'rfc/0001': [
    'RFC 0001 explains how DotTape times each side of a C30, C60 or C90 cassette, counts silence and calculates the position after a flip.',
    'La RFC 0001 spiega come DotTape misura la durata dei lati di una C30, C60 o C90, conta i silenzi e calcola la posizione dopo il cambio di lato.',
    'La RFC 0001 explique comment DotTape mesure la durée des faces d’une C30, C60 ou C90, compte les silences et calcule la position après retournement.',
    'La RFC 0001 explica cómo mide DotTape la duración de cada cara de una C30, C60 o C90, cuenta los silencios y calcula la posición al girar la cinta.',
  ],
  'rfc/0002': [
    'RFC 0002 explores how a proposed DotTape federation could keep an edition available to listeners when a node goes offline.',
    'La RFC 0002 esamina come la federazione proposta per DotTape potrebbe mantenere disponibile un’edizione quando un nodo va offline.',
    'La RFC 0002 examine comment la fédération proposée pour DotTape pourrait préserver l’accès à une édition lorsqu’un nœud devient indisponible.',
    'La RFC 0002 estudia cómo la federación propuesta para DotTape podría mantener una edición disponible cuando un nodo se desconecta.',
  ],
  'rfc/0003': [
    'RFC 0003 proposes how DotTape could distinguish who created an edition, who owns a copy and who has permission to play it.',
    'La RFC 0003 propone come distinguere in DotTape chi ha creato un’edizione, chi possiede una copia e chi ha il permesso di riprodurla.',
    'La RFC 0003 propose de distinguer dans DotTape qui a créé une édition, qui possède une copie et qui a le droit de l’écouter.',
    'La RFC 0003 propone distinguir en DotTape quién creó una edición, quién posee una copia y quién tiene permiso para reproducirla.',
  ],
  'rfc/0004': [
    'RFC 0004 describes what the experimental .tape file contains, what a proposed NFT certificate could prove and how the two would relate.',
    'La RFC 0004 descrive il contenuto del file .tape sperimentale, cosa potrebbe dimostrare il certificato NFT proposto e il legame tra i due.',
    'La RFC 0004 décrit le contenu du fichier .tape expérimental, ce que le certificat NFT proposé pourrait prouver et le lien entre les deux.',
    'La RFC 0004 describe el contenido del archivo .tape experimental, qué podría demostrar el certificado NFT propuesto y cómo se relacionarían.',
  ],
  'rfc/0005': [
    'RFC 0005 explores playback of FLAC and Opus in DotTape v0.2 with WebAssembly and native decoders, including the limits of browser support.',
    'La RFC 0005 esamina la riproduzione di FLAC e Opus in DotTape v0.2 con WebAssembly e decoder nativi, inclusi i limiti del supporto nei browser.',
    'La RFC 0005 étudie la lecture de FLAC et d’Opus dans DotTape v0.2 avec WebAssembly et des décodeurs natifs, ainsi que les limites des navigateurs.',
    'La RFC 0005 estudia la reproducción de FLAC y Opus en DotTape v0.2 con WebAssembly y decodificadores nativos, y los límites de los navegadores.',
  ],
  'rfc/0006': [
    'Discuss how track credits, beat licences and samples affect a DotTape release, its FLAC and Opus downloads and the transfer of a certified copy.',
    'Discuti come crediti, licenze dei beat e campioni incidono sulla pubblicazione di una cassetta, sui download FLAC e Opus e sul trasferimento della copia certificata.',
    'Discutez des crédits, des licences de beats et des échantillons, de leur effet sur les téléchargements FLAC et Opus et du transfert d’une copie certifiée.',
    'Debate cómo afectan los créditos, las licencias de bases y las muestras a la publicación, las descargas FLAC y Opus y la transferencia de una copia certificada.',
  ],
  'rfc/0007': [
    'Edition identity. Review this proposal for DotTape v0.2 and share a test case with the community.',
    'Identità dell’edizione. Esamina questa proposta per DotTape v0.2 e condividi un caso di prova con la community.',
    'Identité de l’édition. Examinez cette proposition pour DotTape v0.2 et partagez un cas de test avec la communauté.',
    'Identidad de la edición. Revisa esta propuesta para DotTape v0.2 y comparte un caso de prueba con la comunidad.',
  ],
  'rfc/0008': [
    'Exact duration. Review this proposal for DotTape v0.2 and share a test case with the community.',
    'Durata esatta. Esamina questa proposta per DotTape v0.2 e condividi un caso di prova con la community.',
    'Durée exacte. Examinez cette proposition pour DotTape v0.2 et partagez un cas de test avec la communauté.',
    'Duración exacta. Revisa esta propuesta para DotTape v0.2 y comparte un caso de prueba con la comunidad.',
  ],
  'rfc/0009': [
    'Authorship. Review this proposal for DotTape v0.2 and share a test case with the community.',
    'Paternità delle opere. Esamina questa proposta per DotTape v0.2 e condividi un caso di prova con la community.',
    'Attribution des œuvres. Examinez cette proposition pour DotTape v0.2 et partagez un cas de test avec la communauté.',
    'Autoría. Revisa esta propuesta para DotTape v0.2 y comparte un caso de prueba con la comunidad.',
  ],
  'rfc/0010': [
    'Private delivery. Review this proposal for DotTape v0.2 and share a test case with the community.',
    'Consegna privata. Esamina questa proposta per DotTape v0.2 e condividi un caso di prova con la community.',
    'Livraison privée. Examinez cette proposition pour DotTape v0.2 et partagez un cas de test avec la communauté.',
    'Entrega privada. Revisa esta propuesta para DotTape v0.2 y comparte un caso de prueba con la comunidad.',
  ],
  'rfc/0011': [
    'Continuity. Review this proposal for DotTape v0.2 and share a test case with the community.',
    'Continuità. Esamina questa proposta per DotTape v0.2 e condividi un caso di prova con la community.',
    'Continuité. Examinez cette proposition pour DotTape v0.2 et partagez un cas de test avec la communauté.',
    'Continuidad. Revisa esta propuesta para DotTape v0.2 y comparte un caso de prueba con la comunidad.',
  ],
  'rfc/0012': [
    'Compatibility. Review this proposal for DotTape v0.2 and share a test case with the community.',
    'Compatibilità. Esamina questa proposta per DotTape v0.2 e condividi un caso di prova con la community.',
    'Compatibilité. Examinez cette proposition pour DotTape v0.2 et partagez un cas de test avec la communauté.',
    'Compatibilidad. Revisa esta propuesta para DotTape v0.2 y comparte un caso de prueba con la comunidad.',
  ],
  'rfc/0013': [
    'Follow one .tape download across two volunteer peers and a fallback node. See how a reader can recover missing blocks and verify the edition.',
    'Segui il download di un file .tape da due peer e da un nodo di riserva. Scopri come il lettore recupera i blocchi mancanti e verifica l’edizione.',
    'Suivez le téléchargement d’un fichier .tape depuis deux pairs et un nœud de secours. Découvrez comment récupérer les blocs manquants et vérifier l’édition.',
    'Sigue la descarga de un archivo .tape desde dos pares y un nodo de respaldo. Descubre cómo recuperar los bloques que faltan y verificar la edición.',
  ],
  'rfc/0014': [
    'Explore a voluntary limit of three shared tape archives per device, with two personal choices and a suggested rare edition.',
    'Esamina il limite proposto di tre archivi condivisi per dispositivo, con due scelte personali e un’edizione rara suggerita dalla rete.',
    'Découvrez la proposition de trois archives partagées par appareil, avec deux choix personnels et une suggestion pour préserver une édition rare.',
    'Conoce la propuesta de tres archivos compartidos por dispositivo, con dos elecciones personales y una sugerencia para conservar una edición rara.',
  ],
  'rfc/0015': [
    'Try the proposed DotTracks calculation for verified availability and useful uploads, with one account limit across devices and no cash value.',
    'Prova il calcolo dei DotTracks per disponibilità verificata e dati utili inviati, con un limite per account su tutti i dispositivi e nessun valore monetario.',
    'Simulez les DotTracks pour la disponibilité vérifiée et les envois utiles, avec une limite commune aux appareils du compte et sans valeur monétaire.',
    'Simula los DotTracks por disponibilidad verificada y envíos útiles, con un límite compartido entre dispositivos de la cuenta y sin valor monetario.',
  ],
  'rfc/0016': [
    'Check a signed block list, a one-time challenge and a delivery receipt. Review how DotTape Network would exclude duplicate credit.',
    'Verifica un elenco di blocchi firmato, una richiesta di prova monouso e una ricevuta. Scopri come DotTape Network escluderebbe gli accrediti duplicati.',
    'Vérifiez une liste de blocs signée, un défi à usage unique et un reçu de livraison. Examinez les règles contre les doubles crédits.',
    'Verifica una lista de bloques firmada, un reto de un solo uso y un recibo de entrega. Revisa las reglas para evitar duplicar puntos.',
  ],
  'rfc/0017': [
    'Decide which tapes a peer may share, what a direct connection reveals and how withdrawal affects active and offline replicas.',
    'Scopri quali cassette può condividere un peer, cosa rivela una connessione diretta e come il ritiro incide sulle repliche attive e offline.',
    'Découvrez quelles cassettes partager, ce que révèle une connexion directe et les effets du retrait sur les répliques actives ou hors ligne.',
    'Descubre qué cintas puede compartir un par, qué revela una conexión directa y cómo afecta la retirada a las réplicas activas y desconectadas.',
  ],
  'rfc/0018': [
    'Review a disputed DotTracks credit, an independent appeal and aggregate reporting of experimental service points in Open Finance.',
    'Segui la contestazione di un accredito DotTracks, il ricorso indipendente e il rendiconto aggregato dei punti sperimentali in Open Finance.',
    'Suivez la contestation de points DotTracks, le recours indépendant et la publication de données agrégées dans Open Finance.',
    'Sigue una reclamación de puntos DotTracks, la revisión independiente y la publicación de datos agregados en Open Finance.',
  ],
  'open-questions': [
    'Explore unresolved DotTape questions about edition identity, compatibility, safe playback and the evidence needed to stabilize the draft.',
    'Esplora le questioni aperte di DotTape su identità di un’edizione, compatibilità, riproduzione sicura e prove necessarie per stabilizzare la bozza.',
    'Découvrez les questions ouvertes de DotTape sur l’identité des éditions, la compatibilité, la sécurité de lecture et les preuves à réunir pour la v0.2.',
    'Explora las preguntas abiertas de DotTape sobre identidad de las ediciones, compatibilidad, reproducción segura y pruebas para estabilizar el borrador.',
  ],
} satisfies Record<keyof typeof pages, [en: string, it: string, fr: string, es: string]>;

const index = { en: 0, it: 1, fr: 2, es: 3 } as const;

export function docDescription(slug: keyof typeof pages, lang: Language): string {
  return descriptions[slug][index[lang]];
}
