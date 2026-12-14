# Feuille de route

Les étapes M0 à M2 couvrent les travaux locaux approuvés. Le profil de fichier expérimental et le lecteur dans le navigateur fournissent un cas de test commun aux équipes indépendantes. Les étapes suivantes sont proposées. La diffusion publique et le déploiement exigent des décisions distinctes.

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

Examiner la RFC 0002 avec des opérateurs indépendants. Déconnecter chaque nœud à tour de rôle et démarrer un lecteur vierge muni seulement d’un identifiant d’édition et d’un accès valide. Vérifier la découverte, le manifeste complet et toutes les ressources requises. Inclure un nœud de lecture du registre dans l’exercice. Démontrer la réparation et refaire le test après un changement d’hébergeur. Le cas M0 simule cela localement. L’exploitation des services nécessite une décision distincte.

Examiner la RFC 0003 avec une édition cosignée, une copie certifiée et une autorisation d’invité. Comparer les décisions avant et après transfert, sur deux répliques et avec des preuves périmées. Arbitrer entre révocation immédiate et écoute hors ligne avant de promettre l’une ou l’autre.

Utiliser le paquet Harbour Lights de la RFC 0004 pour comparer les empreintes et signatures calculées indépendamment. Évaluer localement la double émission, la substitution de métadonnées et la panne réseau. Tout essai réseau au titre de l’ADR 0003 exige une approbation distincte.

**Critère de validation** — Documenter les profils pris en charge, les comportements en cas d’échec et les tests indépendants qui les distinguent. Isoler les fonctionnalités expérimentales.

## DotTape Studio · Créer un fichier .tape

Studio est une proposition d’outil de création destiné aux artistes indépendants et aux auteurs de sélections. L’objectif est de passer d’une première séquence à un album-concept ou une mixtape au format portable `.tape` sans éditer manuellement le manifeste.

Le prototype proposé reprend les choix de durée et de conditionnement des étapes M1 et M2.

1. **Composer les deux faces.** Choisir C30, C60 ou C90. Placer les enregistrements entiers, les introductions parlées et les pauses sur les deux faces. Afficher le temps restant sur chacune pour permettre de choisir le moment de retourner la cassette.
2. **Concevoir le graphisme.** Composer la couverture, le dos, le verso et les étiquettes des deux faces. Prévisualiser la jaquette dépliée et décrire chaque image.
3. **Éditer le livret.** Agencer les illustrations, notes de pochette, crédits et remerciements. Relier les paroles à leur piste. Vérifier les attributions et les autorisations de chaque contribution.
4. **Valider et exporter.** Signaler les ressources absentes, les dépassements de durée et les données privées avant l’enregistrement local du fichier `.tape`. Séparer de l’export la publication et la certification NFT.

**Critère de validation** — Un artiste exporte un album-concept et l’auteur d’une sélection exporte une mixtape. Un lecteur indépendant conserve les limites des faces, l’ordre, les pauses, les crédits et le graphisme éventuel sans accès à Studio. Un lecteur d’écran suit les pages du livret dans l’ordre.

## M3 · Envisager une version interopérable

Proposer une suite de conformité et procéder à des tests avec des outils indépendants. Examiner la politique de compatibilité, la gouvernance, les licences et l’autorité de publication. Des SDK et une interface en ligne de commande restent des moyens possibles de mettre la spécification à l’épreuve.

**Critère de validation** — Consigner une décision explicite de sortie avec preuves reproductibles, limites connues et politique de migration. La publication requiert une autorisation distincte.
