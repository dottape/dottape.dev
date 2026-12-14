# Glossario

Questi termini descrivono i concetti della bozza. Non prescrivono né nomi di campi né una struttura di archiviazione.

## Musica e autorialità

- **Concept album** — Album i cui brani sviluppano un’idea, un’ambientazione o una storia comune. L’artista può usare il cambio di lato per cambiare narratore, riprendere un tema o far avanzare la storia.
- **Mixtape** — Selezione di registrazioni ordinate da un curatore per comunicare un’idea o rivolgersi a un pubblico preciso. Può includere materiale originale.
- **Curatela** — Scelta e disposizione della musica per una persona o un’occasione. Ciò che si lascia fuori può dare forma alla storia quanto ciò che si include.
- **Sequenza** — Ordine in cui si ascolta il materiale, comprese le pause e il cambio di lato.
- **Opera** — Composizione o altro lavoro creativo eseguibile più volte.
- **Registrazione** — Una specifica acquisizione sonora. Due esecuzioni della stessa opera possono produrre registrazioni diverse.
- **Pubblicazione** — Raccolta di registrazioni presentata da un artista o un editore, per esempio un singolo o un album. Un mixtape può attingere a più pubblicazioni.
- **Credito** — Attribuzione legata a un contributo come scrivere un’opera, suonare in una registrazione o disegnare una copertina.
- **Provenienza** — Storia dell’origine del materiale e dei rapporti tra un’edizione e quelle precedenti.

## La cassetta

- **Cassetta** — Programma di ascolto articolato su due lati di durata limitata, A e B. `.tape` è l’estensione prevista dal progetto.
- **Lato** — Sequenza ordinata con un proprio limite di tempo.
- **Capacità** — Tempo disponibile per lato. Una C30 offre 15 minuti per lato, una C60 ne offre 30 e una C90 ne offre 45.
- **Posizione della testina** — Punto del nastro in cui si è interrotto l’ascolto. Girando la cassetta cambia il tempo misurato dall’inizio del lato selezionato.
- **Riproduzione al contrario** — Ascolto a ritroso dell’audio del lato corrente.
- **Auto-reverse** — Cambio di lato facoltativo alla fine fisica del nastro. L’altro lato parte da zero e procede nel verso normale.
- **Elemento** — Una posizione nella sequenza di un lato. Può essere un brano, un’introduzione parlata o un silenzio intenzionale.
- **Edizione** — Versione specifica di una cassetta definita da chi l’ha creata. Dopo la pubblicazione, la sua identità resta legata a quella versione.
- **Copia** — Singolo esemplare di un’edizione. Più persone possono possedere copie della stessa edizione.
- **Copia certificata** — Singola copia legata a un token non fungibile (NFT) autorizzato e a prove verificabili dell’edizione, dei suoi autori e delle condizioni di riproduzione.
- **Attestazione d’autore** — Dichiarazione firmata che identifica chi ha contribuito, il suo ruolo e l’opera, la registrazione o l’arrangiamento che dichiara di aver creato.
- **Titolare** — Account che risulta proprietario del token designato in un determinato stato del registro distribuito. Chi esegue un trasferimento o ospita i contenuti su un nodo può essere diverso dal titolare.
- **Autorizzazione alla riproduzione** — Permesso rilasciato da un soggetto autorizzato che indica chi può riprodurre quale materiale, in che modo e a quali condizioni.
- **J-card** — Inserto pieghevole di una cassetta. I pannelli esterni formano copertina, dorso e retro. Aprendolo si scopre altro spazio per la storia.
- **Etichetta del lato** — Grafica che identifica una faccia della cassetta. Chi la crea può assegnare immagini diverse ad A e B.
- **Libretto** — Insieme ordinato di pagine per grafica, note di copertina, testi, crediti e ringraziamenti. Una pagina può rimandare a un elemento preciso di un lato.
- **Note di copertina** — Testi che accompagnano la musica, come il resoconto di una sessione di registrazione scritto dall’autore o la spiegazione di un passaggio da parte del curatore.
- **Dedica** — Messaggio rivolto a qualcuno. Una dedica privata è riservata ai destinatari previsti.

## Federazione

- **Federazione** — Cooperazione tra servizi indipendenti tramite un protocollo comune. Una cassetta può anche passare direttamente da una persona all’altra.
- **Nodo** — Servizio che partecipa alla federazione. Possono gestirne uno un collettivo artistico, un’etichetta indipendente o un archivio di comunità.
- **Registro della federazione** — Registro condiviso mantenuto da DotTape per coordinare i nodi. È distinto dal registro delle decisioni del progetto e da un eventuale elenco futuro delle estensioni del formato.
- **Replica** — Riproduzione autorizzata dei dati dell’edizione pubblicata su un altro nodo. Conserva l’identità dell’edizione ed esclude il materiale privato associato alla copia di chi ascolta.
- **Dominio di guasto** — Insieme di risorse che possono diventare indisponibili contemporaneamente. Due nodi che dipendono dalla stessa fonte audio condividono un dominio di guasto per quell’audio.

## Descrivere e verificare una cassetta

- **Manifest** — Descrizione strutturata di un’edizione, dei lati e dei materiali usati. La codifica resta aperta.
- **Risorsa** — Contenuto multimediale come un file audio o un’immagine di copertina. Più file possono rappresentare la stessa registrazione.
- **Profilo** — Insieme di vincoli per un caso d’uso. I profili sperimentali `self-contained` e `illustrated` includono entrambi tutte le registrazioni necessarie alla riproduzione. Il secondo contiene anche il progetto grafico dell’edizione.
- **Caso di prova di conformità** — Test ripetibile che associa dati di ingresso e risultato atteso a una regola dichiarata.
