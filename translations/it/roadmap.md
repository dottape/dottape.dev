# Piano di lavoro

Segui la [roadmap di DotTape](https://community.dottape.dev/roadmap?board=dottape) per sapere cosa è già disponibile, cosa è in prova e cosa è previsto per il formato, Studio e Playground.

La [bozza di lavoro v0.2](/spec/v0.2/) è aperta alla [revisione della community](/open-questions/). Le tappe da M0 a M2 documentano il lavoro svolto per la v0.1 sulle cassette WAV e sul lettore nel browser. Rilascio pubblico e messa online richiedono decisioni separate.

## Portale sviluppatori · 21 dicembre 2026

Sul [portale sviluppatori](https://developers.dottape.dev/it/) puoi consultare le [guide ai kit](https://developers.dottape.dev/it/guides/) e usare il [playground API](https://developers.dottape.dev/it/playground/) generato da OpenAPI senza accedere. Per [registrare un’app](https://developers.dottape.dev/it/apps/) accedi con il tuo account .tape. La sandbox è subito disponibile per te e per i tester che aggiungi. L’accesso alla produzione richiede un’approvazione manuale.

**Dati e permessi** — Prima di autorizzare l’app puoi vedere a cosa servono i dati e chi li riceverà. Puoi condividere solo un ID specifico per app e ambiente, aggiungere l’alias se richiesto o negare l’accesso. I permessi sono di sola lettura. L’app non può modificare dati o pubblicare per tuo conto. Puoi revocare l’accesso in qualsiasi momento da App collegate.

Segui la [discussione sul portale sviluppatori](https://community.dottape.dev/p/61) in inglese o leggi le [novità di DotTape](/changelog/).

## Open Analytics · 20 dicembre 2026

Con il tuo consenso, Studio comunica le esportazioni riuscite e Playground gli esiti delle verifiche. Puoi consultare e cancellare il [registro locale degli invii](/privacy/). In [Open Analytics](/open-analytics/) la misura principale dell’ascolto è il numero di cassette completate. Unstream Web conta insieme cassette pubbliche e private senza identificarle. Ogni lato riproducibile deve terminare naturalmente con una copertura di almeno il 90%. L’invio è facoltativo e indipendente dal formato.

**Prossime verifiche** — Controllare che le prime stime giornaliere rispettino la soglia minima di dieci campioni per gruppo. Verificare i conteggi giornalieri dei membri di Openheard e indagare sulle lacune nelle misurazioni del browser. Parte dell’attività offline può restare invisibile. Segui i rilasci nel [registro delle novità della Community](https://community.dottape.dev/changelog).

## M0 · Fondamenti della documentazione

Preparare una bozza v0.1 autonoma, manifesto, principi di progettazione, terminologia, modello di dominio e proposta di governance. Registrare decisioni e questioni aperte. Presentare il testo canonico e un esempio con due casi temporali su un sito statico di documentazione.

**Criterio di completamento** — Un’installazione locale con versioni bloccate verifica bozza e casi di prova, genera il sito e segue i collegamenti interni. Il risultato è pronto per una valutazione separata dell’hosting. M0 non autorizza rilasci o messe online.

## M1 · Definire il file sperimentale

La specifica v0.1 definisce un profilo `self-contained` e uno sperimentale `illustrated`. C30, C60 e C90 offrono rispettivamente 15, 30 e 45 minuti per lato. I due lati si verificano separatamente. Ogni brano e introduzione parlata rimanda a un file WAV locale. Il silenzio occupa tempo senza una registrazione. L’impronta dell’edizione copre sequenza, crediti, regole e vincoli crittografici sui contenuti, compresa la grafica se presente.

**Criterio di completamento** — Analizzare l’archivio *Harbour Lights* secondo le regole scritte. Riprodurre impronta e firme degli autori. Accettare la durata esatta e rifiutare uno sforamento di un millisecondo anche quando l’altro lato ha spazio.

## M2 · Ispezionare e convalidare un file

Il Playground apre l’esempio o un file `.tape` locale. Verifica archivio, tempi, audio ed eventuali firme degli autori. Si possono leggere manifest e crediti senza avviare la riproduzione. Un’anteprima audio facoltativa permette di provare sequenza, pause volute e cambio di lato. L’esperienza completa di ascolto spetta a un’applicazione separata.

**Criterio di completamento** — Mettere in pausa una C60 a 10:00 sul lato A. Riaprirla nello stesso punto, girarla sul lato B a 20:00 e tornare sul lato A a 10:00. Provare separatamente avanzamento rapido, riavvolgimento rapido, audio al contrario e un singolo cambio automatico alla fine fisica del lato. Esaminare un’edizione illustrata con l’audio in pausa. Verificare grafica, descrizioni delle immagini, ordine delle pagine e rimandi ai brani. Rifiutare un file danneggiato senza riprodurlo. Riaprire l’esempio originale. Nessun account, caricamento remoto, registro o blockchain necessario.

## Revisione proposta · Riproduzione multipiattaforma

Le piattaforme richieste sono Android, dispositivi Apple, desktop e web con lettore WebAssembly. La RFC 0005 propone file di prova comuni per FLAC e Ogg Opus. Confrontare tempi, scorrimento rapido, audio al contrario e integrità tra decodificatori nativi e WebAssembly. Lasciare lo sviluppo delle applicazioni ai progetti a valle.

**Criterio di completamento** — Registrare i risultati su dispositivi e browser per entrambe le rappresentazioni, comprese interruzioni, cambi di lato ed edizioni lunghe. Verificare che l’uso della memoria resti entro limiti definiti prima di aumentare il limite sperimentale dell’archivio. Stabilire come legare ciascuna codifica all’edizione firmata.

## Revisione proposta · Lettori indipendenti e servizi di rete

Chiedere ad artisti e curatori di confrontare la stessa sequenza su lettori indipendenti. Valutare accessibilità della riproduzione, precisione temporale, esportazione privata, altri codec e contenuti per riferimento. Stabilire l’utilità di uno schema leggibile dalle macchine.

Provare l’opzione [Solo DotTape](/rfc/0002/) prevista al lancio per le consegne private. Conservare l’originale in locale, avvisare del rischio di interruzioni e richiedere il consenso esplicito prima del caricamento. Ottenere una nuova autorizzazione prima di copiare i dati presso un altro gestore. Per verificare la federazione, scollegare un nodo alla volta, incluso un nodo di lettura del registro. Con il solo identificativo dell’edizione e un permesso valido, verificare che sia possibile individuare e recuperare l’intera edizione e accedere alle chiavi senza dipendere dal nodo assente. Ripetere la prova dopo il ripristino. Le simulazioni locali non dimostrano la disponibilità in produzione.

Verificare la [tariffa del nodo](/glossary/#term-node-fee) quando due nodi segnalano la stessa vendita. Scaricare da un’altra [replica](/glossary/#term-replica) senza cambiare la ripartizione concordata. Dopo un rimborso parziale, verificare la sola differenza con la percentuale originaria e conservare in privato le prove per eventuali contestazioni.

Usare la [RFC 0003](/rfc/0003/) per provare un’edizione con più autori, un permesso per un ospite e un trasferimento. Verificare che la dedica resti al destinatario originale e che l’acquirente non riceva cronologia di ascolto o permessi precedenti. Rifiutare le prove obsolete e far scadere i permessi offline legati al titolare entro 24 ore dal rilascio o prima se termina l’autorizzazione sottostante.

Usare il pacchetto Harbour Lights della [RFC 0004](/rfc/0004/) per confrontare impronte e firme calcolate indipendentemente. Valutare in locale emissione duplicata, sostituzione dei metadati e guasti di rete. Una prova in rete secondo l’[ADR 0003](/adr/0003/) richiede un’approvazione distinta.

**Criterio di completamento** — Documentare i profili supportati, il comportamento in caso di errore e le prove indipendenti che li distinguono. Tenere isolate le funzioni sperimentali.

## DotTape Network · Prova proposta

Chi ascolta può contribuire a mantenere disponibile un’edizione rara dal computer di casa. La prova non ha una data di lancio. Restano invariati l’ascolto locale, il formato del file e gli obblighi dei [nodi federati](/rfc/0002/).

```mermaid
%% Fig. 20 · Dalla prova desktop alla revisione pubblica
%% Si parte dai file pubblici su computer. Dopo la verifica delle consegne, le prove su mobile e la simulazione dei punti confluiscono in una revisione indipendente.
flowchart TD
  rights["Diritti di condivisione"] --> focus["Prova desktop"]
  focus --> proof["Verifica consegne"]
  proof --> mobile["Prove mobile"]
  proof --> credits["Simulazione DTK"]
  mobile --> review["Revisione pubblica"]
  credits --> review
```

| Fase | Risultati da portare alla discussione |
| --- | --- |
| 1 · Desktop | Su Windows, macOS e Linux offrire [tre posti](/rfc/0014/) e partire da [file pubblici autorizzati](/rfc/0017/). Provare pausa, uscita, revoca e rifiuto del quarto archivio. Confrontare spazio occupato e dati inviati con i limiti scelti. |
| 2 · Recupero | Scollegare un [peer](/rfc/0013/) a metà trasferimento. Recuperare solo i blocchi mancanti, confrontare l’impronta finale e misurare i byte forniti dal nodo. Ripetere senza peer. Rifiutare blocchi alterati e [ricevute](/rfc/0016/) già usate. |
| 3 · Dispositivi | Provare Android in carica su Wi-Fi senza limiti di traffico, iOS durante l’uso e i browser a pagina aperta. Misurare batteria e traffico. Sospendere ogni app e verificare che la rete possa fare a meno di quel peer. Valutare i NAS in seguito. |
| 4 · Punti | Simulare i [DotTracks](/rfc/0015/) su più dispositivi. Confrontare cassette rare e comuni, controllare le richieste duplicate e pubblicare i risultati aggregati in [Open Finance](/open-finance/). Nessun saldo spendibile. |

**Prima di una rete di prova pubblica**, esaminare diritti, privacy, controlli contro gli abusi, costi e copertura economica secondo la [RFC 0018](/rfc/0018/). Pubblicare risultati e obiezioni irrisolte. Un eventuale esperimento con token su Base Sepolia richiederà una decisione separata. Si può contribuire senza wallet.

## DotTape Studio · Creare un file .tape

Con [Studio](https://studio.dottape.dev/it/) puoi comporre un album o un mixtape ed esportare un file `.tape` v0.2 portabile nel browser, senza account.

**Progetti privati · Progetto pilota.** Con un account .tape facoltativo puoi salvare profili di artista o creator, riprendere una bozza su un altro dispositivo e confermare il trasferimento degli originali allegati. Un assistente collegato tramite MCP richiede un’autorizzazione separata per elencare i progetti, leggerne i contenuti o crearne di nuovi. Non può accedere agli originali né modificare progetti esistenti. Consulta l’[informativa sulla privacy](/privacy/). Collega un assistente compatibile a `https://api.dottape.dev/mcp`.

**DotTape Publishing · In attesa di rilascio.** Chi crea la cassetta verificherà crediti e permessi, poi preparerà i file Opus e FLAC della stessa edizione. Il download e lo streaming richiedono permessi distinti. Un revisore dovrà verificare ogni file e la relativa autorizzazione per ciascun nodo. Né l’esportazione né l’accesso dell’assistente pubblicano la cassetta.

1. **Comporre i due lati.** Scegliere C30, C60 o C90. Disporre sui due lati registrazioni intere, introduzioni parlate e pause. Mostrare il tempo residuo per lato mentre chi crea la cassetta sceglie il punto in cui girarla.
2. **Progettare la grafica.** Comporre copertina, dorso, retro ed etichette dei due lati. Vedere in anteprima la J-card aperta e descrivere ogni immagine.
3. **Curare il libretto.** Disporre grafica, note, crediti e ringraziamenti. Collegare i testi ai rispettivi brani. Verificare attribuzione e permessi per ogni contributo.
4. **Convalidare ed esportare.** Segnalare risorse mancanti, sforamenti e materiale privato prima di salvare in locale il file `.tape`. Separare dall’esportazione la pubblicazione e la certificazione NFT.

**Criterio di completamento** — Un artista esporta un concept album e un curatore un mixtape. Un lettore indipendente conserva confini dei lati, sequenza, pause, crediti ed eventuale grafica senza accedere a Studio. Uno screen reader può seguire il libretto in ordine.

## M3 · Valutare un rilascio interoperabile

Proporre una serie di prove di conformità e usare strumenti indipendenti. Rivedere criteri di compatibilità, governance, licenze e autorità di rilascio. Usa i [lettori TapeKit](/listen/#tapekit) per confrontare lo stesso file locale su più piattaforme.

**Criterio di completamento** — Registrare una decisione esplicita di rilascio con prove riproducibili, limiti noti e criteri di migrazione. La pubblicazione richiede autorizzazione separata.

## Revisione della v0.2

Confrontare prima [prove di identità](/rfc/0007/) e [durate esatte dei lati](/rfc/0008/) su due lettori. Provare poi una C90 illustrata su dispositivi reali, un permesso omesso e un recupero privato con un nodo spento. Pubblicare risultati e [limiti di compatibilità](/rfc/0012/) prima di scegliere un profilo per il rilascio.

[Revisione della v0.2](/open-questions/). [Sfoglia le discussioni](https://community.dottape.dev/).
