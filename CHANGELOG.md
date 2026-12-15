# Historique des changements

Cette page retrace les modules ajoutés et modifiés, du plus récent au plus ancien. Chaque module suit sa propre `version`, indiquée entre parenthèses.

## Non publié

### 2026-12-15 · Compatibilité avec Cornelius 0.5.0

- **Transports STM** (1.0.1) déclare sa clé facultative. Dès Cornelius 0.4.1, l’administration permet de créer une source sans clé pour consulter les horaires. La clé reste nécessaire pour les avis et les passages en temps réel.
- **Jours fériés au Canada** (1.0.1) demande les 10 minutes de cache HTTP que le cœur autorise. Le relevé de chaque source reste valable 12 heures.
- Le guide d’installation distingue le catalogue du clone local. Les fiches et le tutoriel précisent les versions requises, les clés par source, la lecture HLS et les durées de cache.

### 2026-12-14 : Immich : clé API par profil et dernières photos

**Modifié**

- **Immich** (1.1.0), par [Ewan Berthomieu](https://github.com/ewan-berthomieu) : déclaration `perSource: true` sur la clé API Immich pour isoler une photothèque par profil reconnu devant le miroir (avec repli sur la clé du module) ; ajout du tri chronologique (`POST /api/search/metadata`, `order: 'desc'`) pour les demandes de photos récentes (« la dernière photo », « mes dernières photos »).

### 2026-11-25 : module Radio, format HLS

**Modifié**

- **Radio** (1.1.0), par [LucQuebec](https://github.com/LucQuebec) ([Jokobee™](https://jokobee.com)) : Amélioration de la gestion des erreurs pour supporter le format HLS.

### 2026-11-24 : module Radio

**Ajouté**

- Module **Radio** (`radio`, 1.0.0), par [LucQuebec](https://github.com/LucQuebec) ([Jokobee™](https://jokobee.com)) : fait jouer un poste de radio sur le miroir par l’outil de lecture (Cornelius 0.4.1), par son nom (« mets France Inter ») ou au hasard dans un genre (« trouve un poste de jazz »), d’après l’annuaire de radio.jokobee.com. Un seul poste par demande, flux audio direct en https vérifié et logo ; pays du foyer d’abord. Clé gratuite par adresse courriel (`CORNELIUS_RADIO_KEY`).

### 2026-11-20 : module Temps de trajet

**Ajouté**

- Module **Temps de trajet** (`tempsdetrajet`, 1.0.0), par [Bunchfr](https://github.com/Bunchfr) : l’heure d’arrivée estimée d’un trajet en voiture avec le trafic en direct, d’après l’API TomTom (clé gratuite, 20 000 itinéraires par mois). Départ et arrivée choisis par recherche d’adresse, points arrondis à environ 100 mètres, affichage permanent possible.

### 2026-11-20 : transports au Québec

**Ajouté**

- Bibliothèque commune **`_lib/transitous.ts`**, avec ses tests : trajets en transport en commun d’après Transitous (géocodage limité à la région, adresse substituée refusée, apostrophe droite envoyée au géocodeur ; départ arrondi à environ 100 m ; itinéraire qui arrive le plus tôt ; passages de la même ligne et direction lus par `stoptimes`, complétés par les départs des itinéraires ; noms d’arrêts dits à l’oral avec l’apostrophe typographique ; phrase et carte). Aucune donnée inventée : sans durée chez Transitous, aucune durée n’est dite ; sans passage à attraper, aucun départ n’est promis.
- Modules **Transports STO** (`sto`, 1.0.0, Gatineau : autobus et Rapibus, correspondances OC Transpo, heure réelle de la STO), **Transports STS** (`sts`, 1.0.0, Sherbrooke, selon l’horaire), **Transports RTC** (`rtc`, 1.0.0, Québec, selon l’horaire) et **Transports STM** (`stm`, 1.0.0, région métropolitaine de Montréal : STM, RTL, exo, REM ; avec la clé d’API de la STM du foyer, facultative, avis de la STM sur la ligne et heure réelle des autobus en GTFS-RT sur un cœur qui connaît `bytes()`), par [LucQuebec](https://github.com/LucQuebec), sur `_lib/transitous.ts`, sans jeton pour les trois premiers. Licences citées dans chaque fiche : conditions de Transitous, flux GTFS de chaque réseau, ODbL d’OpenStreetMap.

### 2026-11-20 : titres de l’actualité choisis par zone

**Modifié**

- **Titres de l’actualité** (1.2.0), par [LucQuebec](https://github.com/LucQuebec) ([Jokobee™](https://jokobee.com)) : le flux se choisit par la recherche assistée « Journal et zone », dans un catalogue de 47 flux essayés, classés par pays, province et région (Canada : Radio-Canada et ses 22 régions, TVA Nouvelles, Noovo Info, La Presse, Le Journal de Montréal ; France : franceinfo, Le Monde, Ouest-France, 20 Minutes, France 3 et ses 13 régions ; Suisse : RTS). La région demandée passe d’abord, puis le pays du foyer d’après son fuseau. Une adresse collée reste possible. Les sources existantes gardent leur adresse et leur nombre de titres, et le formulaire montre leur journal (`configVersion` 2).

### 2026-11-20 : module Immich

**Ajouté**

- Module **Immich** (`immich`, 1.0.0), par [Ewan Berthomieu](https://github.com/ewan-berthomieu) : souvenirs du jour (« ce jour-là ») avec repli sur une sélection aléatoire de la photothèque du foyer, et recherche sémantique de photos par mots-clés (`immich__search`), d’après une instance Immich auto-hébergée. Jours formatés dans le fuseau du foyer ; clé API Immich à déclarer.

### 2026-11-12 : module Prix des carburants au Québec

**Ajouté**

- Module **Prix des carburants au Québec** (`carburants_qc`, 1.0.0), par [LucQuebec](https://github.com/LucQuebec) ([Jokobee™](https://jokobee.com)) : les prix d’une station préférée et le meilleur prix de chaque carburant autour d’un code postal, avec le nom et l’adresse de la station (la préférée si elle est au même prix), d’après les prix déclarés à la Régie de l’énergie (Régie essence Québec, sans jeton). Un ou plusieurs carburants québécois au choix (ordinaire, super, diesel), prix dits en dollars ; « et le diesel ? » se demande à la voix. Le code postal est situé d’après les stations qui le partagent, sans géocodeur : il ne quitte pas Cornelius ; coordonnées au choix, qui priment. Bannières ou stations exclues au choix (« Costco »).

### 2026-11-12 : module Jours fériés au Canada

**Ajouté**

- Module **Jours fériés au Canada** (`feries_ca`, 1.0.0), par [LucQuebec](https://github.com/LucQuebec) ([Jokobee™](https://jokobee.com)) : le prochain jour férié et les suivants de la province ou du territoire choisi, ou du calendrier fédéral si l’employeur le suit (case à cocher), d’après canada-holidays.ca (sans jeton). Date observée quand le jour férié est reporté ; au Québec, Vendredi saint ou lundi de Pâques au choix de l’employeur ; liste de l’année en cours et de la suivante dans les données de la réponse ; compte à rebours sur le miroir, recalculé à minuit.

### 2026-11-12 : vélos en libre-service au Canada

**Modifié**

- **Vélos en libre-service** (1.2.0) : les réseaux du Canada sont proposés dans la recherche, avec ceux de France, de Belgique, de Suisse, du Luxembourg et de Monaco : àVélo (Québec), BIXI (Montréal), Accès Vélo (Saguenay), Bike Share Toronto, Mobi (Vancouver)… Les trottinettes et l’autopartage restent écartés. Par [LucQuebec](https://github.com/LucQuebec) ([Jokobee™](https://jokobee.com)).

### 2026-11-11 : module Météo Canada

**Ajouté**

- Module **Météo Canada** (`meteo_canada`, 1.0.0), par [LucQuebec](https://github.com/LucQuebec) ([Jokobee™](https://jokobee.com)) : la météo d’une ville canadienne d’après Environnement et Changement climatique Canada (API GeoMet-OGC, en français, sans jeton) : conditions actuelles, prévisions par période et avertissements en vigueur, dits à la voix et affichés en première ligne. Ville trouvée par son nom (province pour un homonyme) dans une liste réduite des 844 villes, ou par coordonnées. Icônes d’après les codes officiels : vraies icônes sur un cœur qui connaît `cardIcons`, émojis sinon. Ressenti écarté quand la source le publie absurde.

### 2026-11-08 : météo sans jeton

**Ajouté**

- Module **Météo libre** (`meteo_libre`, 1.0.0) : prévisions d’un lieu donné par sa latitude et sa longitude, de 1 à 7 jours, d’après l’API libre et gratuite Open-Meteo, sans jeton. Codes météo de l’OMM dits en français, pluie citée à partir de 40 %, vent à partir de 40 km/h ; jours dans le fuseau du foyer ; affichage permanent qui passe au lendemain à minuit. Pour un foyer sans jeton Météo Concept (module Météo livré avec Cornelius). Par Louis (NeuTroNBZh).

### 2026-11-05 : descriptions dans l’Agenda

**Modifié**

- **Agenda** (1.2.0) : la description de chaque rendez-vous peut être lue (HTML et bloc Google Meet retirés) et donnée à la voix dans les données de la réponse, sans être dite d’office ni affichée. Deux réglages par source : « Lire les descriptions », désactivé par défaut, et « Longueur des descriptions » (50 à 1 000 caractères, 300 par défaut). Les sources déjà réglées restent sans descriptions (`configVersion` 2, `dataVersion` 3).

### 2026-11-02 : module Arrêts et itinéraires

**Ajouté**

- Module **Arrêts et itinéraires** (`arrets`, 1.0.0), par [Malvu](https://github.com/Malvu) : n’importe quel arrêt de Suisse, les lignes qui le desservent et leur prochain départ, et l’itinéraire entre deux lieux avec ses changements. À la voix, l’outil `partir` donne l’heure de départ pour arriver à une heure donnée, en gardant le dernier départ utile et en annonçant la marge. La ville est facultative : vide, la recherche porte sur tout le pays. Les gares germanophones sont cherchées sous leur nom français (« Berne » donne Bern). Source : transport.opendata.ch, sans jeton.

### 2026-11-02 : module Perturbations

**Ajouté**

- Module **Perturbations** (`perturbations`, 1.0.0), par [Malvu](https://github.com/Malvu) : les annonces de trafic du hub suisse (SIRI-SX), filtrées sur les lignes et les arrêts du foyer. Une ligne peut être désignée par son numéro public ou par son exploitant (« 801:121 ») pour lever les homonymes ; seules les annonces en cours sont retenues, un flux sans annonce donne « Aucune » plutôt qu’une erreur, et un flux illisible une erreur plutôt qu’un faux « Aucune ». Jeton gratuit à déclarer. Source : opentransportdata.swiss.

### 2026-10-31 : module Dépenses OpenAI

**Ajouté**

- Module **Dépenses OpenAI** (`depenses_openai`, 1.0.0) : dépenses du mois, du jour et des 7 derniers jours lues par l’API des coûts de l’organisation (clé Admin, en lecture seule si OpenAI le propose), avec les usages les plus chers et une alerte de budget à 80 % et 100 %, sur la carte comme sur l’affichage permanent. Les avoirs sont déduits ; « rien de publié pour l’instant » pour une journée sans montant ; un relevé repris après une panne est daté. Mois et jour suivent le fuseau du foyer, rapprochés des journées UTC d’OpenAI. Auteur : tigul_one.

### 2026-10-29 : licence MIT

**Modifié**

- Le dépôt passe de la PolyForm Noncommercial License 1.0.0 à la licence MIT : usage commercial permis pour tous, auteurs compris. Les contributeurs gardent leurs droits ; la clause qui autorisait les auteurs de Cornelius à redistribuer les contributions sous d’autres conditions disparaît. Cornelius reste sous PolyForm Noncommercial.
- La fiche du gabarit gagne une section « Auteur ».

### 2026-10-20 : passage à Cornelius 0.2.0

**Modifié**

- Tous les modules (1.1.0) demandent Cornelius 0.2.0 et s’y présentent avec leur nom, leur description, leur icône et leur phrase vocale (`display`). Jours et heures suivent le fuseau du foyer (`CORNELIUS_TIMEZONE`), et non plus Paris en dur.
- **Poubelles** : les bacs forment une liste, un bac et ses jours par ligne, encombrants compris ; les sources déjà réglées sont reprises (`configVersion` 2). Sur le miroir, « Ce soir » apparaît à 17 h, et le ramassage suivant à midi et à minuit, sans attendre.
- **Agenda** : précisions à la voix (« et samedi ? », « la semaine prochaine ? ») par les arguments `debut` et `jours` ; « Agenda incomplet » quand le fichier dépasse 8 Mo ; l’affichage permanent suit le début et la fin des rendez-vous ; les liens qui redirigent (iCloud) sont suivis.
- **Prix des carburants** : carburant principal en liste déroulante, avec « Tous » ; « et le SP98 ? » à la voix (argument `carburant`), avec « Pas de sans-plomb 98 à cette station. » s’il manque ; carte « Aucun prix » pour une station qui n’en publie pas.
- **Vacances et jours fériés** : zone et jours fériés en listes déroulantes ; calendrier relu toutes les 12 heures ; l’affichage permanent change de jour à minuit.
- **Vélos en libre-service** : les fichiers d’un réseau sont partagés entre ses stations et la recherche (`cacheMs`) ; plusieurs sources ne multiplient pas les requêtes.
- **Éphéméride** : sélection relue à minuit, dans le fuseau du foyer.
- **Titres de l’actualité** et **YouTube** : les flux qui redirigent et ceux qui ne sont pas en UTF-8 sont lus ; le User-Agent est celui de Cornelius.
- `_lib/temps.ts` : jour civil, minuit suivant et heure murale dans le fuseau du foyer, changements d’heure compris.
- Gabarit, tutoriel et tests : `display`, `minCoreVersion: '0.2.0'`, tests écrits avec `createTestModule`.

### 2026-10-20

**Ajouté**

- Module **Agenda** (`agenda`, 1.0.0) : les prochains rendez-vous d’un agenda partagé par son lien iCal privé ; fuseaux, journées entières, répétitions, exceptions et annulations.
- Module **Vélos en libre-service** (`velos`, 1.0.0) : vélos et places libres d’une station, dans les réseaux GBFS 2.x et 3.0 ; réseau choisi par ville, station par nom, sans jeton.
- Module **Prix des carburants** (`carburants`, 1.0.0) : les prix d’une station d’après le flux officiel du ministère, recherche de la station par commune ou code postal, sans jeton.
- Module **Titres de l’actualité** (`actu`, 1.0.0) : les premiers titres d’un flux RSS ou Atom choisi, dans l’ordre du journal, sans jeton.
- Module **Éphéméride** (`ephemeride`, 1.0.0) : ce qui s’est passé un jour comme aujourd’hui, d’après la sélection de Wikipédia en français, l’anniversaire le plus rond d’abord.
- Module **YouTube** (`youtube`, 1.0.0) : la dernière vidéo d’une chaîne par son flux public, Shorts compris ou non, sans jeton.
- `_lib/flux.ts` : lecture des flux RSS et Atom, partagée par les modules du dépôt.
- Module **Poubelles** (`poubelles`, 1.0.0) : quel bac sortir et quand, d’après le calendrier de ramassage écrit en toutes lettres (« mercredi semaines paires », « dernier vendredi du mois »), rappel la veille au soir, sans réseau.
- Module **Vacances et jours fériés** (`vacances`, 1.0.0) : vacances scolaires des zones A, B, C et de la Corse, prochain jour férié de métropole ou d’Alsace-Moselle, sans jeton.
- Le dépôt : gabarit `_template`, tutoriel [Créer un module](docs/creer-un-module.md), commandes `test`, `check` et `format` qui utilisent les outils du Cornelius voisin.
