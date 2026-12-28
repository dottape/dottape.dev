# Feuille de route

Consultez la [feuille de route de DotTape](https://community.dottape.dev/roadmap?board=dottape) pour suivre les nouveautés, les essais en cours et les projets pour le format, Studio et Playground.

La [version de travail v0.2](/spec/v0.2/) est ouverte à [l’examen de la communauté](/open-questions/). Les étapes M0 à M2 retracent les premiers travaux sur les cassettes WAV de la v0.1 et le lecteur dans le navigateur. La diffusion publique et le déploiement exigent des décisions distinctes.

## Portail des développeurs · 21 décembre 2026

Sur le [portail des développeurs](https://developers.dottape.dev/fr/), les [guides des kits](https://developers.dottape.dev/fr/guides/) et le [bac à sable des API](https://developers.dottape.dev/fr/playground/) généré à partir d’OpenAPI sont accessibles sans connexion. Connectez-vous avec votre compte .tape pour [enregistrer une application](https://developers.dottape.dev/fr/apps/). L’environnement de test est immédiatement accessible à vous et aux personnes que vous ajoutez pour les essais. L’accès à la production nécessite une approbation manuelle.

**Données et autorisations** — Avant de donner votre accord, vous pouvez consulter la finalité du traitement et les destinataires des données. Vous pouvez partager uniquement un identifiant propre à l’application et à l’environnement, ajouter votre alias si l’application le demande ou refuser l’accès. Les autorisations sont en lecture seule. L’application ne peut ni modifier des données ni publier en votre nom. Vous pouvez révoquer l’accès à tout moment dans Applications connectées.

Suivez la [discussion sur le portail des développeurs](https://community.dottape.dev/p/61) en anglais ou consultez les [nouveautés de DotTape](/changelog/).

## Open Analytics · 20 décembre 2026

Avec votre accord, Studio signale les exportations réussies et Playground les résultats des vérifications. Vous pouvez consulter et effacer le [journal local des envois](/privacy/). Le principal indicateur d’écoute dans [Open Analytics](/open-analytics/) est le nombre de cassettes écoutées jusqu’au bout. Unstream Web regroupe les cassettes publiques et privées sans les identifier. Chaque face lisible doit se terminer naturellement après la lecture d’au moins 90 % de son contenu. L’envoi est facultatif et indépendant du format.

**Prochaines vérifications** — Vérifier que les premières estimations quotidiennes respectent le seuil de dix échantillons par groupe. Contrôler le décompte quotidien des membres fourni par Openheard et examiner les lacunes des mesures dans les navigateurs. Une partie de l’activité hors ligne peut rester invisible. Suivez les mises à jour dans le [journal de la communauté](https://community.dottape.dev/changelog).

## M0 · Fondations documentaires

Préparer une version de travail autonome v0.1, le manifeste, les principes de conception, la terminologie, le modèle de domaine et une proposition de gouvernance. Consigner les décisions et les questions ouvertes. Présenter le texte de référence et un exemple avec deux cas de durée sur un site documentaire statique.

**Critère de validation** — Une installation locale aux versions verrouillées permet de vérifier le texte et les cas de test, de construire le site et de suivre ses liens internes. Le résultat peut faire l’objet d’un examen distinct de l’hébergement. M0 n’autorise ni publication ni déploiement.

## M1 · Définir le fichier expérimental

La spécification v0.1 définit un profil `self-contained` et un profil expérimental `illustrated`. Les formats C30, C60 et C90 offrent respectivement 15, 30 et 45 minutes par face. Chaque face se vérifie séparément. Chaque piste et introduction parlée renvoie à un fichier WAV local. Un silence occupe du temps sans enregistrement. L’empreinte de l’édition couvre la séquence, les crédits, les règles et les engagements cryptographiques sur les ressources, graphisme compris le cas échéant.

**Critère de validation** — Analyser l’archive *Harbour Lights* selon les règles écrites. Reproduire son empreinte et les signatures des auteurs. Accepter une face remplie exactement et rejeter un dépassement d’une milliseconde même s’il reste de la place sur l’autre face.

## M2 · Examiner et valider un fichier

Le Playground ouvre l’exemple ou un fichier `.tape` local. Il vérifie l’archive, les durées, l’audio et les signatures éventuelles des auteurs. Le manifeste et les crédits sont consultables sans lancer la lecture. Un aperçu audio facultatif permet de tester l’ordre, les pauses volontaires et le changement de face. L’expérience d’écoute complète relève d’une application distincte.

**Critère de validation** — Mettre une C60 en pause à 10:00 sur A. La rouvrir au même point, passer à 20:00 sur B et revenir à 10:00 sur A. Tester séparément l’avance rapide, le retour rapide, la lecture à l’envers et un retournement automatique unique en fin de bande. Examiner une édition illustrée en pause. Vérifier les illustrations, les descriptions d’images, l’ordre des pages et les renvois aux pistes. Rejeter un fichier endommagé sans le lire. Rouvrir l’exemple d’origine. Aucun compte, envoi de fichier, registre ou blockchain n’est nécessaire.

## Examen proposé · Lecture multiplateforme

Les cibles obligatoires sont Android, les appareils Apple, les ordinateurs et un lecteur web en WebAssembly. La RFC 0005 propose des fichiers de test communs pour FLAC et Ogg Opus. Comparer les durées, le défilement rapide, la lecture à l’envers et l’intégrité entre décodeurs natifs et WebAssembly. Garder le développement des applications en aval.

**Critère de validation** — Consigner les résultats sur appareils et navigateurs pour les deux représentations, y compris les interruptions, les changements de face et les éditions longues. Vérifier que la consommation mémoire reste bornée avant d’augmenter la limite expérimentale des archives. Définir le lien de chaque encodage avec l’édition signée.

## Examen proposé · Lecteurs indépendants et services réseau

Inviter les artistes et les auteurs de sélections à comparer une séquence dans plusieurs lecteurs indépendants. Examiner l’accessibilité, la précision temporelle, l’export privé, les autres codecs et les médias référencés. Évaluer l’intérêt d’un schéma exploitable par machine.

Tester l’option [DotTape seul](/rfc/0002/) prévue au lancement pour les livraisons privées. Conserver l’original sur l’appareil, avertir du risque de panne et exiger un consentement explicite avant tout envoi. Obtenir un nouvel accord avant de copier les données chez un autre opérateur. Pour tester la fédération, déconnecter chaque nœud à tour de rôle, y compris un nœud de lecture du registre. Avec seulement l’identifiant de l’édition et une autorisation valide, vérifier que la découverte, l’accès aux clés et la récupération de l’édition complète restent possibles sans le nœud absent. Répéter le test après réparation. Les simulations locales ne prouvent pas la disponibilité en production.

Vérifier le [tarif du nœud](/glossary/#term-node-fee) lorsque deux nœuds signalent la même vente. Télécharger depuis une autre [réplique](/glossary/#term-replica) sans modifier la répartition convenue. Après un remboursement partiel, vérifier la seule différence au taux initial et conserver les justificatifs confidentiels en cas de litige.

Utiliser la [RFC 0003](/rfc/0003/) pour tester une édition à plusieurs auteurs, une autorisation d’invité et un transfert. Vérifier que la dédicace reste chez son destinataire initial et que l’acheteur ne reçoit ni l’historique d’écoute ni les anciennes autorisations. Refuser les preuves périmées et faire expirer les permis hors ligne liés au détenteur dans les 24 heures suivant leur délivrance, ou plus tôt si le droit sous-jacent prend fin.

Utiliser le paquet Harbour Lights de la [RFC 0004](/rfc/0004/) pour comparer les empreintes et signatures calculées indépendamment. Évaluer localement la double émission, la substitution de métadonnées et la panne réseau. Tout essai réseau au titre de l’[ADR 0003](/adr/0003/) exige une approbation distincte.

**Critère de validation** — Documenter les profils pris en charge, les comportements en cas d’échec et les tests indépendants qui les distinguent. Isoler les fonctionnalités expérimentales.

## DotTape Network · Essai proposé

Une personne peut contribuer à préserver une édition rare depuis son ordinateur. Aucune date de lancement n’est fixée. La lecture locale, le format du fichier et les obligations des [nœuds fédérés](/rfc/0002/) restent inchangés.

```mermaid
%% Fig. 20 · De l’essai sur ordinateur à l’examen public
%% Commencer par des fichiers publics sur ordinateur. Après vérification des livraisons, soumettre les essais mobiles et la simulation de points à un examen indépendant.
flowchart TD
  rights["Droits de partage"] --> focus["Essai sur ordinateur"]
  focus --> proof["Vérifier les livraisons"]
  proof --> mobile["Essais mobiles"]
  proof --> credits["Simulation DTK"]
  mobile --> review["Examen public"]
  credits --> review
```

| Étape | Résultats à présenter |
| --- | --- |
| 1 · Ordinateur | Sur Windows, macOS et Linux, proposer [trois places](/rfc/0014/) et commencer par des [fichiers publics autorisés](/rfc/0017/). Tester la pause, la fermeture, le retrait et le refus d’une quatrième archive. Comparer espace occupé et volume envoyé aux limites choisies. |
| 2 · Reprise | Déconnecter un [pair](/rfc/0013/) à mi-parcours. Récupérer seulement les blocs manquants, comparer l’empreinte finale et mesurer les octets fournis par le nœud. Répéter sans aucun pair. Refuser les blocs altérés et les [reçus](/rfc/0016/) déjà utilisés. |
| 3 · Appareils | Tester Android en charge sur Wi-Fi illimité, iOS en utilisation active et les navigateurs avec la page ouverte. Mesurer batterie et trafic. Suspendre chaque application et vérifier que le réseau peut perdre ce pair. Étudier les NAS ensuite. |
| 4 · Points | Simuler les [DotTracks](/rfc/0015/) sur plusieurs appareils. Comparer les cassettes rares et courantes, vérifier les doublons et publier des résultats agrégés dans [Open Finance](/open-finance/). Aucun solde utilisable. |

**Avant tout réseau d’essai public**, examiner les droits, la confidentialité, la prévention des abus, les coûts et le financement selon la [RFC 0018](/rfc/0018/). Publier les observations et les objections en suspens. Tester un jeton sur Base Sepolia exigerait une décision distincte. Un pair peut contribuer sans portefeuille.

## DotTape Studio · Créer un fichier .tape

Avec [Studio](https://studio.dottape.dev/fr/), vous pouvez composer un album ou une mixtape et exporter un fichier portable `.tape` v0.2 dans votre navigateur, sans compte.

**Projets privés · Projet pilote.** Avec un compte .tape facultatif, vous pouvez enregistrer des profils de créateur, reprendre un brouillon sur un autre appareil et confirmer le transfert des fichiers d’origine joints. Un assistant connecté via MCP doit obtenir une autorisation distincte pour lister les projets, en lire le contenu ou en créer de nouveaux. Il ne peut pas accéder aux originaux ni modifier les projets existants. Consultez la [politique de confidentialité](/privacy/). Connectez un assistant compatible à `https://api.dottape.dev/mcp`.

**DotTape Publishing · En attente de lancement.** La personne qui crée la cassette vérifiera les crédits et les autorisations, puis préparera les fichiers Opus et FLAC de la même édition. Le téléchargement et le streaming nécessitent des autorisations distinctes. Un responsable devra vérifier chaque fichier et son autorisation pour chaque nœud. Ni l’export ni l’accès de l’assistant ne publient la cassette.

1. **Composer les deux faces.** Choisir C30, C60 ou C90. Placer les enregistrements entiers, les introductions parlées et les pauses sur les deux faces. Afficher le temps restant sur chacune pour permettre de choisir le moment de retourner la cassette.
2. **Concevoir le graphisme.** Composer la couverture, le dos, le verso et les étiquettes des deux faces. Prévisualiser la jaquette dépliée et décrire chaque image.
3. **Éditer le livret.** Agencer les illustrations, notes de pochette, crédits et remerciements. Relier les paroles à leur piste. Vérifier les attributions et les autorisations de chaque contribution.
4. **Valider et exporter.** Signaler les ressources absentes, les dépassements de durée et les données privées avant l’enregistrement local du fichier `.tape`. Séparer de l’export la publication et la certification NFT.

**Critère de validation** — Un artiste exporte un album-concept et l’auteur d’une sélection exporte une mixtape. Un lecteur indépendant conserve les limites des faces, l’ordre, les pauses, les crédits et le graphisme éventuel sans accès à Studio. Un lecteur d’écran suit les pages du livret dans l’ordre.

## M3 · Envisager une version interopérable

Proposer une suite de conformité et procéder à des tests avec des outils indépendants. Examiner la politique de compatibilité, la gouvernance, les licences et l’autorité de publication. Utilisez les [lecteurs TapeKit](/listen/#tapekit) pour comparer le même fichier local sur plusieurs plateformes.

**Critère de validation** — Consigner une décision explicite de sortie avec preuves reproductibles, limites connues et politique de migration. La publication requiert une autorisation distincte.

## Examen de la v0.2

Comparer d’abord [preuves d’identité](/rfc/0007/) et [durées exactes](/rfc/0008/) sur deux lecteurs. Tester ensuite une C90 illustrée sur des appareils réels, une autorisation omise et une récupération privée avec un nœud hors ligne. Publier les résultats et les [limites de compatibilité](/rfc/0012/) avant de choisir un profil à diffuser.

[Examen de la v0.2](/open-questions/). [Parcourir les discussions](https://community.dottape.dev/).
