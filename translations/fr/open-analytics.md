# Open Analytics · Écoutes hebdomadaires

**Proposition en discussion.** Open Analytics ne collecte aucune donnée d’écoute et n’affiche aucune statistique en direct. L’essai concernerait uniquement les [nœuds gérés par les opérateurs participants](/rfc/0002/). Les appareils du public ne participeraient à aucun réseau pair à pair. Les copies privées et les écoutes locales resteraient exclues.

## Quand compter une écoute ?

Pour une cassette publiée, accessible au public et autorisée pour ce décompte, chaque lecture d’un titre compte une fois après **30 secondes de lecture effective**. Pour un titre de moins de 30 secondes, il faut atteindre **90 %** de sa durée. Un titre de 20 secondes compte après 18 secondes. Les téléchargements, les requêtes de plages d’octets et les nouvelles tentatives ne comptent jamais.

Seul l’opérateur chez qui la lecture a commencé la déclarerait, même si une réplique a fourni le son. La semaine commence le lundi à 00:00 UTC. Les chiffres sont regroupés une fois la semaine terminée. Les écoutes ne mesurent ni le nombre de personnes distinctes ni le nombre de cassettes écoutées en entier.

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

## Quelles données partager ?

Les exports hors ligne en **JSON** et **OpenMetrics 1.0** contiendraient des agrégats hebdomadaires sans ventilation par nœud, libellés bruts, adresses IP ni traces techniques. Les arrondis et les omissions ne garantissent pas l’anonymat. Avant toute publication ou correction, il faut revérifier les autorisations et les crédits. Une correction remplace la semaine concernée sans la compter deux fois. [Signalez un problème](/privacy/) sans publier votre historique d’écoute.

Le prototype local réserve `GET /api/analytics/weekly` au format JSON et `GET /api/analytics/metrics` à OpenMetrics. La synthèse reste désactivée et ne fournit aucune donnée tant que les lots approuvés ne sont pas disponibles.

Les opérateurs vérifieraient le fonctionnement du service sur `/healthz`, sa capacité à recevoir des requêtes sur `/readyz` et les métriques opérationnelles sur `/metrics` (Prometheus 0.0.4, lisible par un collecteur OpenTelemetry doté du récepteur Prometheus). Ces contrôles ne prouvent pas que quelqu’un a écouté un titre.
