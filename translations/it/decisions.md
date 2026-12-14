# Registro delle decisioni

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
| Autorialità | Supportare pubblicazioni originali e mix curati, conservare i crediti, distinguere edizioni e copie e proteggere le dediche private | Resta aperta l’archiviazione dei dati privati della copia |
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

- **ADR 0003, proposta** confronta NEAR e Base per le emissioni iniziali finanziate dal progetto. L’esempio Base Sepolia è illustrativo. Adozione in produzione, emissione e messa online richiedono decisioni separate.
- **RFC 0002, proposta** associa identificatori di edizione a repliche autorizzate indipendenti e rende i record del registro leggibili da più nodi. Restano aperte struttura dei record, strategia di replica e politica operativa.
- **RFC 0003, proposta** separa contributi firmati, prova di titolarità dell’NFT e autorizzazioni alla riproduzione. Modalità, regole di trasferimento, scadenze e meccanismi tecnici proposti sono in discussione. Nessuna blockchain è stata scelta.
- **RFC 0004, proposta** estende il file locale con collegamenti esterni all’emittente, numeri di serie delle copie e metadati NFT. Il certificato di esempio è simulato.
- Tra le questioni **aperte** figurano tecnologia dello schema, funzionalità obbligatorie, garanzie di compatibilità, fiducia nelle chiavi, numeri di serie, governance e licenze. Nessuna scelta sul linguaggio degli SDK o sul registro delle estensioni del formato.

## Come leggere i documenti

Una RFC chiede di valutare una modifica specifica. Un ADR registra una scelta, il suo stato e le conseguenze. Una decisione accettata sugli strumenti non determina il formato. Solo la specifica con numero di versione definisce i requisiti della bozza. Se un esempio contraddice una regola, segnala la discrepanza e rivedi l’esempio prima di cambiare la regola.
