# Glossaire

Ces termes décrivent les concepts de la version de travail. Ils n’imposent ni noms de champs ni organisation du stockage.

## Musique et création

- **Album-concept** — Album dont les chansons développent une idée, un univers ou une histoire commune. Le changement de face peut servir à changer de narrateur, à reprendre un thème ou à faire avancer le récit.
- **Mixtape** — Sélection d’enregistrements agencés pour exprimer une idée ou s’adresser à un public particulier. Elle peut comporter des créations originales.
- **Sélection musicale** — Choix et agencement de musique pour une personne ou une occasion. Les omissions peuvent façonner le récit autant que les morceaux retenus.
- **Séquence** — Ordre dans lequel on entend le programme, pauses et changement de face compris.
- **Œuvre** — Composition ou autre création susceptible de plusieurs interprétations.
- **Enregistrement** — Captation sonore précise. Deux interprétations de la même œuvre peuvent donner lieu à des enregistrements distincts.
- **Parution** — Ensemble d’enregistrements présenté par un artiste ou un éditeur, par exemple un single ou un album. Une mixtape peut puiser dans plusieurs parutions.
- **Artiste** — Personne ou groupe qui crée ou interprète la musique. Un artiste peut aussi publier l’édition.
- **Responsable de publication** — Artiste, label ou responsable de compilation qui propose l’édition, justifie les autorisations et accepte les conditions du nœud de vente. La seule détention d’une copie ne donne aucun droit de publication.
- **Crédit** — Attribution d’une contribution, telle que l’écriture d’une œuvre, l’interprétation sur un enregistrement ou la conception d’une couverture.
- **Provenance** — Historique de l’origine des contenus et des liens d’une édition avec les précédentes.

## La cassette

- **Cassette** — Programme d’écoute réparti sur deux faces de durée limitée, A et B. L’extension de fichier prévue est `.tape`.
- **Face** — Séquence ordonnée disposant de sa propre durée disponible.
- **Capacité** — Temps disponible par face. Une C30 offre 15 minutes par face, une C60 en offre 30 et une C90 en offre 45.
- **Position de la tête de lecture** — Point de la bande où l’écoute s’est arrêtée. Retourner la cassette change le temps mesuré depuis le début de la face sélectionnée.
- **Lecture à l’envers** — Écoute du son de la face en cours dans le sens inverse.
- **Retournement automatique** — Changement de face facultatif à la fin physique de la bande. L’autre face repart de zéro dans le sens normal.
- **Élément** — Occurrence dans la séquence d’une face, par exemple une piste, une introduction parlée ou un silence volontaire.
- **Édition** — Version précise d’une cassette voulue par ses auteurs. Après publication, son identité reste attachée à cette version.
- **Copie** — Exemplaire individuel d’une édition. Plusieurs personnes peuvent détenir des copies de la même édition.
- **Copie certifiée** — Exemplaire associé à un jeton non fongible (NFT) autorisé et à des preuves vérifiables de l’édition, de ses auteurs et de ses conditions de lecture.
- **Attestation d’auteur** — Déclaration signée identifiant une personne, son rôle et l’œuvre, l’enregistrement ou l’agencement qu’elle déclare avoir créé.
- **Détenteur** — Compte enregistré comme propriétaire du jeton désigné à un état précis du registre distribué. Un opérateur de transfert ou un nœud d’hébergement n’est pas nécessairement le détenteur.
- **Autorisation de lecture** — Permission accordée par une partie habilitée, précisant qui peut lire quels contenus, de quelle manière et à quelles conditions.
- **J-card** — Jaquette pliée de cassette dont les volets extérieurs forment la couverture, le dos et le verso. Dépliée, elle offre plus de place au récit.
- **Étiquette de face** — Illustration identifiant une face de la cassette. L’artiste peut choisir une image différente pour A et B.
- **Livret** — Suite ordonnée de pages d’illustrations, de notes de pochette, de paroles, de crédits et de remerciements. Une page peut renvoyer à un élément précis d’une face.
- **Notes de pochette** — Textes qui accompagnent la musique, comme le récit d’une séance par l’auteur d’une chanson ou l’explication d’une transition par l’auteur d’une sélection.
- **Dédicace** — Message destiné à quelqu’un. Une dédicace privée est réservée à ses destinataires.

## Fédération

- **Fédération** — Coopération entre services indépendants au moyen d’un protocole commun. Une cassette peut aussi circuler directement entre des personnes.
- **Nœud** — Service participant à la fédération. Un collectif d’artistes, un label indépendant ou des archives associatives pourraient chacun en exploiter un.
- **Nœud de vente** — L’unique nœud choisi par le responsable de publication pour gérer les ventes d’une édition. L’acheteur peut télécharger la cassette depuis tout nœud autorisé.
- **Tarif du nœud** — Tarif unique accepté par le responsable de publication pour l’édition. Il peut être nul, forfaitaire par publication acceptée ou proportionnel au montant net de chaque vente. Le nœud de vente verse aux répliques les parts convenues sur sa commission.
- **Registre de la fédération** — Registre commun tenu par DotTape pour coordonner les nœuds. Il est distinct du registre des décisions du projet et de toute future liste d’extensions du format.
- **Réplique** — Reproduction vérifiée des données de l’édition sur un autre nœud autorisé. Elle conserve l’identité de l’édition et exclut les dédicaces privées. Fournir le téléchargement ne donne droit à aucune commission supplémentaire.
- **Domaine de défaillance** — Ensemble de ressources susceptibles de devenir indisponibles simultanément. Deux nœuds qui dépendent de la même origine audio partagent un domaine de défaillance pour ce contenu.

## Décrire et vérifier une cassette

- **Manifeste** — Description structurée d’une édition, de ses faces et des contenus utilisés. Son encodage reste à définir.
- **Ressource** — Contenu multimédia, par exemple un fichier audio ou une image de couverture. Plusieurs fichiers peuvent représenter le même enregistrement.
- **Profil** — Ensemble de contraintes pour un usage donné. Les profils expérimentaux `self-contained` et `illustrated` contiennent tous deux les enregistrements nécessaires à la lecture. Le second inclut aussi le graphisme de l’édition.
- **Cas de conformité** — Test reproductible avec une entrée et un résultat attendu pour une règle donnée.
