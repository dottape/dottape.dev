# Questioni aperte

Ogni domanda indica quali prove potrebbero cambiare la bozza. L’ordine riflette le dipendenze tra decisioni.

## Revisione della v0.2

[Leggi la bozza attuale, la v0.2](/spec/v0.2/).

Il [nucleo approvato per i prototipi](/decisions/) offre alla community un punto di partenza per verificare queste sei proposte. [Sfoglia le discussioni](https://community.dottape.dev/).

- [RFC 0007 · Identità dell’edizione](/rfc/0007/)
- [RFC 0008 · Durata esatta](/rfc/0008/)
- [RFC 0009 · Paternità delle opere](/rfc/0009/)
- [RFC 0010 · Consegna privata](/rfc/0010/)
- [RFC 0011 · Continuità](/rfc/0011/)
- [RFC 0012 · Compatibilità](/rfc/0012/)

## DotTape Network

Conviene riservare sempre il terzo posto a una cassetta rara? Partiamo da un suggerimento facoltativo. Confrontiamo quante proposte vengono accettate, quante edizioni ottengono una seconda fonte e quanti download richiedono ancora l’intervento di un nodo. Leggi il [piano di prova](/roadmap/) e discuti ogni proposta nella sua pagina.

- [RFC 0013 · Distribuzione P2P](/rfc/0013/)
- [RFC 0014 · Tre cassette](/rfc/0014/)
- [RFC 0015 · DotTracks](/rfc/0015/)
- [RFC 0016 · Verifica del servizio](/rfc/0016/)
- [RFC 0017 · Privacy dei peer](/rfc/0017/)
- [RFC 0018 · Governo della rete](/rfc/0018/)

## Cosa sopravvive al cambio di lettore?

Chiedi a un artista di individuare un tema che ritorna sui due lati di un concept album. Chiedi a un curatore di indicare il momento in cui chi ascolta un mixtape dovrebbe riconoscere una voce che torna. Riproduci entrambe le cassette su due interfacce diverse, una delle quali priva di grafica. Chi ascolta riesce a cogliere il legame? Quali indizi provengono dalla sequenza, dai crediti, da un’introduzione parlata o dalla pausa tra i lati?

## Quando una cassetta resta la stessa edizione?

La [RFC 0006](/rfc/0006/) propone una sola edizione per le versioni firmate FLAC e Opus della stessa registrazione e una nuova edizione per una rimasterizzazione. Quali prove devono collegare ogni codifica alla registrazione? Una rettifica firmata dei crediti potrebbe preservare l’edizione? Confronta una J-card corretta e una copia riconfezionata.

## Come gestire tempi e compatibilità?

Come può chi ha una mobilità ridotta far scorrere il nastro con precisione senza saltare direttamente a un istante? Confronta i comandi da tenere premuti con quelli che si attivano e disattivano a ogni pressione insieme a chi usa la tastiera o tecnologie assistive. Verifica se riesce a fermarsi nello stesso punto dopo un cambio di lato, anche sul nastro vuoto.

Il lettore sperimentale rifiuta i campi sconosciuti e le versioni non supportate. Un profilo futuro dovrebbe consentire di ignorare un’annotazione sconosciuta? Come distinguerla da un’estensione obbligatoria? Prova un vecchio lettore con un nuovo credito facoltativo e una nuova transizione che cambia la durata. Valuta l’utilità di JSON Schema 2020-12 per la struttura e quali vincoli richiedono controlli separati.

## Come sopravvivranno le edizioni federate alla perdita di nodi?

DT-07 richiede che l’accesso resti indipendente in caso di guasto di un nodo. L’opzione [Solo DotTape](/rfc/0002/) prevista al lancio per le consegne private non lo garantisce. Chi verifica l’indipendenza di archiviazione, ricerca, autorizzazioni e accesso alle chiavi prima di considerare federata una consegna? Quali dati dovrebbe conservare DotTape? Per quanto tempo un lettore può fidarsi delle prove in cache durante un’interruzione e come dovrebbe gestire ritiri e ripristini?

## Come risolvere una contestazione sulla tariffa?

[Chi pubblica](/glossary/#term-publisher) accetta una sola tariffa per il [nodo di vendita](/glossary/#term-sales-node) scelto. Quali prove riservate dovrebbe conservare ogni gestore per documentare la versione e la ripartizione concordate, individuare vendite duplicate e verificare un rimborso parziale? Chi risolve la controversia se i dati non coincidono e per quanto tempo vanno conservate le prove?

## Quali byte possono viaggiare?

Prima di un rilascio stabile confronta l’archivio sperimentale ZIP32 STORE con i formati di playlist e i pacchetti editoriali esistenti. Verifica conflitti di estensione e registro IANA dei tipi di contenuto prima di proporre un nome. Prova le garanzie offline, i tipi supportati, la sostituzione delle risorse e l’accessibilità di grafica, testi e parlato. L’ADR 0002 presenta i profili alternativi.

## Cosa può aprire un lettore in sicurezza?

Definisci un modello di minaccia per una cassetta di provenienza sconosciuta. Verifica limiti dell’archivio e regole sui percorsi della bozza con file ostili. Prima di aggiungere contenuti più ricchi o riferimenti, valuta contenuti attivi nelle note, reindirizzamenti remoti e consenso all’uso della rete. Richiedi una revisione dei dati locali che potrebbero lasciare il dispositivo. Delinea un’esportazione che elimini il nome del destinatario, il testo privato e ogni grafica o metadato identificativo.

## Cosa è autorizzato a fare chi ascolta?

Distingui anteprima, streaming, download, uso in un mix, ridistribuzione, trasferimento e opere derivate. Prova un brano con titolari dei diritti differenti per base, campione ed esecuzione. Come mostra il lettore prove mancanti o condizioni in conflitto? Stabilisci come conservare attribuzioni e informazioni sui diritti collettivi senza presumere autorizzazioni automatiche.

## Cosa dimostrerebbe la verifica?

La RFC 0003 richiede un modello di fiducia per autori, emittenti e autorità che rilasciano permessi. Chi convalida identità e facoltà di un collaboratore su una specifica registrazione? Come si risolvono contributi mancanti, attestazioni in conflitto, token duplicati, custodia, chiavi perdute e trasferimenti contestati? Come legare l’impronta sperimentale dell’edizione di una copia certificata a uno stato attendibile del registro distribuito, alla definitività e alla revoca?

Secondo la [RFC 0003](/rfc/0003/), i permessi offline legati al titolare durano al massimo 24 ore dal rilascio e scadono prima se termina l’autorizzazione sottostante. La revoca immediata richiede controlli online. Come possono nodi disconnessi far rispettare un limite di ascolti condiviso? Come dimostrare che un invito privato è stato utilizzato una sola volta e che la cancellazione ha raggiunto ogni backup senza rivelare il destinatario o la cronologia di ascolto?

## Chi può stabilizzare la bozza?

Risolvi termini di contribuzione, licenze separate per codice e testo, autorità decisionale, ricorsi e procedura di pubblicazione. Definisci le prove richieste da implementazioni indipendenti per un rilascio stabile.
