# Registre des décisions

**15 décembre 2026.** La [v0.2](/spec/v0.2/) remplace la [v0.1](/spec/v0.1/) comme version de travail. Après l’approbation du socle pour les prototypes, [six propositions](/open-questions/) restent à examiner avec la communauté.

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
| Unstream | Ajouter un nœud facultatif de démonstration au lecteur existant | Les deux nœuds de démonstration dépendent de Cloudflare. Le format n’exige ni ce nœud ni ce lecteur |
| Tarifs des nœuds | La personne qui publie choisit un seul nœud de vente et un seul tarif par édition. DotTape est gratuit | Le nœud de vente rémunère les répliques sur sa commission selon les accords préalables. La source du téléchargement ne change jamais la répartition |
| Attribution | Accueillir les parutions originales et les sélections, conserver les crédits, distinguer éditions et copies et protéger les dédicaces privées | Après un transfert, la dédicace reste chez son destinataire initial. L’acheteur ne reçoit jamais l’historique d’écoute ni les autorisations du détenteur précédent |
| Copies privées | La copie reste sur l’appareil jusqu’à l’envoi explicite d’une invitation. Aucune inscription au catalogue public ni création automatique de NFT. La livraison fédérée exige deux nœuds indépendants et autorisés qui hébergent le contenu chiffré | Au lancement, le mode « DotTape seul » exige un consentement explicite après un avertissement sur la disponibilité et la conservation de l’original en local. Obtenir l’autorisation d’ajouter un second opérateur avant toute copie |
| Invitations personnelles | Un destinataire, un seul usage, sept jours. Écoute privée par défaut. Le téléchargement et tout nouveau partage exigent chacun une autorisation distincte | Récupération depuis un appareil autorisé ou à l’aide d’un code personnel de récupération. À défaut, l’expéditeur ne peut envoyer une nouvelle invitation que s’il dispose toujours des fichiers et des droits nécessaires |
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

- **ADR 0003, proposée** compare NEAR et Base pour la création initiale de jetons financée par le projet. Le prototype utilise Base Sepolia pour les exemples de certificats. DotTape a suspendu la connexion et l’association par portefeuille. Base Mainnet reste candidate. L’adoption en production, l’émission et le déploiement exigent des décisions distinctes.
- **RFC 0002, proposée** associe les identifiants d’édition à des répliques indépendantes autorisées et rend les fiches du registre consultables via plusieurs nœuds. Leur structure, la stratégie de réplication et les règles d’exploitation restent ouvertes. Le nœud de démonstration de DotTape utilise un stockage R2 privé derrière un Worker sur `tapes.dottape.dev`. Les autres nœuds choisissent leur domaine et leur stockage.
- **RFC 0003, proposée** sépare contributions signées, preuves de détention du NFT et autorisations de lecture. Les modes proposés, règles de transfert, délais d’expiration et mécanismes techniques restent à examiner. Aucune blockchain n’est retenue.
- **RFC 0004, proposée** complète le fichier local par des liens externes avec l’émetteur, des numéros de série et des métadonnées NFT. Le certificat d’exemple est simulé.
- **Questions ouvertes** concernant les technologies de schéma, fonctions obligatoires, garanties de compatibilité, confiance dans les clés, numéros de série, gouvernance et licences. Aucun langage de SDK ni registre d’extensions du format n’a été choisi.

## Lire les décisions

Une RFC sollicite un examen d’une modification précise. Une ADR consigne un choix, son statut et ses conséquences. Une décision approuvée sur l’outillage n’a aucune autorité sur le format. Seule la spécification versionnée définit les exigences provisoires. Si un exemple contredit une règle, signaler l’écart et examiner l’exemple avant de modifier la règle.

## Examen de la v0.2

**15 décembre 2026 · Approbation du responsable du projet pour les prototypes.** Retenir le [socle de portable-alpha1](/spec/v0.2/) avec le décompte exact des trames stéréo à 48 kHz, ZIP32 STORE et une correspondance par occurrence de piste en FLAC ou en Ogg Opus. Calculer des empreintes SHA-256 distinctes pour l’édition, la représentation et l’archive livrée. Conserver les signatures Ed25519 et la preuve de livraison séparée facultative. Deux encodages peuvent ainsi partager une édition et une archive endommagée échoue à la vérification. La lecture v0.1 reste inchangée.

