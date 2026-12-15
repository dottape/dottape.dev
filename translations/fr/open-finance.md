# Open Finance · Dépenses et prévisions

**DotTape propose de prendre en charge les frais de création des jetons pour les 100 000 premières copies certifiées de cassettes.** À raison de 0,001 € à 0,003 € par copie, le coût total serait de **100 € à 300 €**. Les artistes et les auditeurs paieraient 0 € pour la création des jetons couverts par le programme. Les artistes restent libres de fixer le prix de leur musique.

**14 décembre 2026 · Prévision initiale.** À cette date, le plafond de dépenses proposé de 500 € attendait encore une approbation. Les chiffres ci-dessus correspondent aux prévisions. Le bilan ci-dessous présente les dépenses réelles.

**Les ventes sont distinctes des dépenses du projet.** Le nœud de DotTape est gratuit. Si la personne qui publie choisit un nœud de vente payant, [une seule commission couvre les parts convenues avec les répliques](/rfc/0002/). Ces parts ne réduisent pas le budget de création des jetons. Le relevé exclut les ventes individuelles, l’identité des acheteurs et les règlements privés entre opérateurs.

## Copies parrainées et frais payés

<!-- finance-summary -->

Le bilan automatique indique la date jusqu’à laquelle les données sont complètes et le nombre de copies émises sur les 100 000 prévues. Les chiffres restent indisponibles tant que la source correspondante n’est pas configurée. Le solde du budget ne s’affiche qu’après approbation explicite.

Sur Base Mainnet, le bilan comptabilise chaque jeton ERC-721 parrainé une seule fois après confirmation définitive. Pour chaque transaction de création de jetons envoyée directement par le parrain et menée à bien, les frais réels en ETH ne sont comptés qu’une fois, même si la transaction crée plusieurs copies. L’équivalent en euros est estimé à partir du cours de clôture ETH/EUR de Coinbase Exchange pour la minute UTC de la création des jetons.

Les frais Cloudflare payés et attribuables à DotTape figurent séparément dans leur devise d’origine. Les frais partagés ou non vérifiés restent en attente de vérification. Nous publions les chiffres agrégés et gardons confidentielles les factures et les adresses des portefeuilles.

## Registre historique des dépenses · 14 décembre 2026

<!-- expense-ledger -->

[Télécharger le registre historique au format CSV](https://dottape.dev/open-finance.csv)

Ce relevé établi à la main distingue les paiements justifiés des postes à vérifier. Un tiret indique une donnée manquante ou sans objet. Nous indiquons la date de paiement, la catégorie, le montant en euros et la référence du justificatif lorsqu’ils sont disponibles. Les reçus et les données personnelles restent confidentiels. Pour éviter les doubles comptes, conservez ce relevé à part des totaux automatiques.

## Comment compte-t-on les cassettes ?

Chaque copie numérotée d’une édition compte une seule fois, lorsqu’une personne la réclame et que la création du jeton est confirmée. Pour un tirage de 10 000 copies dont 350 seraient réclamées, 350 places seraient utilisées, pour un coût estimé de 0,35 € à 1,05 €. La création des jetons ne coûte rien pour les copies que personne ne réclame.

Une C30, une C60 et une C90 nécessitent chacune un seul certificat. L’audio et le livret restent hors de la blockchain. Si une copie comprend les deux versions [FLAC et Opus](/rfc/0005/), leur téléchargement ne compte toujours que pour une seule copie. L’écoute et la connexion par portefeuille ne nécessitent aucune création de jeton.

## Estimation des frais de réseau

Multipliez le nombre de copies confirmées par le coût de création d’un jeton. Ces scénarios supposent une transaction par copie sur Base Mainnet.

| Copies | 0,001 € par copie | 0,002 € par copie | 0,003 € par copie |
| ---: | ---: | ---: | ---: |
| 1 000 | 1 € | 2 € | 3 € |
| 10 000 | 10 € | 20 € | 30 € |
| 50 000 | 50 € | 100 € | 150 € |
| 100 000 | 100 € | 200 € | 300 € |

À 0,005 € la copie, les 100 000 copies épuiseraient les 500 € prévus. À 0,006 €, le même tirage coûterait 600 €. Nous proposons de suspendre la prise en charge dès que la création du jeton suivant ferait dépasser le plafond, puis de publier une estimation révisée. L’objectif reste soumis à ce plafond.

## Comment avons-nous estimé ces frais ?

Le 14 décembre 2026, [la création d’un jeton ERC-721 par un tiers sur Base](https://basescan.org/tx/0x8d14c2095aa7dc10a60b3a314fe2b71b474f69d52ce993adbe84c6856855eebb) a consommé 157 698 unités de gaz à 0,006 gwei l’unité, auxquelles se sont ajoutés 4 008 244 855 wei pour les données sur Ethereum. Le total s’élevait à 0,000000950196244855 ETH. Au [taux de change ETH/EUR de Coinbase](https://api.exchange.coinbase.com/products/ETH-EUR/ticker) que nous avons relevé à 22 h 00 UTC (1 325,08 € par ETH), cela représentait environ 0,00126 €. Le lien affiche le dernier cours disponible.

Cette transaction unique sert de point de repère. La fourchette ci-dessus est une hypothèse de travail. Le 14 décembre 2026, DotTape n’avait encore déployé aucun contrat de création de jetons. Avant d’engager des fonds, il faudra mesurer le coût du contrat réel, vérifier les [frais de réseau](https://docs.base.org/specifications/transactions/network-fees) et relever le taux de change. [Base Sepolia est le réseau de test](/adr/0003/). Le choix du réseau de production restait ouvert au moment de l’estimation.

## Frais exclus de l’estimation

Le déploiement, l’enregistrement de l’édition, les transactions échouées, les frais du service de parrainage, les transferts ultérieurs, le stockage et la distribution des fichiers ainsi que les redevances constituent des coûts distincts. La prise en charge des frais ne confère à DotTape aucun droit sur les enregistrements. Le [certificat](/rfc/0004/) identifie une copie. Les [autorisations](/rfc/0006/) régissent son utilisation.

## DotTape Network

La [simulation des DotTracks](/rfc/0015/) prévoit un bilan agrégé des heures de stockage vérifiées, des octets utiles livrés, des points acquis, suspendus et annulés. Les [règles de réexamen](/rfc/0018/) protègent les données individuelles. Les DTK n’ont aucune valeur monétaire. La simulation laisse inchangés le nombre de copies financées et le budget de création des jetons. Comptabiliser séparément les dépenses documentées dans leur devise d’origine.
