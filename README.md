<div align="center">

<img src="docs/assets/banniere.svg" alt="Cornelius · modules : des modules qui se branchent sur le miroir" width="100%" />

<h3>De nouvelles informations pour le miroir, mises à jour sans toucher à Cornelius.</h3>

<p>
  <a href="#-compatibilité"><img alt="Tous les modules dès Cornelius 0.5.0" src="https://img.shields.io/badge/Cornelius-0.5.0-3fb7a3?style=flat-square" /></a>
  <img alt="Contrat des modules v1" src="https://img.shields.io/badge/contrat-apiVersion%201-3fb7a3?style=flat-square" />
  <img alt="Node.js 24" src="https://img.shields.io/badge/Node.js-24-3fb7a3?style=flat-square&logo=nodedotjs&logoColor=white" />
  <img alt="En français" src="https://img.shields.io/badge/langue-fran%C3%A7ais-3fb7a3?style=flat-square" />
  <a href="LICENSE"><img alt="Licence MIT" src="https://img.shields.io/badge/licence-MIT-b39dff?style=flat-square" /></a>
</p>

<p>
  <a href="#-les-modules">Les modules</a> ·
  <a href="#-installer">Installer</a> ·
  <a href="#-créer-un-module">Créer un module</a> ·
  <a href="#-compatibilité">Compatibilité</a> ·
  <a href="#-documentation">Documentation</a> ·
  <a href="#-licence">Licence</a>
</p>

</div>

---

