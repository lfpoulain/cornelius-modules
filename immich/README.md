# Module Immich

Le module Immich permet de retrouver les souvenirs du jour, les dernières photos et les clichés correspondant à des mots-clés sur votre serveur [Immich](https://immich.app/). Il nécessite **Cornelius 0.5.0** ou plus récent.

## Ce que fait le module

La carte affiche une liste textuelle de cinq clichés au plus, avec leur date, leur nom de fichier et leur lieu si disponible. Les images elles-mêmes restent sur le serveur Immich.

- « Montre nos souvenirs » affiche les souvenirs du jour des années précédentes. S’il n’y en a aucun, Cornelius annonce une sélection aléatoire de la photothèque.
- « Affiche la dernière photo » demande un seul résultat. « Mes dernières photos » donne la liste des clichés par date décroissante (`POST /api/search/metadata`).
- « Cherche mes photos de vacances » affiche une carte « Photos : vacances » grâce à la recherche sémantique CLIP d’Immich (`POST /api/search/smart`).
- Sans résultat, la carte indique « Aucun souvenir aujourd’hui » ou « Aucune photo trouvée ».
- Cornelius garde les souvenirs du jour une minute en cache. Une recherche ou une demande avec un nombre explicite de clichés interroge à nouveau Immich.

## Jeton requis

Le module a besoin d’une clé API Immich (gratuite, générée depuis les paramètres du compte sur votre serveur Immich).

- Pour utiliser une **clé personnelle**, créez une source par profil, désignez la personne comme propriétaire et saisissez sa clé dans le formulaire de la source (`perSource: true`). Cette clé a priorité sur celle du module.
- Toute source sans clé propre utilise la **clé partagée** du module. Dans **Clés et accès**, elle prend effet dès l’enregistrement. Si vous préférez le fichier `.env`, ajoutez la ligne suivante puis redémarrez Cornelius.

```ini
CORNELIUS_IMMICH_API_KEY=votre-cle-api-immich
```

## Réglages d’une source

Dans **Modules → Immich → Ajouter une source** :

| Réglage | Effet | Par défaut |
| --- | --- | --- |
| Adresse du serveur Immich | Adresse HTTP ou HTTPS de votre serveur Immich (ex. `http://192.168.1.50:2283`) | `http://immich.local:2283` |
| Nom de la photothèque | Nom affiché sur la carte et utilisé dans le résumé vocal (ex. Foyer) | `Foyer` |
| Nombre de clichés par défaut | Nombre maximal de souvenirs ou photos retournés par défaut (1 à 10) | `5` |

## Limites

- **Confidentialité et données externes** : le miroir affiche les noms de fichiers des photos ainsi que la ville et le pays issus des métadonnées EXIF, visibles par toute personne dans la pièce. Ces métadonnées textuelles sont également transmises au fournisseur du modèle vocal/LLM configuré pour formuler la réponse orale.
- La recherche sémantique (`search`) est filtrée sur les images (`type: IMAGE`) et dépend du modèle CLIP activé sur votre serveur Immich.
- En cas d’adresse invalide ou de clé absente (`config_invalid`), de clé refusée (`401`), de réponse illisible ou tronquée au-delà de 2 Mio (`malformed`), ou de serveur injoignable (`unavailable`), le module signale l’incident sans le masquer par une carte vide.
- Licence des données : données privées hébergées sur votre propre instance Immich.

## Outil vocal et affichage permanent

Le module déclare deux outils : `immich__memories` (souvenirs du jour ou sélection aléatoire) et `immich__search` (recherche par `query`). Tous deux acceptent le paramètre `count` (entre `1` et `10`). Ce module ne propose pas d’affichage permanent (`ambient`), afin de ne pas laisser d’informations personnelles affichées en veille sur le miroir.

## Auteur

Ewan Berthomieu ([ewan-berthomieu](https://github.com/ewan-berthomieu)).

## Voir aussi

- [Les modules dans Cornelius](https://github.com/lfpoulain/Cornelius/blob/main/docs/modules/README.md)
- [Créer un module](../docs/creer-un-module.md)
- [Référence du contrat des modules](https://github.com/lfpoulain/Cornelius/blob/main/docs/modules/reference.md)
- Code : [index.ts](index.ts), [config.schema.json](config.schema.json)
