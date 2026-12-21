# Gouvernance

## Orientations établies

DotTape est un projet indépendant ouvert à la relecture publique consacré au format portable `.tape`. Le comportement d’un lecteur en aval, un accord commercial ou le choix de l’hébergeur de la documentation ne déterminent pas la conformité d’une cassette.

La spécification Markdown versionnée fait foi. Le site en présente le contenu. Une version de travail peut évoluer et ne garantit aucune interopérabilité avec une version future. Un exemple illustre une interprétation et ne peut créer à lui seul une exigence.

## Responsabilité de la fédération

Le protocole doit permettre à des nœuds indépendants de coopérer. DotTape est responsable du registre commun de la fédération. L’opérateur d’un nœud exploite un service. Un artiste ou l’auteur d’une sélection crée une édition. Aucune de ces fonctions ne confère les autres.

Le registre assure la coordination. Une inscription ne vaut ni autorisation de distribuer un enregistrement ni certification de la provenance artistique d’une édition. Les décisions du projet sont consignées séparément. L’[essai du registre public](/rfc/0002/) couvre uniquement trois fichiers de démonstration.

## Qui décide et qui est rémunéré ?

Pour chaque édition, la personne qui publie choisit un seul nœud de vente et accepte une version précise de ses conditions. L’artiste fixe le prix de la musique. Le nœud de vente comptabilise une seule commission et en reverse les parts convenues aux répliques. L’acheteur choisit la source du téléchargement sans modifier la répartition. Consulter [l’exemple de vente](/rfc/0002/) et le [registre des décisions](/decisions/).

Le nœud de DotTape est gratuit. La gestion du registre ne donne aucun droit sur les ventes des autres nœuds. Unstream exploite un nœud de démonstration public en plus de son lecteur. Comme tout opérateur, il devra démontrer que l’accès fonctionne de façon autonome. Le déploiement seul ne suffit pas pour déclarer une édition fédérée.

## Contrôles proposés pour une édition

Avant de déclarer une édition fédérée, vérifier les droits pour chaque contenu et chaque hébergeur proposé. Pour un [envoi privé](/rfc/0003/), obtenir l’accord de l’expéditeur avant d’ajouter un opérateur. Garder les données personnelles hors de l’annuaire public.

```mermaid
%% Fig. 14 · Avant de déclarer une édition fédérée
%% Vérifier les autorisations. L’édition ne peut être fédérée que si chaque nœud fonctionne seul.
flowchart TD
  focus["Hébergeurs autorisés ?"] -->|Non| stop["Aucune réplication"]
  focus -->|Oui| test["Tester chaque nœud seul"]
  test --> check["Deux accès autonomes ?"]
  check -->|Non| pending["En attente"]
  check -->|Oui| ready["Fédérée"]
```

En cas de panne d’un nœud vérifié, signaler une disponibilité réduite et tester son remplaçant avant de rétablir le statut précédent. Une sauvegarde chez le même opérateur ne prouve pas l’indépendance.

En cas de contestation d’une commission, le nœud de vente devrait vérifier en privé la référence de la vente, les conditions acceptées, la répartition et les remboursements. Pour un [litige sur les droits](/rfc/0006/), suspendre les usages concernés durant l’examen des preuves. Motiver la décision, informer les parties et proposer un réexamen par une personne extérieure au litige. La procédure de recours et l’autorité finale restent à définir.

## Procédure d’examen proposée

Artistes, auteurs de sélections et auditeurs apportent des éléments différents. Un musicien peut expliquer pourquoi la dernière note doit rester en suspens. Une auditrice peut remarquer qu’un lecteur la coupe. Ces deux observations aident à comprendre ce que la règle doit préserver.

La procédure suivante est soumise à discussion. La nomination des responsables, les règles de vote, le règlement des litiges et le pouvoir de publier restent ouverts.

1. **Décrire le problème.** Pour une modification susceptible d’affecter les logiciels de lecture ou d’écriture ou le sens des cassettes existantes, rédiger une demande de commentaires (RFC). Inclure un exemple simple, les solutions possibles, les questions de compatibilité et les effets sur la confidentialité, l’accessibilité et les droits.
2. **Tester l’interprétation.** Inviter créateurs et développeurs à traiter l’exemple séparément. Consigner les divergences. Pour toute règle proposée, préciser les résultats attendus d’un cas conforme et d’un cas non conforme.
3. **Consigner la décision.** Une fiche de décision d’architecture (ADR) expose l’orientation retenue, les autres possibilités et les conséquences. Signaler clairement les propositions. Indiquer qui a approuvé la décision, quand et sur quelles preuves. Garder visibles les questions en suspens.
4. **Réviser la version de travail.** Modifier ensemble le texte de référence, les exemples et les cas de test. Conserver les décisions remplacées par de nouvelles. Une décision distincte de publication indique la version exacte que les lecteurs peuvent cibler.

Une correction orthographique peut passer directement en relecture éditoriale. Modifier le décompte d’une pause dans la capacité d’une face exige une proposition, même pour un seul mot.

## Licences à définir

Le code et le texte de la spécification exigent deux décisions distinctes. Apache-2.0 pour le code et CC BY 4.0 pour le texte sont de simples pistes. Cette page n’accorde aucune licence. Les conditions de contribution restent ouvertes.

Le code des [dépôts distincts de TapeKit et Account Kit](/listen/#tapekit) est disponible sous licence Apache-2.0. Cette licence s’applique uniquement à ces dépôts.

La musique, les illustrations, les interprétations et les notes de pochette ont leurs propres autorisations. Une licence du projet ne peut octroyer de droits sur les contenus de tiers. Employer des exemples fictifs sans données personnelles réelles pendant la rédaction.

## Examen de la v0.2

Chaque RFC a sa discussion publique sur [Openheard](https://community.dottape.dev/). Décrivez la modification souhaitée et la manière de la tester. Vous pouvez voter pour ou contre une proposition, modifier votre vote ou le retirer. Seule une décision documentée peut modifier la spécification.

Avant d’adopter une règle, consigner le cas, la recommandation, les objections et le résultat d’un test indépendant. Pour la [succession du registre](/rfc/0011/), désigner les dépositaires à l’avance et simuler une transmission contestée. Pour le [retrait privé](/rfc/0010/), signaler les répliques en attente sans publier les coordonnées des destinataires. Un commentaire ou un vote seul ne modifie pas une édition signée.

[Examen de la v0.2](/open-questions/). [Parcourir les discussions](https://community.dottape.dev/).

## DotTape Network

Le [réseau de pairs](/rfc/0013/) proposé permettrait de suspendre le partage ou de se retirer à tout moment. Les opérateurs resteraient responsables de la livraison autorisée. [Une personne indépendante](/rfc/0018/) examinerait les contestations de DotTracks. Ce recours ne peut modifier les droits des artistes, un contrat de vente ou la propriété d’une copie certifiée.
