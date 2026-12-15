# Registro delle decisioni

**15 dicembre 2026.** La [v0.2](/spec/v0.2/) sostituisce la [v0.1](/spec/v0.1/) come bozza di lavoro. Dopo l’approvazione del nucleo per i prototipi restano [sei proposte](/open-questions/) da verificare con la community.

Situazione per M1 e M2 al 14 dicembre 2026. **Approvata** indica una direzione scelta dal responsabile del progetto. **Proposta** indica una scelta ancora sostituibile in revisione. **Aperta** indica che manca una scelta. Un requisito della bozza può esprimere un principio approvato la cui codifica resta aperta.

## Indirizzo approvato

| Area | Decisione | Ambito |
| --- | --- | --- |
| Finalità culturale | Aiutare artisti e curatori a scegliere l’essenziale per una storia e dare a chi ascolta il tempo di decidere cosa meriti attenzione | Due lati di durata limitata e un punto di svolta favoriscono un ascolto consapevole. Trama e rappresentazione visiva della cassetta sono facoltative |
| Autorialità visiva | Dare a chi crea lo spazio per disegnare la cassetta e raccontare parte della storia con la grafica e le pagine ordinate di un libretto | La grafica accompagna l’edizione. Le dediche private restano separate |
| Durata della cassetta | Chi crea l’edizione sceglie C30, C60 o C90 e compone il passaggio tra i lati | Ogni lato dura rispettivamente 15, 30 o 45 minuti. Ogni brano deve entrare per intero in un lato. Il tempo residuo resta su quel lato |
| Posizione di ascolto | Riprendere da un unico punto sul nastro. Girando la cassetta si conserva la posizione fisica | Per spostarsi sono ammessi solo avanzamento e riavvolgimento rapidi. La riproduzione al contrario e il cambio di lato automatico facoltativo sono funzioni distinte |
| Indipendenza | Definire una cassetta digitale portabile con due lati di durata limitata e una sequenza preservata | Per leggere la sequenza non servono lettori, fornitori di account, circuiti di pagamento o registri specifici |
| Piattaforme di ascolto | Supportare Android, dispositivi Apple, desktop e un lettore WebAssembly sul web | Una serie comune di prove di conformità dovrebbe verificare le stesse cassette su più piattaforme. L’applicazione resta a valle |
| Compressione | Mantenere ZIP STORE e studiare rappresentazioni FLAC senza perdita e Opus compatte | La RFC 0005 propone i dettagli di codifica e verifica. La v0.1 sperimentale resta limitata a PCM WAV |
| Proprietà certificata | Usare un NFT per stabilire la proprietà di una singola copia certificata e collegare le prove di autorialità e i permessi di riproduzione | Verificare separatamente chi ha creato il materiale, chi detiene la copia e chi può riprodurla a quali condizioni |
| Federazione | Supportare nodi indipendenti con DotTape custode del registro. La perdita di un qualsiasi nodo deve lasciare raggiungibile l’intera edizione pubblicata | DT-07 riguarda la pubblicazione federata. Le cassette autonome possono ancora circolare direttamente |
| Unstream | Affiancare al lettore un nodo facoltativo per le demo pubbliche | I due nodi dimostrativi condividono Cloudflare. Il formato non richiede né il nodo né il lettore |
| Tariffe dei nodi | Chi pubblica sceglie un solo nodo di vendita e una sola tariffa per edizione. DotTape è gratuito | Il nodo di vendita remunera le repliche dalla propria commissione secondo accordi preventivi. La fonte del download non modifica la ripartizione |
| Autorialità | Supportare pubblicazioni originali e mix curati, conservare i crediti, distinguere edizioni e copie e proteggere le dediche private | Dopo il trasferimento la dedica resta al destinatario originale. Cronologia e permessi non passano all’acquirente |
| Copie private | In locale fino a un invito esplicito. Nessun catalogo pubblico o NFT automatico. Per la consegna federata servono due nodi autorizzati indipendenti con contenuti cifrati | Al lancio, Solo DotTape richiede consenso esplicito dopo un avviso sulla disponibilità e originale locale. Autorizzare il secondo gestore prima della replica |
| Inviti personali | Un destinatario, un solo utilizzo, sette giorni. Ascolto privato di base. Download e ulteriore condivisione richiedono permessi distinti | Recupero da un dispositivo autorizzato o tramite codice personale. Altrimenti serve un nuovo invito del mittente, se ha ancora file e diritti |
| Pubblicazione | Dare alle revisioni dei contenuti pubblicati una nuova identità di edizione | Restano aperti sintassi degli identificatori e criterio per riconoscere una modifica editoriale |
| Documentazione | Mantenere la specifica con numero di versione in Markdown autonomo e generare il sito pubblico da quella fonte | L’ADR 0001 registra gli strumenti di M0 e l’obiettivo di hosting statico |
| Ambito | Definire il file sperimentale v0.1 e implementare analisi e convalida nel browser con anteprima audio facoltativa | Rilascio pubblico, messa online e modifiche DNS richiedono autorizzazioni separate |

