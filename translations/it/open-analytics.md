# Open Analytics · Ascolti settimanali

**Proposta in discussione.** Open Analytics non raccoglie dati di ascolto né mostra statistiche in tempo reale. La prova riguarderebbe solo i [nodi amministrati dai gestori aderenti](/rfc/0002/). I dispositivi di chi ascolta non parteciperebbero a una rete peer-to-peer. Le copie private e gli ascolti locali resterebbero esclusi.

## Quando si conta un ascolto?

Per una cassetta pubblicata, accessibile al pubblico e autorizzata per il conteggio, ogni riproduzione di un brano vale un ascolto dopo **30 secondi effettivi**. Per brani più brevi di 30 secondi serve il **90%** della durata. Un brano di 20 secondi conta dopo 18. Download, richieste di intervalli di byte e tentativi ripetuti non contano.

Solo il gestore presso cui è iniziata la riproduzione la segnalerebbe, anche se una replica avesse fornito l’audio. La settimana inizia il lunedì alle 00:00 UTC. I dati si aggregano solo a settimana conclusa. Gli ascolti non misurano quante persone diverse hanno ascoltato o quante cassette sono state ascoltate fino alla fine.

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

## Cosa verrebbe condiviso?

Le esportazioni offline in **JSON** e **OpenMetrics 1.0** conterrebbero aggregati settimanali senza dettagli per nodo, etichette grezze, indirizzi IP o tracce diagnostiche. Arrotondare e omettere i piccoli numeri non garantisce l’anonimato. Prima di pubblicare o correggere i dati si ricontrollano permessi e crediti. Una rettifica sostituisce la settimana interessata senza sommarla di nuovo. [Segnala un problema](/privacy/) senza pubblicare la cronologia di ascolto.

Il prototipo locale riserva `GET /api/analytics/weekly` al formato JSON e `GET /api/analytics/metrics` a OpenMetrics. Il riepilogo resta disattivato e non restituisce dati finché non sono disponibili report approvati.

I gestori verificherebbero il funzionamento del servizio su `/healthz`, la disponibilità a ricevere richieste su `/readyz` e le metriche operative su `/metrics` (Prometheus 0.0.4, leggibile da un collettore OpenTelemetry con ricevitore Prometheus). Questi controlli non dimostrano che qualcuno abbia ascoltato un brano.
