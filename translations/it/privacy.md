# Informativa sulla privacy

29 dicembre 2026 · dottape.dev

Puoi leggere le RFC e provare il formato senza creare un account. **Chiunque può leggere e copiare i commenti pubblicati.**

## Chi tratta i dati

Il titolare del trattamento per DotTape è Walter Franchetti, Italia. Per una richiesta riservata sui tuoi dati o su una decisione di moderazione, usa il link email sulla [pagina di contatto di Walter Franchetti](https://wa.lter.it/). Indica «Privacy DotTape» nell’oggetto.

Questa informativa riguarda il sito e la [community di DotTape](/community/). Chi gestisce altri lettori o nodi decide come trattare i dati dei propri servizi.

## Quando visiti il sito

- **[DotTape Studio](https://studio.dottape.dev/it/).** Per impostazione predefinita modifichi ed esporti la cassetta nel browser. Puoi crearla senza un account e senza caricare file sul server. Il file scaricato contiene l’audio, i titoli dei brani e il nome indicato per la pubblicazione.
- **Connessione e sicurezza.** Cloudflare distribuisce le pagine e può trattare indirizzo IP, orario, percorso richiesto, dati del browser e segnali di sicurezza. Può usare cookie tecnici per verificare la connessione. Il nostro interesse legittimo è mantenere il sito disponibile e prevenire abusi.
- **Preferenze.** Quando scegli una lingua, il browser la salva sul dispositivo e la comunica a DotTape con un cookie di prima parte per un massimo di 180 giorni. In assenza del cookie, la pagina iniziale usa le preferenze linguistiche del browser. Nel [Playground](/playground/) la modalità personale salva sul dispositivo lato, posizione e direzione associati all’impronta dell’edizione. In modalità ospite la posizione resta in memoria. Puoi eliminare le preferenze cancellando i dati del sito nel browser.
- **File e lettore.** Il controllo del file avviene sul dispositivo. Quando si carica il lettore incorporato, il browser contatta unstream.app e gli comunica dati di connessione. Solo se scegli di aprire il tuo file nel lettore, il browser gli passa una copia completa, inclusi i metadati interni, senza nome del file o data di modifica. Il file non viene allegato alle discussioni.
- **Bozze.** Puoi copiare il testo negli appunti del dispositivo. Se lo incolli in un altro servizio, si applicano anche le regole di quel servizio.

## Progetti privati in Studio · Progetto pilota

L’accesso con un account .tape è facoltativo. Studio riceve un identificativo esclusivo per questo servizio e un riferimento alla tua autorizzazione. Il solo accesso non trasferisce i tuoi contenuti.

Puoi salvare profili privati di artista o creator e progetti in Cloudflare D1. Un progetto può includere titoli, durate, ordine dei brani sui due lati, crediti, testi del libretto e, se li aggiungi, identificativi dei brani su Suno. Studio conserva audio e immagini originali in uno spazio privato su Cloudflare R2 solo se scegli di caricarli. Puoi eliminare i profili, i progetti e i file salvati.

Con un’autorizzazione separata, un assistente collegato a Studio tramite il Model Context Protocol (MCP) può elencare i progetti, leggerne i contenuti e crearne di nuovi. L’assistente riceve i dati del progetto che autorizzi a condividere. Non può accedere ai file originali, modificare o eliminare progetti esistenti né pubblicare cassette. Prima di condividere un progetto, consulta l’informativa sulla privacy del fornitore dell’assistente. Puoi autorizzare l’accesso per un massimo di sette giorni e scollegare l’assistente anche prima.

Se colleghi Suno e DotTape allo stesso assistente, autorizzi ciascun servizio separatamente. L’assistente può usare i titoli e le durate dei brani scelti e, se vuoi, i loro identificativi Suno per preparare un progetto in Studio. Controlla cosa condividi con ciascun servizio. Studio non ha accesso al tuo account Suno. Scegli tu i file audio dal tuo dispositivo. Puoi scollegare ciascun servizio nelle impostazioni dell’assistente.

Quando elimini il tuo account .tape, Studio avvia anche la rimozione dei dati privati. I file caricati e rimasti senza progetto vengono rimossi a partire da 24 ore dopo il caricamento.

## Misurazione facoltativa delle inserzioni Meta

**La misurazione è disattivata per impostazione predefinita.** Sulla pagina della campagna puoi accettarla o rifiutarla. In entrambi i casi puoi usare tutte le funzioni della pagina. Il cookie `dottape.meta` ricorda la scelta per 180 giorni solo su dottape.dev. Puoi cambiarla in qualsiasi momento nelle [preferenze pubblicitarie in fondo alla pagina della campagna](/ph/#ad-settings). Se revochi il consenso, gli invii futuri si interrompono.

Con il tuo consenso, DotTape comunica a Meta Platforms Ireland le visite a quella pagina e i clic sui suoi link a Studio e Product Hunt per misurare l’efficacia delle inserzioni. Il browser richiede l’immagine del Pixel di Meta senza caricare script di Meta. Il nostro server invia lo stesso evento tramite l’API Conversions. Un identificativo casuale permette a Meta di riconoscere i due invii dello stesso evento.

Meta riceve il tipo e l’ora dell’evento, il percorso della pagina della campagna, l’identificativo dell’evento, l’indirizzo IP e lo user agent del browser. Escludiamo i parametri di ricerca dell’URL, l’audio e i dati inseriti nel modulo per riservare il nome utente. A seconda delle impostazioni del browser, Meta può anche ricevere e usare i propri cookie. Consulta l’[informativa sulla privacy di Meta](https://www.facebook.com/privacy/policy/).

## Misurazioni dell’ecosistema

L’[osservatorio](/open-analytics/) legge i rapporti pubblici dei nodi e dei fornitori e, quando autorizzato, le statistiche aggregate di GitHub e Cloudflare. I fornitori trattano le richieste secondo le proprie informative sulla privacy. Per queste misurazioni DotTape non aggiunge cookie di tracciamento, identificatori dei visitatori o impronte del browser. Non ricostruisce le sessioni né collega le visite tra siti.

Teniamo separati paese, sezione del percorso e dominio di provenienza su GitHub. Escludiamo parametri di ricerca e identificatori dinamici. Se una categoria ha meno di 10 osservazioni, omettiamo l’intera suddivisione per quell’intervallo. Per la classifica delle pagine ogni percorso pubblico autorizzato deve raggiungere almeno 10 richieste GET HTML riuscite nel quarto d’ora. Cloudflare fornisce il numero giornaliero di indirizzi IP distinti, compreso il traffico automatico. Il rapporto non contiene gli indirizzi.

Dove il servizio è abilitato, leggiamo gli aggregati giornalieri di Cloudflare Web Analytics solo per le pagine pubbliche autorizzate. Teniamo separati tipo di dispositivo, famiglia del browser, famiglia del sistema operativo e paese. Escludiamo le pagine degli account e di autenticazione. Il servizio di identità può pubblicare conteggi arrotondati dopo la verifica delle soglie. Non invia dati dei singoli account all’osservatorio. Quando riceviamo un segnale Global Privacy Control o Do Not Track, saltiamo il conteggio delle provenienze e le segnalazioni facoltative di ascolto e della campagna. Le operazioni di rete e i trattamenti dei fornitori restano separati.

Per le navigazioni riuscite su dottape.dev leggiamo l’intestazione `Referer` del browser, che può mancare o essere inesatta. Conteggiamo solo i domini esterni autorizzati, senza salvare l’URL né collegare il dominio a paese, pagina o ascoltatore. Di norma eliminiamo i contatori temporanei entro 48 ore. A giornata UTC conclusa pubblichiamo solo i domini con almeno 10 richieste valide, senza un totale delle provenienze. Queste precauzioni limitano le deduzioni senza garantire l’anonimato. Per la musica valgono le regole separate descritte di seguito.

## Invii facoltativi per ascolto e strumenti

Sul web le opzioni sono disattivate in partenza e valgono per la pagina aperta. Nelle Opzioni di Unstream Web puoi scegliere separatamente di condividere le tappe dell’ascolto e l’esplorazione dei contenuti editoriali, le importazioni riuscite o i dati diagnostici come gli errori di riproduzione. In Studio e Playground puoi condividere gli esiti delle esportazioni o delle verifiche e le richieste di download degli esempi. Tutte le funzioni restano disponibili senza invii. I lettori incorporati non trasmettono questi eventi. Global Privacy Control e Do Not Track prevalgono sul consenso.

Ogni applicazione web invia gli eventi autorizzati senza cookie a `https://api.dottape.dev/api/analytics/events/v1`. Il messaggio indica tipo di evento, prodotto, piattaforma, canale di distribuzione, versione dello schema e, per l’ascolto, versione del metodo di completamento. Le cassette pubbliche e private confluiscono nello stesso totale. Non inviamo indicazioni sul carattere privato della cassetta, nome del file, hash, audio, testi o identificativi di account, dispositivo o sessione. Il lettore tiene in memoria gli intervalli ascoltati. Scartiamo gli eventi offline e gli invii falliti senza riprovare.

Nel registro degli invii puoi controllare tipi di evento, destinazione ed esiti. L’accettazione da parte del server non garantisce la pubblicazione. Il registro resta nella memoria del dispositivo. Puoi cancellarlo quando vuoi o revocare il consenso per interrompere gli invii futuri e cancellare le voci corrispondenti. Uscendo dalla pagina il registro si svuota. I dati già inviati non vengono ritirati.

**Unstream per iOS tramite TestFlight.** Dalla build 17, i tester interni ed esterni possono attivare gli invii sull’ascolto nell’ultimo passaggio della configurazione iniziale o in seguito in Impostazioni → Statistiche facoltative. L’opzione è disattivata in partenza. Solo questo dispositivo ricorda il consenso tra un avvio e l’altro, per questo canale di distribuzione e questa versione del metodo di misurazione. La scelta non si sincronizza con l’account.

Con il tuo consenso, l’app invia le nuove tappe dell’ascolto e le azioni editoriali, inclusa la consultazione delle immagini, a `https://api.dottape.dev/api/analytics/events/v1` sul canale `testflight`. L’app esclude le attività precedenti, le importazioni e i dati diagnostici. Puoi consultare e cancellare il registro locale degli invii o revocare il consenso in qualsiasi momento.

Cloudflare tratta i dati di connessione, incluso l’indirizzo IP, e registra l’ora di ricezione. Analytics Engine conserva gli eventi per tre mesi. Gli orari e le combinazioni poco frequenti possono consentire un’identificazione indiretta. Nel database delle statistiche pubbliche conserviamo solo aggregati che raggiungono la soglia prevista. Le regole di pubblicazione e conservazione sono in [Open Analytics](/open-analytics/).

## Conteggio separato dei brani delle demo pubbliche e dei download

**Il conteggio degli ascolti è disattivato per impostazione predefinita.** Su unstream.app scegli se contare gli ascolti quando inserisci la prima cassetta pubblica riconosciuta. Il browser salva su questo dispositivo sia il sì sia il no. Se accetti, il conteggio è automatico per le cassette pubbliche verificate, comprese le copie locali. Puoi cambiare scelta in Opzioni in qualsiasi momento per interrompere gli invii futuri. Se cancelli i dati del sito, la scelta si azzera. Se il salvataggio è bloccato, vale solo per la pagina aperta.

Nei lettori incorporati la scelta si fa separatamente in Opzioni per ogni cassetta caricata. Questi lettori non usano la preferenza salvata. Puoi ascoltare in entrambi i casi.

Sono ammesse solo le demo pubbliche approvate. Quando apri un file locale o lo passi a Unstream, il lettore confronta sul dispositivo lo SHA-256 dell’intero file con l’elenco approvato e il catalogo pubblico. Per le statistiche non invia mai il file, il nome o un’impronta sconosciuta. Sono escluse le copie private e le anteprime di Studio e Playground.

Con il tuo consenso e una corrispondenza esatta con la demo pubblica, Unstream invia a dottape.dev solo l’impronta dell’archivio, il lato e la posizione del brano, una volta per ascolto valido. Il conteggio non usa cookie o ID degli ascoltatori. Cloudflare riceve i dati di connessione per la consegna e la sicurezza. DotTape aggiorna subito i totali in UTC senza conservare singole segnalazioni o cronologie di ascolto.

I due [nodi pubblici](/rfc/0002/) contano separatamente le risposte che servono un archivio pubblico completo, per edizione, indipendentemente dalle impostazioni del lettore. Sono escluse le richieste HEAD, gli intervalli di byte e i controlli tecnici. La consegna non dimostra che qualcuno abbia salvato il file o ascoltato la cassetta. Un nuovo download può contare di nuovo.

[Open Analytics Live](https://stats.dottape.dev/it/) pubblica totali aggregati esatti dal primo ascolto valido e dal primo download pubblico completo. Non pubblichiamo identificativi degli ascoltatori né orari esatti dei singoli eventi. Quando il traffico è basso, chi sa quando hai ascoltato musica potrebbe dedurre quale brano hai scelto osservando come cambiano i numeri. I totali non misurano gli ascoltatori unici.

[Ascolti per lettore](https://stats.dottape.dev/it/#players) conta gli ascolti validi nel periodo scelto, inclusi quelli delle copie locali riconosciute. Oggi partecipa solo Unstream Web. La futura app desktop di Unstream e i lettori di terzi richiederanno ciascuno un’autorizzazione separata. I totali per lettore restano separati da quelli per nodo ed edizione. Il lettore non invia campi aggiuntivi né identificativi del dispositivo. L’origine dichiarata non autentica l’app né chi ascolta.

[Download per nodo](https://stats.dottape.dev/it/#nodes) mostra quanti download pubblici completi ha servito ciascun nodo autorizzato e la sua quota sul totale del periodo scelto. Non attribuiamo gli ascolti ai nodi di distribuzione, anche quando un file locale corrisponde a un’edizione pubblica. Se il traffico è basso, chi sa quando hai scaricato un file potrebbe dedurre quale nodo lo ha fornito.

Conserviamo i conteggi orari per 32 giorni, quelli giornalieri per 13 mesi e quelli settimanali per un massimo di 52 settimane complete oltre a quella in corso. Conserviamo i totali mensili finché l’edizione è autorizzata al conteggio per mostrarne il totale storico.

## Se scegli di partecipare

Puoi leggere tutte le RFC senza accedere. Ospitiamo la [bacheca Openheard](https://community.dottape.dev/) per i contributi pubblici. La discussione incorporata si collega a community.dottape.dev e può usare la tua sessione della community.

**Account.** Per fornirti il servizio richiesto trattiamo alias, identificativo, accesso scelto, sessione e dati di verifica. L’accesso via email richiede un indirizzo per ricevere il codice tramite Cloudflare. GitHub può fornire nome utente, immagine, email, identificativo e credenziali di autorizzazione. Conserviamo i token OAuth in forma cifrata. Il collegamento dell’account GitHub è facoltativo. Il tuo indirizzo email resta privato.

Se scegli Apple o Google, il servizio riceve la richiesta di accesso e comunica a DotTape un identificativo stabile e un indirizzo email. Apple può fornire un indirizzo di inoltro privato che recapita i messaggi nella tua casella. Se hai già un account, accedi prima e collega il servizio dal profilo. La sola corrispondenza degli indirizzi email non collega gli account.

**Prenotazione del nome utente.** Se prenoti un nome utente, conserviamo il nome, l’identificativo dell’account e la data e l’ora della prenotazione. Puoi indicare più ruoli, un’email di contatto e un link al tuo sito o profilo per aiutare il team di DotTape a capire chi partecipa e come contattarti per il tuo contributo. Questi dati facoltativi restano privati. Puoi modificarli o eliminarli dalla pagina di prenotazione. Conserviamo il nome finché l’account è attivo. La prenotazione non ti iscrive a una newsletter.

[Sito, musica e social](https://account.dottape.dev/links). I link salvati qui sono separati dai recapiti privati. Conserviamo gli indirizzi e le scelte di visibilità fino alla loro rimozione o alla cancellazione del profilo. Chiunque può vedere il tuo nome utente e gli indirizzi che scegli di mostrare. I titolari possono mostrare link sul profilo pubblicato di un’organizzazione. Per nascondere un link, togli la spunta e salva. Chi segue un link visita il servizio esterno.

**App collegate.** Quando autorizzi un’app registrata sul portale sviluppatori, registriamo l’app, i permessi che concedi e le eventuali revoche. L’app riceve un ID specifico per quell’app e quell’ambiente. Riceve il tuo alias solo se acconsenti. Nella sandbox usiamo un alias di esempio. Questi permessi non condividono la tua email né l’ID dell’account .tape. Puoi controllare o revocare l’accesso da [App collegate](https://developers.dottape.dev/it/apps/). La revoca impedisce nuove letture. La revoca non cancella i dati già ricevuti dall’app.

**Profilo della community.** Per pubblicare, accedi con il codice DotTape inviato per email. Openheard usa identificativo, nome e indirizzo email per gestire il profilo. La bacheca e le candidature dei nodi hanno sessioni e permessi separati.

**Contributi pubblici.** Chiunque può vedere il nome visualizzato, gli interventi, i commenti, le date di pubblicazione e i file che alleghi ai contributi pubblici. Per votare devi accedere. Registriamo il voto e mostriamo separatamente i totali favorevoli e contrari. Openheard può mostrare il tuo nome e il tuo avatar tra i voti favorevoli recenti. La bacheca pubblica non elenca chi ha votato contro. Openheard non copia i contributi su GitHub. Evita contratti, dati personali e musica inedita.

Per la community, [Open Analytics](/open-analytics/) pubblica conteggi aggregati di bacheche, stati, interventi sulle RFC, commenti pubblici, voti favorevoli e contrari e aggiornamenti pubblicati. Queste statistiche escludono i dati privati.

Openheard conta ogni giorno gli iscritti alla comunità. Ogni iscrizione conta una sola volta, amministratori inclusi. A partire da dieci iscrizioni mostriamo un valore minimo arrotondato per difetto alle decine. Mostriamo quanti post pubblici hanno almeno un commento pubblico e quanti non ne hanno solo se entrambi i gruppi raggiungono quota dieci.

## Gestire un nodo

Per valutare una candidatura usiamo ID dell’account, email verificata come contatto privato, nome del gestore, origine HTTPS, tariffe dichiarate, impronta della prova, esiti, decisioni e orari. La candidatura è visibile solo a chi la presenta e ai revisori autorizzati. La prova è pubblica sul tuo server durante il controllo e scade dopo 15 minuti. La revisione scade dopo sette giorni. Il registro elimina normalmente le pratiche chiuse al primo ciclo di pulizia successivo a 30 giorni dalla chiusura. L’account resta attivo.

## Conservazione e destinatari

[Cloudflare](https://www.cloudflare.com/privacypolicy/) ospita il sito e, per la community, database e invio dei codici. La sessione DotTape usa un cookie tecnico per un massimo di sette giorni. Il codice email vale dieci minuti. La scadenza ne impedisce il riutilizzo. I dati tecnici di sicurezza, inclusi IP e browser, servono per prevenire e verificare abusi.

I database della community di DotTape e Openheard operano e conservano i dati nell’Unione europea. Conserviamo il profilo e i collegamenti finché l’account è attivo, i contributi e i voti finché servono a documentare la discussione, le prove di moderazione per gestire segnalazioni e contestazioni. Valutiamo le richieste di cancellazione anche per questi dati, fatti salvi gli obblighi di legge e la tutela di diritti. La scadenza di una credenziale non comporta la cancellazione immediata di ogni registrazione.

I fornitori possono trattare dati fuori dallo Spazio economico europeo. Dove richiesto, i trasferimenti si basano su decisioni di adeguatezza o garanzie appropriate come le clausole contrattuali standard. Puoi chiedere dettagli e una copia delle garanzie applicabili.

## I tuoi diritti

Puoi chiedere accesso, rettifica, cancellazione, limitazione e, quando applicabile, portabilità. Puoi opporti ai trattamenti basati sul legittimo interesse e revocare il consenso per il futuro quando ne costituisce la base. Per una richiesta privata indica solo quanto serve a individuare l’account o il contributo. Non usare una Issue pubblica. Puoi presentare reclamo al [Garante per la protezione dei dati personali](https://www.garanteprivacy.it/) o alla tua autorità di controllo.
