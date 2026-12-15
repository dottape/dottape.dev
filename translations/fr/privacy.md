# Politique de confidentialité

15 décembre 2026 · dottape.dev

Vous pouvez lire les propositions, essayer le format et préparer une réponse sans compte. **Copier un brouillon ne le publie pas.** Tout le monde peut lire et copier un commentaire publié.

## Qui traite vos données

Walter Franchetti, en Italie, est le responsable du traitement pour DotTape. Pour toute demande confidentielle concernant vos données ou une décision de modération, utilisez le lien de courriel sur la [page de contact de Walter Franchetti](https://wa.lter.it/). Indiquez « Confidentialité DotTape » dans l’objet.

Cette notice concerne le site et la [communauté DotTape](/community/). Les responsables des autres lecteurs et nœuds déterminent les traitements propres à leurs services.

## Lors de votre visite

- **[DotTape Studio](https://studio.dottape.dev/fr/).** Votre navigateur traite le son et les titres sur votre appareil. Studio ne transmet pas les enregistrements au serveur et ne conserve pas de brouillons. Le fichier téléchargé inclut le son, les titres et le nom indiqué pour la publication.
- **Connexion et sécurité.** Cloudflare distribue les pages et peut traiter l’adresse IP, l’heure, le chemin demandé, les informations du navigateur et des signaux de sécurité. Des cookies techniques peuvent servir à vérifier la connexion. Nous avons un intérêt légitime à préserver la disponibilité du site et à prévenir les abus.
- **Préférences.** Lorsque vous choisissez une langue, votre navigateur la mémorise sur votre appareil et la transmet à DotTape dans un cookie interne pendant 180 jours au maximum. Sans ce cookie, la page d’accueil utilise les préférences linguistiques du navigateur. En mode personnel, le [Playground](/playground/) enregistre sur votre appareil la face, la position et le sens de lecture associés à l’empreinte de l’édition. En mode invité, la position reste en mémoire. Effacez les données du site dans le navigateur pour supprimer les préférences.
- **Fichiers et lecteur.** La vérification se fait sur votre appareil. Au chargement du lecteur intégré Unstream, le navigateur contacte unstream.app et lui communique des données de connexion. Si vous choisissez d’y ouvrir un fichier, le navigateur transmet au lecteur une copie intégrale, métadonnées incluses, sans nom de fichier ni date de modification. Le fichier reste en dehors des discussions.
- **Brouillons.** Vous pouvez copier le texte dans le presse-papiers de votre appareil. Si vous le collez dans un autre service, ses règles s’appliquent également.

## Mesures de l’écosystème

L’[observatoire](/open-analytics/) consulte les rapports publics des nœuds et des fournisseurs et, sur autorisation, les statistiques agrégées de GitHub et Cloudflare. Les fournisseurs traitent les requêtes selon leurs propres politiques de confidentialité. Pour ces mesures, DotTape n’ajoute aucun cookie de suivi, identifiant de visiteur ou empreinte du navigateur. DotTape ne reconstitue pas les sessions et ne relie pas les visites entre sites.

Nous séparons le pays, la section du chemin et le domaine référent sur GitHub. Nous excluons les paramètres de requête et les identifiants dynamiques. Si une catégorie compte moins de 10 observations, nous masquons toute la ventilation pour cet intervalle. Pour le classement des pages, chaque chemin public autorisé doit atteindre 10 requêtes GET HTML réussies par quart d’heure. Cloudflare nous fournit les nombres journaliers agrégés de visiteurs sans les adresses IP correspondantes.

Lors d’une navigation réussie sur dottape.dev, nous lisons l’en-tête `Referer` du navigateur, qui peut manquer ou être inexact. Nous comptons uniquement les domaines externes autorisés, sans enregistrer l’URL ni associer le domaine à un pays, une page ou une personne. Nous supprimons normalement les compteurs temporaires sous 48 heures. À la fin de chaque journée UTC, nous publions uniquement les domaines ayant atteint 10 requêtes admissibles, sans total des provenances. Ces précautions limitent les déductions sans garantir l’anonymat. Les règles distinctes ci-dessous s’appliquent à la musique.

## Comptage facultatif des écoutes et téléchargements publics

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

Ces informations concernent les fonctions disponibles sur chaque RFC. Le formulaire précise si le commentaire sera également publié sur GitHub.

**Compte.** Pour fournir le service demandé, nous traitons votre pseudonyme, votre identifiant, le mode de connexion, la session et les données de vérification. La connexion par courriel nécessite une adresse pour envoyer le code via Cloudflare. GitHub peut fournir un nom d’utilisateur, une image, une adresse électronique, un identifiant et des données d’autorisation. Nous chiffrons les jetons OAuth conservés. Vous pouvez choisir d’associer votre compte GitHub. Votre adresse électronique reste privée.

**Discussions.** Pour publier votre contribution, nous affichons le pseudonyme, le texte, la date et tout lien GitHub associé. Nous enregistrons les votes individuels pour permettre leur modification et publions uniquement les totaux. Les signalements et les décisions de modération restent confidentiels. Évitez les contrats, les données de tiers et les œuvres inédites.

**Modération.** Pour protéger les échanges, au titre de notre intérêt légitime, nous envoyons le pseudonyme et le texte à [OpenAI](https://developers.openai.com/api/docs/guides/your-data), y compris pour les commentaires importés. Un commentaire accepté peut apparaître automatiquement. Une personne examine les résultats incertains, les erreurs et les signalements. Vous pouvez demander un réexamen au contact indiqué plus haut.

**GitHub.** Pour les discussions synchronisées, vous acceptez également la publication sur [GitHub](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement). Si vous vous connectez via GitHub, votre profil est utilisé. Si vous vous connectez par courriel, le robot du projet publie avec votre pseudonyme. Pour préserver la continuité des échanges, nous importons auteur, contenu, date, identifiants, liens et modifications des discussions publiques associées. Un message GitHub peut y être visible avant son contrôle par DotTape. La suppression des copies externes peut nécessiter une demande distincte.

La gestion du compte et la publication sur DotTape reposent sur l’exécution du service demandé. La copie de votre contribution sur GitHub requiert votre consentement. Nous importons les réponses publiques au titre de notre intérêt légitime à préserver la cohérence des échanges. Vous pouvez lire les RFC sans fournir de données de connexion.

## Exploiter un nœud

Pour étudier les candidatures, nous utilisons l’identifiant du compte, l’adresse vérifiée comme contact privé, le nom de l’opérateur, l’origine HTTPS, les tarifs, l’empreinte de la preuve, les résultats, les décisions et les dates. Seuls le demandeur et les examinateurs autorisés voient le dossier. La preuve est publique sur votre serveur pendant le contrôle et expire au bout de 15 minutes. L’examen expire après sept jours. Le registre supprime normalement le dossier au premier nettoyage suivant les 30 jours après la clôture. Le compte reste actif.

## Conservation et destinataires

[Cloudflare](https://www.cloudflare.com/privacypolicy/) assure l’hébergement, la base de données de la communauté et l’envoi des codes. Le cookie technique de session dure sept jours au maximum. Le code par courriel reste valable dix minutes. Une fois expiré, il ne peut plus être utilisé. Les données de sécurité, dont l’adresse IP et le navigateur, servent à prévenir et à examiner les abus.

La base de données de la communauté fonctionne et stocke les données dans l’Union européenne. Cette restriction concerne uniquement cette base. Nous conservons le profil et les associations tant que le compte est actif, les contributions et les votes tant qu’ils documentent la discussion et les éléments de modération pour traiter les signalements et les litiges. Nous examinons les demandes d’effacement sous réserve des obligations légales et de la défense des droits. L’expiration d’un code ne supprime pas immédiatement tous les enregistrements.

Les prestataires peuvent traiter des données hors de l’Espace économique européen. Lorsque cela est requis, les transferts reposent sur des décisions d’adéquation ou des garanties appropriées telles que les clauses contractuelles types. Vous pouvez demander des précisions et une copie des garanties applicables.

## Vos droits

Vous pouvez demander l’accès, la rectification, l’effacement, la limitation et, le cas échéant, la portabilité. Vous pouvez vous opposer aux traitements fondés sur l’intérêt légitime et retirer votre consentement pour l’avenir lorsqu’il constitue la base juridique. Envoyez en privé les seules informations nécessaires pour identifier votre compte ou votre contribution. Évitez les tickets publics. Vous pouvez saisir [l’autorité italienne de protection des données](https://www.garanteprivacy.it/) ou votre autorité locale.
