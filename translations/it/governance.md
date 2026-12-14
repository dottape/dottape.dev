# Governo del progetto

## Indirizzo stabilito

DotTape è un progetto indipendente aperto alla revisione pubblica dedicato al formato portabile `.tape`. Il comportamento di un lettore a valle, un accordo commerciale o la scelta del servizio che ospita la documentazione non determinano la conformità di una cassetta.

La specifica Markdown con numero di versione è il testo canonico. Il sito ne presenta il contenuto. Una bozza può cambiare e non garantisce interoperabilità con una versione futura. Un esempio illustra un’interpretazione e da solo non può introdurre un requisito.

## Responsabilità nella federazione

Il protocollo è pensato per supportare nodi gestiti in modo indipendente. DotTape mantiene il registro condiviso della federazione. Il gestore di un nodo eroga un servizio. Un artista o un curatore crea un’edizione. Ricoprire uno di questi ruoli non conferisce gli altri.

Il registro serve a coordinarsi. Un’iscrizione non può autorizzare la distribuzione di una registrazione o certificare la provenienza artistica di un’edizione. Il registro delle decisioni raccoglie separatamente le scelte del progetto. Questo sito di documentazione non gestisce alcun servizio di registro.

Tra le responsabilità di DotTape rientra mantenere reperibili i contenuti se viene meno un singolo nodo. La RFC 0002 propone di distribuire record verificabili del registro e chiedere a gestori indipendenti di dimostrare il recupero integrale. La revisione deve ancora stabilire chi può modificare un record, chi ripristina le repliche perse, come risolvere rivendicazioni concorrenti e come fare ricorso contro una sospensione.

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
