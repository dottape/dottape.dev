# Open Analytics Live · Ascolti e download

[Apri i grafici in diretta](https://stats.dottape.dev/it/)

**Hai il diritto di ascoltare senza essere misurato.** Per capire come si diffonde il formato contiamo le edizioni pubbliche disponibili. Per capire come cresce la comunità guardiamo ai contributi, come una risposta a una proposta. Quanto tempo passi nella discussione non ci interessa. Un account `.tape` ti permette di partecipare senza collegare i tuoi commenti ai tuoi ascolti. Non costruiamo profili individuali di ascolto.

Un album ha un ordine, un cambio di lato e a volte una storia nella J-card. Ci interessa capire quante volte viene ascoltata l’opera intera. Quanto ascoltare lo decidi tu. I dati restano incompleti se ascolti offline, usi un lettore indipendente o disattivi il conteggio. Lo accettiamo. Il formato aperto funziona anche senza trasmettere nulla.

## Brani delle demo pubbliche e download

I totali pubblici sono esatti fin dal primo ascolto valido e dal primo download completo. Con la pagina in vista, i totali si aggiornano ogni 30 secondi e i dettagli ogni minuto. La [rete](https://network.dottape.dev/it/) verifica lo stato dei nodi ogni cinque minuti.

**Il conteggio degli ascolti è disattivato per impostazione predefinita.** Su unstream.app scegli se contare gli ascolti quando inserisci la prima cassetta pubblica riconosciuta. Il browser salva su questo dispositivo sia il sì sia il no. Se accetti, il conteggio è automatico per le cassette pubbliche verificate, comprese le copie locali. Puoi cambiare scelta in Opzioni in qualsiasi momento per interrompere gli invii futuri. Se cancelli i dati del sito, la scelta si azzera. Se il salvataggio è bloccato, vale solo per la pagina aperta.

Nei lettori incorporati la scelta si fa separatamente in Opzioni per ogni cassetta caricata. Questi lettori non usano la preferenza salvata. Puoi ascoltare in entrambi i casi.

Sono ammesse solo le demo pubbliche approvate. Quando apri un file locale o lo passi a Unstream, il lettore confronta sul dispositivo lo SHA-256 dell’intero file con l’elenco approvato e il catalogo pubblico. Per le statistiche non invia mai il file, il nome o un’impronta sconosciuta. Sono escluse le copie private e le anteprime di Studio e Playground.

## Quando si conta un ascolto?

Finché la cassetta resta caricata, Unstream Web conta ogni brano idoneo al massimo una volta. La soglia è il valore minore tra **30 secondi** di ascolto effettivo e il **90%** della durata del brano. Un brano di 20 secondi conta dopo 18. Download, richieste di intervalli di byte e tentativi ripetuti non valgono come ascolti.

Con il tuo consenso e una corrispondenza esatta con la demo pubblica, Unstream invia a dottape.dev solo l’impronta dell’archivio, il lato e la posizione del brano, una volta per ascolto valido. Il conteggio non usa cookie o ID degli ascoltatori. Cloudflare riceve i dati di connessione per la consegna e la sicurezza. DotTape aggiorna subito i totali in UTC senza conservare singole segnalazioni o cronologie di ascolto.

I due [nodi pubblici](/rfc/0002/) contano separatamente le risposte che servono un archivio pubblico completo, per edizione, indipendentemente dalle impostazioni del lettore. Sono escluse le richieste HEAD, gli intervalli di byte e i controlli tecnici. La consegna non dimostra che qualcuno abbia salvato il file o ascoltato la cassetta. Un nuovo download può contare di nuovo.

## Download e ascolti

**Esempio.** Una persona scarica una cassetta e ascolta A1 con il conteggio attivo. Ricarica la cassetta e ascolta di nuovo A1. Un’altra persona ascolta B1 una volta. Se tutti e tre gli ascolti sono validi, l’edizione registra tre ascolti e un download.

```mermaid
%% Fig. 41 · Due brani, un download
%% Due ascolti di A1 e uno di B1 danno tre ascolti per l’edizione. La consegna del file completo si conta a parte.
flowchart TD
  a["A1 · 2"] --> focus["Edizione · 3 ascolti"]
  b["B1 · 1"] --> focus
  c["File completo"] --> d["1 download"]
```

Edizione, lato e posizione identificano il brano. Se Mira e Leo hanno scritto A1 insieme, ricevono due ascolti ciascuno, anche se Mira ha scritto sia il testo sia la musica. Sommare i loro totali conterebbe due volte gli stessi ascolti. Consideriamo solo i profili pubblici approvati degli autori accreditati sul brano. Un credito per l’intera edizione da solo non basta.

## Opere intere · metodo di ascolto, versione 1

Le [cassette completate](https://stats.dottape.dev/it/?section=listening) sono il nostro indicatore principale di ascolto. Nelle Opzioni di Unstream Web puoi autorizzare il conteggio degli ascolti. Il totale include insieme cassette pubbliche e private. Il messaggio non identifica la cassetta e non indica se è privata. Per contare i brani delle demo pubbliche descritti sopra serve un consenso distinto.

Dalla build 17 di Unstream per iOS, i tester interni ed esterni di TestFlight possono aderire allo stesso metodo di misurazione. Gli invii riguardano le tappe dell’ascolto e le azioni editoriali come la consultazione delle immagini. TestFlight esclude le importazioni e i dati diagnostici. Entrambi i gruppi usano il canale separato `testflight`. Ogni aggregato giornaliero del canale deve raggiungere da solo dieci campioni prima di contribuire alla stima complessiva. Gli ascolti precedenti al consenso restano esclusi.

Secondo questo metodo, ogni lato previsto e riproducibile deve arrivare alla fine naturale dopo aver riprodotto almeno il 90% del programma a velocità normale. Per un lato di dieci secondi bastano nove secondi se si arriva alla fine naturale. Riascoltare un passaggio aumenta il tempo di ascolto, ma quel passaggio conta una sola volta nella copertura. Pause, avvolgimento, attese di caricamento e salti alla fine non aumentano la copertura. I silenzi voluti dall’autore contano. Lo spazio inutilizzato è escluso.

L’esperienza inizia alla prima riproduzione audio confermata. Riprendere dopo una pausa non aggiunge un avvio. Il conteggio parte dal primo audio osservato dopo il consenso. I passaggi già ascoltati e quelli riprodotti con il volume del lettore a zero non contribuiscono alla copertura.

Ogni inserimento può valere un solo completamento. L’ascolto in sottofondo conta se il lettore può confermare la riproduzione audio. Teniamo separate le osservazioni dei diversi dispositivi. Aprire la J-card è un gesto distinto. Il completamento descrive un’esperienza osservata e non rivela il grado di attenzione o soddisfazione. Non possiamo ricostruirlo dai vecchi conteggi dei brani.

Nella sezione [Adozione del formato](https://stats.dottape.dev/it/?section=adoption) contiamo ogni esportazione riuscita in Studio. Generare due volte la stessa cassetta vale due esportazioni. Non possiamo dedurne il numero di opere distinte né sapere se il file è stato salvato.

Per questi invii facoltativi aspettiamo un giorno intero dopo la chiusura di ogni giornata UTC. Consideriamo i gruppi con almeno dieci campioni per tipo di evento, prodotto, piattaforma e canale di distribuzione. Pesiamo ogni campione in base al suo intervallo di campionamento, sommiamo i gruppi ammessi e arrotondiamo la stima giornaliera per difetto alle decine. Non pubblichiamo le singole ripartizioni. Mancano le attività offline e gli invii falliti. Un dato assente può essere sotto soglia. [Dati di ascolto](https://stats.dottape.dev/api/analytics/v1/listening) · [Privacy e registro degli invii](/privacy/)

## Scegli il periodo

Tutti gli orari sono in UTC. **Ultime 24 h** mostra 24 intervalli orari, compresa l’ora in corso. **Oggi** parte da mezzanotte. **7 giorni** e **30 giorni** includono oggi. **12 mesi** include il mese in corso. **Sempre** parte dall’attivazione dei conteggi. I conteggi del 15 dicembre 2026 precedenti all’avvio dei grafici orari rientrano nei totali del giorno, del mese e dello storico. Non possiamo attribuirli a un’ora precisa.

**In crescita** mostra gli aumenti degli ascolti negli ultimi sette giorni di calendario, compreso oggi, rispetto ai sette precedenti. Il passaggio da due a cinque ascolti appare come +3.

## Quali dati pubblichiamo?

[Open Analytics Live](https://stats.dottape.dev/it/) pubblica totali aggregati esatti dal primo ascolto valido e dal primo download pubblico completo. Non pubblichiamo identificativi degli ascoltatori né orari esatti dei singoli eventi. Quando il traffico è basso, chi sa quando hai ascoltato musica potrebbe dedurre quale brano hai scelto osservando come cambiano i numeri. I totali non misurano gli ascoltatori unici.

[Ascolti per lettore](https://stats.dottape.dev/it/#players) conta gli ascolti validi nel periodo scelto, inclusi quelli delle copie locali riconosciute. Oggi partecipa solo Unstream Web. La futura app desktop di Unstream e i lettori di terzi richiederanno ciascuno un’autorizzazione separata. I totali per lettore restano separati da quelli per nodo ed edizione. Il lettore non invia campi aggiuntivi né identificativi del dispositivo. L’origine dichiarata non autentica l’app né chi ascolta.

[Download per nodo](https://stats.dottape.dev/it/#nodes) mostra quanti download pubblici completi ha servito ciascun nodo autorizzato e la sua quota sul totale del periodo scelto. Non attribuiamo gli ascolti ai nodi di distribuzione, anche quando un file locale corrisponde a un’edizione pubblica. Se il traffico è basso, chi sa quando hai scaricato un file potrebbe dedurre quale nodo lo ha fornito.

Conserviamo i conteggi orari per 32 giorni, quelli giornalieri per 13 mesi e quelli settimanali per un massimo di 52 settimane complete oltre a quella in corso. Conserviamo i totali mensili finché l’edizione è autorizzata al conteggio per mostrarne il totale storico.

## Esportazioni pubbliche

Il [report JSON in diretta](https://stats.dottape.dev/api/analytics/live) accetta i seguenti periodi. Il valore predefinito è `live`.

`GET /api/analytics/live?period=live` · `today` · `7d` · `30d` · `12m` · `all`

Per il periodo scelto, l’elenco `deliveries` riporta l’identificativo pubblico (`id`) e il numero di download (`downloads`) di ciascun nodo autorizzato. Questi conteggi per nodo non sono suddivisi per edizione, brano o ascoltatore.

L’elenco `players` riporta l’identificativo pubblico di ciascun lettore autorizzato (`id`, oggi `unstream-web`) e il numero di ascolti (`listens`) nello stesso periodo.

Il [JSON settimanale](https://stats.dottape.dev/api/analytics/weekly) copre settimane concluse con inizio il lunedì alle 00:00 UTC. [OpenMetrics 1.0](https://stats.dottape.dev/api/analytics/metrics) riporta i totali storici. I dati sono aggregati senza suddivisione per nodo o ascoltatore. Consulta l’[informativa sulla privacy](/privacy/).

## Osservatorio dell’ecosistema

La [panoramica](https://stats.dottape.dev/it/?section=overview) confronta fonti indipendenti. Per la [musica](https://stats.dottape.dev/it/?section=music) restano validi il consenso, le esportazioni e i tempi di conservazione descritti sopra. Per gli altri grafici un Worker legge periodicamente rapporti pubblici o dati aggregati autorizzati, li filtra prima di salvarli e costruisce serie temporali in UTC. Se una rilevazione manca o arriva in ritardo, il grafico può avere lacune. Una fonte indisponibile non indica attività nulla.

[Adozione del formato](https://stats.dottape.dev/it/?section=adoption) affianca le richieste pubblicate per la specifica e il Playground alle consegne complete delle demo. Queste misure non indicano quante implementazioni esistano.

- La [rete](https://stats.dottape.dev/it/?section=network) verifica i nodi registrati ogni cinque minuti. La disponibilità è la percentuale di controlli completati che hanno trovato un nodo pronto. La latenza p95 indica il limite superiore della fascia di durata che contiene il 95º percentile.
- Per l’[infrastruttura](https://stats.dottape.dev/it/?section=infrastructure) consultiamo ogni cinque minuti le pagine di stato di GitHub e Cloudflare. La coincidenza temporale di un incidente con un controllo fallito su DotTape non dimostra un nesso causale.
- La sezione [open source](https://stats.dottape.dev/it/?section=github) legge ogni sei ore i conteggi pubblici dei repository GitHub. I watcher ricevono notifiche, mentre le stelle indicano i preferiti. Con accesso al traffico, ogni raccolta rilegge gli ultimi 14 giorni e sostituisce i conteggi giornalieri. I visitatori unici e gli autori distinti di clonazioni si riferiscono a un giorno. Le classifiche di percorsi e siti di provenienza coprono 14 giorni e vengono pubblicate al massimo una volta ogni due settimane.
- Il [web](https://stats.dottape.dev/it/?section=web) e i Workers usano ogni 15 minuti gli aggregati Cloudflare quando l’accesso è autorizzato. Le richieste includono i bot. Il campionamento può rendere i totali approssimativi. Per i tassi di errore HTTP dividiamo le risposte di ogni classe di errore per le richieste. Per i Workers dividiamo le esecuzioni fallite per le invocazioni.
- I totali per dominio includono tutti i sottodomini. Il confronto tra siti distingue gli host approvati, compreso [community.dottape.dev](https://stats.dottape.dev/it/?section=web&property=community-site). Per la community misuriamo il traffico senza raccogliere i percorsi delle singole pagine. Le [esecuzioni del Worker](https://stats.dottape.dev/it/?section=infrastructure&property=service-community-site) e le [attività nelle discussioni](https://stats.dottape.dev/it/?section=community) hanno rapporti separati.

Gli aggiornamenti automatici delle analisi Cloudflare e del traffico GitHub richiedono permessi separati. I dati importati una tantum possono restare visibili anche in assenza di aggiornamenti automatici. Consulta lo [stato delle fonti](https://stats.dottape.dev/it/?section=transparency) per verificare la copertura.

### Come leggere il traffico web

Apri una metrica per verificarne fonte, periodo e copertura. Zero indica un’assenza osservata. Un dato può mancare perché è in ritardo, non disponibile o escluso dalla pubblicazione.

- **Indirizzi IP unici giornalieri.** Cloudflare stima gli indirizzi distinti nell’ultimo giorno UTC completo disponibile per un dominio e tutti i suoi sottodomini, inclusi i bot. Più persone possono condividere un indirizzo e una persona può usarne diversi. Non sommare i conteggi tra giorni o domini.
- **Traffico HTTP.** Le pagine viste per zona contano le risposte HTML riuscite. Gli ingressi per sito contano gli accessi da un altro sito o da un link diretto. Entrambi possono includere richieste automatiche. La zona comprende già i singoli siti.
- **Visite dal browser.** Dove configurato, Cloudflare Web Analytics riporta le visite e le pagine viste ogni giorno dal browser sui percorsi pubblici autorizzati. Una visita può comprendere più pagine. Il campionamento e gli script bloccati limitano la copertura. Se la fonte non è configurata, i dati restano indisponibili. Non li ricaviamo dal traffico HTTP. Sono ammesse solo le pagine iniziali pubbliche e alcune pagine della documentazione. Una visita parte da un link diretto o da un altro sito. Una persona può fare più visite. Escludiamo i conteggi inferiori a dieci e le piccole differenze tra pagine viste e visite. Per le prestazioni mostriamo l’ultimo 75º percentile giornaliero di caricamento (LCP), reattività (INP) e spostamenti visivi (CLS). Il minimo di dieci osservazioni si applica al gruppo nel suo insieme, senza garantire dieci osservazioni per ogni indicatore. Pubblichiamo separatamente le pagine di ingresso e i domini di provenienza. La somma di ogni ripartizione deve coincidere con il totale delle visite e ogni gruppo deve raggiungere la soglia.
- **Bot.** Cloudflare può attribuire le richieste dei bot verificati a categorie come AI Crawler, AI Search e AI Assistant. Anche il traffico non classificato può essere automatico. Non sottraiamo le richieste dei bot dagli indirizzi IP e non usiamo la loro quota per stimare il numero di persone. La quota usa le richieste degli stessi intervalli osservati. Se una categoria ha meno di dieci richieste, non pubblichiamo la ripartizione. L’etichetta AI Crawler da sola non dimostra l’uso per addestramento. Per alcuni documenti pubblici mostriamo anche le richieste dei bot verificati per pagina. Omettiamo la ripartizione se permette di ricavare per differenza un gruppo sotto soglia.
- **Provenienza.** La mappa per paese mostra richieste anche campionate. La classifica delle pagine include solo percorsi pubblici autorizzati con almeno 10 richieste GET HTML riuscite nel quarto d’ora. Quella delle provenienze comprende solo domini esterni autorizzati con almeno 10 ingressi validi su dottape.dev in un giorno UTC concluso. Entrambe mostrano una parte del traffico.
- **Player incorporato.** Le richieste GET HTML riuscite (2xx) a `unstream.app/embed/v1/` rientrano già nel totale. Includono aperture dirette e bot. Non identificano il sito che incorpora il player e non dimostrano un ascolto valido.

### Come leggere le serie

Il [catalogo delle metriche](https://stats.dottape.dev/api/analytics/v1/metrics) indica fonte, unità, qualità e calcolo di ogni serie. Sommiamo i conteggi di intervalli disgiunti, conserviamo l’ultima rilevazione per i valori istantanei o su finestre mobili, scegliamo il valore più alto per i massimi e ponderiamo le medie per numero di campioni. Sommare gli utenti unici giornalieri non permette di stimare quelli di un periodo più lungo.

Conserviamo i dati a cinque e quindici minuti per 7 giorni, quelli orari per 90 giorni e quelli giornalieri per 731 giorni. Il traffico giornaliero GitHub, gli aggregati mensili e lo storico degli incidenti dei fornitori non hanno una scadenza programmata.

### API pubblica

[OpenAPI](https://stats.dottape.dev/api/analytics/v1/openapi.json) descrive gli endpoint in sola lettura sotto `/api/analytics/v1/`. Puoi consultare `overview`, `properties`, `sources`, `metrics`, `methodology` e `incidents`. Per le serie scegli `music`, `web`, `audience`, `adoption`, `listening`, `bots`, `ecosystem`, `acquisition`, `github`, `network` o `infrastructure`.

[Esempio di richiesta](https://stats.dottape.dev/api/analytics/v1/network?period=7d&granularity=day) · Filtra per `source`, `property` e `metric`. Scegli `period` (24h, 7d, 30d, 90d, 1y, all), `granularity` (auto, hour, day, month) e `format` (json, csv, openmetrics).

## Account ed edizioni pubbliche

Il rilevamento giornaliero degli account mostra valori arrotondati per difetto alle decine. La soglia minima di pubblicazione è di dieci account. Mostriamo il sottoinsieme con email verificata solo se entrambi i gruppi raggiungono la soglia. La verifica di un indirizzo email non identifica una persona distinta. Il servizio di identità comunica solo conteggi. Da questi dati non si ricava il numero di registrazioni o cancellazioni.

Il controllo giornaliero del catalogo conta una sola volta ogni edizione demo pubblica idonea, anche se disponibile su più repliche. Una replica irraggiungibile può cambiare il totale. Per entrambi i rapporti considera l’ultima rilevazione con la sua data. Non sommare i totali giornalieri. Download dagli store, installazioni e avvii su iOS e Android richiedono ciascuno una fonte specifica. Non li deduciamo dalle visite o dal numero di account.

## Attività della comunità

La sezione [Comunità](https://stats.dottape.dev/it/?section=community) mostra i post pubblici attuali per sezione e stato, i commenti pubblici, i voti favorevoli e contrari e gli aggiornamenti pubblicati. I totali includono i dati delle RFC. I voti indicano interesse, non contano i partecipanti unici e non determinano le scelte sulla specifica. Sono esclusi i post confluiti in altri, i contenuti in attesa di approvazione, le note interne, i testi e i dati degli account. [Scarica i dati attuali](https://stats.dottape.dev/api/analytics/v1/community) in JSON oppure aggiungi `?format=csv` o `?format=openmetrics`. Se la fonte non è disponibile, il rapporto non mostra valori.

Openheard conta ogni giorno gli iscritti alla comunità. Ogni iscrizione conta una sola volta, amministratori inclusi. A partire da dieci iscrizioni mostriamo un valore minimo arrotondato per difetto alle decine. Mostriamo quanti post pubblici hanno almeno un commento pubblico e quanti non ne hanno solo se entrambi i gruppi raggiungono quota dieci.
