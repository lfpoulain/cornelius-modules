import {
  AddonCollectError,
  type AddonCollectContext,
  type AddonDefinition,
  type AddonPresentation,
  type ModuleSnapshot,
} from '#cornelius/addons';
import configSchema from './config.schema.json' with { type: 'json' };
import dataSchema from './data.schema.json' with { type: 'json' };

type SpotifyDeviceEntry = {
  label: string;
  deviceId: string;
};

type SpotifyConfig = {
  haUrl: string;
  entityId: string;
  devices: SpotifyDeviceEntry[];
};

type SpotifyData = {
  statusText: string;
  lastAction: string | null;
  trackTitle: string | null;
  artist: string | null;
  album: string | null;
  activeDevice: string | null;
  lastQuery: string | null;
  lastCategory: string | null;
  lastArtist: string | null;
  resultIndex: number;
};

type Context = AddonCollectContext<SpotifyConfig>;

type SpotifySearchItem = {
  name?: string;
  uri?: string;
  album?: { name?: string };
  artists?: Array<{ name?: string }>;
};

type NowPlayingInfo = {
  isPlaying: boolean;
  trackTitle: string | null;
  artist: string | null;
  album: string | null;
  activeDevice: string | null;
  volumePercent: number | null;
};

/** Normalise un texte (minuscules, sans accents) pour comparer souplement les noms. */
function normaliserTexte(texte: string): string {
  return texte
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/gu, '')
    .toLowerCase()
    .trim();
}

