# Spotify (via Home Assistant & SpotifyPlus)

Module externe pour **Cornelius** permettant de piloter Spotify à la voix : recherche et lancement d'artistes, d'albums, de morceaux ou de playlists, contrôle de la lecture (lecture, pause, suivant, précédent), gestion du volume et identification du titre en cours.

---

## Prérequis côté Home Assistant

Ce module ne nécessite **aucune clé API développeur Spotify** : il s'appuie directement sur votre instance Home Assistant.

1. **Compte Spotify Premium :** Indispensable pour le contrôle de la lecture à distance via l'API Spotify Connect.
2. **Intégration [SpotifyPlus](https://github.com) (via HACS) :**
   * L'intégration officielle Spotify de Home Assistant ne permet pas la recherche libre par texte. Vous devez installer **SpotifyPlus** depuis HACS et y connecter votre compte Spotify.
   * Vérifiez dans **Outils de développement → États** qu'une entité `media_player.spotify_...` est bien créée et active.
3. **Appareil Spotify Connect :** Votre ordinateur, téléphone ou enceinte connectée doit être visible dans l'attribut `sp_device_name` (ou `source`) de votre entité SpotifyPlus.
4. **Jeton d'accès longue durée Home Assistant :**
   * Dans Home Assistant, cliquez sur votre **Profil** (en bas à gauche) → onglet **Sécurité**.
   * Tout en bas, dans **Jetons d'accès de longue durée**, cliquez sur **Créer un jeton**, nommez-le `Cornelius` et copiez-le.

---

## Configuration dans Cornelius

1. **Secret / Jeton :**
   * Renseignez votre jeton d'accès longue durée Home Assistant dans l'interface d'administration de Cornelius (ou via la variable d'environnement `CORNELIUS_SPOTIFY_HA_TOKEN`).
2. **Paramètres de la source :**
   * **URL de Home Assistant :** Adresse de votre serveur Home Assistant (par défaut `http://127.0.0.1:8123` si Cornelius tourne en add-on Home Assistant).
   * **Entité SpotifyPlus :** L'identifiant exact de votre lecteur (ex. `media_player.spotify_utilisateur`).
   * **Appareil de lecture par défaut (`device_id`) :** Le nom exact de votre lecteur Spotify Connect (ex. `Mac mini`, `Enceinte Salon`).

---

## Exemples de commandes vocales

* **Lancer un artiste :** *« Cornelius, mets du Daft Punk »*
* **Lancer un album :** *« Cornelius, lance l'album Discovery »*
* **Lancer un morceau précis :** *« Cornelius, joue Back in Black de AC/DC »*
* **Lancer une playlist :** *« Cornelius, mets ma playlist Chill »*
* **Contrôler la lecture :** *« Mets la musique en pause »*, *« Reprends la lecture »*, *« Morceau suivant »*, *« Remets la chanson d'avant »*
* **Gérer le volume :** *« Mets le volume Spotify à 50 % »*, *« Monte le son »*, *« Baisse le volume »*
* **Connaître le titre en cours :** *« C'est quoi cette chanson ? »*