## Scelte sperimentali per la v0.1

L’ambito approvato copre una prova di fattibilità locale. Queste scelte restano soggette a revisione prima di un rilascio stabile.

- **ADR 0002** sceglie un archivio ZIP32 STORE autosufficiente con manifest JSON e registrazioni PCM WAV. I contenuti per riferimento restano una proposta.
- **Edizione illustrata** aggiunge il profilo sperimentale `illustrated` accanto a `self-contained`. Copertina e, facoltativamente, dorso, retro, etichette dei lati e libretto usano grafica locale e testo leggibile. La codifica precisa resta sperimentale.
- **Facce della cassetta**. Con `design.faceTypes` gli artisti scelgono per ciascun lato una grafica a tutta faccia o un’etichetta superiore. Gli ID delle immagini e la J-card mantengono le loro funzioni. I lettori precedenti che rifiutano i campi sconosciuti richiedono un aggiornamento per aprire le edizioni che dichiarano questi tipi.
- **Fori per i perni**. L’edizione ne specifica le coordinate sull’immagine originale per ciascun lato. Il lettore può così preservare la grafica stampata e mostrare il meccanismo solo a cassetta inserita.
- **RFC 0001** descrive i limiti in millisecondi interi, gli arrotondamenti e la posizione fisica. Il Playground salva i progressi in locale per impronta dell’edizione e cambia lato una volta per ogni attivazione dell’auto-reverse.
- **RFC 0004** definisce l’impronta dell’edizione, i vincoli sui contenuti tramite SHA-256 e le firme Ed25519 facoltative. Il Playground può verificare le firme rispetto alle chiavi incluse. Non può autenticare le persone dietro le chiavi né stabilire diritti di ascolto.

## Proposte e questioni aperte

- **ADR 0003, proposta** confronta NEAR e Base per le emissioni iniziali finanziate dal progetto. Il prototipo usa Base Sepolia per gli esempi di certificato. Su DotTape l’accesso e il collegamento tramite wallet sono sospesi. Base Mainnet resta candidata. Adozione in produzione, emissione e messa online richiedono decisioni separate.
- **RFC 0002, proposta** associa identificatori di edizione a repliche autorizzate indipendenti e rende i record del registro leggibili da più nodi. Restano aperte struttura dei record, strategia di replica e politica operativa. Il nodo dimostrativo di DotTape usa un bucket R2 privato dietro un Worker su `tapes.dottape.dev`. Gli altri nodi scelgono dominio e archivio.
- **RFC 0003, proposta** separa contributi firmati, prova di titolarità dell’NFT e autorizzazioni alla riproduzione. Modalità, regole di trasferimento, scadenze e meccanismi tecnici proposti sono in discussione. Nessuna blockchain è stata scelta.
- **RFC 0004, proposta** estende il file locale con collegamenti esterni all’emittente, numeri di serie delle copie e metadati NFT. Il certificato di esempio è simulato.
- Tra le questioni **aperte** figurano tecnologia dello schema, funzionalità obbligatorie, garanzie di compatibilità, fiducia nelle chiavi, numeri di serie, governance e licenze. Nessuna scelta sul linguaggio degli SDK o sul registro delle estensioni del formato.

## Come leggere i documenti

Una RFC chiede di valutare una modifica specifica. Un ADR registra una scelta, il suo stato e le conseguenze. Una decisione accettata sugli strumenti non determina il formato. Solo la specifica con numero di versione definisce i requisiti della bozza. Se un esempio contraddice una regola, segnala la discrepanza e rivedi l’esempio prima di cambiare la regola.

## Revisione della v0.2

