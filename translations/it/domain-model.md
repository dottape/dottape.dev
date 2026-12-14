# Modello di dominio

Questo modello concettuale spiega quali entità hanno un’identità propria. Lascia aperte le scelte su identificatori, serializzazione e confezionamento.

## Seguire una registrazione

Immagina una canzone intitolata *Low Water*. Chi l’ha scritta ha creato un’**opera**. La versione in studio della band e l’esecuzione dal vivo ripresa sul molo sono due **registrazioni**. La band include quella in studio in una **pubblicazione** intitolata *Harbour Lights*.

## Due modi di creare una cassetta

**L’album dell’artista.** La band scrive *Harbour Lights* come concept album. Nell’**edizione su cassetta**, *Low Water* chiude il lato A dalla prospettiva di un passeggero che lascia la città. Il lato B si apre sul molo con chi è rimasto. Il cambio di lato fa parte della composizione.

**Il mixtape del curatore.** Con le autorizzazioni necessarie, un curatore apre il lato B di un’altra cassetta con la versione dal vivo di *Low Water* e lo chiude con quella in studio. Ora si sente come il brano si è evoluto dall’esecuzione dal vivo all’arrangiamento in studio. La registrazione in studio ha un nuovo ruolo in un’altra edizione. Restano importanti i crediti originali e la storia della sua pubblicazione.

```mermaid
%% Fig. 04 · Low Water · Un’opera, due registrazioni
%% La versione in studio chiude il lato A dell’album e il lato B del mixtape. Quella dal vivo apre il lato B del mixtape.
flowchart TD
  focus["Low Water · opera"] --> studio["In studio"]
  focus --> live["Dal vivo"]
  studio --> album["Album · chiude A"]
  studio --> outro["Mix · chiude B"]
  live --> intro["Mix · apre B"]
```

| Relazione | Che cosa preserva |
| --- | --- |
| Una pubblicazione presenta registrazioni | Il contesto editoriale originale di una selezione |
| Un’edizione organizza lato A e lato B | La pausa prevista e il limite indipendente di ciascun lato |
| Un lato ordina gli elementi | Ogni occorrenza, compresi un brano ripetuto e una pausa voluta |
| Un elemento può usare una registrazione | La distinzione tra un suono e la sua posizione nella sequenza |
| Una risorsa può rappresentare una registrazione | La distinzione tra un’esecuzione e un file specifico |
| Un’edizione può includere un progetto grafico | Le immagini scelte per ogni superficie e l’ordine di lettura del libretto |
| Una copia appartiene a un’edizione | La sequenza comune ai singoli esemplari |

Un brano può apparire due volte senza creare una nuova registrazione. Un silenzio programmato può avere una durata senza identificare alcuna registrazione. L’audio mancante è una condizione distinta.

L’edizione stabilisce la durata della cassetta e l’ordine dei brani su ciascun lato. Il dispositivo conserva la posizione di ascolto associata all’impronta dell’edizione, fuori dal file firmato. Due persone possono fermarsi in punti diversi senza creare due edizioni.

## Leggere l’edizione

In un’edizione illustrata, chi crea assegna immagini a copertina, dorso, retro ed etichette dei lati. Ogni immagine ha una descrizione. Il grafico può riutilizzare un’immagine su due superfici e citare una sola volta chi l’ha illustrata.

Il libretto ordina le pagine indipendentemente dalla riproduzione. Una pagina di testi può rimandare al brano finale del lato A anche se la stessa registrazione compare altrove. Una pagina di ringraziamenti può riguardare l’intera edizione. Leggere le pagine non consuma il tempo disponibile sul lato.

Il progetto grafico accompagna ogni copia dell’edizione. Una dedica privata a una sola persona resta fuori dalla grafica condivisa.

## Seguire una revisione

Il curatore pubblica il mixtape e ne regala due copie ad amici. In seguito sostituisce il brano finale. La modifica crea una nuova edizione del mixtape. Le prime due copie continuano a riferirsi al finale originale. L’album della band resta invariato.

La **versione del formato** identifica le regole usate per descrivere una cassetta. L’**edizione** identifica il risultato creativo. Entrambi i finali potrebbero usare la stessa versione del formato.

## Chi l’ha creata, chi la possiede e chi può riprodurla?

Immagina due artisti che firmano la stessa edizione di *Harbour Lights*. Uno ha scritto la musica e l’altro le parole. L’editore emette un token non fungibile (NFT) per la copia 17. Un ascoltatore detiene quella copia. Il titolare dei diritti permette anche a un ospite di ascoltare l’album in streaming privato per un giorno.

| Domanda | Prove per la copia 17 | Effetto di un trasferimento |
| --- | --- | --- |
| Chi ha creato la musica? | Contributo verificato e firma sull’edizione di ogni autore | Crediti e firme restano con l’edizione |
| Chi detiene la copia certificata? | Titolare registrato dell’NFT associato e prova di controllo dell’account | Il titolare riconosciuto cambia alla conferma del trasferimento |
| Chi può riprodurla e come? | Un’autorizzazione valida per ascoltatore, materiale, modalità e condizioni | Ricontrolla l’autorizzazione. Un permesso legato al precedente titolare può cessare |

Due nodi di archiviazione possono fornire la stessa edizione senza diventarne autori né acquisire la copia 17. Copiare un file non crea un’altra copia certificata. Trasferire un token da solo non cancella i file locali del titolare precedente.

## Separare le informazioni personali

Un amico riceve una dedica privata. Una proposta prevede di associare il messaggio a quella copia escludendolo dall’edizione condivisa. La tutela della privacy è un obiettivo stabilito. Restano da decidere dove conservare il messaggio, come limitarne l’accesso e cosa fare quando una copia viene inoltrata.

Una copia può stabilire quale programma una persona abbia ricevuto. Il solo possesso non dice nulla sul permesso di distribuire le registrazioni, la grafica o il messaggio.
