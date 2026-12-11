# Spotify (via Home Assistant & SpotifyPlus)

Module externe pour **Cornelius** permettant de piloter Spotify à la voix : recherche et lancement d'artistes, d'albums, de morceaux ou de playlists, lancement de votre playlist personnelle, changement d'album ou de playlist tout en gardant l'artiste ou le thème, transfert de la musique entre vos appareils, contrôle de la lecture (lecture, pause, suivant, précédent, mode aléatoire), gestion du volume et identification du titre en cours.

---

## Prérequis côté Home Assistant

Ce module ne nécessite **aucune clé API développeur Spotify** : il s'appuie directement sur votre instance Home Assistant.

1. **Compte Spotify Premium :** Indispensable pour le contrôle de la lecture à distance via l'API Spotify Connect.
2. **Intégration [SpotifyPlus](https://github.com) (via HACS) :**
   - L'intégration officielle Spotify de Home Assistant ne permet pas la recherche libre par texte. Vous devez installer **SpotifyPlus** depuis HACS et y connecter votre compte Spotify.
   - Vérifiez dans **Outils de développement → États** qu'une entité `media_player.spotify_...` est bien créée et active.
3. **Appareils Spotify Connect :** Vos ordinateurs, téléphones ou enceintes connectées doivent apparaître dans la liste des appareils de votre entité SpotifyPlus (attribut `sp_device_name` ou `source`).
4. **Jeton d'accès longue durée Home Assistant :**
   - Dans Home Assistant, cliquez sur votre **Profil** (en bas à gauche) → onglet **Sécurité**.
   - Tout en bas, dans **Jetons d'accès de longue durée**, cliquez sur **Créer un jeton**, nommez-le `Cornelius` et copiez-le.

---

## Configuration dans Cornelius

1. **Secret / Jeton :**
   - Renseignez votre jeton d'accès longue durée Home Assistant dans l'interface d'administration de Cornelius (ou via la variable d'environnement `CORNELIUS_SPOTIFY_HA_TOKEN`).
2. **Paramètres de la source :**
   - **URL de Home Assistant :** Adresse de votre serveur Home Assistant (par défaut `http://127.0.0.1:8123` si Cornelius tourne en add-on Home Assistant).
   - **Entité SpotifyPlus :** L'identifiant exact de votre lecteur (ex. `media_player.spotify_utilisateur`).
   - **Appareils de lecture :** Ajoutez un ou plusieurs appareils en indiquant pour chacun un **Nom vocal** (ex. `Salon`, `Mac mini`, `Téléphone`) et son **Nom ou ID exact dans Spotify Connect**. Le premier appareil de la liste est utilisé par défaut.

---

## Exemples de commandes vocales

- **Lancer un artiste, un album ou un morceau :**
  - _« Cornelius, mets du Daft Punk »_
  - _« Cornelius, lance l'album Discovery »_
  - _« Cornelius, joue Back in Black de AC/DC »_
- **Lancer une playlist (ou votre playlist personnelle) :**
  - _« Cornelius, mets ma playlist »_ _(recherche en priorité dans vos playlists favorites Spotify contenant votre prénom)_
  - _« Cornelius, mets la playlist Chill »_
- **Changer d'album ou de playlist tout en gardant le thème :**
  - _« Cornelius, change d'album »_ / _« Mets un autre album »_ _(passe à l'album suivant du même artiste)_
  - _« Cornelius, autre playlist »_ / _« Change de playlist »_ _(passe à la playlist suivante sur le même thème)_
- **Basculer vers un autre appareil :**
  - _« Cornelius, bascule Spotify sur le salon »_
  - _« Cornelius, mets la musique sur le Mac mini »_
- **Contrôler la lecture et le mode aléatoire :**
  - _« Mets la musique en pause »_, _« Reprends la lecture »_, _« Morceau suivant »_, _« Remets la chanson d'avant »_
  - _« Active le mode aléatoire »_, _« Désactive le mode aléatoire »_
- **Gérer le volume :**
  - _« Mets le volume Spotify à 50 % »_, _« Monte le son »_, _« Baisse le volume »_
- **Connaître le titre en cours :**
  - _« C'est quoi cette chanson ? »_
