# Open Analytics · Écoutes hebdomadaires

[Voir les graphiques hebdomadaires](https://stats.dottape.dev/fr/)

**Le comptage des écoutes est désactivé par défaut.** Vous pouvez l’activer dans les réglages du lecteur Unstream, autonome ou intégré. Votre choix vaut pour la cassette en cours dans cet onglet et se réinitialise si vous changez de fichier ou rechargez la page. Désactivez-le à tout moment pour arrêter les prochains envois. L’écoute reste possible dans les deux cas.

Seules les démos publiques approuvées sont admissibles. Quand vous ouvrez un fichier local ou le transmettez à Unstream, le lecteur compare sur votre appareil le SHA-256 du fichier entier avec la liste approuvée et le catalogue public. Il ne transmet jamais le fichier, son nom ou une empreinte inconnue à des fins statistiques. Les copies privées et les aperçus de Studio et du Playground sont exclus.

## Quand compter une écoute ?

Pour une cassette publiée, accessible au public et autorisée pour ce décompte, chaque lecture d’un titre compte une fois après **30 secondes de lecture effective**. Pour un titre de moins de 30 secondes, il faut atteindre **90 %** de sa durée. Un titre de 20 secondes compte après 18 secondes. Les téléchargements, les requêtes de plages d’octets et les nouvelles tentatives ne comptent jamais.

Avec votre accord et après une correspondance exacte avec la démo publique, Unstream transmet uniquement à dottape.dev l’empreinte de l’archive, la face et la position du titre, une fois par écoute admissible. Le comptage n’utilise aucun cookie ni identifiant d’auditeur. Cloudflare reçoit les données de connexion pour la diffusion et la sécurité. DotTape ajoute immédiatement les écoutes aux totaux hebdomadaires UTC sans conserver de signalement individuel ni d’historique d’écoute.

Les deux [nœuds publics](/rfc/0002/) comptent séparément les réponses fournissant une archive publique complète, par édition, quel que soit le réglage du lecteur. Les requêtes HEAD, plages d’octets et contrôles techniques sont exclus. La livraison ne prouve ni l’enregistrement du fichier ni son écoute. Un nouveau téléchargement peut compter à nouveau.

## Deux titres en une semaine

**Exemple fictif.** A1 cumule 27 écoutes valides et B1 en cumule 12. Leur somme avant arrondi donne 39 écoutes pour l’édition. Pour chaque ligne, on masque les totaux inférieurs à 20 et on arrondit les autres à la dizaine inférieure.

```mermaid
%% Fig. 41 · Quels chiffres apparaissent ?
%% Le rapport indique 20 écoutes pour A1 et 30 pour l’édition. B1 contribue au total de l’édition mais sa ligne reste masquée.
flowchart TD
  a["A1 · 27"] --> focus["Édition · 39"]
  b["B1 · 12"] --> focus
  a --> c["A1 · 20"]
  focus --> d["Édition · 30"]
  b --> e["B1 · masqué"]
```

Un titre est identifié par son édition, sa face et sa position. Supposons que Mira ait écrit les paroles et la musique de A1 avec Leo et qu’aucun des deux n’ait participé à B1. Après vérification et approbation des deux crédits publics, chacun reçoit 27 écoutes, affichées comme 20. Chaque auteur compte une fois par écoute, quel que soit le nombre de rôles. Additionner les totaux des coauteurs compterait deux fois les mêmes écoutes. Les crédits d’une édition v0.1 ne permettent pas de déduire ceux de chaque titre.

## Quelles données publions-nous ?

La semaine commence le lundi à 00:00 UTC. Nous conservons les totaux de la semaine en cours et de 52 semaines complètes au maximum. Pour chaque semaine terminée, nous additionnons les données des deux nœuds, masquons chaque total inférieur à 20 et arrondissons les autres à la dizaine inférieure. Ces chiffres ne mesurent ni les auditeurs uniques ni les cassettes écoutées en entier. Les crédits non vérifiés ou attribués à la seule édition sont exclus des totaux par auteur. Ces précautions ne garantissent pas l’anonymat.

Les exports hebdomadaires **JSON** et **OpenMetrics 1.0** regroupent les données sans ventilation par nœud ou par auditeur. Retrouvez nos coordonnées dans la [politique de confidentialité](/privacy/).

`GET /api/analytics/weekly` · `GET /api/analytics/metrics`

Les opérateurs vérifieraient le fonctionnement du service sur `/healthz`, sa capacité à recevoir des requêtes sur `/readyz` et les métriques opérationnelles sur `/metrics` (Prometheus 0.0.4, lisible par un collecteur OpenTelemetry doté du récepteur Prometheus). Ces contrôles ne prouvent pas que quelqu’un a écouté un titre.
