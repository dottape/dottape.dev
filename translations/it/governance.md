# Governo del progetto

## Indirizzo stabilito

DotTape è un progetto indipendente aperto alla revisione pubblica dedicato al formato portabile `.tape`. Il comportamento di un lettore a valle, un accordo commerciale o la scelta del servizio che ospita la documentazione non determinano la conformità di una cassetta.

La specifica Markdown con numero di versione è il testo canonico. Il sito ne presenta il contenuto. Una bozza può cambiare e non garantisce interoperabilità con una versione futura. Un esempio illustra un’interpretazione e da solo non può introdurre un requisito.

## Responsabilità nella federazione

Il protocollo è pensato per supportare nodi gestiti in modo indipendente. DotTape mantiene il registro condiviso della federazione. Il gestore di un nodo eroga un servizio. Un artista o un curatore crea un’edizione. Ricoprire uno di questi ruoli non conferisce gli altri.

Il registro serve a coordinarsi. Un’iscrizione non può autorizzare la distribuzione di una registrazione o certificare la provenienza artistica di un’edizione. Il registro delle decisioni raccoglie separatamente le scelte del progetto. La [prova del registro pubblico](/rfc/0002/) riguarda solo tre file dimostrativi.

## Chi decide e chi viene pagato?

Chi pubblica sceglie un solo nodo di vendita per edizione e accetta una versione precisa delle condizioni. L’artista fissa il prezzo della musica. Il nodo di vendita registra una sola commissione e ne distribuisce le quote concordate alle repliche. Chi compra può scegliere da dove scaricare senza cambiare la ripartizione. Consulta [l’esempio di vendita](/rfc/0002/) e il [registro delle decisioni](/decisions/).

Il nodo DotTape è gratuito. Gestire il registro non dà diritto a una quota delle vendite degli altri nodi. Unstream gestisce un nodo per le demo pubbliche oltre al lettore. Come ogni gestore dovrà dimostrare che l’accesso funziona in autonomia. Installare il software non basta per dichiarare federata un’edizione.

## Verifiche proposte per un’edizione

Prima di indicare un’edizione come federata, verificare i permessi per ogni contenuto e per ogni gestore proposto. Per una [consegna privata](/rfc/0003/) ottenere l’autorizzazione del mittente prima di aggiungere un gestore. Tenere i dati personali fuori dall’elenco pubblico.

```mermaid
%% Fig. 14 · Prima di dichiarare federata un’edizione
%% Si controllano i permessi. L’edizione è federata solo se ciascuno dei due nodi funziona da solo.
flowchart TD
  focus["Gestori autorizzati?"] -->|No| stop["Nessuna replica"]
  focus -->|Sì| test["Prova un nodo alla volta"]
  test --> check["Entrambi autonomi?"]
  check -->|No| pending["In attesa"]
  check -->|Sì| ready["Federata"]
```

Se uno dei nodi verificati si guasta, segnalare la disponibilità ridotta e provare il sostituto prima di ripristinare lo stato precedente. Un backup dello stesso gestore non dimostra l’indipendenza.

Per una commissione contestata, il nodo di vendita dovrebbe verificare in privato l’identificativo della vendita, le condizioni accettate, le quote e i rimborsi. Per una [contestazione sui diritti](/rfc/0006/), sospendere gli usi coinvolti durante l’esame delle prove. Motivare la decisione, informare le parti e offrire un riesame da parte di una persona estranea alla controversia. Restano da definire la procedura di ricorso e chi decide in ultima istanza.

## Processo di revisione proposto

Artisti, curatori e ascoltatori portano elementi diversi a una revisione. Un musicista può spiegare perché l’ultima nota deve restare sospesa. Chi ascolta può accorgersi che un lettore la tronca. Entrambe le osservazioni aiutano chi sviluppa a capire che cosa deve preservare una regola.

Il processo seguente è una proposta aperta alla discussione. Restano da definire nomina dei responsabili, regole di voto, risoluzione delle controversie e autorità di rilascio.

1. **Descrivere il problema.** Per una modifica che può influire su lettori, strumenti di scrittura o significato delle cassette esistenti, chi contribuisce scrive una richiesta di commenti (RFC). Include un piccolo esempio, alternative, problemi di compatibilità ed effetti su privacy, accessibilità e diritti.
2. **Verificare l’interpretazione.** Invita chi crea e chi sviluppa a esaminare l’esempio in modo indipendente. Registra i disaccordi. Per una regola proposta, indica il risultato atteso di un caso conforme e di uno non conforme.
3. **Registrare la decisione.** Un documento di decisione architetturale (ADR) illustra l’indirizzo scelto, le alternative e le conseguenze. Contrassegna chiaramente le proposte. Registra chi ha approvato una decisione, quando e sulla base di quali prove. Lascia visibili le questioni irrisolte.
4. **Aggiornare la bozza.** Modifica insieme testo canonico, esempi e casi di prova. Mantieni accessibili le decisioni precedenti quando una nuova le supera. Una decisione di rilascio separata identifica la versione esatta a cui i lettori possono fare riferimento.

Una correzione ortografica può passare direttamente alla revisione editoriale. Cambiare il modo in cui una pausa incide sulla capacità di un lato richiede una proposta, anche se cambia una sola parola.

## Licenze ancora da decidere

Codice e testo della specifica richiedono decisioni separate sulle licenze. Apache-2.0 per il codice e CC BY 4.0 per la specifica sono soltanto opzioni in esame. Questa pagina non concede licenze. Anche i termini di contribuzione restano aperti.

Musica, grafica, esecuzioni e note di copertina hanno autorizzazioni proprie. Una licenza del progetto non può concedere diritti su materiale di terzi. Durante la stesura usa esempi inventati e privi di dati personali reali.

## Revisione della v0.2

La consultazione proposta prevede tre scelte. Sostenere la bozza, chiedere modifiche o esprimere parere contrario. Ogni account può modificare o ritirare il proprio voto per ciascuna RFC. Solo i totali sono pubblici. Il voto è consultivo. Per modificare la specifica servono una decisione documentata e una prova riproducibile. Se è attiva la sincronizzazione con GitHub, il modulo indica la destinazione prima dell’invio.

Prima di adottare una regola, registrare esempio, proposta, obiezioni ed esito di una prova indipendente. Per la [successione del registro](/rfc/0011/) nominare in anticipo i fiduciari e simulare un passaggio contestato. Per il [ritiro di copie private](/rfc/0010/) segnalare le repliche in sospeso senza pubblicare i dati dei destinatari. Un commento o un voto da soli non modificano un’edizione firmata.

[Revisione della v0.2](/open-questions/). [Discuti le sei proposte su GitHub](https://github.com/dottape/dottape.dev/issues/1).

## DotTape Network

La [rete tra pari](/rfc/0013/) proposta permetterebbe di sospendere la condivisione o uscire in qualsiasi momento. La responsabilità della consegna autorizzata resterebbe ai gestori. [Un revisore indipendente](/rfc/0018/) deciderebbe sulle contestazioni dei DotTracks. Il riesame non può modificare i diritti degli artisti, un accordo di vendita o la titolarità di una copia certificata.
