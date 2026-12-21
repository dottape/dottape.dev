# Ascolta con Unstream

Unstream è la prima app ufficiale per ascoltare i file `.tape`. Nella cassetta *On the way home*, quattro note sul lato A trovano risposta sul lato B. Quando girare il nastro lo decidi tu.

[Apri Unstream](https://unstream.app/?tape=demo)

## Ascolta la risposta

La demo si apre in pausa. Premi **Riproduci**. Quando il contatore del lato A segna **00:20**, scegli **Gira il nastro**, poi premi di nuovo **Riproduci**. La testina resta ferma. Su questa C30 ti ritrovi a **14:40** sul lato B, appena in tempo per la risposta.

Durante l’ascolto, prova a mandare avanti o indietro il nastro. Sentirai la registrazione a 6×. Se parti dalla pausa, il nastro scorre in silenzio a 120×. Sono velocità scelte per la versione Blueprint di Unstream.

## Ascolta una tua cassetta

Scegli **Apri .tape** in Unstream oppure prova una [cassetta di esempio](/examples/). Il [Playground](/playground/) è lo strumento di riferimento di DotTape per verificare i file. La sua anteprima audio funziona anche senza Unstream.

Entrambi i lettori aprono i file v0.1 e le cassette sperimentali v0.2 `portable-alpha1`. Per la v0.2, ogni contributo deve consentire l’ascolto locale e il browser deve supportare il codec della cassetta (Opus o FLAC). Su queste cassette l’avanzamento rapido e il riavvolgimento sono silenziosi.

Apri i file illustrati v0.2 `portable-alpha2` nel [Playground](/playground/). Verifica il supporto negli altri lettori prima di condividerli.

Durante la verifica il file resta sul tuo dispositivo. Solo quando scegli di ascoltarlo con Unstream, il Playground passa al lettore incorporato una copia in memoria. Conferma nel lettore per consentire la verifica della cassetta, poi premi **Riproduci**. Nessun file viene caricato sul server. Se annulli, ritrovi file e risultati nel Playground. Per ascoltare in una scheda separata, seleziona di nuovo il file.

## TapeKit

[Unstream](https://unstream.app/) ha sviluppato queste librerie per DotTape e ne cura la manutenzione. Puoi creare il tuo lettore e ascoltare i file locali senza accedere a un account.

Per creare un lettore consulta le [guide ai kit](https://developers.dottape.dev/it/guides/). Se vuoi offrire l’accesso facoltativo con un account, segui la [guida alla registrazione dell’app](https://developers.dottape.dev/it/guides/register-an-app/) e prova il [playground API](https://developers.dottape.dev/it/playground/).

- [TapeKit Swift](https://github.com/dottape/tapekit-swift) — Leggi entrambi i lati ed estrai audio e grafica su iOS e macOS.
- [TapeKit Kotlin](https://github.com/dottape/tapekit-kotlin) — Accedi ai campioni PCM e alle immagini del libretto su Android per un sottoinsieme dei file v0.1.
- [TapeKit Qt](https://github.com/dottape/tapekit-qt) — Importa file locali su Windows e Linux con Qt 6.8, TapeKit JS e Node 24.
- [TapeKit JS](https://github.com/dottape/tapekit-js) — Verifica gli archivi e leggi audio codificato e immagini con TypeScript e Node 24.

Se vuoi offrire l’accesso facoltativo con un account .tape, usa [Account Kit](https://github.com/dottape/account-kit) con OAuth e PKCE. Ogni repository documenta le funzionalità supportate e adotta la licenza Apache-2.0.

## Integrare il lettore

La [specifica aperta](/spec/v0.2/) permette a chiunque di creare lettori, editor e strumenti di verifica compatibili. Il lettore ospitato da Unstream ha regole proprie. In produzione, solo `https://dottape.dev` e `https://unstream.app` possono incorporarlo o controllarlo.

Per il lettore compatto non serve JavaScript nella pagina che lo ospita. Riserva almeno 320 pixel di larghezza e lascia un collegamento diretto a disposizione di chi ha il riquadro bloccato.

```html
<iframe title="Unstream — On the way home"
  src="https://unstream.app/embed/v1/?tape=demo&amp;layout=compact&amp;skin=blueprint&amp;theme=auto&amp;lang=en"
  width="100%" height="360" loading="lazy"
  allow="fullscreen" referrerpolicy="no-referrer"></iframe>
```

Per i comandi facoltativi, a ogni caricamento del riquadro invia `hello` tramite `postMessage` all’origine esatta `https://unstream.app`. Attendi la risposta `ready` corrispondente. Controlla l’origine del mittente, la finestra `contentWindow` del riquadro, il namespace `unstream`, la versione numerica `1` e l’ID della richiesta. Con `setTheme` puoi passare da `auto` a `light` o `dark` senza ricaricare il lettore. Invia `loadFile` solo su richiesta esplicita di chi ascolta. Per avviare il primo ascolto occorre agire direttamente sul lettore.

[Consulta la guida a Unstream Embed v1](https://unstream.app/developers/embed/)