**15 dicembre 2026 · Approvato dal responsabile del progetto per i prototipi.** Adottare il [nucleo di portable-alpha1](/spec/v0.2/) con conteggio esatto dei frame stereo a 48 kHz, ZIP32 STORE e una corrispondenza per ogni occorrenza di una traccia in FLAC oppure Ogg Opus. Calcolare impronte SHA-256 distinte per edizione, rappresentazione e archivio consegnato. Conservare le firme Ed25519 e la prova di consegna facoltativa separata. Così due codifiche condividono la stessa edizione e un file danneggiato fallisce la verifica. La riproduzione v0.1 resta invariata.

**Audio illustrato · prototipo.** Conservare l’intero design v0.1 indipendentemente dal codec. Il [profilo portable-alpha2](/spec/v0.2/) firma lo stesso oggetto, inclusi testi del booklet e collegamenti ai brani. Un profilo distinto permette ai vecchi lettori di rifiutarlo esplicitamente. I file alpha1 conservano ruoli e impronte originali. Resta da verificare la compatibilità con lettori esterni.

[Studio](https://studio.dottape.dev/it/) crea in locale solo cassette v0.2. Usa Ogg Opus per contenere le dimensioni quando il browser lo supporta, altrimenti usa FLAC senza perdita. Chi crea la cassetta può anche scegliere direttamente FLAC. WAV resta un formato di ingresso. La creazione resta separata dalla pubblicazione e dai profili degli artisti.

**Prove e limiti.** Una decodifica locale separata con FFmpeg ha restituito 45 minuti per lato per ciascuna codifica di *Tidal Hours*. I test respingono il superamento di un solo frame, l’inversione delle tracce, le immagini alterate e le firme non valide. In Chromium, Studio ha esportato una C90 da sei master WAV canonici in 109.111.857 byte, inclusi audio Ogg Opus e metadati. Tutte le impronte dei master corrispondono e la decodifica indipendente è riuscita. Restano da provare altri lettori. La [consultazione](/governance/) è indicativa. Non c’è stata una votazione sul rilascio e non si presume un consenso esterno.

La proposta distingue edizione, codifica, ZIP e copia. Il tempo segue i frame della sorgente. Un autore può attestare più ruoli. Ogni uso richiede permessi specifici. Restano aperti il limite sperimentale di 2 GiB, le regole di rettifica e il quorum per il ripristino. Il Playground conserva la posizione nel browser. In modalità ospite la dimentica al ricaricamento.

[Revisione della v0.2](/open-questions/). [Sfoglia le discussioni](https://community.dottape.dev/).

## DotTape Network

**15 dicembre 2026 · Proposta.** Le RFC 0013–0018 descrivono una [prova desktop](/roadmap/) facoltativa. La prova misurerebbe il recupero dei file con tre posti per dispositivo. Una [simulazione dei DotTracks](/rfc/0015/) applicherà un tetto giornaliero per account. Restano aperti il protocollo di trasporto, la durata delle verifiche, la soglia di rarità e i valori dei punti. Nessun servizio P2P o token è stato attivato.

## Prova del registro dei gestori

**15 dicembre 2026 · Prova pubblica con le demo.** [Il registro persistente](/rfc/0002/) comprende tre demo pubbliche v0.1 su `tapes.dottape.dev` e `tapes.unstream.app`. Per lo stato attuale consulta `GET /api/registry/v1/catalog` su `dottape.dev`. Anche con bucket separati, entrambi i nodi dipendono da Cloudflare. Il gestore dimostra il controllo dell’origine esatta. Il registro controlla la salute del nodo e verifica separatamente ogni archivio. Incorporare il lettore richiede un’autorizzazione distinta. Questa prova esclude le repliche sui dispositivi degli utenti. [Rete](https://network.dottape.dev/it/) mostra il rinnovo automatico dopo una nuova verifica del dominio e dei file completi. Il [catalogo](https://registry.dottape.dev/it/) elenca le repliche autorizzate. [Open Analytics Live](/open-analytics/) pubblica totali esatti e separati dal primo download completo e dal primo ascolto con consenso. Le copie locali devono corrispondere esattamente sul dispositivo a un archivio pubblico autorizzato. Attribuiamo gli ascolti solo agli autori con un profilo pubblico approvato e un credito esplicito sul brano.

Le candidature dei gestori passano da una revisione privata. La sola registrazione non inserisce edizioni nel catalogo e non autorizza la distribuzione.
