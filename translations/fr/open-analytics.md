# Open Analytics Live · Écoutes et téléchargements

[Voir les graphiques en direct](https://stats.dottape.dev/fr/)

**Vous avez le droit d’écouter sans que votre écoute soit mesurée.** Nous suivons la diffusion du format en comptant les éditions publiques disponibles. Dans la communauté, nous comptons les contributions, comme une réponse à une proposition. Le temps passé à discuter ne nous intéresse pas. Un compte `.tape` vous permet de participer sans relier vos commentaires à vos écoutes. Nous ne dressons aucun profil d’écoute individuel.

Un album a un ordre, un changement de face et parfois une histoire dans sa jaquette. Nous cherchons à savoir combien de fois une œuvre est écoutée en entier. Vous décidez du temps que vous lui consacrez. L’écoute hors ligne, les lecteurs indépendants et le refus du comptage laissent des lacunes. Nous les acceptons. Le format ouvert fonctionne sans rien transmettre.

## Titres des démos publiques et téléchargements

Les totaux publics sont exacts dès la première écoute admissible et le premier téléchargement complet. Tant que la page reste visible, les totaux se mettent à jour toutes les 30 secondes et les détails toutes les minutes. Le [réseau](https://network.dottape.dev/fr/) vérifie l’état des nœuds toutes les cinq minutes.

**Le comptage des écoutes est désactivé par défaut.** Sur unstream.app, choisissez de compter ou non vos écoutes lors de la première insertion d’une cassette publique reconnue. Ce navigateur mémorise votre réponse sur cet appareil, même en cas de refus. Si vous acceptez, le comptage est automatique pour les cassettes publiques vérifiées, y compris les copies locales. Vous pouvez le désactiver à tout moment dans Options pour arrêter les prochains envois. Effacer les données du site réinitialise votre choix. Si le stockage est bloqué, il ne vaut que pour la page ouverte.

Les lecteurs intégrés proposent un choix distinct dans Options à chaque chargement de cassette. Ils ne reprennent pas la préférence enregistrée. L’écoute reste possible dans les deux cas.

Seules les démos publiques approuvées sont admissibles. Quand vous ouvrez un fichier local ou le transmettez à Unstream, le lecteur compare sur votre appareil le SHA-256 du fichier entier avec la liste approuvée et le catalogue public. Il ne transmet jamais le fichier, son nom ou une empreinte inconnue à des fins statistiques. Les copies privées et les aperçus de Studio et du Playground sont exclus.

## Quand compter une écoute ?

Tant que la cassette reste chargée, Unstream Web compte chaque titre admissible une seule fois au plus. Le seuil est la plus courte de ces deux durées, **30 secondes de lecture effective** ou **90 %** du titre. Un titre de 20 secondes compte après 18 secondes. Les téléchargements, les requêtes de plages d’octets et les nouvelles tentatives ne comptent jamais comme des écoutes.

Avec votre accord et après une correspondance exacte avec la démo publique, Unstream transmet uniquement à dottape.dev l’empreinte de l’archive, la face et la position du titre, une fois par écoute admissible. Le comptage n’utilise aucun cookie ni identifiant d’auditeur. Cloudflare reçoit les données de connexion pour la diffusion et la sécurité. DotTape ajoute immédiatement les écoutes aux totaux en UTC sans conserver de signalement individuel ni d’historique d’écoute.

Les deux [nœuds publics](/rfc/0002/) comptent séparément les réponses fournissant une archive publique complète, par édition, quel que soit le réglage du lecteur. Les requêtes HEAD, plages d’octets et contrôles techniques sont exclus. La livraison ne prouve ni l’enregistrement du fichier ni son écoute. Un nouveau téléchargement peut compter à nouveau.

## Téléchargements et écoutes

**Exemple.** Une personne télécharge une cassette et écoute A1 avec le comptage activé. Elle recharge la cassette et réécoute A1. Une autre personne écoute B1 une fois. Si les trois écoutes remplissent les critères, l’édition affiche trois écoutes et un téléchargement.

```mermaid
%% Fig. 41 · Deux titres, un téléchargement
%% Deux écoutes de A1 et une de B1 donnent trois écoutes pour l’édition. La livraison du fichier complet se compte séparément.
flowchart TD
  a["A1 · 2"] --> focus["Édition · 3 écoutes"]
  b["B1 · 1"] --> focus
  c["Fichier complet"] --> d["1 téléchargement"]
```

L’édition, la face et la position identifient le titre. Si Mira et Leo ont écrit A1 ensemble, chacun reçoit deux écoutes, même si Mira a écrit les paroles et la musique. Additionner leurs totaux compterait deux fois les mêmes écoutes. Nous ne retenons que les profils publics approuvés des auteurs explicitement crédités sur le titre. Un crédit sur la seule édition ne suffit pas.

## Œuvres entières · méthode d’écoute, version 1

Les [cassettes terminées](https://stats.dottape.dev/fr/?section=listening) sont notre principal indicateur d’écoute. Dans les Options d’Unstream Web, vous pouvez autoriser le comptage des écoutes. Le total regroupe les cassettes publiques et privées. Le message ne précise ni la cassette ni son caractère privé. Le comptage des titres des démos publiques décrit ci-dessus nécessite un consentement distinct.

À partir de la build 17 d’Unstream pour iOS, les testeurs internes et externes de TestFlight peuvent accepter la même méthode de mesure. Les envois portent sur les étapes de l’écoute et les actions éditoriales comme la consultation des illustrations. Les imports et les diagnostics sont exclus. Les deux groupes utilisent le canal distinct `testflight`. Chaque agrégat quotidien de ce canal doit atteindre à lui seul dix échantillons pour contribuer à l’estimation globale. Les écoutes antérieures au consentement restent exclues.

Selon cette méthode, chaque face prévue et lisible doit arriver naturellement à sa fin après la lecture d’au moins 90 % de son programme à vitesse normale. Sur une face de dix secondes, neuf secondes suffisent si la lecture se termine naturellement. Réécouter un passage ajoute du temps d’écoute mais ce passage ne compte qu’une fois dans la couverture. Les pauses, le défilement rapide, la mise en mémoire tampon et les sauts à la fin n’augmentent pas la couverture. Les silences voulus par l’artiste comptent. L’espace inutilisé est exclu.

L’expérience commence à la première sortie audio confirmée. Reprendre après une pause ne crée pas de nouveau départ. Seul le son observé après le consentement compte. Les passages lus avec le volume du lecteur à zéro sont exclus de la couverture.

Chaque insertion peut compter une seule fois. La lecture en arrière-plan compte si le lecteur peut confirmer la sortie audio. Nous gardons les observations de chaque appareil séparées. Ouvrir la jaquette (J-card) est une action distincte. Terminer une cassette décrit une expérience observée sans révéler le degré d’attention ou de satisfaction. Les anciens décomptes par titre ne permettent pas de la reconstituer.

La rubrique [Adoption du format](https://stats.dottape.dev/fr/?section=adoption) compte chaque export réussi dans Studio. Générer deux fois la même cassette donne deux exports. Nous ignorons combien d’œuvres distinctes ont été créées et si les fichiers ont été enregistrés.

Pour ces envois facultatifs, nous attendons un jour entier après la fin de chaque journée UTC. Nous retenons les groupes d’au moins dix échantillons par type d’événement, produit, plateforme et canal de distribution. Nous pondérons chaque échantillon selon son intervalle d’échantillonnage, additionnons les groupes retenus et arrondissons l’estimation quotidienne à la dizaine inférieure. Nous ne publions aucune ventilation. Les activités hors ligne et les envois échoués laissent des lacunes. Une valeur absente peut être sous le seuil. [Données d’écoute](https://stats.dottape.dev/api/analytics/v1/listening) · [Confidentialité et journal des envois](/privacy/)

## Choisir une période

Les périodes suivent l’heure UTC. **Dernières 24 h** couvre 24 intervalles horaires, heure en cours comprise. **Aujourd’hui** commence à minuit. **7 jours** et **30 jours** incluent la journée en cours. **12 mois** inclut le mois en cours. **Depuis le début** remonte à l’activation du comptage. Les décomptes du 15 décembre 2026 antérieurs au suivi horaire figurent dans les totaux du jour, du mois et dans le cumul. Nous ne pouvons pas les attribuer à une heure précise.

**En progression** affiche les progressions des écoutes sur les sept derniers jours calendaires, aujourd’hui compris, par rapport aux sept jours précédents. Un passage de deux à cinq écoutes donne +3.

## Quelles données publions-nous ?

[Open Analytics Live](https://stats.dottape.dev/fr/) publie des totaux agrégés exacts dès la première écoute admissible et le premier téléchargement public complet. Nous ne publions ni identifiant d’auditeur ni heure exacte des événements. En période de faible activité, une personne qui sait quand vous écoutiez de la musique pourrait déduire le titre choisi en observant l’évolution des chiffres. Les totaux ne mesurent pas le nombre d’auditeurs uniques.

[Écoutes par lecteur](https://stats.dottape.dev/fr/#players) indique les écoutes admissibles sur la période choisie, y compris celles des copies locales reconnues. Seul Unstream Web participe aujourd’hui. La future application de bureau Unstream et chaque lecteur tiers devront obtenir une autorisation distincte. Les totaux par lecteur restent distincts de ceux par nœud et par édition. Le lecteur ne transmet aucun champ supplémentaire ni identifiant d’appareil. L’origine déclarée n’authentifie ni l’application ni la personne qui écoute.

[Téléchargements par nœud](https://stats.dottape.dev/fr/#nodes) indique le nombre de téléchargements publics complets assurés par chaque nœud autorisé et sa part du total pour la période choisie. Nous n’attribuons aucune écoute à un nœud de distribution, même si un fichier local correspond à une édition publique. En période de faible activité, une personne qui sait quand vous avez téléchargé un fichier pourrait en déduire quel nœud l’a fourni.

Nous conservons les décomptes horaires pendant 32 jours, les décomptes quotidiens pendant 13 mois et les décomptes hebdomadaires pendant 52 semaines complètes au plus, en plus de la semaine en cours. Nous conservons les totaux mensuels tant que le comptage est autorisé pour l’édition afin d’afficher le cumul depuis le début.

## Exports publics

Le [rapport JSON en direct](https://stats.dottape.dev/api/analytics/live) accepte les périodes suivantes. La valeur par défaut est `live`.

`GET /api/analytics/live?period=live` · `today` · `7d` · `30d` · `12m` · `all`

Pour la période choisie, le tableau `deliveries` indique l’identifiant public (`id`) et le nombre de téléchargements (`downloads`) de chaque nœud autorisé. Ces chiffres par nœud ne sont pas ventilés par édition, par piste ou par auditeur.

Le tableau `players` indique l’identifiant public de chaque lecteur autorisé (`id`, actuellement `unstream-web`) et le nombre d’écoutes (`listens`) sur la même période.

Le [JSON hebdomadaire](https://stats.dottape.dev/api/analytics/weekly) couvre les semaines terminées commençant le lundi à 00:00 UTC. [OpenMetrics 1.0](https://stats.dottape.dev/api/analytics/metrics) fournit les totaux cumulés. Les chiffres sont agrégés sans ventilation par nœud ou par auditeur. Consultez la [politique de confidentialité](/privacy/).

## Observatoire de l’écosystème

La [vue d’ensemble](https://stats.dottape.dev/fr/?section=overview) compare des sources indépendantes. La [musique](https://stats.dottape.dev/fr/?section=music) conserve les règles de consentement, les exports et l’historique décrits plus haut. Pour les autres graphiques, un Worker consulte périodiquement des rapports publics ou des agrégats autorisés, les filtre avant leur enregistrement et construit des séries temporelles en UTC. Les relevés manquants ou tardifs laissent des lacunes. Une source indisponible ne signifie pas que l’activité est nulle.

[Adoption du format](https://stats.dottape.dev/fr/?section=adoption) présente les requêtes publiées pour la spécification et le Playground ainsi que les livraisons complètes des démos. Ces chiffres ne permettent pas de compter les implémentations.

- Le [réseau](https://stats.dottape.dev/fr/?section=network) vérifie les nœuds enregistrés toutes les cinq minutes. La disponibilité correspond à la part des contrôles terminés qui ont trouvé un nœud prêt. La latence p95 indique la borne supérieure de la tranche de durée qui contient le 95ᵉ percentile.
- Pour l’[infrastructure](https://stats.dottape.dev/fr/?section=infrastructure), nous consultons les pages d’état de GitHub et Cloudflare toutes les cinq minutes. La simultanéité d’un incident et d’un échec de contrôle sur DotTape ne prouve aucun lien de causalité.
- La rubrique [open source](https://stats.dottape.dev/fr/?section=github) relève les compteurs publics des dépôts GitHub toutes les six heures. Les abonnés reçoivent des notifications, les étoiles signalent les favoris. Avec l’accès au trafic, chaque collecte relit les 14 derniers jours et remplace les décomptes quotidiens. Les visiteurs uniques et les auteurs distincts de clonages se rapportent à une journée. Les classements des chemins et des sites référents couvrent 14 jours et sont publiés au maximum une fois par quinzaine.
- Le [Web](https://stats.dottape.dev/fr/?section=web) et les Workers utilisent les agrégats Cloudflare toutes les 15 minutes lorsque l’accès est autorisé. Les requêtes incluent les robots. L’échantillonnage peut rendre les totaux approximatifs. Pour les taux d’erreur HTTP, nous divisons les réponses de chaque classe d’erreur par les requêtes. Pour les Workers, nous divisons les exécutions en échec par les invocations.
- Les totaux par domaine incluent tous les sous-domaines. La comparaison distingue les sites approuvés, dont [community.dottape.dev](https://stats.dottape.dev/fr/?section=web&property=community-site). Pour la communauté, nous mesurons le trafic sans recueillir les chemins des pages individuelles. Les [exécutions du Worker](https://stats.dottape.dev/fr/?section=infrastructure&property=service-community-site) et les [activités des discussions](https://stats.dottape.dev/fr/?section=community) ont leurs propres rapports.

Les mises à jour automatiques des statistiques Cloudflare et du trafic GitHub nécessitent des autorisations distinctes. Un import ponctuel peut rester visible sans mise à jour automatique. Consultez l’[état des sources](https://stats.dottape.dev/fr/?section=transparency) pour vérifier la couverture.

### Lire le tableau de bord web

Ouvrez une mesure pour vérifier sa source, sa période et sa couverture. Zéro indique une absence observée. Une lacune peut signaler des données en retard, indisponibles ou exclues de la publication.

- **Adresses IP uniques par jour.** Cloudflare estime les adresses distinctes du dernier jour UTC complet disponible pour un domaine et tous ses sous-domaines, robots compris. Plusieurs personnes peuvent partager une adresse et une personne peut en utiliser plusieurs. Ne cumulez jamais les chiffres de plusieurs jours ou domaines.
- **Trafic HTTP.** Les pages vues par zone correspondent aux réponses HTML réussies. Les entrées par site comptent les accès depuis un autre site ou un lien direct. Les deux mesures peuvent inclure des requêtes automatisées. La zone englobe déjà les sites qui la composent.
- **Visites dans le navigateur.** Une fois configuré, Cloudflare Web Analytics rapporte les visites et les pages vues par jour dans le navigateur sur les chemins publics autorisés. Une visite peut comprendre plusieurs pages. L’échantillonnage et les scripts bloqués limitent la couverture. Sans configuration, les données restent indisponibles. Nous ne les déduisons jamais du trafic HTTP. Seules les pages d’accueil publiques et certaines pages de la documentation sont admissibles. Une visite commence depuis un lien direct ou un autre site. Une personne peut effectuer plusieurs visites. Nous masquons les décomptes inférieurs à dix et les petits écarts entre pages vues et visites. Les performances utilisent le dernier 75ᵉ centile quotidien pour le chargement (LCP), la réactivité (INP) et les décalages visuels (CLS). Le minimum de dix observations porte sur le groupe et ne garantit pas dix mesures par indicateur. Nous publions séparément les pages d’entrée et les domaines référents. Chaque répartition doit correspondre au total des visites et chaque groupe doit atteindre le seuil.
- **Robots.** Cloudflare peut classer les requêtes des robots vérifiés dans des catégories telles que AI Crawler, AI Search et AI Assistant. Le trafic non classé peut aussi être automatisé. Nous ne soustrayons jamais les requêtes des robots du nombre d’adresses et nous n’utilisons pas leur part pour estimer un nombre de personnes. La proportion utilise les requêtes des mêmes intervalles observés. Si une catégorie compte moins de dix requêtes, nous masquons la répartition. La mention AI Crawler ne suffit pas à prouver un usage pour l’entraînement. Pour certains documents publics, nous indiquons aussi les requêtes des robots vérifiés par page. Nous masquons la répartition si une soustraction peut révéler un groupe sous le seuil.
- **Provenance.** La carte par pays montre les requêtes, parfois échantillonnées. Le classement des pages retient uniquement les chemins publics autorisés avec au moins 10 requêtes GET HTML réussies par quart d’heure. Celui des sites référents couvre les domaines externes autorisés avec au moins 10 arrivées admissibles sur dottape.dev par jour UTC complet. Les deux classements peuvent omettre du trafic.
- **Lecteur intégré.** Les requêtes GET HTML réussies (2xx) vers `unstream.app/embed/v1/` figurent déjà dans le total. Elles incluent les accès directs et les robots. Elles ne révèlent ni le site qui intègre le lecteur ni une écoute admissible.

### Lire les séries

Le [catalogue des métriques](https://stats.dottape.dev/api/analytics/v1/metrics) indique la source, l’unité, la qualité et le calcul de chaque série. Nous additionnons les décomptes des intervalles disjoints, retenons la dernière mesure instantanée ou glissante, prenons la valeur la plus élevée pour les maximums et pondérons les moyennes par le nombre d’échantillons. Additionner les visiteurs uniques quotidiens ne permet pas de dénombrer ceux d’une période plus longue.

Nous conservons les données à cinq et quinze minutes pendant 7 jours, les données horaires pendant 90 jours et les données quotidiennes pendant 731 jours. Le trafic quotidien GitHub, les agrégats mensuels et l’historique des incidents des fournisseurs n’ont pas de date d’expiration prévue.

### API publique

[OpenAPI](https://stats.dottape.dev/api/analytics/v1/openapi.json) décrit les points d’accès en lecture seule sous `/api/analytics/v1/`. Consultez `overview`, `properties`, `sources`, `metrics`, `methodology` et `incidents`. Pour les séries, choisissez `music`, `web`, `audience`, `adoption`, `listening`, `bots`, `ecosystem`, `acquisition`, `github`, `network` ou `infrastructure`.

[Exemple de requête](https://stats.dottape.dev/api/analytics/v1/network?period=7d&granularity=day) · Filtrez par `source`, `property` et `metric`. Choisissez `period` (24h, 7d, 30d, 90d, 1y, all), `granularity` (auto, hour, day, month) et `format` (json, csv, openmetrics).

## Comptes et éditions publiques

Le relevé quotidien des comptes indique des valeurs arrondies à la dizaine inférieure. Le seuil de publication est d’au moins dix comptes. Nous affichons le sous-ensemble des comptes dont l’adresse électronique est vérifiée uniquement si les deux groupes atteignent le seuil. Une adresse vérifiée ne permet pas de distinguer les personnes. Le service d’identité transmet uniquement des décomptes. Ces relevés ne donnent pas le nombre de créations ou de suppressions de comptes.

Le contrôle quotidien du catalogue compte chaque édition de démonstration publique admissible une fois, même si plusieurs répliques sont disponibles. L’indisponibilité d’une réplique peut modifier le résultat. Pour ces deux rapports, utilisez le dernier relevé et sa date. Ne cumulez jamais les totaux quotidiens. Les téléchargements en boutique, les installations et les lancements sur iOS et Android ont chacun besoin de leur propre source. Les visites et les comptes ne permettent pas de les déduire.

## Activité de la communauté

La rubrique [Communauté](https://stats.dottape.dev/fr/?section=community) présente les publications publiques actuelles par rubrique et par état, les commentaires publics, les votes pour et contre et les notes de version publiées. Les totaux incluent les RFC. Les votes expriment un intérêt, sans compter les participants uniques ni déterminer la spécification. Les publications fusionnées, les contenus en attente de validation, les notes internes, les textes et les données des comptes sont exclus. [Téléchargez les données actuelles](https://stats.dottape.dev/api/analytics/v1/community) en JSON ou ajoutez `?format=csv` ou `?format=openmetrics`. Si la source est indisponible, le rapport ne présente aucune mesure.

Openheard compte chaque jour les membres de la communauté. Chaque inscription compte une fois, administrateurs compris. À partir de dix inscriptions, nous affichons un minimum arrondi à la dizaine inférieure. Nous indiquons combien de publications publiques ont reçu au moins un commentaire public et combien n’en ont reçu aucun uniquement si chaque groupe en compte au moins dix.
