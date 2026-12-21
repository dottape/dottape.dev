# Nouveautés de DotTape

Consultez le [journal de la communauté](https://community.dottape.dev/changelog) en anglais pour les autres nouveautés et la [feuille de route](/roadmap/) pour les prochaines étapes.

## Portail des développeurs · 21 décembre 2026

Sur le [portail des développeurs](https://developers.dottape.dev/fr/), les [guides des kits](https://developers.dottape.dev/fr/guides/) et le [bac à sable des API](https://developers.dottape.dev/fr/playground/) généré à partir d’OpenAPI sont accessibles sans connexion. [Enregistrez une application](https://developers.dottape.dev/fr/apps/) avec votre compte .tape pour commencer les essais immédiatement. Seuls vous et les testeurs que vous ajoutez avez accès à son environnement de test. Le passage en production nécessite une approbation manuelle.

Lorsqu’une application demande un accès en lecture seule, vous pouvez partager uniquement un identifiant propre à cette application et à cet environnement, ajouter votre alias si l’application le demande ou refuser l’accès. Vous pouvez révoquer cet accès à tout moment dans Applications connectées.

Les deux environnements utilisent `https://auth.dottape.dev/oauth/authorize` pour l’autorisation et `https://api.dottape.dev/v1/me` pour lire le profil. L’identifiant du client détermine l’environnement à la connexion. L’API vérifie le jeton à chaque demande de lecture du profil.

## Open Analytics · 20 décembre 2026

Avec votre accord, Studio signale les exportations réussies et Playground les résultats des vérifications. Vous pouvez consulter et effacer le [journal local des envois](/privacy/).

[Open Analytics](/open-analytics/) considère qu’une cassette a été écoutée jusqu’au bout lorsque chaque face lisible se termine naturellement après la lecture d’au moins 90 % de son contenu. Unstream Web regroupe les cassettes publiques et privées sans les identifier.
