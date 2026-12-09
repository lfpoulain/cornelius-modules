import {
  AddonCollectError,
  type AddonCollectContext,
  type AddonDefinition,
  type AddonPresentation,
  type ModuleSnapshot,
} from '#cornelius/addons';
import configSchema from './config.schema.json' with { type: 'json' };
import dataSchema from './data.schema.json' with { type: 'json' };

type SpotifyConfig = {
  haUrl: string;
  entityId: string;
  deviceId: string;
};

type SpotifyData = {
  statusText: string;
  lastAction: string | null;
  coverUrl: string | null;
  nowPlaying: string | null;
};

type Context = AddonCollectContext<SpotifyConfig>;

type SpotifyImage = { url?: string };

type SpotifySearchItem = {
  name?: string;
  uri?: string;
  images?: SpotifyImage[];
  album?: { images?: SpotifyImage[] };
  artists?: Array<{ name?: string }>;
};

/** Nettoie la demande vocale pour ne garder que le nom pur à chercher sur Spotify. */
function nettoyerDemande(query: string): string {
  const texte = query.replace(/\s+/gu, ' ').trim();
  const sansVerbe = texte.replace(
    /^(?:fais(?:-moi)? jouer|joue(?:r|-moi)?|mets?(?:-moi)?|mettre|lance(?:r|-moi)?|écoute(?:r)?|ouvre|allume|démarre|passe(?:-moi)?)\s+/iu,
    '',
  );
  const sansType = sansVerbe.replace(
    /^(?:l'album|album|la chanson|chanson|le titre|titre|la playlist|playlist|la musique|du|de la|des|le|la|les)\s+/iu,
    '',
  );
  return (sansType || sansVerbe || texte).trim();
}

/** Récupère l'état en cours (titre + pochette) de l'entité SpotifyPlus dans Home Assistant. */
async function getNowPlaying(
  context: Context,
  token: string,
): Promise<{ coverUrl: string | null; nowPlaying: string | null }> {
  const baseUrl = context.config.haUrl.replace(/\/$/, '');
  const url = `${baseUrl}/api/states/${encodeURIComponent(context.config.entityId)}`;

  try {
    const response = await context.http.fetch({
      url,
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
      signal: context.signal,
      timeoutMs: 5_000,
      maxBytes: 64 * 1024,
    });
    if (response.status !== 200) return { coverUrl: null, nowPlaying: null };
    const stateObj = response.json() as {
      state?: string;
      attributes?: {
        media_title?: string;
        media_artist?: string;
        sp_nowplaying_image_url?: string;
      };
    };
    const attr = stateObj?.attributes;
    const cover =
      typeof attr?.sp_nowplaying_image_url === 'string' &&
      attr.sp_nowplaying_image_url.startsWith('https://')
        ? attr.sp_nowplaying_image_url
        : null;
    const title = typeof attr?.media_title === 'string' ? attr.media_title : null;
    const artist = typeof attr?.media_artist === 'string' ? attr.media_artist : null;
    const nowPlaying = title ? (artist ? `${title} — ${artist}` : title) : null;
    return { coverUrl: cover, nowPlaying };
  } catch {
    return { coverUrl: null, nowPlaying: null };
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
    timeoutMs: 10_000,
    maxBytes: 128 * 1024,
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
async function collect(context: Context) {
  const token = context.secret('haToken')?.trim();
  if (!token) {
    throw new AddonCollectError(
      'config_invalid',
      'Jeton Home Assistant absent : renseignez-le dans les secrets du module.',
    );
  }

  const rawAction = typeof context.args?.action === 'string' ? context.args.action : null;
  const rawQuery = typeof context.query === 'string' ? context.query.trim() : '';

  // Actualisation de la carte ou clic sur « Tester » : lit l'état et la pochette en cours
  if (!rawAction && !rawQuery) {
    const current = await getNowPlaying(context, token);
    return {
      data: {
        statusText: current.nowPlaying ?? 'Prêt : demandez un artiste, un album ou un titre.',
        lastAction: null,
        coverUrl: current.coverUrl,
        nowPlaying: current.nowPlaying,
      },
      source: { provider: 'spotifyplus', sourceId: context.config.entityId },
    };
  }

  const action =
    rawAction === 'pause' || rawAction === 'play' || rawAction === 'next' ? rawAction : 'search';
  const { entityId, deviceId } = context.config;

  if (action === 'pause') {
    await callHaService(context, token, 'spotifyplus', 'player_media_pause', {
      entity_id: entityId,
      device_id: deviceId,
    });
    const current = await getNowPlaying(context, token);
    return {
      data: {
        statusText: 'Musique mise en pause sur Spotify.',
        lastAction: 'pause',
        coverUrl: current.coverUrl,
        nowPlaying: current.nowPlaying,
      },
      source: { provider: 'spotifyplus', sourceId: entityId },
    };
  }

  if (action === 'play') {
    await callHaService(context, token, 'spotifyplus', 'player_transfer_playback', {
      entity_id: entityId,
      device_id: deviceId,
      play: true,
    });
    const current = await getNowPlaying(context, token);
    return {
      data: {
        statusText: 'Lecture reprise sur Spotify.',
        lastAction: 'play',
        coverUrl: current.coverUrl,
        nowPlaying: current.nowPlaying,
      },
      source: { provider: 'spotifyplus', sourceId: entityId },
    };
  }

  if (action === 'next') {
    await callHaService(context, token, 'spotifyplus', 'player_media_skip_next', {
      entity_id: entityId,
      device_id: deviceId,
    });
    const current = await getNowPlaying(context, token);
    return {
      data: {
        statusText: 'Passage au morceau suivant.',
        lastAction: 'next',
        coverUrl: current.coverUrl,
        nowPlaying: current.nowPlaying,
      },
      source: { provider: 'spotifyplus', sourceId: entityId },
    };
  }

  if (!rawQuery) {
    return {
      data: {
        statusText: "Précise le nom de l'artiste, de l'album, du morceau ou de la playlist.",
        lastAction: 'error',
        coverUrl: null,
        nowPlaying: null,
      },
      source: { provider: 'spotifyplus', sourceId: entityId },
    };
  }

  const cleanedQuery = nettoyerDemande(rawQuery);
  const rawType = typeof context.args?.categorie === 'string' ? context.args.categorie : 'artist';
  const category = ['artist', 'album', 'playlist', 'track'].includes(rawType) ? rawType : 'artist';

  const searchServiceMap: Record<string, string> = {
    artist: 'search_artists',
    album: 'search_albums',
    playlist: 'search_playlists',
    track: 'search_tracks',
  };

  const searchResponse = (await callHaService(
    context,
    token,
    'spotifyplus',
    searchServiceMap[category],
    {
      entity_id: entityId,
      criteria: cleanedQuery,
      limit: 1,
    },
    true,
  )) as {
    service_response?: { result?: { items?: SpotifySearchItem[] } };
    response?: Record<string, { result?: { items?: SpotifySearchItem[] } }>;
  } | null;

  const serviceKey = `spotifyplus.${searchServiceMap[category]}`;
  const items =
    searchResponse?.service_response?.result?.items ??
    searchResponse?.response?.[serviceKey]?.result?.items ??
    [];

  const found = items[0];
  if (!found?.uri) {
    throw new AddonCollectError(
      'not_found',
      `Aucun résultat trouvé sur Spotify pour « ${cleanedQuery} ».`,
    );
  }

  const foundName = found.name ?? cleanedQuery;
  const artistName = found.artists?.[0]?.name;
  const rawImage = found.images?.[0]?.url ?? found.album?.images?.[0]?.url ?? null;
  const coverUrl =
    typeof rawImage === 'string' && rawImage.startsWith('https://') ? rawImage : null;

  if (category === 'track') {
    await callHaService(context, token, 'spotifyplus', 'player_media_play_tracks', {
      entity_id: entityId,
      device_id: deviceId,
      uris: found.uri,
    });
  } else {
    await callHaService(context, token, 'spotifyplus', 'player_media_play_context', {
      entity_id: entityId,
      device_id: deviceId,
      context_uri: found.uri,
    });
  }

  let statusText = `Lecture de ${foundName} lancée sur Spotify.`;
  let nowPlaying = foundName;
  if (category === 'artist') {
    statusText = `Lecture de l'artiste ${foundName} lancée sur Spotify.`;
  } else if (category === 'album') {
    statusText = artistName
      ? `Lecture de l'album ${foundName} de ${artistName} lancée sur Spotify.`
      : `Lecture de l'album ${foundName} lancée sur Spotify.`;
    nowPlaying = artistName ? `${foundName} — ${artistName}` : foundName;
  } else if (category === 'playlist') {
    statusText = `Lecture de la playlist ${foundName} lancée sur Spotify.`;
  } else if (category === 'track') {
    statusText = artistName
      ? `Lecture du titre ${foundName} de ${artistName} lancée sur Spotify.`
      : `Lecture du titre ${foundName} lancée sur Spotify.`;
    nowPlaying = artistName ? `${foundName} — ${artistName}` : foundName;
  }

  return {
    data: {
      statusText,
      lastAction: 'search',
      coverUrl,
      nowPlaying,
    },
    source: { provider: 'spotifyplus', sourceId: entityId },
  };
}

function present(snapshot: ModuleSnapshot<SpotifyData>): AddonPresentation {
  const data = snapshot.data;
  if (!data) throw new Error('Aucune donnée Spotify.');
  return {
    title: 'Spotify',
    primaryValue: data.nowPlaying ?? data.statusText,
    subtitle: data.lastAction ? data.statusText : 'En cours sur Spotify',
    description: null,
    imageUrl: data.coverUrl,
    items: [],
    summary: data.statusText,
    sources: ['spotify'],
  };
}

const addon: AddonDefinition<SpotifyConfig, SpotifyData> = {
  id: 'spotify',
  apiVersion: 1,
  version: '2.1.0',
  minCoreVersion: '0.2.0',
  sourceLabel: 'Spotify (via SpotifyPlus)',
  display: {
    name: 'Spotify',
    description: 'Pilote Spotify à la voix via Home Assistant et SpotifyPlus.',
    icon: 'music',
    keywords: ['spotify', 'musique', 'chanson', 'artiste', 'album', 'playlist', 'pause'],
    example: { label: 'Spotify Salon', ref: 'spotify' },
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
    entityId: 'media_player.spotify_cyril',
    deviceId: 'Mac mini de cyril',
  },
  dataVersion: 1,
  dataSchema,
  freshMs: 15_000,
  tools: [
    {
      name: 'control',
      description:
        'Piloter Spotify : lancer un artiste, un album, un morceau ou une playlist, ou contrôler la lecture (pause, play, suivant). ' +
        'Exemples : « mets du Daft Punk » -> action="search", categorie="artist", query="Daft Punk" ; ' +
        '« lance l’album Discovery » -> action="search", categorie="album", query="Discovery" ; ' +
        '« joue Back in Black de AC/DC » -> action="search", categorie="track", query="Back in Black AC/DC" ; ' +
        '« mets ma playlist Chill » -> action="search", categorie="playlist", query="Chill".',
      parameters: {
        type: 'object',
        additionalProperties: false,
        required: ['instanceRef', 'query'],
        properties: {
          instanceRef: { type: ['string', 'null'] },
          query: {
            type: 'string',
            description:
              "Uniquement le nom propre de l'artiste, de l'album, du morceau (avec l'artiste si précisé) ou de la playlist, SANS aucun mot inutile comme 'album', 'chanson', 'de', 'par'. Pour pause/play/next, mettre 'pause', 'play' ou 'next'.",
          },
        },
      },
      query: { maxLength: 100 },
      arguments: {
        action: {
          type: 'string',
          enum: ['search', 'play', 'pause', 'next'],
          description:
            'Action demandee : search pour lancer une musique, pause pour arreter, play pour reprendre, next pour suivant.',
        },
        categorie: {
          type: 'string',
          enum: ['artist', 'album', 'playlist', 'track'],
          description:
            'Categorie de recherche : artist pour un chanteur ou groupe, album pour un album, track pour une chanson, playlist pour une playlist.',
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
        value: data.nowPlaying ?? data.statusText,
        subtitle: 'En cours sur Spotify',
        imageUrl: data.coverUrl,
        items: [],
      };
    },
  },
  present,
};

export default addon;
