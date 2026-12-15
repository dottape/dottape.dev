# Questions ouvertes

Chaque question indique quels éléments pourraient faire évoluer la version de travail. L’ordre reflète les dépendances entre décisions.

## Examen de la v0.2

[Lire la version de travail actuelle, la v0.2](/spec/v0.2/).

Le [socle approuvé pour les prototypes](/decisions/) permet à la communauté de mettre ces six propositions à l’épreuve. [Parcourir les discussions](https://community.dottape.dev/).

- [RFC 0007 · Identité de l’édition](/rfc/0007/)
- [RFC 0008 · Durée exacte](/rfc/0008/)
- [RFC 0009 · Attribution des œuvres](/rfc/0009/)
- [RFC 0010 · Livraison privée](/rfc/0010/)
- [RFC 0011 · Continuité](/rfc/0011/)
- [RFC 0012 · Compatibilité](/rfc/0012/)

## DotTape Network

Faut-il toujours réserver la troisième place à une cassette rare ? Commençons par une suggestion facultative. Comparons le taux d’acceptation, le nombre d’éditions qui gagnent une deuxième source et les téléchargements qui nécessitent encore un nœud. Consultez le [plan d’essai](/roadmap/) et discutez de chaque proposition sur sa page.

- [RFC 0013 · Diffusion entre pairs](/rfc/0013/)
- [RFC 0014 · Trois emplacements](/rfc/0014/)
- [RFC 0015 · DotTracks](/rfc/0015/)
- [RFC 0016 · Vérification du service](/rfc/0016/)
- [RFC 0017 · Vie privée des pairs](/rfc/0017/)
- [RFC 0018 · Gouvernance du réseau](/rfc/0018/)

## Que reste-t-il quand on change de lecteur ?

Demander à un artiste de repérer un thème qui revient sur les deux faces d’un album-concept. Demander à l’auteur d’une mixtape de désigner l’instant où l’on devrait reconnaître une voix déjà entendue. Écouter les deux cassettes avec deux interfaces différentes, dont une sans illustrations. Le public perçoit-il le lien ? Quels indices proviennent de l’ordre, des crédits, d’une introduction parlée ou de la pause entre les faces ?

## Qu’est-ce qui détermine l’identité d’une édition ?

La [RFC 0006](/rfc/0006/) propose une édition commune aux versions signées FLAC et Opus d’un même enregistrement et une nouvelle édition pour une remastérisation. Quelles preuves doivent relier chaque encodage à l’enregistrement ? Un rectificatif signé des crédits pourrait-il préserver l’édition ? Comparer une J-card corrigée et une copie reconditionnée.

## Comment traiter la durée et la compatibilité ?

Comment une personne à mobilité réduite peut-elle faire défiler la bande avec précision sans accès direct à un instant donné ? Comparer les commandes à maintenir enfoncées et celles à bascule avec des personnes utilisant le clavier ou des technologies d’assistance. Vérifier si elles peuvent s’arrêter au même point après un retournement, même sur la bande vierge.

Le lecteur expérimental rejette les champs inconnus et versions non prises en charge. Un futur profil doit-il permettre d’ignorer une annotation inconnue ? Comment la distinguer d’une extension obligatoire ? Tester un ancien lecteur avec un nouveau crédit facultatif et une nouvelle transition qui change la durée. Évaluer l’apport de JSON Schema 2020-12 pour la structure et les contraintes exigeant des vérifications séparées.

## Comment préserver les éditions fédérées après la perte d’un nœud ?

DT-07 exige un accès indépendant en cas de panne d’un nœud. L’option [DotTape seul](/rfc/0002/) prévue au lancement pour les livraisons privées ne le garantit pas. Qui vérifie l’indépendance du stockage, de la découverte, des autorisations et de l’accès aux clés avant de qualifier une livraison de fédérée ? Quelles données DotTape devrait-il conserver ? Combien de temps un lecteur peut-il se fier aux preuves en cache pendant une panne et comment doit-il gérer les retraits et les réparations ?

## Comment régler un litige sur les frais ?

Le [responsable de publication](/glossary/#term-publisher) accepte un tarif unique pour le [nœud de vente](/glossary/#term-sales-node) choisi. Quels justificatifs confidentiels chaque opérateur devrait-il conserver pour établir la version et la répartition convenues, repérer les ventes comptées deux fois et vérifier un remboursement partiel ? Qui tranche en cas de divergence et combien de temps faut-il conserver les preuves ?

## Quels octets peuvent circuler ?

Comparer l’archive expérimentale ZIP32 STORE aux formats de listes de lecture et aux paquets de publication existants avant une version stable. Vérifier les conflits d’extensions et le registre des types de médias de l’IANA avant de proposer un nom. Tester les garanties hors ligne, les types de médias acceptés, le remplacement de ressources et l’accessibilité des images, textes et paroles enregistrées. L’ADR 0002 expose les profils possibles.

## Que peut ouvrir un lecteur en toute sécurité ?

Définir un modèle de menace pour une cassette d’origine inconnue. Tester les limites d’archive et les règles de chemins de la spécification avec des fichiers malveillants. Avant d’ajouter des médias enrichis ou des références, examiner les contenus actifs dans les notes, les redirections distantes et le consentement aux échanges réseau. Exiger un examen des données locales pouvant quitter l’appareil. Esquisser un export supprimant le nom du destinataire, les textes privés et toute image ou métadonnée identifiante.

## Que peut faire un auditeur ?

Distinguer aperçu, streaming, téléchargement, utilisation dans une sélection, redistribution, transfert et création dérivée. Tester une piste dont le rythme, l’échantillon et l’interprétation ont des titulaires de droits différents. Comment présenter des preuves absentes ou des conditions contradictoires ? Préserver les attributions et les informations sur les droits collectifs sans présumer d’une autorisation automatique.

## Que prouverait la vérification ?

La RFC 0003 a besoin d’un modèle de confiance pour les auteurs, les émetteurs et les autorités délivrant des permissions. Qui valide l’identité d’un contributeur et son habilitation pour un enregistrement précis ? Comment traiter les omissions de contributeurs, attestations contradictoires, jetons en double, délégations de garde, clés perdues et transferts contestés ? Comment relier l’empreinte expérimentale d’une édition à un état fiable du registre, à la finalité et à la révocation dans une copie certifiée ?

Selon la [RFC 0003](/rfc/0003/), les permis hors ligne liés au détenteur expirent au plus tard 24 heures après leur délivrance, ou plus tôt si le droit sous-jacent expire. La révocation immédiate exige des contrôles en ligne. Comment des nœuds déconnectés peuvent-ils faire respecter une limite d’écoute commune ? Comment prouver qu’une invitation privée n’a servi qu’une fois et que la suppression a été appliquée à chaque sauvegarde sans révéler le destinataire ni son historique d’écoute ?

## Qui peut stabiliser le texte ?

Définir les conditions de contribution, les licences distinctes du code et du texte, l’autorité décisionnelle, les recours et la procédure de publication. Préciser les preuves attendues d’implémentations indépendantes pour une version stable.
