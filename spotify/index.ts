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
  scriptId: string;
};

type SpotifyData = {
  statusText: string;
  lastAction: string | null;
};

type Context = AddonCollectContext<SpotifyConfig>;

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

  // Lors du clic sur « Tester » ou de l'affichage initial de la carte :
  if (!rawAction && !rawQuery) {
    return {
      data: {
        statusText: 'Prêt : demandez un artiste, un album ou un titre.',
        lastAction: null,
      },
      source: { provider: 'home-assistant', sourceId: context.config.scriptId },
    };
  }

  const action =
    rawAction === 'pause' || rawAction === 'play' || rawAction === 'next' ? rawAction : 'search';

  const baseUrl = context.config.haUrl.replace(/\/$/, '');
  const scriptKey = `script.${context.config.scriptId}`;
  const url = `${baseUrl}/api/services/script/${encodeURIComponent(context.config.scriptId)}?return_response`;

  const payload: Record<string, string> = { action };
  let cleanedQuery = '';

  if (action === 'search') {
    if (!rawQuery) {
      return {
        data: {
          statusText: "Précise le nom de l'artiste, de l'album, du morceau ou de la playlist.",
          lastAction: 'error',
        },
        source: { provider: 'home-assistant', sourceId: context.config.scriptId },
      };
    }
    cleanedQuery = nettoyerDemande(rawQuery);
    const rawType = typeof context.args?.categorie === 'string' ? context.args.categorie : 'artist';
    payload.query = cleanedQuery;
    payload.type = ['artist', 'album', 'playlist', 'track'].includes(rawType)
      ? rawType
      : 'artist';
  }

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
    maxBytes: 64 * 1024,
  });

  if (response.status === 401 || response.status === 403) {
    throw new AddonCollectError('auth', 'Jeton Home Assistant refusé.');
  }
  if (response.status === 404) {
    throw new AddonCollectError('not_found', `Script ${context.config.scriptId} introuvable.`);
  }
  if (response.status >= 500) {
    throw new AddonCollectError('unavailable', 'Home Assistant indisponible.', true);
  }
  if (response.status !== 200) {
    throw new AddonCollectError('upstream', `Erreur Home Assistant (${response.status}).`);
  }

  // Extraction de la réponse exacte renvoyée par l'API REST de Home Assistant (?return_response)
  let haMessage: string | null = null;
  try {
    const body = response.json() as {
      response?: Record<string, { message?: unknown; reponse_vocale?: { message?: unknown } }>;
      service_response?: { message?: unknown; reponse_vocale?: { message?: unknown } };
    };
    const resScript = body?.response?.[scriptKey];
    const resService = body?.service_response;
    const candidate =
      resScript?.message ??
      resScript?.reponse_vocale?.message ??
      resService?.message ??
      resService?.reponse_vocale?.message;

    if (typeof candidate === 'string') {
      haMessage = candidate;
    }
  } catch {
    haMessage = null;
  }


  let statusText = haMessage ?? 'Commande Spotify exécutée.';
  if (!haMessage) {
    if (action === 'search') {
      statusText = `Lecture de ${cleanedQuery} lancée sur Spotify.`;
    } else if (action === 'pause') {
      statusText = 'Musique mise en pause.';
    } else if (action === 'play') {
      statusText = 'Lecture reprise sur Spotify.';
    } else if (action === 'next') {
      statusText = 'Passage au morceau suivant.';
    }
  }

  return {
    data: {
      statusText,
      lastAction: action,
    },
    source: { provider: 'home-assistant', sourceId: context.config.scriptId },
  };
}

function present(snapshot: ModuleSnapshot<SpotifyData>): AddonPresentation {
  const data = snapshot.data;
  if (!data) throw new Error('Aucune donnée Spotify.');
  return {
    title: 'Spotify',
    primaryValue: data.statusText,
    subtitle: data.lastAction ? 'Contrôle vocal Spotify' : 'Prêt : demandez une musique',
    description: null,
    items: [
      {
        label: 'Action',
        value: data.statusText,
      },
    ],
    summary: data.statusText,
    sources: ['spotify'],
  };
}

const addon: AddonDefinition<SpotifyConfig, SpotifyData> = {
  id: 'spotify',
  apiVersion: 1,
  version: '1.5.0',
  minCoreVersion: '0.2.0',
  sourceLabel: 'Spotify (via Home Assistant)',
  display: {
    name: 'Spotify',
    description: 'Pilote Spotify à la voix via Home Assistant.',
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
    scriptId: 'piloter_spotify',
  },
  dataVersion: 1,
  dataSchema,
  freshMs: 5_000,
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
        value: data.statusText,
        subtitle: 'Home Assistant',
        items: [],
      };
    },
  },
  present,
};

export default addon;