[Cornelius](https://github.com/lfpoulain/Cornelius) est le miroir intelligent de la famille. Il répond à la voix et affiche des cartes : l’heure, la météo, le prochain bus… Ces informations viennent de **modules**.

Cornelius livre ses modules de base avec lui. Ce dépôt réunit les modules que vous pouvez ajouter depuis **Administration → Installer des modules**. Avec **Cornelius 0.5.0** ou plus récent, vous pouvez tous les utiliser.

## 📦 Les modules

| Module                               | Ce qu’il fait                                                                                                                                                                                                                                                        | Jeton                 | Fiche                                        |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- | -------------------------------------------- |
| 📅 **Agenda**                        | Les prochains rendez-vous d’un agenda Google, iCloud ou Outlook, par son lien iCal privé, répétitions comprises ; « et samedi ? » se demande à la voix                                                                                                               | lien privé            | [agenda](agenda/README.md)                   |
| 🚌 **Arrêts et itinéraires**         | N’importe quel arrêt de Suisse : les lignes qui le desservent, le prochain départ de chacune, l’itinéraire avec correspondances et, à la voix, l’heure de départ pour arriver à une heure donnée ; la ville est facultative                                          | aucun                 | [arrets](arrets/README.md)                   |
| 💸 **Dépenses OpenAI**               | Ce que coûte Cornelius chez OpenAI : mois, jour, 7 derniers jours et usages les plus chers, avec alerte de budget ; mois et jour du foyer                                                                                                                            | clé Admin OpenAI      | [depenses_openai](depenses_openai/README.md) |
| 📜 **Éphéméride**                    | Ce qui s’est passé un jour comme aujourd’hui, l’anniversaire le plus rond d’abord, d’après Wikipédia                                                                                                                                                                 | aucun                 | [ephemeride](ephemeride/README.md)           |
| 🖼️ **Immich**                        | Les souvenirs du jour, les dernières photos et la recherche par mots-clés (CLIP) sur un serveur Immich avec une clé partagée ou par source. La carte affiche les dates, les noms de fichiers et les lieux. Cornelius 0.5.0                                           | clé API Immich        | [immich](immich/README.md)                   |
| 🎉 **Jours fériés au Canada**        | Le prochain jour férié et les suivants d’une province ou d’un territoire, ou des employeurs fédéraux ; compte à rebours sur le miroir ; d’après canada-holidays.ca                                                                                                   | aucun                 | [feries_ca](feries_ca/README.md)             |
| 🍁 **Météo Canada**                  | Conditions actuelles, prévisions et avertissements d’Environnement Canada pour une ville canadienne, avec icônes (émojis sur un cœur qui ne les dessine pas)                                                                                                         | aucun                 | [meteo_canada](meteo_canada/README.md)       |
| 🌦️ **Météo libre**                   | Les prévisions du jour et des jours suivants pour un lieu (latitude, longitude), d’après Open-Meteo : températures, temps, pluie, vent                                                                                                                               | aucun                 | [meteo_libre](meteo_libre/README.md)         |
| 🔔 **Perturbations**                 | Travaux, déviations et lignes interrompues du réseau suisse (SIRI-SX), filtrés sur les lignes et les arrêts du foyer                                                                                                                                                 | jeton gratuit         | [perturbations](perturbations/README.md)     |
| 🗑️ **Poubelles**                     | Quel bac sortir et quand, d’après le calendrier de la commune écrit en toutes lettres, encombrants compris ; rappel la veille au soir                                                                                                                                | aucun                 | [poubelles](poubelles/README.md)             |
| ⛽ **Prix des carburants**           | Les prix d’une station-service, carburant principal d’abord ou celui demandé (« et le SP98 ? ») ; station trouvée par commune ou code postal                                                                                                                         | aucun                 | [carburants](carburants/README.md)           |
| ⛽ **Prix des carburants au Québec** | Les prix de votre station préférée et le meilleur prix de chaque carburant autour d’un code postal, avec la station et son adresse, en dollars (ordinaire, super, diesel, un ou plusieurs) ; bannières exclues au choix (« Costco ») ; d’après la Régie de l’énergie | aucun                 | [carburants_qc](carburants_qc/README.md)     |
| 📻 **Radio**                         | Fait jouer un poste sur le miroir, par son nom (« mets France Inter ») ou au hasard dans un genre. Flux directs dès Cornelius 0.4.1, HLS dès 0.5.0                                                                                                                   | clé Radio gratuite    | [radio](radio/README.md)                     |
| 🚗 **Temps de trajet**               | L’heure d’arrivée estimée d’un trajet en voiture, avec le trafic en direct ; lieux nommés ou adresses                                                                                                                                                                | clé TomTom (gratuite) | [tempsdetrajet](tempsdetrajet/README.md)     |
| 📰 **Titres de l’actualité**         | Les premiers titres d’un journal, d’après son flux RSS ou Atom (franceinfo par défaut)                                                                                                                                                                               | aucun                 | [actu](actu/README.md)                       |
| 🚌 **Transports RTC**                | Région de Québec : le prochain autobus du RTC vers une destination, la durée du trajet et le départ suivant, selon l’horaire ; d’après Transitous                                                                                                                    | aucun                 | [rtc](rtc/README.md)                         |
| 🚇 **Transports STM**                | Région de Montréal : métro, autobus, trains et REM (STM, RTL, exo), prochain départ, durée et suivant d’après Transitous ; avis de la STM et heure réelle des autobus avec une clé STM                                                                               | clé STM facultative   | [stm](stm/README.md)                         |
| 🚌 **Transports STO**                | Région de Gatineau : autobus et Rapibus de la STO, correspondances OC Transpo vers Ottawa ; prochain départ à l’heure réelle, durée et suivant, d’après Transitous                                                                                                   | aucun                 | [sto](sto/README.md)                         |
| 🚌 **Transports STS**                | Région de Sherbrooke : le prochain autobus de la STS vers une destination, la durée du trajet et le départ suivant, selon l’horaire ; d’après Transitous                                                                                                             | aucun                 | [sts](sts/README.md)                         |
| 🏖️ **Vacances et jours fériés**      | En vacances ou pas, prochaines vacances scolaires de la zone, prochain jour férié ; affichage permanent possible                                                                                                                                                     | aucun                 | [vacances](vacances/README.md)               |
| 🚲 **Vélos en libre-service**        | Vélos (mécaniques, électriques) et places libres d’une station : Vélib’, V’Lille, Vélo’v, STAR, TBM, BIXI, àVélo… (norme GBFS)                                                                                                                                       | aucun                 | [velos](velos/README.md)                     |
| ▶️ **YouTube**                       | La dernière vidéo d’une chaîne (par défaut, Les Frères Poulain), avec ou sans les Shorts                                                                                                                                                                             | aucun                 | [youtube](youtube/README.md)                 |

Livrés avec Cornelius, et donc absents d’ici : Heure, Météo, Transports, Ragator. Voir [Les modules](https://github.com/lfpoulain/Cornelius/blob/main/docs/modules/README.md) dans Cornelius.

## 🚀 Installer

### Depuis l’administration (Cornelius 0.4.0 ou plus récent)

1. Ouvrez **Administration → Installer des modules**. Sur le dépôt officiel **cornelius-modules**, cliquez sur **Vérifier ce dépôt** si le catalogue n’est pas encore affiché.
2. Cliquez sur **Installer** pour chaque module souhaité, puis sur **Redémarrer Cornelius**.
3. Dans **Modules**, ouvrez le module. Si une clé commune est exigée, saisissez-la dans sa carte. Cliquez sur **Ajouter une source**, choisissez son propriétaire (le foyer ou une personne) et suivez la fiche du module pour compléter les réglages.

Le catalogue indique quand un module demande une version plus récente du cœur. Dans ce cas, mettez d’abord Cornelius à jour.

### Depuis un clone local (développement)

Depuis le dossier de Cornelius, clonez ce dépôt dans le dossier voisin puis redémarrez Cornelius.

```bash
git clone https://github.com/lfpoulain/cornelius-modules.git ../cornelius-modules
```

Le cœur charge tous les modules compatibles de ce dossier au démarrage. Pour le ranger ailleurs, indiquez son chemin dans le fichier `.env` de Cornelius avec `CORNELIUS_MODULES_DIR`. Les refus de chargement apparaissent sous **Modules → Module non chargé**.

> [!IMPORTANT]
> À identifiant égal, la version installée depuis le catalogue a priorité sur le clone local. Pour essayer votre copie, désinstallez ce module dans le catalogue et redémarrez Cornelius. Les sources sont conservées.

## 🔄 Mettre à jour

- Pour les modules installés depuis le **catalogue**, ouvrez **Installer des modules** et cliquez sur **Vérifier ce dépôt**, puis sur **Mettre à jour le dépôt** si une mise à jour est proposée. Si un module installé demande une version plus récente du cœur, mettez d’abord Cornelius à jour.
- Pour actualiser un **clone local**, placez-vous dans le dossier de Cornelius et lancez `git -C ../cornelius-modules pull` ou adaptez le chemin au dossier choisi.

Dans les deux cas, redémarrez Cornelius pour charger les nouvelles versions. Les sources déjà configurées sont conservées.

## 🧩 Créer un module

```sh
cp -r _template parking
```

Le gabarit `_template` est un module complet relié à un fournisseur fictif, avec ses schémas, une réponse d’exemple et ses tests. Remplacez le fournisseur, adaptez les schémas et les tests, puis vérifiez :

| Commande         | Effet                                                                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm test`       | Lance les tests de tous les modules avec le vrai cœur de Cornelius (`createTestModule` : base en mémoire, horloge réglable, réseau simulé) |
| `npm run check`  | Vérifie les types contre le contrat de Cornelius                                                                                           |
| `npm run format` | Met le code en forme, avec les règles de Cornelius                                                                                         |

Pour vérifier l’ensemble du dépôt, utilisez **Cornelius 0.5.0 ou plus récent** avec Node.js 24 (à partir de 24.2.0). Lancez `npm ci` dans le dossier de Cornelius. Les commandes ci-dessus utilisent ses outils et ne nécessitent aucune installation dans ce dépôt. Si Cornelius est ailleurs que dans `../cornelius`, indiquez son dossier dans `CORNELIUS_DIR`.

Le pas à pas complet est dans [Créer un module](docs/creer-un-module.md), et la façon de proposer un module dans [Contribuer](CONTRIBUTING.md).

## 🔗 Compatibilité

Chaque module indique la version minimale du cœur dans `minCoreVersion`. Le numéro de version du module évolue indépendamment de celui de Cornelius.

| Module | Cornelius requis |
| --- | --- |
| [Immich](immich/README.md) | 0.5.0 pour les clés par source (`perSource`) |
| [Radio](radio/README.md) | 0.4.1 pour les flux directs, 0.5.0 pour le HLS |
| [Transports STM](stm/README.md) | 0.2.0 avec clé, 0.4.0 pour les passages en temps réel avec clé, 0.4.1 pour ajouter une source sans clé |
| Autres modules de ce dépôt | 0.2.0 |

Un module dépend de Cornelius par trois alias, toujours résolus vers le Cornelius qui le charge.

| Alias                   | Contenu                                                                                                                                                                       |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `#cornelius/addons`     | Le contrat : types, `AddonCollectError`                                                                                                                                       |
| `#cornelius/validation` | La compilation des schémas JSON                                                                                                                                               |
| `#cornelius/testing`    | Pour les tests : `createTestModule` (le module dans le vrai cœur, horloge et réseau simulés), et `validateAddonDefinition`, `openDatabase`, `AddonRepository`, `AddonRuntime` |

- `apiVersion: 1` est le contrat. Il ne change qu’en cas de rupture : un module d’une autre version est refusé.
- Pour un nouveau module, choisissez `minCoreVersion` selon les [fonctions indispensables](https://github.com/lfpoulain/Cornelius/blob/main/docs/modules/reference.md#versions-et-migrations). Si le module propose un mode de fonctionnement sur un cœur plus ancien, décrivez ses limites dans sa fiche.
- Un module externe ne remplace jamais un module livré : s’il en reprend l’identifiant, il est refusé.

Les règles complètes vivent dans Cornelius, à côté du code qu’elles décrivent : [référence du contrat des modules](https://github.com/lfpoulain/Cornelius/blob/main/docs/modules/reference.md).

## 🔒 Sécurité

- 🧑‍💻 Un module s’exécute dans le serveur de Cornelius, avec les mêmes droits que lui : n’installez que des modules dont vous avez lu le code ou connaissez l’auteur.
- 🌐 Le cœur leur impose son client HTTP (adresses http(s) sans identifiants, trois redirections au plus et jamais vers une adresse non chiffrée, réponses bornées) et valide tout ce qu’ils renvoient.
- 🔑 Les clés saisies dans l’administration sont stockées dans la base locale de Cornelius. Une clé propre à la source passe avant la clé commune du module, qui passe elle-même avant la variable du fichier `.env`. Ne mettez aucune clé dans ce dépôt.

## 🧾 Services tiers

La plupart des modules lisent leurs données chez un service extérieur : une API publique, un fournisseur de données, ou un service géré par l’auteur du module lui-même. Ces services n’appartiennent ni aux Frères Poulain ni au projet Cornelius, qui ne les exploitent pas et ne les contrôlent pas.

- 🤝 **Votre relation avec le service** : sa disponibilité, ses conditions d’utilisation, ses limites, ses tarifs et sa façon de traiter vos données relèvent de son exploitant seul. En demandant une clé ou en installant le module, vous acceptez ses conditions, pas les nôtres.
- 📤 **Ce qui part chez lui** : à chaque demande, le module lui envoie ce que décrit sa fiche (votre question, vos réglages, votre adresse IP, votre clé). Lisez la fiche, et les conditions du service, avant d’installer un module.
- 🏷️ **Un module dans ce dépôt n’est pas une caution du service** : nous relisons le code du module, pas le fonctionnement du service ni ses engagements. Quand l’auteur d’un module exploite le service qu’il utilise, ou y est lié, la fiche le dit.
- 🔌 **Si le service change ou s’arrête**, le module peut cesser de fonctionner sans préavis de notre part. Un module dont le service ne répond plus, ou dont les conditions ne conviennent plus à ce dépôt, peut être retiré.

Les modules sont fournis tels quels, sans garantie, comme le précise la [licence MIT](LICENSE).

## 📚 Documentation

|                |                                                                                                                                                                      |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Écrire**     | [Créer un module](docs/creer-un-module.md) · [Fiche à remplir](_template/README.md) · [Contribuer](CONTRIBUTING.md)                                                  |
| **Le contrat** | [Référence](https://github.com/lfpoulain/Cornelius/blob/main/docs/modules/reference.md) · [Types](https://github.com/lfpoulain/Cornelius/blob/main/shared/addons.ts) |
| **Utiliser**   | [Les modules dans Cornelius](https://github.com/lfpoulain/Cornelius/blob/main/docs/modules/README.md) : sources, jetons, affichage permanent                         |
| **Suivre**     | [Historique des changements](CHANGELOG.md)                                                                                                                           |

## 📜 Licence

Les modules de ce dépôt sont sous [licence MIT](LICENSE) : utilisation, partage et modification libres, y compris pour un usage commercial, en gardant la notice du fichier `LICENSE`. Chaque auteur garde ses droits sur ce qu’il a écrit. Cornelius lui-même reste sous la [PolyForm Noncommercial License 1.0.0](https://github.com/lfpoulain/Cornelius/blob/main/LICENSE). Les données des fournisseurs gardent leur propre licence, indiquée dans la fiche de chaque module.
