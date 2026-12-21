# Écouter avec Unstream

Unstream est la première application officielle pour écouter les fichiers `.tape`. Sur la cassette *On the way home*, quatre notes de la face A trouvent un écho sur la face B. À vous de choisir quand retourner la cassette.

[Ouvrir Unstream](https://unstream.app/?tape=demo)

## Écouter la réponse

La démo s’ouvre en pause. Appuyez sur **Lecture**. Quand le compteur de la face A affiche **00:20**, choisissez **Retourner**, puis appuyez de nouveau sur **Lecture**. La tête de lecture reste en place. Sur cette C30, vous voilà à **14:40** sur la face B, juste à temps pour entendre la réponse.

Pendant l’écoute, essayez l’avance rapide ou le rembobinage. Vous entendrez l’enregistrement à 6×. Si vous partez de la pause, la bande défile en silence à 120×. Ces vitesses sont propres à la version Blueprint d’Unstream.

## Écouter votre cassette

Choisissez **Ouvrir .tape** dans Unstream ou essayez une [cassette d’exemple](/examples/). Le [Playground](/playground/) est l’outil de référence de DotTape pour vérifier les fichiers. Son aperçu audio fonctionne indépendamment d’Unstream.

Les deux lecteurs ouvrent les fichiers v0.1 et les cassettes expérimentales v0.2 `portable-alpha1`. Pour la v0.2, chaque contribution doit autoriser l’écoute locale et votre navigateur doit prendre en charge le codec de la cassette (Opus ou FLAC). Sur ces cassettes, l’avance rapide et le rembobinage sont silencieux.

Ouvrez les fichiers illustrés v0.2 `portable-alpha2` dans le [Playground](/playground/). Vérifiez la compatibilité des autres lecteurs avant de les partager.

La vérification s’effectue sur votre appareil. Le Playground ne transmet une copie en mémoire au lecteur intégré que si vous choisissez d’écouter la cassette avec Unstream. Confirmez dans le lecteur pour l’autoriser à vérifier la cassette, puis appuyez sur **Lecture**. Aucun fichier n’est envoyé au serveur. Si vous refusez, le Playground conserve votre fichier et les résultats. Pour écouter dans un autre onglet, sélectionnez de nouveau le fichier.

## TapeKit

[Unstream](https://unstream.app/) a développé ces bibliothèques pour DotTape et en assure la maintenance. Vous pouvez créer votre propre lecteur et écouter vos fichiers locaux sans vous connecter.

Pour créer un lecteur, consultez les [guides des kits](https://developers.dottape.dev/fr/guides/). Pour proposer la connexion facultative avec un compte, suivez le [guide d’enregistrement des applications](https://developers.dottape.dev/fr/guides/register-an-app/) et essayez la [console API](https://developers.dottape.dev/fr/playground/).

- [TapeKit Swift](https://github.com/dottape/tapekit-swift) — Lisez les deux faces et extrayez les fichiers audio et les illustrations sur iOS et macOS.
- [TapeKit Kotlin](https://github.com/dottape/tapekit-kotlin) — Accédez aux échantillons PCM et aux illustrations du livret sur Android pour un sous-ensemble des fichiers v0.1.
- [TapeKit Qt](https://github.com/dottape/tapekit-qt) — Importez des fichiers locaux sous Windows et Linux avec Qt 6.8, TapeKit JS et Node 24.
- [TapeKit JS](https://github.com/dottape/tapekit-js) — Validez les archives et lisez les données audio encodées et les images avec TypeScript et Node 24.

Pour proposer une connexion facultative avec un compte .tape, utilisez [Account Kit](https://github.com/dottape/account-kit) avec OAuth et PKCE. Chaque dépôt précise les fonctionnalités prises en charge et utilise la licence Apache-2.0.

## Intégrer le lecteur

La [spécification ouverte](/spec/v0.2/) permet à chacun de créer un lecteur, un éditeur ou un validateur compatible. Le lecteur hébergé par Unstream a ses propres règles. En production, seuls `https://dottape.dev` et `https://unstream.app` peuvent l’intégrer ou le piloter.

Le lecteur compact se passe de JavaScript sur la page qui l’héberge. Prévoyez au moins 320 pixels de largeur et proposez un lien direct au cas où le cadre serait bloqué.

```html
<iframe title="Unstream — On the way home"
  src="https://unstream.app/embed/v1/?tape=demo&amp;layout=compact&amp;skin=blueprint&amp;theme=auto&amp;lang=en"
  width="100%" height="360" loading="lazy"
  allow="fullscreen" referrerpolicy="no-referrer"></iframe>
```

Pour les commandes facultatives, à chaque chargement du cadre, envoyez `hello` via `postMessage` à l’origine exacte `https://unstream.app`. Attendez la réponse `ready` correspondante. Vérifiez l’origine de l’expéditeur, la fenêtre `contentWindow` du cadre, l’espace de noms `unstream`, la version numérique `1` et l’identifiant de la requête. Utilisez `setTheme` pour passer de `auto` à `light` ou `dark` sans recharger le lecteur. N’envoyez `loadFile` qu’à la demande expresse de la personne qui écoute. La première lecture doit être lancée dans le lecteur lui-même.

[Consulter le guide Unstream Embed v1](https://unstream.app/developers/embed/)
