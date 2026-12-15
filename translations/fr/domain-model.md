# Modèle de domaine

Ce modèle conceptuel explique quelles entités ont une identité propre. Il laisse ouverts les choix des identifiants, de la sérialisation et du conditionnement.

## Suivre un enregistrement

Prenons une chanson intitulée *Low Water*. Son auteur a créé une **œuvre**. La prise du groupe en studio et le concert capté sur la jetée constituent deux **enregistrements**. Le groupe inclut la prise studio dans une **parution** intitulée *Harbour Lights*.

## Deux façons de créer une cassette

**L’album de l’artiste.** Le groupe écrit *Harbour Lights* comme un album-concept. Dans son **édition sur cassette**, *Low Water* clôt la face A du point de vue d’un passager qui quitte la ville. La face B s’ouvre sur la jetée avec la personne restée à terre. Le changement de face fait partie de la composition.

**La mixtape d’une passionnée.** Avec les autorisations nécessaires, elle ouvre la face B d’une autre cassette avec la version de *Low Water* en concert et la termine par la version studio. On entend alors comment la chanson est passée de la scène à l’arrangement en studio. L’enregistrement studio prend un autre rôle dans une nouvelle édition. Ses crédits d’origine et son historique de publication comptent toujours.

```mermaid
%% Fig. 04 · Low Water · Une œuvre, deux enregistrements
%% La prise studio clôt la face A de l’album et la face B de la mixtape. La prise en concert ouvre la face B de la mixtape.
flowchart TD
  focus["Low Water · œuvre"] --> studio["Prise en studio"]
  focus --> live["Prise en concert"]
  studio --> album["Album · fin A"]
  studio --> outro["Mixtape · fin B"]
  live --> intro["Mixtape · début B"]
```

| Relation | Ce qu’elle préserve |
| --- | --- |
| Une parution présente des enregistrements | Le contexte de publication d’origine d’une sélection |
| Une édition organise les faces A et B | La coupure voulue et la limite propre à chaque face |
| Une face ordonne des éléments | Chaque occurrence, y compris une piste répétée ou une pause volontaire |
| Un élément peut utiliser un enregistrement | La distinction entre un son et sa place dans une séquence |
| Une ressource peut représenter un enregistrement | La distinction entre une interprétation et un fichier précis |
| Une édition peut inclure un graphisme | Les illustrations choisies pour chaque surface et l’ordre de lecture du livret |
| Une copie appartient à une édition | La séquence commune aux différents exemplaires |

Une piste peut apparaître deux fois sans créer de nouvel enregistrement. Un silence voulu peut avoir une durée sans désigner d’enregistrement. L’absence de données audio est un cas distinct.

L’édition fixe la durée de la cassette et l’ordre des morceaux sur chaque face. L’appareil conserve la position d’écoute associée à l’empreinte de l’édition, hors du fichier signé. Deux personnes peuvent s’arrêter à des endroits différents sans créer deux éditions.

## Lire l’édition

Dans une édition illustrée, le créateur affecte des images à la couverture, au dos, au verso et aux étiquettes. Chacune a une description. La personne chargée du graphisme peut réutiliser une image sur deux surfaces et créditer une seule fois son illustrateur.

L’ordre du livret est indépendant de la lecture audio. Une page de paroles peut désigner la dernière piste de la face A, même si le même enregistrement figure ailleurs. Une page de remerciements peut concerner toute l’édition. La consultation de ces pages ne consomme aucune durée sur la face.

Le graphisme accompagne chaque copie de l’édition. Une dédicace privée destinée à une personne reste en dehors de ce graphisme commun.

## Suivre une révision

L’autrice de la mixtape la publie et en donne des copies à deux amis. Plus tard, elle remplace la dernière piste. Cette modification crée une nouvelle édition de la mixtape. Les deux premières copies renvoient toujours à la fin d’origine. L’album du groupe reste inchangé.

La **version du format** identifie les règles utilisées pour décrire une cassette. L’**édition** identifie le résultat du travail de création. Les deux fins peuvent utiliser la même version du format.

## Qui crée, détient et écoute ?

Imaginons deux artistes qui signent la même édition de *Harbour Lights*. L’un a écrit la musique, l’autre les paroles. L’éditeur émet un jeton non fongible (NFT) pour la copie 17. Un auditeur la détient. Le titulaire des droits autorise également un invité à écouter l’album en streaming privé pendant une journée.

| Question | Preuve pour la copie 17 | Effet d’un transfert |
| --- | --- | --- |
| Qui a créé la musique ? | Contribution vérifiée et signature de chaque auteur sur l’édition | Les crédits et signatures restent liés à l’édition |
| Qui détient la copie certifiée ? | Détenteur inscrit du NFT associé et preuve du contrôle du compte | Le détenteur reconnu change à la confirmation du transfert |
| Qui peut écouter et comment ? | Autorisation valide correspondant à la personne, au contenu, au mode et aux conditions | Revérifier l’autorisation. Une permission liée à l’ancien détenteur peut prendre fin |

Deux nœuds de stockage peuvent servir la même édition sans en devenir auteurs ni acquérir la copie 17. Dupliquer un fichier ne crée aucune copie certifiée supplémentaire. Un transfert de jeton n’efface pas à lui seul les fichiers locaux de l’ancien détenteur.

## Séparer les informations personnelles

Si la personne qui détient la copie 17 la vend, la [dédicace privée](/rfc/0003/) reste à son destinataire initial. L’acheteur reçoit l’édition sans le message, l’historique d’écoute, les clés ni les autorisations antérieures. Conserver le message ne donne aucun droit de continuer à écouter la musique.

Une copie peut établir quel programme une personne a reçu. Sa seule possession ne dit rien du droit de distribuer les enregistrements, le graphisme ou le message.
