# Questions ouvertes

Chaque question indique quels éléments pourraient faire évoluer la version de travail. L’ordre reflète les dépendances entre décisions.

## Que reste-t-il quand on change de lecteur ?

Demander à un artiste de repérer un thème qui revient sur les deux faces d’un album-concept. Demander à l’auteur d’une mixtape de désigner l’instant où l’on devrait reconnaître une voix déjà entendue. Écouter les deux cassettes avec deux interfaces différentes, dont une sans illustrations. Le public perçoit-il le lien ? Quels indices proviennent de l’ordre, des crédits, d’une introduction parlée ou de la pause entre les faces ?

## Qu’est-ce qui détermine l’identité d’une édition ?

Corriger un crédit crée-t-il une révision ? Un autre encodage du même enregistrement peut-il préserver cette identité ? Comparer une jaquette corrigée, une remastérisation et une copie reconditionnée. Noter les identifiants et liens de provenance qu’un lecteur doit garder. Distinguer l’identité de l’œuvre de celle d’un enregistrement.

## Comment traiter la durée et la compatibilité ?

Comment une personne à mobilité réduite peut-elle faire défiler la bande avec précision sans accès direct à un instant donné ? Comparer les commandes à maintenir enfoncées et celles à bascule avec des personnes utilisant le clavier ou des technologies d’assistance. Vérifier si elles peuvent s’arrêter au même point après un retournement, même sur la bande vierge.

Le lecteur expérimental rejette les champs inconnus et versions non prises en charge. Un futur profil doit-il permettre d’ignorer une annotation inconnue ? Comment la distinguer d’une extension obligatoire ? Tester un ancien lecteur avec un nouveau crédit facultatif et une nouvelle transition qui change la durée. Évaluer l’apport de JSON Schema 2020-12 pour la structure et les contraintes exigeant des vérifications séparées.

## Comment préserver les éditions fédérées après la perte d’un nœud ?

DT-07 fixe le résultat attendu. La RFC 0002 propose une solution. Quelles fiches d’édition et de nœud DotTape doit-il conserver ? Qui vérifie l’indépendance des voies de stockage, de découverte et d’accès de deux répliques ? Combien de temps peut-on utiliser une fiche en cache ? Sous quel délai remplacer une réplique défaillante ? Fixer des limites aux nouvelles tentatives et aux interruptions de lecture. Déterminer comment respecter un retrait pendant une partition réseau sans dépendre d’un service d’autorisations unique.

## Quels octets peuvent circuler ?

Comparer l’archive expérimentale ZIP32 STORE aux formats de listes de lecture et aux paquets de publication existants avant une version stable. Vérifier les conflits d’extensions et le registre des types de médias de l’IANA avant de proposer un nom. Tester les garanties hors ligne, les types de médias acceptés, le remplacement de ressources et l’accessibilité des images, textes et paroles enregistrées. L’ADR 0002 expose les profils possibles.

## Que peut ouvrir un lecteur en toute sécurité ?

Définir un modèle de menace pour une cassette d’origine inconnue. Tester les limites d’archive et les règles de chemins de la spécification avec des fichiers malveillants. Avant d’ajouter des médias enrichis ou des références, examiner les contenus actifs dans les notes, les redirections distantes et le consentement aux échanges réseau. Exiger un examen des données locales pouvant quitter l’appareil. Esquisser un export supprimant le nom du destinataire, les textes privés et toute image ou métadonnée identifiante.

## Que peut faire un auditeur ?

Distinguer aperçu, streaming, téléchargement, utilisation dans une sélection, redistribution, transfert et création dérivée. Tester une piste dont le rythme, l’échantillon et l’interprétation ont des titulaires de droits différents. Comment présenter des preuves absentes ou des conditions contradictoires ? Préserver les attributions et les informations sur les droits collectifs sans présumer d’une autorisation automatique.

## Que prouverait la vérification ?

La RFC 0003 a besoin d’un modèle de confiance pour les auteurs, les émetteurs et les autorités délivrant des permissions. Qui valide l’identité d’un contributeur et son habilitation pour un enregistrement précis ? Comment traiter les omissions de contributeurs, attestations contradictoires, jetons en double, délégations de garde, clés perdues et transferts contestés ? Comment relier l’empreinte expérimentale d’une édition à un état fiable du registre, à la finalité et à la révocation dans une copie certifiée ?

Déterminer combien de temps une preuve hors ligne reste utilisable après transfert. Une autorisation déléguée peut-elle y survivre ? Comment plusieurs nœuds appliqueraient-ils une limite commune de lecture pendant une partition ? Déterminer quels modes proposer sans risque et sans dépendre d’un seul service. Garder hors des registres publics les messages privés, identités des destinataires et historiques d’écoute.

## Qui peut stabiliser le texte ?

Définir les conditions de contribution, les licences distinctes du code et du texte, l’autorité décisionnelle, les recours et la procédure de publication. Préciser les preuves attendues d’implémentations indépendantes pour une version stable.