/** Trouve l'identifiant Spotify Connect correspondant au nom vocal demandé. */
function resoudreAppareil(
  devices: SpotifyDeviceEntry[],
  demande: string,
): SpotifyDeviceEntry | null {
  const needle = normaliserTexte(demande).replace(
    /^(?:sur|vers|dans|le|la|les|l'|mon|ma|enceinte|appareil)\s+/iu,
    '',
  );
  if (!needle) return null;

  const exact = devices.find(
    (d) => normaliserTexte(d.label) === needle || normaliserTexte(d.deviceId) === needle,
  );
  if (exact) return exact;

  return (
    devices.find(
      (d) =>
        normaliserTexte(d.label).includes(needle) ||
        needle.includes(normaliserTexte(d.label)) ||
        normaliserTexte(d.deviceId).includes(needle),
    ) ?? null
  );
}

/** Nettoie la demande vocale tout en préservant les articles étrangers (The, Die, Das...). */
function nettoyerDemande(query: string): string {
  const texte = query.replace(/\s+/gu, ' ').trim();
  const sansVerbe = texte.replace(
    /^(?:fais(?:-moi)? jouer|joue(?:r|-moi)?|mets?(?:-moi)?|mettre|lance(?:r|-moi)?|écoute(?:r)?|ouvre|allume|démarre|passe(?:-moi)?)\s+/iu,
    '',
  );
  const sansType = sansVerbe.replace(
    /^(?:l'album|album|la chanson|chanson|le titre|titre|le morceau|morceau|le groupe|groupe|la playlist|ma playlist|playlist|la musique)\s+(?:de\s+|d')?/iu,
    '',
  );
  return (sansType || sansVerbe || texte).trim();
}

/** Détecte si la requête combine un titre et un artiste ("Sonne de Rammstein", "Creep by Radiohead"). */
function analyserTitreEtArtiste(query: string): { isTrackWithArtist: boolean; cleaned: string } {
  const match = query.match(/^(.+?)\s+(?:de|par|by|von|-)\s+(.+)$/iu);
  if (match?.[1] && match?.[2]) {
    return {
      isTrackWithArtist: true,
      cleaned: `${match[1].trim()} ${match[2].trim()}`,
    };
  }
  return { isTrackWithArtist: false, cleaned: query };
}

/** Attribue un score de pertinence pour éviter les karaokés, reprises et homonymes. */
function scorerResultatSpotify(item: SpotifySearchItem, cibleNorm: string): number {
  const nomNorm = normaliserTexte(item.name ?? '');
  if (!nomNorm) return -100;

  let score = 0;
  if (nomNorm === cibleNorm) score += 100;
  else if (nomNorm.startsWith(cibleNorm)) score += 50;
  else if (nomNorm.includes(cibleNorm)) score += 25;

  const motsParasites = /\b(?:karaoke|tribute|cover|made famous by|instrumental|version)\b/iu;
  if (motsParasites.test(nomNorm) && !motsParasites.test(cibleNorm)) {
    score -= 80;
  }

  return score;
}
/** Calcule le pourcentage de volume cible (0 à 100) selon la demande vocale et le volume actuel. */
function calculerVolumeCible(query: string, currentVolume: number | null): number {
  const match = query.match(/(\d{1,3})/);
  if (match?.[1]) {
    const val = Number.parseInt(match[1], 10);
    return Math.max(0, Math.min(100, val));
  }
  const base = currentVolume ?? 50;
  if (/baisse|diminue|moins|doucement|rédui/iu.test(query)) {
    return Math.max(0, base - 15);
  }
  if (/monte|augmente|plus|fort/iu.test(query)) {
    return Math.min(100, base + 15);
  }
  if (/coupe|muet|silence|zéro|zero/iu.test(query)) {
    return 0;
  }
  return base;
}

/** Détermine si le mode aléatoire doit être activé (true) ou désactivé (false). */
function detecterEtatShuffle(query: string): boolean {
  if (/désactive|desactive|arrête|arrete|coupe|enlève|enleve|stop|off|non|sans/iu.test(query)) {
    return false;
  }
  return true;
}

/** Récupère les attributs dynamiques en cours depuis Home Assistant. */
async function getNowPlaying(
  context: Context,
  token: string,
  fallbackDevice: string,
): Promise<NowPlayingInfo> {
  const baseUrl = context.config.haUrl.replace(/\/$/, '');
  const url = `${baseUrl}/api/states/${encodeURIComponent(context.config.entityId)}`;

  try {
    const response = await context.http.fetch({
      url,
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
      signal: context.signal,
      timeoutMs: 4_000,
      maxBytes: 64 * 1024,
    });
    if (response.status !== 200) {
      return {
        isPlaying: false,
        trackTitle: null,
        artist: null,
        album: null,
        activeDevice: fallbackDevice,
        volumePercent: null,
      };
    }
    const stateObj = response.json() as {
      state?: string;
      attributes?: {
        media_title?: string;
        media_artist?: string;
        media_album_name?: string;
        source?: string;
        sp_device_name?: string;
        volume_level?: number;
      };
    };
    const attr = stateObj?.attributes;
    const rawVol = typeof attr?.volume_level === 'number' ? attr.volume_level : null;

    return {
      isPlaying: stateObj?.state === 'playing',
      trackTitle:
        typeof attr?.media_title === 'string' && attr.media_title ? attr.media_title : null,
      artist:
        typeof attr?.media_artist === 'string' && attr.media_artist ? attr.media_artist : null,
      album:
        typeof attr?.media_album_name === 'string' && attr.media_album_name
          ? attr.media_album_name
          : null,
      activeDevice:
        (typeof attr?.sp_device_name === 'string' && attr.sp_device_name) ||
        (typeof attr?.source === 'string' && attr.source) ||
        fallbackDevice,
      volumePercent: rawVol !== null ? Math.round(rawVol * 100) : null,
    };
  } catch {
    return {
      isPlaying: false,
      trackTitle: null,
      artist: null,
      album: null,
      activeDevice: fallbackDevice,
      volumePercent: null,
    };
  }
}

/** Appelle un service Home Assistant (avec retour optionnel). */
async function callHaService(
  context: Context,
  token: string,
  domain: string,
  service: string,
  payload: Record<string, unknown>,
  returnResponse = false,
): Promise<unknown> {
  const baseUrl = context.config.haUrl.replace(/\/$/, '');
  const querySuffix = returnResponse ? '?return_response' : '';
  const url = `${baseUrl}/api/services/${domain}/${service}${querySuffix}`;

  const response = await context.http.fetch({
    url,
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
    signal: context.signal,
    timeoutMs: 6_000,
    maxBytes: 256 * 1024,
  });

  if (response.status === 401 || response.status === 403) {
    throw new AddonCollectError('auth', 'Jeton Home Assistant refusé.');
  }
  if (response.status === 404) {
    throw new AddonCollectError('not_found', `Service ${domain}.${service} introuvable.`);
  }
  if (response.status >= 500) {
    throw new AddonCollectError('unavailable', 'Home Assistant indisponible.', true);
  }
  if (response.status !== 200) {
    throw new AddonCollectError('upstream', `Erreur Home Assistant (${response.status}).`);
  }

  try {
    return response.json();
  } catch {
    return null;
  }
}

let cachedFavPlaylists: { expiresAt: number; items: SpotifySearchItem[] } = {
  expiresAt: 0,
  items: [],
};

/** Cherche d'abord dans les playlists personnelles/favorites (avec cache de 5 min). */
async function searchUserFavoritePlaylists(
  context: Context,
  token: string,
  keyword: string,
): Promise<SpotifySearchItem[]> {
  const needle = normaliserTexte(keyword);
  if (!needle) return [];

  if (Date.now() < cachedFavPlaylists.expiresAt && cachedFavPlaylists.items.length > 0) {
    return cachedFavPlaylists.items.filter(
      (item) => typeof item.name === 'string' && normaliserTexte(item.name).includes(needle),
    );
  }

  try {
    const res = (await callHaService(
      context,
      token,
      'spotifyplus',
      'get_playlist_favorites',
      {
        entity_id: context.config.entityId,
        limit: 50,
      },
      true,
    )) as {
      service_response?: { result?: { items?: SpotifySearchItem[] } };
      response?: Record<string, { result?: { items?: SpotifySearchItem[] } }>;
    } | null;

    const allFavs =
      res?.service_response?.result?.items ??
      res?.response?.['spotifyplus.get_playlist_favorites']?.result?.items ??
      [];

    if (allFavs.length > 0) {
      cachedFavPlaylists = {
        expiresAt: Date.now() + 5 * 60_000,
        items: allFavs,
      };
    }

    return allFavs.filter(
      (item) => typeof item.name === 'string' && normaliserTexte(item.name).includes(needle),
    );
  } catch {
    return [];
  }
}

async function collect(context: Context) {
  const token = context.secret('haToken')?.trim();
  if (!token) {
    throw new AddonCollectError(
      'config_invalid',
      'Jeton Home Assistant absent : renseignez-le dans les secrets du module.',
    );
  }

  const configuredDevices = Array.isArray(context.config.devices) ? context.config.devices : [];
  const defaultDeviceId = configuredDevices[0]?.deviceId ?? '';

  const prev = (context as { previous?: { data?: Partial<SpotifyData> } }).previous?.data;
  const prevQuery = typeof prev?.lastQuery === 'string' ? prev.lastQuery : null;
  const prevCategory = typeof prev?.lastCategory === 'string' ? prev.lastCategory : 'playlist';
  const prevArtist = typeof prev?.lastArtist === 'string' ? prev.lastArtist : null;
  const prevIndex = typeof prev?.resultIndex === 'number' ? prev.resultIndex : 0;
  const prevTrack = typeof prev?.trackTitle === 'string' ? prev.trackTitle : null;
  const prevAlbum = typeof prev?.album === 'string' ? prev.album : null;
  const prevDevice =
    typeof prev?.activeDevice === 'string' && prev.activeDevice
      ? prev.activeDevice
      : defaultDeviceId;

  const rawAction = typeof context.args?.action === 'string' ? context.args.action : null;
  const rawQuery = typeof context.query === 'string' ? context.query.trim() : '';

  if (!rawAction && !rawQuery) {
    const current = await getNowPlaying(context, token, prevDevice);
    return {
      data: {
        statusText: current.trackTitle ?? 'Prêt : demandez un artiste, un album ou un titre.',
        lastAction: null,
        trackTitle: current.trackTitle,
        artist: current.artist,
        album: current.album,
        activeDevice: current.activeDevice,
        lastQuery: prevQuery,
        lastCategory: prevCategory,
        lastArtist: current.artist ?? prevArtist,
        resultIndex: prevIndex,
      },
      source: { provider: 'spotifyplus', sourceId: context.config.entityId },
    };
  }

  const validActions = [
    'search',
    'another',
    'transfer',
    'play',
    'pause',
    'next',
    'previous',
    'volume',
    'shuffle',
    'info',
  ];
  const action = rawAction && validActions.includes(rawAction) ? rawAction : 'search';
  const { entityId } = context.config;
  const targetDeviceId = prevDevice || defaultDeviceId;

  if (action === 'transfer') {
    const matched = resoudreAppareil(configuredDevices, rawQuery);
    if (!matched || !matched.deviceId) {
      const disponibles = configuredDevices.map((d) => d.label).join(', ');
      throw new AddonCollectError(
        'not_found',
        disponibles
          ? `Appareil « ${rawQuery} » introuvable. Appareils configurés : ${disponibles}.`
          : 'Aucun appareil de lecture configuré dans le module Spotify.',
      );
    }
    const currentBefore = await getNowPlaying(context, token, prevDevice);
    await callHaService(context, token, 'spotifyplus', 'player_transfer_playback', {
      entity_id: entityId,
      device_id: matched.deviceId,
      play: currentBefore.isPlaying,
    });
    return {
      data: {
        statusText: `Lecture Spotify basculée sur ${matched.label}.`,
        lastAction: 'transfer',
        trackTitle: currentBefore.trackTitle,
        artist: currentBefore.artist,
        album: currentBefore.album,
        activeDevice: matched.deviceId,
        lastQuery: prevQuery,
        lastCategory: prevCategory,
        lastArtist: currentBefore.artist ?? prevArtist,
        resultIndex: prevIndex,
      },
      source: { provider: 'spotifyplus', sourceId: entityId },
    };
  }

  if (action === 'info') {
    const current = await getNowPlaying(context, token, targetDeviceId);
    let infoText = "Aucune musique n'est en cours de lecture sur Spotify.";
    if (current.trackTitle) {
      infoText = `C'est ${current.trackTitle}`;
      if (current.artist) infoText += ` de ${current.artist}`;
      if (current.album) infoText += `, sur l'album ${current.album}`;
      infoText += '.';
    }
    return {
      data: {
        statusText: infoText,
        lastAction: 'info',
        trackTitle: current.trackTitle,
        artist: current.artist,
        album: current.album,
        activeDevice: current.activeDevice,
        lastQuery: prevQuery,
        lastCategory: prevCategory,
        lastArtist: current.artist ?? prevArtist,
        resultIndex: prevIndex,
      },
      source: { provider: 'spotifyplus', sourceId: entityId },
    };
  }

  if (action === 'volume') {
    const hasExplicitPercent = /(\d{1,3})/.test(rawQuery);
    const currentVolume = hasExplicitPercent
      ? null
      : (await getNowPlaying(context, token, targetDeviceId)).volumePercent;
    const targetVolume = calculerVolumeCible(rawQuery, currentVolume);

    void callHaService(context, token, 'spotifyplus', 'player_set_volume_level', {
      entity_id: entityId,
      device_id: targetDeviceId,
      volume_level: targetVolume,
    }).catch(() => {});
    return {
      data: {
        statusText: `Volume Spotify réglé à ${targetVolume} %.`,
        lastAction: 'volume',
        trackTitle: prevTrack,
        artist: prevArtist,
        album: prevAlbum,
        activeDevice: targetDeviceId,
        lastQuery: prevQuery,
        lastCategory: prevCategory,
        lastArtist: prevArtist,
        resultIndex: prevIndex,
      },
      source: { provider: 'spotifyplus', sourceId: entityId },
    };
  }

  if (action === 'shuffle') {
    const shuffleState = detecterEtatShuffle(rawQuery);
    void callHaService(context, token, 'spotifyplus', 'player_set_shuffle_mode', {
      entity_id: entityId,
      device_id: targetDeviceId,
      state: shuffleState,
    }).catch(() => {});
    return {
      data: {
        statusText: shuffleState
          ? 'Mode aléatoire activé sur Spotify.'
          : 'Mode aléatoire désactivé sur Spotify.',
        lastAction: 'shuffle',
        trackTitle: prevTrack,
        artist: prevArtist,
        album: prevAlbum,
        activeDevice: targetDeviceId,
        lastQuery: prevQuery,
        lastCategory: prevCategory,
        lastArtist: prevArtist,
        resultIndex: prevIndex,
      },
      source: { provider: 'spotifyplus', sourceId: entityId },
    };
  }

  if (action === 'pause') {
    void callHaService(context, token, 'spotifyplus', 'player_media_pause', {
      entity_id: entityId,
      device_id: targetDeviceId,
    }).catch(() => {});
    return {
      data: {
        statusText: 'Musique mise en pause sur Spotify.',
        lastAction: 'pause',
        trackTitle: prevTrack,
        artist: prevArtist,
        album: prevAlbum,
        activeDevice: targetDeviceId,
        lastQuery: prevQuery,
        lastCategory: prevCategory,
        lastArtist: prevArtist,
        resultIndex: prevIndex,
      },
      source: { provider: 'spotifyplus', sourceId: entityId },
    };
  }

  if (action === 'play') {
    void callHaService(context, token, 'spotifyplus', 'player_transfer_playback', {
      entity_id: entityId,
      device_id: targetDeviceId,
      play: true,
    }).catch(() => {});
    return {
      data: {
        statusText: 'Lecture reprise sur Spotify.',
        lastAction: 'play',
        trackTitle: prevTrack,
        artist: prevArtist,
        album: prevAlbum,
        activeDevice: targetDeviceId,
        lastQuery: prevQuery,
        lastCategory: prevCategory,
        lastArtist: prevArtist,
        resultIndex: prevIndex,
      },
      source: { provider: 'spotifyplus', sourceId: entityId },
    };
  }

  if (action === 'next') {
    void callHaService(context, token, 'spotifyplus', 'player_media_skip_next', {
      entity_id: entityId,
      device_id: targetDeviceId,
    }).catch(() => {});
    return {
      data: {
        statusText: 'Passage au morceau suivant.',
        lastAction: 'next',
        trackTitle: null,
        artist: prevArtist,
        album: prevAlbum,
        activeDevice: targetDeviceId,
        lastQuery: prevQuery,
        lastCategory: prevCategory,
        lastArtist: prevArtist,
        resultIndex: prevIndex,
      },
      source: { provider: 'spotifyplus', sourceId: entityId },
    };
  }

  if (action === 'previous') {
    void callHaService(context, token, 'spotifyplus', 'player_media_skip_previous', {
      entity_id: entityId,
      device_id: targetDeviceId,
    }).catch(() => {});
    return {
      data: {
        statusText: 'Retour au morceau précédent.',
        lastAction: 'previous',
        trackTitle: null,
        artist: prevArtist,
        album: prevAlbum,
        activeDevice: targetDeviceId,
        lastQuery: prevQuery,
        lastCategory: prevCategory,
        lastArtist: prevArtist,
        resultIndex: prevIndex,
      },
      source: { provider: 'spotifyplus', sourceId: entityId },
    };
  }
  const isAnother = action === 'another';
  const rawType = typeof context.args?.categorie === 'string' ? context.args.categorie : null;

  let category =
    rawType && ['artist', 'album', 'playlist', 'track'].includes(rawType)
      ? rawType
      : isAnother
        ? prevCategory
        : 'artist';

  let cleanedQuery: string | null = null;
  let rememberedArtist: string | null = prevArtist;

  if (isAnother) {
    if (category === 'album' || /album/iu.test(rawQuery)) {
      category = 'album';
      const targetArtist = prevArtist ?? prevQuery;
      cleanedQuery = targetArtist;
      rememberedArtist = targetArtist;
    } else if (category === 'playlist' || /playlist/iu.test(rawQuery)) {
      category = 'playlist';
      cleanedQuery = prevQuery;
    } else {
      cleanedQuery = prevQuery ?? prevArtist;
    }
  } else if (rawQuery) {
    const baseClean = nettoyerDemande(rawQuery);
    const parsed = analyserTitreEtArtiste(baseClean);
    cleanedQuery = parsed.cleaned;
    if (parsed.isTrackWithArtist && !rawType) {
      category = 'track';
    }
  }

  if (!cleanedQuery) {
    return {
      data: {
        statusText: isAnother
          ? "Aucune recherche récente à changer : demande d'abord une playlist, un album ou un artiste."
          : "Précise le nom de l'artiste, de l'album, du morceau ou de la playlist.",
        lastAction: 'error',
        trackTitle: null,
        artist: null,
        album: null,
        activeDevice: targetDeviceId,
        lastQuery: prevQuery,
        lastCategory: prevCategory,
        lastArtist: prevArtist,
        resultIndex: prevIndex,
      },
      source: { provider: 'spotifyplus', sourceId: entityId },
    };
  }

  const sameTopic = isAnother && cleanedQuery === prevQuery && category === prevCategory;
  const targetIndex = sameTopic ? prevIndex + 1 : isAnother ? 1 : 0;
  const searchLimit = isAnother ? Math.min(20, targetIndex + 5) : 5;

  const searchServiceMap: Record<string, string> = {
    artist: 'search_artists',
    album: 'search_albums',
    playlist: 'search_playlists',
    track: 'search_tracks',
  };

  async function executerRechercheSpotify(
    cat: string,
    critere: string,
  ): Promise<SpotifySearchItem[]> {
    const serviceName = searchServiceMap[cat] ?? 'search_artists';
    const serviceKey = `spotifyplus.${serviceName}`;

    const searchPromise = callHaService(
      context,
      token,
      'spotifyplus',
      serviceName,
      {
        entity_id: entityId,
        criteria: critere,
        limit: searchLimit,
      },
      true,
    ) as Promise<{
      service_response?: { result?: { items?: SpotifySearchItem[] } };
      response?: Record<string, { result?: { items?: SpotifySearchItem[] } }>;
    } | null>;

    if (cat === 'playlist') {
      const [favs, publicRes] = await Promise.all([
        searchUserFavoritePlaylists(context, token, critere),
        searchPromise,
      ]);
      if (favs.length > 0) return favs;
      return (
        publicRes?.service_response?.result?.items ??
        publicRes?.response?.[serviceKey]?.result?.items ??
        []
      );
    }

    const searchResponse = await searchPromise;
    return (
      searchResponse?.service_response?.result?.items ??
      searchResponse?.response?.[serviceKey]?.result?.items ??
      []
    );
  }

  let items = await executerRechercheSpotify(category, cleanedQuery);

  if (items.length === 0 && !isAnother) {
    const fallbackCategory = category === 'artist' ? 'track' : 'artist';
    const fallbackItems = await executerRechercheSpotify(fallbackCategory, cleanedQuery);
    if (fallbackItems.length > 0) {
      items = fallbackItems;
      category = fallbackCategory;
    }
  }

  if (items.length === 0) {
    throw new AddonCollectError(
      'not_found',
      `Aucun résultat trouvé sur Spotify pour « ${cleanedQuery} ».`,
    );
  }

  let effectiveIndex = items[targetIndex] ? targetIndex : 0;
  if (!isAnother && items.length > 1) {
    const cibleNorm = normaliserTexte(cleanedQuery);
    let bestIdx = 0;
    let bestScore = -Infinity;
    for (let i = 0; i < items.length; i++) {
      const sc = scorerResultatSpotify(items[i]!, cibleNorm);
      if (sc > bestScore) {
        bestScore = sc;
        bestIdx = i;
      }
    }
    effectiveIndex = bestIdx;
  }

  const found = items[effectiveIndex]!;
  if (!found.uri) {
    throw new AddonCollectError(
      'not_found',
      `Aucun résultat valide trouvé sur Spotify pour « ${cleanedQuery} ».`,
    );
  }

  const foundName = found.name ?? cleanedQuery;
  const artistName = found.artists?.[0]?.name ?? null;
  const albumName = category === 'album' ? foundName : (found.album?.name ?? null);

  if (category === 'artist') {
    rememberedArtist = foundName;
  } else if (artistName) {
    rememberedArtist = artistName;
  }

  if (category === 'track') {
    void callHaService(context, token, 'spotifyplus', 'player_media_play_tracks', {
      entity_id: entityId,
      device_id: targetDeviceId,
      uris: found.uri,
    }).catch(() => {});
  } else {
    void callHaService(context, token, 'spotifyplus', 'player_media_play_context', {
      entity_id: entityId,
      device_id: targetDeviceId,
      context_uri: found.uri,
    }).catch(() => {});
  }


  let statusText = `Lecture de ${foundName} lancée sur Spotify.`;
  if (category === 'artist') {
    statusText = `Lecture de l'artiste ${foundName} lancée sur Spotify.`;
  } else if (category === 'album') {
    statusText = artistName
      ? `Lecture de l'album ${foundName} de ${artistName} lancée sur Spotify.`
      : `Lecture de l'album ${foundName} lancée sur Spotify.`;
  } else if (category === 'playlist') {
    statusText = `Lecture de la playlist ${foundName} lancée sur Spotify.`;
  } else if (category === 'track') {
    statusText = artistName
      ? `Lecture du titre ${foundName} de ${artistName} lancée sur Spotify.`
      : `Lecture du titre ${foundName} lancée sur Spotify.`;
  }

  return {
    data: {
      statusText,
      lastAction: action,
      trackTitle: foundName,
      artist: artistName ?? (category === 'artist' ? foundName : null),
      album: albumName,
      activeDevice: targetDeviceId,
      lastQuery: cleanedQuery,
      lastCategory: category,
      lastArtist: rememberedArtist,
      resultIndex: effectiveIndex,
    },
    source: { provider: 'spotifyplus', sourceId: entityId },
  };
}
function present(snapshot: ModuleSnapshot<SpotifyData>): AddonPresentation {
  const data = snapshot.data;
  if (!data) throw new Error('Aucune donnée Spotify.');

  const cardItems: Array<{ label: string; value: string }> = [];
  if (data.artist) {
    cardItems.push({ label: 'Artiste', value: data.artist });
  }
  if (data.album) {
    cardItems.push({ label: 'Album', value: data.album });
  }
  if (data.activeDevice) {
    cardItems.push({ label: 'Appareil', value: data.activeDevice });
  }

  return {
    title: 'Spotify',
    primaryValue: data.trackTitle ?? data.statusText,
    subtitle: data.lastAction ? data.statusText : 'En cours sur Spotify',
    description: null,
    items: cardItems,
    summary: data.statusText,
    sources: ['spotify'],
  };
}

const addon: AddonDefinition<SpotifyConfig, SpotifyData> = {
  id: 'spotify',
  apiVersion: 1,
  version: '2.9.0',
  minCoreVersion: '0.2.0',
  sourceLabel: 'Spotify (via SpotifyPlus)',
  display: {
    name: 'Spotify',
    description: 'Pilote Spotify à la voix via Home Assistant et SpotifyPlus.',
    icon: 'music',
    keywords: [
      'spotify',
      'musique',
      'chanson',
      'morceau',
      'artiste',
      'album',
      'playlist',
      'écoute',
      'lance',
      'mets',
      'pause',
      'reprends',
      'suivant',
      'précédent',
      'volume',
      'son',
      'augmente',
      'baisse',
      'coupe',
      'muet',
      'titre',
      'autre',
      'change',
      'aléatoire',
      'shuffle',
      'bascule',
      'appareil',
      'enceinte',
    ],
    example: { label: 'Spotify Maison', ref: 'spotify' },
    spoken: { head: 'la musique', repeats: ['spotify', 'musique'] },
  },
  secrets: [
    {
      name: 'haToken',
      env: 'CORNELIUS_SPOTIFY_HA_TOKEN',
      label: "un jeton d'accès longue durée Home Assistant",
      url: 'https://home-assistant.io',
      note: 'profil Home Assistant → Sécurité',
    },
  ],
  configVersion: 1,
  configSchema,
  configDefaults: {
    haUrl: 'http://127.0.0.1:8123',
    entityId: 'media_player.spotify',
    devices: [{ label: 'Principal', deviceId: '' }],
  },
  dataVersion: 1,
  dataSchema,
  freshMs: 30_000,
  tools: [
    {
      name: 'control',
      description:
        'Piloter Spotify : lancer un artiste, un album, un morceau ou une playlist, lancer la playlist personnelle de la personne qui parle (« mets ma playlist » -> mettre son prénom en query), changer de playlist ou d’album en gardant le thème ou l’artiste, basculer la lecture sur un autre appareil ou enceinte, contrôler la lecture (pause, play, suivant, précédent), activer ou désactiver le mode aléatoire, régler le volume, ou dire quelle chanson passe actuellement. ' +
        'IMPORTANT : pour les noms d’artistes, d’albums ou de titres étrangers (anglais, allemand, etc.), corrige systématiquement la transcription phonétique française vers l’orthographe exacte originale avant d’appeler l’outil. ' +
        'Exemples : « mets du Daft Punk » -> action="search", categorie="artist", query="Daft Punk" ; ' +
        '« mets Ram chtaille » -> action="search", categorie="artist", query="Rammstein" ; ' +
        '« joue Ze kioure » -> action="search", categorie="artist", query="The Cure" ; ' +
        '« mets ma playlist » (dit par Maxime) -> action="search", categorie="playlist", query="Maxime" ; ' +
        '« lance l’album Discovery » -> action="search", categorie="album", query="Discovery" ; ' +
        '« change d’album » ou « autre album » -> action="another", categorie="album", query="album" ; ' +
        '« autre playlist » ou « change de playlist » -> action="another", categorie="playlist", query="playlist" ; ' +
        '« bascule Spotify sur le salon » ou « mets la musique sur le téléphone » -> action="transfer", query="salon" ; ' +
        '« active le mode aléatoire » -> action="shuffle", query="active" ; ' +
        '« désactive le mode aléatoire » -> action="shuffle", query="desactive" ; ' +
        '« mets le volume à 50 % » -> action="volume", query="50" ; ' +
        '« remets la chanson d’avant » -> action="previous", query="previous" ; ' +
        '« c’est quoi cette chanson ? » -> action="info", query="info".',
      parameters: {
        type: 'object',
        additionalProperties: false,
        required: ['instanceRef', 'query'],
        properties: {
          instanceRef: { type: ['string', 'null'] },
          query: {
            type: 'string',
            description:
              "Nom propre de l'artiste, de l'album, du morceau ou de la playlist (ou le prénom de l'interlocuteur s'il dit 'ma playlist'), nom de l'appareil cible (pour transfer), 'album' ou 'playlist' (pour another), 'active' ou 'desactive' (pour shuffle), niveau ou direction du volume comme '50', 'monte' ou 'baisse' (pour volume), ou 'pause', 'play', 'next', 'previous', 'info'. " +
              "RÈGLE OBLIGATOIRE lorsque action='search' : corrige impérativement les déformations phonétiques de la reconnaissance vocale française vers l'orthographe originale exacte en anglais, allemand ou langue d'origine avant d'appeler l'outil (ex: 'Ram chtaille' -> 'Rammstein', 'Ze kioure' -> 'The Cure', 'Dépêche Mode' -> 'Depeche Mode', 'Kraftverk' -> 'Kraftwerk', 'Di Ertse' -> 'Die Ärzte', 'Aïron Maïden' -> 'Iron Maiden'). Ne mets aucun verbe ni mot parasite.",
          },
        },
      },
      query: { maxLength: 100 },
      arguments: {
        action: {
          type: 'string',
          enum: [
            'search',
            'another',
            'transfer',
            'play',
            'pause',
            'next',
            'previous',
            'volume',
            'shuffle',
            'info',
          ],
          description:
            'Action : search, another, transfer, play, pause, next, previous, volume, shuffle ou info.',
        },
        categorie: {
          type: 'string',
          enum: ['artist', 'album', 'playlist', 'track'],
          description: 'Categorie de recherche : artist, album, track ou playlist.',
        },
      },
    },
  ],
  collect,
  ambient: {
    present(snapshot) {
      const data = snapshot.data;
      if (!data) throw new Error('Aucune donnée Spotify.');
      return {
        layout: 'metric',
        title: 'Spotify',
        value: data.trackTitle ?? data.statusText,
        subtitle: data.artist ?? 'Spotify',
        items: [],
      };
    },
  },
  present,
};

export default addon;