**Audio illustré · prototype.** Conserver tout le graphisme v0.1 quel que soit le codec. Le [profil portable-alpha2](/spec/v0.2/) signe le même objet, y compris les textes du livret et les liens vers les pistes. Un profil distinct permet aux anciens lecteurs de le refuser explicitement. Les fichiers alpha1 conservent leurs rôles et empreintes d’origine. La compatibilité avec les lecteurs externes reste à vérifier.

[Studio](https://studio.dottape.dev/fr/) crée uniquement des cassettes v0.2 sur votre appareil. Le choix par défaut est Ogg Opus pour sa compacité lorsque le navigateur le permet, sinon FLAC sans perte. Vous pouvez aussi choisir directement FLAC. Le format WAV reste accepté en entrée. La création reste indépendante de la publication et des profils d’artistes.

**Essais et limites.** Un décodage local séparé avec FFmpeg a donné 45 minutes par face pour chaque encodage de *Tidal Hours*. Les tests rejettent un dépassement d’une trame, un changement d’ordre des pistes, une illustration modifiée et une signature invalide. Dans Chromium, Studio a exporté une C90 de 109 111 857 octets à partir de six originaux WAV canoniques, audio Ogg Opus et métadonnées compris. Les six empreintes correspondent et le décodage indépendant a réussi. Il reste à tester d’autres lecteurs. Le [retour de la communauté](/governance/) est consultatif. Il n’y a eu aucun vote de publication et aucun consensus externe n’est présumé.

La proposition distingue édition, encodage, ZIP et copie. Le temps suit les trames de la source. Une personne peut attester plusieurs rôles. Chaque usage exige ses autorisations. La limite expérimentale de 2 Gio, les rectifications et le quorum de reprise restent à débattre. Le Playground conserve la position dans le navigateur. En mode invité, il l’oublie au rechargement.

[Examen de la v0.2](/open-questions/). [Parcourir les discussions](https://community.dottape.dev/).

## DotTape Network

**15 décembre 2026 · Proposition.** Les RFC 0013–0018 décrivent un [essai volontaire sur ordinateur](/roadmap/). Il mesurerait la reprise avec trois emplacements par appareil. Une [simulation des DotTracks](/rfc/0015/) appliquerait un plafond quotidien par compte. Le transport, la durée de vérification, le seuil de rareté et les barèmes restent à définir. Aucun service pair à pair ni jeton n’a été activé.

## Essai du registre des opérateurs

**15 décembre 2026 · Essai public de démonstration.** [Le registre persistant](/rfc/0002/) couvre trois fichiers publics de démonstration v0.1 sur `tapes.dottape.dev` et `tapes.unstream.app`. Consultez `GET /api/registry/v1/catalog` sur `dottape.dev` pour connaître leur état actuel. Malgré leurs compartiments distincts, les deux nœuds dépendent de Cloudflare. L’opérateur prouve le contrôle de l’origine exacte. Le registre contrôle la disponibilité du nœud puis vérifie chaque archive. L’intégration du lecteur nécessite une autorisation distincte. Cet essai exclut les relais sur les appareils des utilisateurs. [Réseau](https://network.dottape.dev/fr/) indique le renouvellement automatique après une nouvelle vérification du domaine et des fichiers complets. Le [catalogue](https://registry.dottape.dev/fr/) présente les répliques autorisées. [Open Analytics Live](/open-analytics/) publie des totaux distincts et exacts dès le premier téléchargement complet et la première écoute avec consentement. Les copies locales doivent correspondre exactement à une archive publique autorisée après vérification sur l’appareil. Seuls les auteurs dont le profil public approuvé figure explicitement dans les crédits du titre reçoivent ces écoutes.

Les candidatures des opérateurs font l’objet d’un examen privé. L’inscription seule ne permet ni le référencement des éditions ni leur distribution.
