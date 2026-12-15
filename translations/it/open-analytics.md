# Open Analytics Live · Ascolti e download

[Apri i grafici in diretta](https://stats.dottape.dev/it/)

I totali pubblici sono esatti fin dal primo ascolto valido e dal primo download completo. Con la pagina in vista, i totali si aggiornano ogni 30 secondi e i dettagli ogni minuto. La [rete](https://network.dottape.dev/it/) verifica lo stato dei nodi ogni cinque minuti.

**Il conteggio degli ascolti è disattivato per impostazione predefinita.** Su unstream.app scegli se contare gli ascolti quando inserisci la prima cassetta pubblica riconosciuta. Il browser salva su questo dispositivo sia il sì sia il no. Se accetti, il conteggio è automatico per le cassette pubbliche verificate, comprese le copie locali. Puoi cambiare scelta in Opzioni in qualsiasi momento per interrompere gli invii futuri. Se cancelli i dati del sito, la scelta si azzera. Se il salvataggio è bloccato, vale solo per la pagina aperta.

Nei lettori incorporati la scelta si fa separatamente in Opzioni per ogni cassetta caricata. Questi lettori non usano la preferenza salvata. Puoi ascoltare in entrambi i casi.

Sono ammesse solo le demo pubbliche approvate. Quando apri un file locale o lo passi a Unstream, il lettore confronta sul dispositivo lo SHA-256 dell’intero file con l’elenco approvato e il catalogo pubblico. Per le statistiche non invia mai il file, il nome o un’impronta sconosciuta. Sono escluse le copie private e le anteprime di Studio e Playground.

## Quando si conta un ascolto?

Per una cassetta pubblicata, accessibile al pubblico e autorizzata per il conteggio, ogni riproduzione di un brano vale un ascolto dopo **30 secondi effettivi**. Per brani più brevi di 30 secondi serve il **90%** della durata. Un brano di 20 secondi conta dopo 18. Download, richieste di intervalli di byte e tentativi ripetuti non valgono come ascolti.

Con il tuo consenso e una corrispondenza esatta con la demo pubblica, Unstream invia a dottape.dev solo l’impronta dell’archivio, il lato e la posizione del brano, una volta per ascolto valido. Il conteggio non usa cookie o ID degli ascoltatori. Cloudflare riceve i dati di connessione per la consegna e la sicurezza. DotTape aggiorna subito i totali in UTC senza conservare singole segnalazioni o cronologie di ascolto.

I due [nodi pubblici](/rfc/0002/) contano separatamente le risposte che servono un archivio pubblico completo, per edizione, indipendentemente dalle impostazioni del lettore. Sono escluse le richieste HEAD, gli intervalli di byte e i controlli tecnici. La consegna non dimostra che qualcuno abbia salvato il file o ascoltato la cassetta. Un nuovo download può contare di nuovo.

## Download e ascolti

**Esempio.** Una persona scarica una cassetta e, con il conteggio attivo, ascolta A1 due volte. Un’altra ascolta B1 una volta. L’edizione registra tre ascolti e un download.

```mermaid
%% Fig. 41 · Due brani, un download
%% Due ascolti di A1 e uno di B1 danno tre ascolti per l’edizione. La consegna del file completo si conta a parte.
flowchart TD
  a["A1 · 2"] --> focus["Edizione · 3 ascolti"]
  b["B1 · 1"] --> focus
  c["File completo"] --> d["1 download"]
```

Edizione, lato e posizione identificano il brano. Se Mira e Leo hanno scritto A1 insieme, ricevono due ascolti ciascuno, anche se Mira ha scritto sia il testo sia la musica. Sommare i loro totali conterebbe due volte gli stessi ascolti. Consideriamo solo i profili pubblici approvati degli autori accreditati sul brano. Un credito per l’intera edizione da solo non basta.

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

- La [rete](https://stats.dottape.dev/it/?section=network) verifica i nodi registrati ogni cinque minuti. La disponibilità è la percentuale di controlli completati che hanno trovato un nodo pronto. La latenza p95 indica il limite superiore della fascia di durata che contiene il 95º percentile.
- Per l’[infrastruttura](https://stats.dottape.dev/it/?section=infrastructure) consultiamo ogni cinque minuti le pagine di stato di GitHub e Cloudflare. La coincidenza temporale di un incidente con un controllo fallito su DotTape non dimostra un nesso causale.
- La sezione [open source](https://stats.dottape.dev/it/?section=github) legge ogni sei ore i conteggi pubblici dei repository GitHub. I watcher ricevono notifiche, mentre le stelle indicano i preferiti. Con accesso al traffico, ogni raccolta rilegge gli ultimi 14 giorni e sostituisce i conteggi giornalieri. I visitatori unici e gli autori distinti di clonazioni si riferiscono a un giorno. Le classifiche di percorsi e siti di provenienza coprono 14 giorni e vengono pubblicate al massimo una volta ogni due settimane.
- Il [web](https://stats.dottape.dev/it/?section=web) e i Workers usano ogni 15 minuti gli aggregati Cloudflare quando l’accesso è autorizzato. Le richieste includono i bot. Il campionamento può rendere i totali approssimativi. Per i tassi di errore HTTP dividiamo le risposte di ogni classe di errore per le richieste. Per i Workers dividiamo le esecuzioni fallite per le invocazioni.
- I totali per dominio includono tutti i sottodomini. Il confronto tra siti distingue gli host approvati, compreso [community.dottape.dev](https://stats.dottape.dev/it/?section=web&property=community-site). Per la community misuriamo il traffico senza raccogliere i percorsi delle singole pagine. Le [esecuzioni del Worker](https://stats.dottape.dev/it/?section=infrastructure&property=service-community-site) e le [attività nelle discussioni](https://stats.dottape.dev/it/?section=community) hanno rapporti separati.

Gli aggiornamenti automatici delle analisi Cloudflare e del traffico GitHub richiedono permessi separati. I dati importati una tantum possono restare visibili anche in assenza di aggiornamenti automatici. Consulta lo [stato delle fonti](https://stats.dottape.dev/it/?section=transparency) per verificare la copertura.

### Come leggere il traffico web

Parti dai grafici, confronta i siti o i repository e apri una metrica per consultarne i valori esatti e la copertura.

- **Pubblico.** Cloudflare stima gli indirizzi IP distinti nell’ultimo giorno UTC completo disponibile per un dominio e tutti i suoi sottodomini, inclusi i bot. Più persone possono condividere un IP. Non sommare i conteggi tra giorni o domini. Anche le pagine viste coprono giorni interi e l’intero dominio. Le visite contano gli ingressi su un singolo sito da un altro sito o da un link diretto.
- **Provenienza.** La mappa per paese mostra richieste anche campionate. La classifica delle pagine include solo percorsi pubblici autorizzati con almeno 10 richieste GET HTML riuscite nel quarto d’ora. Quella delle provenienze comprende solo domini esterni autorizzati con almeno 10 ingressi validi su dottape.dev in un giorno UTC concluso. Entrambe mostrano una parte del traffico.
- **Player incorporato.** Le richieste GET HTML riuscite (2xx) a `unstream.app/embed/v1/` rientrano già nel totale. Includono aperture dirette e bot. Non identificano il sito che incorpora il player e non dimostrano un ascolto valido.

### Come leggere le serie

Il [catalogo delle metriche](https://stats.dottape.dev/api/analytics/v1/metrics) indica fonte, unità, qualità e calcolo di ogni serie. Sommiamo i conteggi di intervalli disgiunti, conserviamo l’ultima rilevazione per i valori istantanei o su finestre mobili, scegliamo il valore più alto per i massimi e ponderiamo le medie per numero di campioni. Sommare gli utenti unici giornalieri non permette di stimare quelli di un periodo più lungo.

Conserviamo i dati a cinque e quindici minuti per 7 giorni, quelli orari per 90 giorni e quelli giornalieri per 731 giorni. Il traffico giornaliero GitHub, gli aggregati mensili e lo storico degli incidenti dei fornitori non hanno una scadenza programmata.

### API pubblica

[OpenAPI](https://stats.dottape.dev/api/analytics/v1/openapi.json) descrive gli endpoint in sola lettura sotto `/api/analytics/v1/`. Puoi consultare `overview`, `properties`, `sources`, `metrics`, `methodology` e `incidents`. Per le serie scegli `music`, `web`, `github`, `network` o `infrastructure`.

[Esempio di richiesta](https://stats.dottape.dev/api/analytics/v1/network?period=7d&granularity=day) · Filtra per `property` e `metric`. Scegli `period` (24h, 7d, 30d, 90d, 1y, all), `granularity` (auto, hour, day, month) e `format` (json, csv, openmetrics).

## Attività della comunità

La sezione [Comunità](https://stats.dottape.dev/it/?section=community) mostra i post pubblici attuali per sezione e stato, i commenti pubblici, i voti favorevoli e contrari e gli aggiornamenti pubblicati. I totali includono i dati delle RFC. I voti indicano interesse, non contano i partecipanti unici e non determinano le scelte sulla specifica. Sono esclusi i post confluiti in altri, i contenuti in attesa di approvazione, le note interne, i testi e i dati degli account. [Scarica i dati attuali](https://stats.dottape.dev/api/analytics/v1/community) in JSON oppure aggiungi `?format=csv` o `?format=openmetrics`. Se la fonte non è disponibile, il rapporto non mostra valori.
