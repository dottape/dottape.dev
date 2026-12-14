# Piano di lavoro

Le tappe da M0 a M2 riguardano il lavoro locale approvato. Il profilo di file sperimentale e il lettore nel browser offrono un caso di prova comune a chi sviluppa in modo indipendente. Le tappe successive sono proposte. Rilascio pubblico e messa online richiedono decisioni separate.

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

Esaminare la RFC 0002 con gestori indipendenti. Scollegare un nodo alla volta e avviare un nuovo lettore con il solo identificatore dell’edizione e un accesso valido. Verificare reperibilità, manifest completo e ogni risorsa necessaria. Includere un nodo di lettura del registro. Dimostrare il ripristino e ripetere la prova dopo un cambio di host. Il caso di prova M0 simula questo scenario in locale. Gestire servizi richiede una decisione separata.

Esaminare la RFC 0003 con un’edizione a più autori, una copia certificata e un permesso per un ospite. Confrontare le decisioni prima e dopo il trasferimento, su due repliche e con prove obsolete. Risolvere il compromesso tra revoca immediata e ascolto offline prima di promettere l’una o l’altro.

Usare il pacchetto Harbour Lights della RFC 0004 per confrontare impronte e firme calcolate indipendentemente. Valutare in locale emissione duplicata, sostituzione dei metadati e guasti di rete. Una prova in rete secondo l’ADR 0003 richiede un’approvazione distinta.

**Criterio di completamento** — Documentare i profili supportati, il comportamento in caso di errore e le prove indipendenti che li distinguono. Tenere isolate le funzioni sperimentali.

## DotTape Studio · Creare un file .tape

Studio è uno strumento di creazione proposto per artisti indipendenti e curatori. Lo scopo è portare un concept album o un mixtape dalla prima sequenza a un file `.tape` portabile senza modificare a mano un manifest.

Il prototipo proposto segue le decisioni su tempi e confezionamento di M1 e M2.

1. **Comporre i due lati.** Scegliere C30, C60 o C90. Disporre sui due lati registrazioni intere, introduzioni parlate e pause. Mostrare il tempo residuo per lato mentre chi crea la cassetta sceglie il punto in cui girarla.
2. **Progettare la grafica.** Comporre copertina, dorso, retro ed etichette dei due lati. Vedere in anteprima la J-card aperta e descrivere ogni immagine.
3. **Curare il libretto.** Disporre grafica, note, crediti e ringraziamenti. Collegare i testi ai rispettivi brani. Verificare attribuzione e permessi per ogni contributo.
4. **Convalidare ed esportare.** Segnalare risorse mancanti, sforamenti e materiale privato prima di salvare in locale il file `.tape`. Separare dall’esportazione la pubblicazione e la certificazione NFT.

**Criterio di completamento** — Un artista esporta un concept album e un curatore un mixtape. Un lettore indipendente conserva confini dei lati, sequenza, pause, crediti ed eventuale grafica senza accedere a Studio. Uno screen reader può seguire il libretto in ordine.

## M3 · Valutare un rilascio interoperabile

Proporre una serie di prove di conformità e usare strumenti indipendenti. Rivedere criteri di compatibilità, governance, licenze e autorità di rilascio. SDK e CLI restano opzioni per mettere alla prova la specifica.

**Criterio di completamento** — Registrare una decisione esplicita di rilascio con prove riproducibili, limiti noti e criteri di migrazione. La pubblicazione richiede autorizzazione separata.
