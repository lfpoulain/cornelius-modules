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

/** Nettoie la demande vocale si le modèle transmet le verbe avec le titre/artiste. */
function nettoyerDemande(query: string): string {
  const texte = query.replace(/\s+/gu, ' ').trim();
  const sansVerbe = texte.replace(
    /^(?:fais(?:-moi)? jouer|joue(?:r|-moi)?|mets?(?:-moi)?|mettre|lance(?:r|-moi)?|écoute(?:r)?|ouvre|allume|démarre|passe(?:-moi)?)\s+(?:(?:la chanson|le titre|l'album|la playlist|la musique)(?:\s+de)?\s+)?/iu,
    '',
  );
  return sansVerbe || texte;
}

async function collect(context: Context) {
  const token = context.secret('haToken')?.trim();
  if (!token) {
    throw new AddonCollectError(
      'config_invalid',
      'Jeton Home Assistant absent : renseignez-le dans les secrets du module.',
    );
  }

  const args = (context.args ?? {}) as {
    action?: 'search' | 'play' | 'pause' | 'next';
    query?: string | null;
    type?: 'artist' | 'album' | 'playlist' | 'track' | null;
  };

  // Lors du clic sur « Tester » dans l'administration, aucun argument vocal n'est envoyé :
  // on renvoie un état prêt sans déclencher la musique.
  if (!args.action) {
    return {
      data: {
        statusText: 'Prêt : demandez un artiste, un album ou un titre sur Spotify.',
        lastAction: null,
      },
      source: { provider: 'home-assistant', sourceId: context.config.scriptId },
    };
  }

  const action = args.action;
  const baseUrl = context.config.haUrl.replace(/\/$/, '');
  const url = `${baseUrl}/api/services/script/${encodeURIComponent(context.config.scriptId)}`;

  const payload: Record<string, string> = { action };
  let cleanedQuery = '';

  if (action === 'search') {
    if (!args.query) {
      return {
        data: {
          statusText: "Précise le nom de l'artiste, de l'album, du morceau ou de la playlist.",
          lastAction: 'error',
        },
        source: { provider: 'home-assistant', sourceId: context.config.scriptId },
      };
    }
    cleanedQuery = nettoyerDemande(args.query);
    payload.query = cleanedQuery;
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
    statusText = `Lecture de ${cleanedQuery} lancée sur Spotify.`;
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
}

function present(snapshot: ModuleSnapshot<SpotifyData>): AddonPresentation {
  const data = snapshot.data;
  if (!data) throw new Error('Aucune donnée Spotify.');
  return {
    title: 'Spotify',
    primaryValue: data.statusText,
    subtitle: data.lastAction ? 'Contrôle vocal Spotify' : 'Prêt : demandez une musique',
    description: null,
    items: [],
    summary: data.statusText,
    sources: ['spotify'],
  };
}

const addon: AddonDefinition<SpotifyConfig, SpotifyData> = {
  id: 'spotify',
  apiVersion: 1,
  version: '1.1.0',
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
        'Contrôler Spotify : lancer un artiste, un album, un morceau ou une playlist, ou mettre en pause / reprendre / passer au morceau suivant.',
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
