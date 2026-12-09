import { AddonCollectError, type AddonDefinition } from '#cornelius/addons';
import configSchema from './config.schema.json' with { type: 'json' };
import dataSchema from './data.schema.json' with { type: 'json' };

type SpotifyConfig = {
  haUrl: string;
  scriptId: string;
};

type SpotifyData = {
  statusText: string;
  lastAction: string;
};

type SpotifyArgs = {
  instanceRef?: string | null;
  action?: 'search' | 'play' | 'pause' | 'next';
  query?: string | null;
  type?: 'artist' | 'album' | 'playlist' | 'track' | null;
};

const addon: AddonDefinition<SpotifyConfig, SpotifyData> = {
  id: 'spotify',
  apiVersion: 1,
  version: '1.0.2',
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
        'Contrôler Spotify : lancer un artiste, un album, une chanson ou une playlist, ou mettre en pause / reprendre / passer au morceau suivant.',
      parameters: {
        type: 'object',
        additionalProperties: false,
        required: ['instanceRef', 'action', 'query', 'type'],
        properties: {
          instanceRef: { type: ['string', 'null'] },
          action: {
            type: 'string',
            enum: ['search', 'play', 'pause', 'next'],
            description:
              "Action à exécuter : 'search' pour lancer un artiste/album/chanson/playlist, 'play' pour reprendre la lecture en cours, 'pause' pour arrêter, 'next' pour suivant.",
          },
          query: {
            type: ['string', 'null'],
            description:
              "Nom exact de l'artiste, de l'album, du morceau ou de la playlist demandé (null uniquement si action n'est pas 'search').",
          },
          type: {
            type: ['string', 'null'],
            enum: ['artist', 'album', 'playlist', 'track', null],
            description:
              "Type de recherche : 'artist', 'album', 'playlist' ou 'track' (null uniquement si action n'est pas 'search').",
          },
        },
      },
    },
  ],
  async collect(context) {
    const token = context.secret('haToken');
    if (!token) {
      throw new AddonCollectError('auth', 'Jeton Home Assistant manquant.');
    }

    const rawContext = context as unknown as {
      query?: SpotifyArgs;
      arguments?: SpotifyArgs;
      input?: SpotifyArgs;
      args?: SpotifyArgs;
    };
    const args: SpotifyArgs =
      rawContext.query ?? rawContext.arguments ?? rawContext.input ?? rawContext.args ?? {};

    const action = args.action ?? 'play';
    const baseUrl = context.config.haUrl.replace(/\/$/, '');
    const url = `${baseUrl}/api/services/script/${encodeURIComponent(context.config.scriptId)}`;

    const payload: Record<string, string> = { action };
    if (action === 'search') {
      if (!args.query) {
        return {
          data: {
            statusText: "Précise le nom de l'artiste, de l'album ou de la playlist.",
            lastAction: 'error',
          },
          source: { provider: 'home-assistant', sourceId: context.config.scriptId },
        };
      }
      payload.query = args.query;
      payload.type = args.type ?? 'artist';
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
      timeoutMs: 8000,
      maxBytes: 32 * 1024,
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

    let statusText = 'Commande Spotify exécutée.';
    if (action === 'search') {
      statusText = `Lecture de ${args.query} lancée sur Spotify.`;
    } else if (action === 'pause') {
      statusText = 'Musique mise en pause.';
    } else if (action === 'play') {
      statusText = 'Lecture reprise sur Spotify.';
    } else if (action === 'next') {
      statusText = 'Passage au morceau suivant.';
    }

    return {
      data: {
        statusText,
        lastAction: action,
      },
      source: { provider: 'home-assistant', sourceId: context.config.scriptId },
    };
  },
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
  present(snapshot) {
    const data = snapshot.data;
    if (!data) throw new Error('Aucune donnée Spotify.');
    return {
      title: 'Spotify',
      primaryValue: data.statusText,
      subtitle: 'Contrôle vocal Spotify',
      description: null,
      items: [],
      summary: data.statusText,
      sources: ['spotify'],
    };
  },
};

export default addon;
