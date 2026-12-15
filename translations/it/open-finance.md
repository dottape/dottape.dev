# Open Finance · Costi e rendiconto

**DotTape propone di pagare le commissioni di mint delle prime 100.000 copie certificate delle cassette.** Con una commissione tra 0,001 € e 0,003 € per copia, la spesa prevista è di **100–300 €**. Artisti e ascoltatori pagherebbero 0 € per il mint sponsorizzato. Ogni artista resta libero di fissare il prezzo della propria musica.

**14 dicembre 2026 · Preventivo iniziale.** A quella data il limite di spesa proposto di 500 € era in attesa di approvazione. Le cifre sopra indicano la previsione. Il rendiconto qui sotto mostra le spese effettive.

**Le vendite sono separate dalle spese del progetto.** Il nodo DotTape è gratuito. Se chi pubblica sceglie un nodo di vendita a pagamento, [una sola commissione copre le quote concordate con le repliche](/rfc/0002/). Queste quote non incidono sul budget per il mint. Il rendiconto esclude le singole vendite, i nomi degli acquirenti e i pagamenti privati tra gestori.

## Copie sponsorizzate e commissioni pagate

<!-- finance-summary -->

Il rendiconto automatico indica fino a quale data i dati sono completi e quante copie sono state emesse rispetto all’obiettivo di 100.000. Le cifre restano indisponibili finché non viene configurata la relativa fonte. Il budget residuo compare solo dopo un’approvazione esplicita.

Su Base Mainnet il rendiconto conta ogni token ERC-721 sponsorizzato una sola volta, dopo la conferma definitiva. Per ogni transazione di mint riuscita e inviata direttamente dallo sponsor, conteggia una sola volta la commissione effettiva in ETH, anche se la transazione crea più copie. Il controvalore in euro è una stima basata sul prezzo di chiusura ETH/EUR di Coinbase Exchange nel minuto UTC in cui è avvenuto il mint.

Le spese Cloudflare pagate e attribuibili a DotTape sono riportate a parte nelle valute originali. I costi condivisi o non verificati restano in attesa di verifica. Pubblichiamo i dati aggregati e manteniamo riservati le fatture e gli indirizzi dei wallet.

## Registro storico delle spese · 14 dicembre 2026

<!-- expense-ledger -->

[Scarica il registro storico in CSV](https://dottape.dev/open-finance.csv)

Il registro compilato a mano distingue i pagamenti documentati dalle voci in attesa di verifica. Un trattino indica un dato mancante o non applicabile. Quando disponibili, riportiamo data di pagamento, categoria, importo in euro e riferimento al giustificativo. Le ricevute e i dati personali restano privati. Per evitare doppi conteggi, tieni separato il registro storico dai totali automatici.

## Come contiamo le cassette?

Una copia numerata di un’edizione conta una sola volta, quando qualcuno la richiede e la rete conferma il mint. Su una tiratura di 10.000 copie, se ne vengono richieste e coniate 350, il programma ne conta 350 e la spesa stimata è di 0,35–1,05 €. Le copie non richieste non generano commissioni di mint.

Una C30, una C60 e una C90 richiedono ciascuna un solo certificato. L’audio e il libretto restano fuori dalla blockchain. Se una copia include sia [FLAC sia Opus](/rfc/0005/), scaricare entrambi i formati conta sempre come una sola copia. L’ascolto e l’accesso con wallet non richiedono il mint.

## Stima delle commissioni di rete

Moltiplichiamo il numero di copie confermate per la commissione unitaria. I tre scenari ipotizzano una transazione per copia su Base Mainnet.

| Copie | 0,001 € a copia | 0,002 € a copia | 0,003 € a copia |
| ---: | ---: | ---: | ---: |
| 1.000 | 1 € | 2 € | 3 € |
| 10.000 | 10 € | 20 € | 30 € |
| 50.000 | 50 € | 100 € | 150 € |
| 100.000 | 100 € | 200 € | 300 € |

A 0,005 € per copia, le prime 100.000 copie esaurirebbero i 500 €. A 0,006 € servirebbero 600 €. Proponiamo di sospendere le emissioni sponsorizzate prima che il mint successivo superi il limite e di pubblicare una nuova stima. Il numero di copie finanziabili dipende da questo tetto.

## Come abbiamo stimato il costo

Il 14 dicembre 2026 un [mint ERC-721 di terzi su Base](https://basescan.org/tx/0x8d14c2095aa7dc10a60b3a314fe2b71b474f69d52ce993adbe84c6856855eebb) ha consumato 157.698 unità di gas a 0,006 gwei, più 4.008.244.855 wei per i dati su Ethereum. Il totale è stato di 0,000000950196244855 ETH. Al [cambio ETH/EUR di Coinbase](https://api.exchange.coinbase.com/products/ETH-EUR/ticker) rilevato alle 22:00 UTC, pari a 1.325,08 € per ETH, equivaleva a circa 0,00126 €. Il link mostra la quotazione più recente.

Una singola transazione dà un ordine di grandezza. L’intervallo indicato è un’ipotesi di pianificazione. Il 14 dicembre 2026 DotTape non aveva ancora pubblicato un contratto di mint. Prima di impegnare fondi occorre misurare i consumi del contratto, le [commissioni di rete](https://docs.base.org/specifications/transactions/network-fees) e il cambio. [Base Sepolia è la rete di prova](/adr/0003/). Al momento della stima la scelta della rete di produzione era ancora aperta.

## Costi esclusi dalla stima

La pubblicazione del contratto, la registrazione delle edizioni, le transazioni fallite, le commissioni del servizio di sponsorizzazione, i trasferimenti successivi, l’archiviazione, la distribuzione dei file e le royalty sono voci separate. La sponsorizzazione non attribuisce a DotTape diritti sulle registrazioni. Il [certificato](/rfc/0004/) identifica una copia. Le [autorizzazioni](/rfc/0006/) ne regolano l’uso.

## DotTape Network

La [prova dei DotTracks](/rfc/0015/) prevede un rendiconto aggregato delle ore di custodia verificate, dei byte utili consegnati, dei punti maturati, delle sospensioni e degli storni. Le [regole di riesame](/rfc/0018/) tutelano i dati individuali. I DTK non hanno valore monetario. La simulazione lascia invariati il numero di copie sponsorizzate e il budget di minting. Eventuali spese operative documentate vanno registrate separatamente nella valuta originale.
