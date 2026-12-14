# Registre des décisions

État des étapes M1 et M2 au 14 décembre 2026. **Approuvé** signifie que le responsable du projet a choisi cette orientation. **Proposé** signifie qu’elle peut encore être remplacée lors de l’examen. **Ouvert** indique qu’aucun choix n’est fait. Une exigence provisoire peut exprimer un principe approuvé dont l’encodage reste ouvert.

## Orientations approuvées

| Domaine | Décision | Portée |
| --- | --- | --- |
| Ambition culturelle | Aider les artistes et les auteurs de sélections à choisir l’essentiel d’une histoire et donner au public le temps de décider ce qui mérite son attention | Deux faces limitées et une charnière favorisent une écoute réfléchie. Ni récit ni représentation visuelle de la cassette ne sont obligatoires |
| Création visuelle | Donner aux créateurs un espace pour concevoir la cassette et raconter une partie de l’histoire par des illustrations et un livret ordonné | Le graphisme suit l’édition. Les dédicaces privées restent séparées |
| Durée de la cassette | La personne qui crée l’édition choisit C30, C60 ou C90 et compose le passage entre les faces | Chaque face dure respectivement 15, 30 ou 45 minutes. Chaque morceau tient en entier sur une face. Le temps restant reste sur cette face |
| Position d’écoute | Reprendre à un point unique de la bande. Le retournement conserve la position physique | Seuls l’avance et le retour rapides permettent de se déplacer. La lecture à l’envers et le retournement automatique facultatif sont deux fonctions distinctes |
| Indépendance | Définir une cassette numérique portable avec deux faces de durée limitée et une séquence préservée | Aucun lecteur, fournisseur de compte, réseau de paiement ou registre particulier n’est nécessaire pour lire la séquence |
| Cibles de lecture | Prendre en charge Android, les appareils Apple, les ordinateurs et un lecteur web en WebAssembly | Une suite de conformité commune doit tester les mêmes cassettes sur toutes les plateformes. L’application reste en aval |
| Compression | Conserver ZIP STORE et étudier FLAC sans perte et Opus compact | La RFC 0005 propose les détails de l’encodage et de la vérification. La v0.1 expérimentale reste limitée à PCM WAV |
| Propriété certifiée | Utiliser un NFT pour établir la propriété d’un exemplaire certifié et y associer les preuves de création et les autorisations de lecture | Vérifier séparément qui a créé le contenu, qui détient la copie et qui peut la lire à quelles conditions |
| Fédération | Permettre des nœuds indépendants avec DotTape comme responsable du registre. La perte d’un nœud quelconque doit laisser accessible l’intégralité de l’édition publiée | DT-07 couvre la publication fédérée. Les cassettes autonomes peuvent toujours circuler directement |
| Attribution | Accueillir les parutions originales et les sélections, conserver les crédits, distinguer éditions et copies et protéger les dédicaces privées | Le stockage des données privées d’une copie reste ouvert |
| Publication | Donner aux révisions publiées une nouvelle identité d’édition | La syntaxe des identifiants et le critère de modification éditoriale restent ouverts |
| Documentation | Conserver la spécification versionnée en Markdown autonome et produire le site public à partir de cette source | L’ADR 0001 consigne l’outillage M0 et la cible d’hébergement statique |
| Périmètre | Définir le fichier expérimental v0.1 et réaliser un analyseur et un validateur dans le navigateur avec aperçu audio facultatif | Diffusion publique, déploiement et changements DNS exigent une autorisation distincte |

## Choix expérimentaux pour la v0.1

Le périmètre approuvé couvre une preuve de concept locale. Ces choix restent à examiner avant une version stable.

- **ADR 0002** retient une archive autonome ZIP32 STORE avec manifeste JSON et enregistrements PCM WAV. Les médias référencés restent une proposition.
- **Édition illustrée** ajoute un profil expérimental `illustrated` au profil `self-contained`. Une couverture et, en option, un dos, un verso, des étiquettes et un livret utilisent des images locales et du texte lisible. L’encodage précis reste expérimental.
- **Faces de la cassette**. Avec `design.faceTypes`, les artistes choisissent pour chaque face une illustration complète ou une étiquette supérieure. Les identifiants des images et la J-card conservent leurs rôles. Les anciens lecteurs qui rejettent les champs inconnus nécessitent une mise à jour pour ouvrir les éditions qui déclarent ces types.
- **Ouvertures pour les axes**. L’édition précise leurs coordonnées sur l’image originale de chaque face. Le lecteur peut ainsi préserver l’illustration imprimée et ne révéler le mécanisme qu’une fois la cassette insérée.
- **RFC 0001** décrit les limites en millisecondes entières, les arrondis et la position physique. Le Playground enregistre localement la progression par empreinte d’édition et effectue un seul retournement automatique par activation.
- **RFC 0004** fournit l’empreinte d’édition, les engagements SHA-256 sur les médias et les signatures Ed25519 facultatives. Le Playground peut vérifier les signatures avec les clés incluses. Il ne peut authentifier les personnes derrière les clés ni établir les droits d’écoute.

## Propositions et questions ouvertes

- **ADR 0003, proposée** compare NEAR et Base pour la création initiale de jetons financée par le projet. L’exemple Base Sepolia est illustratif. L’adoption en production, l’émission et le déploiement exigent des décisions distinctes.
- **RFC 0002, proposée** associe les identifiants d’édition à des répliques indépendantes autorisées et rend les fiches du registre consultables via plusieurs nœuds. Leur structure, la stratégie de réplication et les règles d’exploitation restent ouvertes.
- **RFC 0003, proposée** sépare contributions signées, preuves de détention du NFT et autorisations de lecture. Les modes proposés, règles de transfert, délais d’expiration et mécanismes techniques restent à examiner. Aucune blockchain n’est retenue.
- **RFC 0004, proposée** complète le fichier local par des liens externes avec l’émetteur, des numéros de série et des métadonnées NFT. Le certificat d’exemple est simulé.
- **Questions ouvertes** concernant les technologies de schéma, fonctions obligatoires, garanties de compatibilité, confiance dans les clés, numéros de série, gouvernance et licences. Aucun langage de SDK ni registre d’extensions du format n’a été choisi.

## Lire les décisions

Une RFC sollicite un examen d’une modification précise. Une ADR consigne un choix, son statut et ses conséquences. Une décision approuvée sur l’outillage n’a aucune autorité sur le format. Seule la spécification versionnée définit les exigences provisoires. Si un exemple contredit une règle, signaler l’écart et examiner l’exemple avant de modifier la règle.
