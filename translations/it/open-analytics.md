# Open Analytics · Ascolti settimanali

[Vedi i grafici settimanali](https://stats.dottape.dev/it/)

**Il conteggio degli ascolti è disattivato per impostazione predefinita.** Puoi attivarlo nelle impostazioni del lettore Unstream, anche quando è incorporato. La scelta vale per la cassetta corrente in quella scheda e si azzera quando cambi file o ricarichi la pagina. Disattiva il conteggio in qualsiasi momento per interrompere gli invii futuri. Puoi ascoltare in entrambi i casi.

Sono ammesse solo le demo pubbliche approvate. Quando apri un file locale o lo passi a Unstream, il lettore confronta sul dispositivo lo SHA-256 dell’intero file con l’elenco approvato e il catalogo pubblico. Per le statistiche non invia mai il file, il nome o un’impronta sconosciuta. Sono escluse le copie private e le anteprime di Studio e Playground.

## Quando si conta un ascolto?

Per una cassetta pubblicata, accessibile al pubblico e autorizzata per il conteggio, ogni riproduzione di un brano vale un ascolto dopo **30 secondi effettivi**. Per brani più brevi di 30 secondi serve il **90%** della durata. Un brano di 20 secondi conta dopo 18. Download, richieste di intervalli di byte e tentativi ripetuti non contano.

Con il tuo consenso e una corrispondenza esatta con la demo pubblica, Unstream invia a dottape.dev solo l’impronta dell’archivio, il lato e la posizione del brano, una volta per ascolto valido. Il conteggio non usa cookie o ID degli ascoltatori. Cloudflare riceve i dati di connessione per la consegna e la sicurezza. DotTape aggiorna subito i totali settimanali UTC senza conservare singole segnalazioni o cronologie di ascolto.

I due [nodi pubblici](/rfc/0002/) contano separatamente le risposte che servono un archivio pubblico completo, per edizione, indipendentemente dalle impostazioni del lettore. Sono escluse le richieste HEAD, gli intervalli di byte e i controlli tecnici. La consegna non dimostra che qualcuno abbia salvato il file o ascoltato la cassetta. Un nuovo download può contare di nuovo.

## Due brani in una settimana

**Esempio ipotetico.** A1 totalizza 27 ascolti validi e B1 ne totalizza 12. Sommandoli prima dell’arrotondamento si ottengono 39 ascolti per l’edizione. Per ogni riga si omettono i totali inferiori a 20 e si arrotondano gli altri alla decina inferiore.

```mermaid
%% Fig. 41 · Quali numeri si vedono?
%% Il report mostra 20 ascolti per A1 e 30 per l’edizione. B1 contribuisce al totale dell’edizione ma non ha una riga pubblica.
flowchart TD
  a["A1 · 27"] --> focus["Edizione · 39"]
  b["B1 · 12"] --> focus
  a --> c["A1 · 20"]
  focus --> d["Edizione · 30"]
  b --> e["B1 · omesso"]
```

Un brano si identifica per edizione, lato e posizione. Immaginiamo che Mira abbia scritto testo e musica di A1 con Leo e che nessuno dei due abbia lavorato a B1. Dopo la verifica e l’approvazione dei due crediti pubblici, ciascun autore riceve 27 ascolti, mostrati come 20. Ogni autore conta una volta per ascolto anche se ricopre più ruoli. Sommare i totali dei coautori conterebbe due volte gli stessi ascolti. I crediti dell’edizione v0.1 non consentono di dedurre quelli dei singoli brani.

## Quali dati pubblichiamo?

La settimana inizia il lunedì alle 00:00 UTC. Conserviamo i conteggi della settimana corrente e di un massimo di 52 settimane complete. A settimana chiusa sommiamo i dati dei due nodi, omettiamo ogni totale inferiore a 20 e arrotondiamo gli altri per difetto alle decine. I dati non misurano gli ascoltatori unici o le cassette ascoltate per intero. Escludiamo dai conteggi per autore i crediti non verificati o riferiti alla sola edizione. Queste precauzioni non garantiscono l’anonimato.

Le esportazioni settimanali **JSON** e **OpenMetrics 1.0** contengono aggregati senza suddivisione per nodo o ascoltatore. Per i contatti consulta l’[informativa sulla privacy](/privacy/).

`GET /api/analytics/weekly` · `GET /api/analytics/metrics`

I gestori verificherebbero il funzionamento del servizio su `/healthz`, la disponibilità a ricevere richieste su `/readyz` e le metriche operative su `/metrics` (Prometheus 0.0.4, leggibile da un collettore OpenTelemetry con ricevitore Prometheus). Questi controlli non dimostrano che qualcuno abbia ascoltato un brano.
