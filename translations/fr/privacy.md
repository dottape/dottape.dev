# Politique de confidentialité

29 décembre 2026 · dottape.dev

Vous pouvez lire les propositions et essayer le format sans compte. **Tout le monde peut lire et copier un commentaire publié.**

## Qui traite vos données

Walter Franchetti, en Italie, est le responsable du traitement pour DotTape. Pour toute demande confidentielle concernant vos données ou une décision de modération, utilisez le lien de courriel sur la [page de contact de Walter Franchetti](https://wa.lter.it/). Indiquez « Confidentialité DotTape » dans l’objet.

Cette notice concerne le site et la [communauté DotTape](/community/). Les responsables des autres lecteurs et nœuds déterminent les traitements propres à leurs services.

## Lors de votre visite

- **[DotTape Studio](https://studio.dottape.dev/fr/).** Par défaut, le montage et l’export se font dans votre navigateur. Vous pouvez créer une cassette sans compte et sans transférer de fichiers. Le fichier téléchargé inclut le son, les titres et le nom indiqué pour la publication.
- **Connexion et sécurité.** Cloudflare distribue les pages et peut traiter l’adresse IP, l’heure, le chemin demandé, les informations du navigateur et des signaux de sécurité. Des cookies techniques peuvent servir à vérifier la connexion. Nous avons un intérêt légitime à préserver la disponibilité du site et à prévenir les abus.
- **Préférences.** Lorsque vous choisissez une langue, votre navigateur la mémorise sur votre appareil et la transmet à DotTape dans un cookie interne pendant 180 jours au maximum. Sans ce cookie, la page d’accueil utilise les préférences linguistiques du navigateur. En mode personnel, le [Playground](/playground/) enregistre sur votre appareil la face, la position et le sens de lecture associés à l’empreinte de l’édition. En mode invité, la position reste en mémoire. Effacez les données du site dans le navigateur pour supprimer les préférences.
- **Fichiers et lecteur.** La vérification se fait sur votre appareil. Au chargement du lecteur intégré Unstream, le navigateur contacte unstream.app et lui communique des données de connexion. Si vous choisissez d’y ouvrir un fichier, le navigateur transmet au lecteur une copie intégrale, métadonnées incluses, sans nom de fichier ni date de modification. Le fichier reste en dehors des discussions.
- **Brouillons.** Vous pouvez copier le texte dans le presse-papiers de votre appareil. Si vous le collez dans un autre service, ses règles s’appliquent également.

## Projets privés dans Studio · Projet pilote

La connexion avec un compte .tape est facultative. Studio reçoit un identifiant propre à Studio et une référence à votre autorisation. La connexion seule ne transfère pas votre travail.

Vous pouvez enregistrer des profils privés de créateur et des projets dans Cloudflare D1. Un projet peut contenir les titres, les durées, l’ordre des morceaux sur chaque face, les crédits, les textes du livret et, si vous les ajoutez, des identifiants de morceaux Suno. Studio conserve les fichiers audio et les images d’origine dans un espace privé sur Cloudflare R2 uniquement si vous choisissez de les transférer. Vous pouvez supprimer vos profils, vos projets et vos fichiers enregistrés.

Avec une autorisation distincte, un assistant connecté à Studio via le Model Context Protocol (MCP) peut lister vos projets, en lire le contenu et en créer de nouveaux. Il reçoit les données du projet que vous acceptez de partager. Il ne peut ni accéder aux fichiers d’origine, ni modifier ou supprimer les projets existants, ni publier de cassette. Avant de partager un projet, consultez la politique de confidentialité du fournisseur de votre assistant. Vous pouvez autoriser l’accès pour sept jours au maximum et déconnecter l’assistant à tout moment.

Si vous connectez Suno et DotTape au même assistant, vous autorisez chaque service séparément. Pour préparer un projet dans Studio, l’assistant peut utiliser les titres et les durées des morceaux choisis ainsi que leurs identifiants Suno si vous le souhaitez. Vérifiez ce que vous partagez avec chaque service. Studio n’a pas accès à votre compte Suno. Vous choisissez les fichiers audio sur votre appareil. Vous pouvez déconnecter chaque service dans les paramètres de l’assistant.

La suppression de votre compte .tape déclenche aussi la suppression de vos données privées dans Studio. Le nettoyage des fichiers envoyés sans projet associé commence après 24 heures.

## Mesure facultative des publicités Meta

**La mesure est désactivée par défaut.** Sur la page de la campagne, vous pouvez l’accepter ou la refuser. Toutes les fonctions de la page restent disponibles dans les deux cas. Le cookie `dottape.meta` mémorise votre choix pendant 180 jours sur dottape.dev uniquement. Vous pouvez le modifier à tout moment dans les [préférences publicitaires au bas de la page de la campagne](/ph/#ad-settings). Le retrait du consentement interrompt les envois futurs.

Avec votre accord, DotTape transmet à Meta Platforms Ireland les visites de cette page et les clics sur ses liens vers Studio et Product Hunt pour mesurer l’efficacité des publicités. Votre navigateur demande l’image du Pixel Meta sans charger de script Meta. Notre serveur transmet le même événement via l’API Conversions. Un identifiant aléatoire permet à Meta de rapprocher les deux envois pour chaque événement.

Meta reçoit le type et l’heure de l’événement, le chemin de la page de la campagne, l’identifiant de l’événement, l’adresse IP et la chaîne « User-Agent » du navigateur. Nous excluons les paramètres de requête de l’URL, les fichiers audio et les données du formulaire de réservation du nom d’utilisateur. Selon les réglages de votre navigateur, Meta peut aussi recevoir et utiliser ses propres cookies. Consultez la [politique de confidentialité de Meta](https://www.facebook.com/privacy/policy/).

## Mesures de l’écosystème

L’[observatoire](/open-analytics/) consulte les rapports publics des nœuds et des fournisseurs et, sur autorisation, les statistiques agrégées de GitHub et Cloudflare. Les fournisseurs traitent les requêtes selon leurs propres politiques de confidentialité. Pour ces mesures, DotTape n’ajoute aucun cookie de suivi, identifiant de visiteur ou empreinte du navigateur. DotTape ne reconstitue pas les sessions et ne relie pas les visites entre sites.

Nous séparons le pays, la section du chemin et le domaine référent sur GitHub. Nous excluons les paramètres de requête et les identifiants dynamiques. Si une catégorie compte moins de 10 observations, nous masquons toute la ventilation pour cet intervalle. Pour le classement des pages, chaque chemin public autorisé doit atteindre 10 requêtes GET HTML réussies par quart d’heure. Cloudflare fournit le nombre quotidien d’adresses IP distinctes, trafic automatisé compris. Le rapport ne contient aucune adresse.

Lorsque le service est activé, nous lisons les agrégats quotidiens de Cloudflare Web Analytics pour les seules pages publiques autorisées. Nous séparons le type d’appareil, la famille du navigateur, celle du système et le pays. Nous excluons les pages de compte et d’authentification. Le service d’identité peut publier des totaux arrondis après contrôle des seuils. Il ne communique aucun détail individuel à l’observatoire. À réception d’un signal Global Privacy Control ou Do Not Track, nous ignorons le comptage des provenances et les rapports facultatifs d’écoute et de campagne. Les opérations du réseau et les traitements des fournisseurs restent distincts.

Lors d’une navigation réussie sur dottape.dev, nous lisons l’en-tête `Referer` du navigateur, qui peut manquer ou être inexact. Nous comptons uniquement les domaines externes autorisés, sans enregistrer l’URL ni associer le domaine à un pays, une page ou une personne. Nous supprimons normalement les compteurs temporaires sous 48 heures. À la fin de chaque journée UTC, nous publions uniquement les domaines ayant atteint 10 requêtes admissibles, sans total des provenances. Ces précautions limitent les déductions sans garantir l’anonymat. Les règles distinctes ci-dessous s’appliquent à la musique.

## Envois facultatifs pour les écoutes et les outils

Sur le web, ces options sont désactivées par défaut et restent valables pour la page ouverte. Dans les Options d’Unstream Web, choisissez séparément de partager les étapes de l’écoute et les actions sur les contenus éditoriaux, les imports réussis ou les diagnostics comme les erreurs de lecture. Dans Studio et Playground, vous pouvez partager les résultats des exports ou des validations et les demandes de téléchargement des exemples. Toutes les fonctions restent disponibles sans envoi. Les lecteurs intégrés n’envoient pas ces événements. Global Privacy Control et Do Not Track prévalent sur le consentement.

Chaque application web envoie les événements autorisés sans cookies à `https://api.dottape.dev/api/analytics/events/v1`. Le message indique le type d’événement, le produit, la plateforme, le canal de distribution, la version du schéma et, pour l’écoute, la version de la méthode de comptage. Le total regroupe les cassettes publiques et privées. Le message exclut le caractère privé de la cassette, le nom du fichier, son empreinte, le son, les textes et les identifiants de compte, d’appareil ou de session. Le lecteur garde les intervalles écoutés en mémoire. Les événements hors ligne et les envois échoués sont abandonnés sans nouvel essai.

Le journal des envois indique les types d’événements, la destination et les résultats. L’acceptation par le serveur ne garantit pas la publication. Le journal reste en mémoire sur cet appareil. Vous pouvez l’effacer à tout moment ou retirer votre consentement pour arrêter les prochains envois et effacer les entrées correspondantes. Quitter la page vide le journal. Les données déjà envoyées ne sont pas retirées.

**Unstream pour iOS via TestFlight.** À partir de la build 17, les testeurs internes et externes peuvent activer les envois liés à l’écoute à la dernière étape de la configuration initiale ou plus tard dans Réglages → Statistiques facultatives. L’option est désactivée par défaut. Seul cet appareil conserve votre accord entre les lancements, pour ce canal de distribution et cette version de la méthode de mesure. Ce choix ne se synchronise pas avec votre compte.

Avec votre accord, l’application envoie les nouvelles étapes de l’écoute et les actions éditoriales, dont la consultation des illustrations, à `https://api.dottape.dev/api/analytics/events/v1` sur le canal `testflight`. Les activités antérieures, les imports et les diagnostics restent exclus. Vous pouvez consulter et effacer le journal local des envois ou retirer votre accord à tout moment.

Cloudflare traite les données de connexion, dont l’adresse IP, et enregistre l’heure de réception. Analytics Engine conserve les événements pendant trois mois. Les horaires et les combinaisons rares peuvent permettre une identification indirecte. La base des statistiques publiques conserve uniquement les agrégats qui atteignent le seuil requis. Consultez [Open Analytics](/open-analytics/) pour les règles de publication et de conservation.

## Comptage distinct des titres des démos publiques et des téléchargements

**Le comptage des écoutes est désactivé par défaut.** Sur unstream.app, choisissez de compter ou non vos écoutes lors de la première insertion d’une cassette publique reconnue. Ce navigateur mémorise votre réponse sur cet appareil, même en cas de refus. Si vous acceptez, le comptage est automatique pour les cassettes publiques vérifiées, y compris les copies locales. Vous pouvez le désactiver à tout moment dans Options pour arrêter les prochains envois. Effacer les données du site réinitialise votre choix. Si le stockage est bloqué, il ne vaut que pour la page ouverte.

Les lecteurs intégrés proposent un choix distinct dans Options à chaque chargement de cassette. Ils ne reprennent pas la préférence enregistrée. L’écoute reste possible dans les deux cas.

Seules les démos publiques approuvées sont admissibles. Quand vous ouvrez un fichier local ou le transmettez à Unstream, le lecteur compare sur votre appareil le SHA-256 du fichier entier avec la liste approuvée et le catalogue public. Il ne transmet jamais le fichier, son nom ou une empreinte inconnue à des fins statistiques. Les copies privées et les aperçus de Studio et du Playground sont exclus.

Avec votre accord et après une correspondance exacte avec la démo publique, Unstream transmet uniquement à dottape.dev l’empreinte de l’archive, la face et la position du titre, une fois par écoute admissible. Le comptage n’utilise aucun cookie ni identifiant d’auditeur. Cloudflare reçoit les données de connexion pour la diffusion et la sécurité. DotTape ajoute immédiatement les écoutes aux totaux en UTC sans conserver de signalement individuel ni d’historique d’écoute.

Les deux [nœuds publics](/rfc/0002/) comptent séparément les réponses fournissant une archive publique complète, par édition, quel que soit le réglage du lecteur. Les requêtes HEAD, plages d’octets et contrôles techniques sont exclus. La livraison ne prouve ni l’enregistrement du fichier ni son écoute. Un nouveau téléchargement peut compter à nouveau.

[Open Analytics Live](https://stats.dottape.dev/fr/) publie des totaux agrégés exacts dès la première écoute admissible et le premier téléchargement public complet. Nous ne publions ni identifiant d’auditeur ni heure exacte des événements. En période de faible activité, une personne qui sait quand vous écoutiez de la musique pourrait déduire le titre choisi en observant l’évolution des chiffres. Les totaux ne mesurent pas le nombre d’auditeurs uniques.

[Écoutes par lecteur](https://stats.dottape.dev/fr/#players) indique les écoutes admissibles sur la période choisie, y compris celles des copies locales reconnues. Seul Unstream Web participe aujourd’hui. La future application de bureau Unstream et chaque lecteur tiers devront obtenir une autorisation distincte. Les totaux par lecteur restent distincts de ceux par nœud et par édition. Le lecteur ne transmet aucun champ supplémentaire ni identifiant d’appareil. L’origine déclarée n’authentifie ni l’application ni la personne qui écoute.

[Téléchargements par nœud](https://stats.dottape.dev/fr/#nodes) indique le nombre de téléchargements publics complets assurés par chaque nœud autorisé et sa part du total pour la période choisie. Nous n’attribuons aucune écoute à un nœud de distribution, même si un fichier local correspond à une édition publique. En période de faible activité, une personne qui sait quand vous avez téléchargé un fichier pourrait en déduire quel nœud l’a fourni.

Nous conservons les décomptes horaires pendant 32 jours, les décomptes quotidiens pendant 13 mois et les décomptes hebdomadaires pendant 52 semaines complètes au plus, en plus de la semaine en cours. Nous conservons les totaux mensuels tant que le comptage est autorisé pour l’édition afin d’afficher le cumul depuis le début.

## Si vous participez

Vous pouvez lire toutes les RFC sans vous connecter. Nous hébergeons [Openheard](https://community.dottape.dev/) pour les contributions publiques. La discussion intégrée se connecte à community.dottape.dev et peut utiliser votre session.

**Compte.** Pour fournir le service demandé, nous traitons votre pseudonyme, votre identifiant, le mode de connexion, la session et les données de vérification. La connexion par courriel nécessite une adresse pour envoyer le code via Cloudflare. GitHub peut fournir un nom d’utilisateur, une image, une adresse électronique, un identifiant et des données d’autorisation. Nous chiffrons les jetons OAuth conservés. Vous pouvez choisir d’associer votre compte GitHub. Votre adresse électronique reste privée.

Si vous choisissez Apple ou Google, le service reçoit votre demande de connexion et transmet à DotTape un identifiant stable et une adresse électronique. Apple peut fournir une adresse de relais privé qui transfère les messages vers votre boîte de réception. Si vous avez déjà un compte, connectez-vous puis associez le service depuis votre profil. Une adresse identique ne suffit pas pour associer les comptes.

**Réservation d’un identifiant.** Si vous réservez un nom, nous enregistrons ce nom, l’identifiant du compte, la date et l’heure de la réservation. Vous pouvez indiquer plusieurs rôles, une adresse de contact et un lien vers votre site ou profil pour aider l’équipe DotTape à comprendre qui participe et à vous contacter au sujet de votre contribution. Ces renseignements facultatifs restent privés. Vous pouvez les modifier ou les effacer sur la page de réservation. Nous conservons le nom tant que le compte est actif. La réservation ne vous inscrit à aucune lettre d’information.

[Sites, musique et réseaux sociaux](https://account.dottape.dev/links). Ces liens sont séparés des coordonnées privées. Nous conservons les adresses et les choix de visibilité jusqu’à leur retrait ou à la suppression du profil. Tout le monde peut voir votre identifiant et les adresses que vous choisissez d’afficher. Les propriétaires peuvent afficher des liens sur le profil publié de leur organisation. Décochez et enregistrez pour masquer un lien. Un lien ouvre le service externe.

**Applications connectées.** Lorsque vous autorisez une application enregistrée sur le portail des développeurs, nous consignons son identité, les autorisations accordées et leur éventuelle révocation. L’application reçoit un identifiant propre à cette application et à cet environnement. Elle ne reçoit votre alias qu’avec votre accord. L’environnement de test utilise un alias fictif. Ces autorisations ne révèlent ni votre adresse e-mail ni votre identifiant de compte .tape. Vous pouvez vérifier ou révoquer vos autorisations dans [Applications connectées](https://developers.dottape.dev/fr/apps/). La révocation empêche les lectures futures sans effacer les données déjà reçues.

**Profil communautaire.** Pour publier, utilisez le code DotTape reçu par e-mail. Openheard utilise votre identifiant, votre nom et votre adresse e-mail pour gérer votre profil. Les sessions et les droits du forum et des candidatures de nœuds sont distincts.

**Contributions publiques.** Tout le monde peut voir votre nom affiché, vos publications, vos commentaires, leurs dates et les fichiers joints à vos contributions publiques. Connectez-vous pour voter. Nous enregistrons votre choix et affichons séparément les votes pour et contre. Openheard peut afficher votre nom et votre avatar parmi les votes favorables récents. Le forum public ne donne pas la liste des personnes ayant voté contre. Openheard ne copie pas les contributions sur GitHub. Gardez confidentiels les contrats, les données personnelles et la musique inédite.

Pour la communauté, [Open Analytics](/open-analytics/) publie des décomptes agrégés des tableaux, des statuts, des publications sur les RFC, des commentaires publics, des votes pour et contre et des mises à jour publiées. Ces statistiques excluent les données privées.

Openheard compte chaque jour les membres de la communauté. Chaque inscription compte une fois, administrateurs compris. À partir de dix inscriptions, nous affichons un minimum arrondi à la dizaine inférieure. Nous indiquons combien de publications publiques ont reçu au moins un commentaire public et combien n’en ont reçu aucun uniquement si chaque groupe en compte au moins dix.

## Exploiter un nœud

Pour étudier les candidatures, nous utilisons l’identifiant du compte, l’adresse vérifiée comme contact privé, le nom de l’opérateur, l’origine HTTPS, les tarifs, l’empreinte de la preuve, les résultats, les décisions et les dates. Seuls le demandeur et les examinateurs autorisés voient le dossier. La preuve est publique sur votre serveur pendant le contrôle et expire au bout de 15 minutes. L’examen expire après sept jours. Le registre supprime normalement le dossier au premier nettoyage suivant les 30 jours après la clôture. Le compte reste actif.

## Conservation et destinataires

[Cloudflare](https://www.cloudflare.com/privacypolicy/) assure l’hébergement, les bases de données de la communauté et l’envoi des codes. Le cookie technique de session DotTape dure sept jours au maximum. Le code par courriel reste valable dix minutes. Une fois expiré, il ne peut plus être utilisé. Les données de sécurité, dont l’adresse IP et le navigateur, servent à prévenir et à examiner les abus.

Les bases de données de la communauté DotTape et d’Openheard fonctionnent et stockent les données dans l’Union européenne. Nous conservons le profil et les associations tant que le compte est actif, les contributions et les votes tant qu’ils documentent la discussion et les éléments de modération pour traiter les signalements et les litiges. Nous examinons les demandes d’effacement sous réserve des obligations légales et de la défense des droits. L’expiration d’un code ne supprime pas immédiatement tous les enregistrements.

Les prestataires peuvent traiter des données hors de l’Espace économique européen. Lorsque cela est requis, les transferts reposent sur des décisions d’adéquation ou des garanties appropriées telles que les clauses contractuelles types. Vous pouvez demander des précisions et une copie des garanties applicables.

## Vos droits

Vous pouvez demander l’accès, la rectification, l’effacement, la limitation et, le cas échéant, la portabilité. Vous pouvez vous opposer aux traitements fondés sur l’intérêt légitime et retirer votre consentement pour l’avenir lorsqu’il constitue la base juridique. Envoyez en privé les seules informations nécessaires pour identifier votre compte ou votre contribution. Évitez les tickets publics. Vous pouvez saisir [l’autorité italienne de protection des données](https://www.garanteprivacy.it/) ou votre autorité locale.
