import assert from 'node:assert/strict';
import test from 'node:test';
import { createTestModule } from '#cornelius/testing';
import addon from './index.js';

const mockConfig = {
  haUrl: 'http://127.0.0.1:8123',
  entityId: 'media_player.spotify_test',
  devices: [
    { label: 'Salon', deviceId: 'Salon' },
    { label: 'Mac mini', deviceId: 'Mac mini de cyril' },
  ],
};

const mockState = {
  state: 'playing',
  attributes: {
    media_title: 'Back In Black',
    media_artist: 'AC/DC',
    media_album_name: 'Back In Black',
    sp_device_name: 'Salon',
    volume_level: 0.4,
  },
};

function setup(
  t: { after(fn: () => void): void },
  {
    token = 'jeton-ha-test',
    searchItems = [
      {
        name: 'Discovery',
        uri: 'spotify:album:2noRn2Aes5aoNVsU6iWThc',
        artists: [{ name: 'Daft Punk' }],
      },
      {
        name: 'Random Access Memories',
        uri: 'spotify:album:4m2880jivSbbyEGAKfITCa',
        artists: [{ name: 'Daft Punk' }],
      },
    ],
    favoritePlaylists = [
      { name: 'Mix de Maxime', uri: 'spotify:playlist:maxime1' },
      { name: 'Maxime Soirée', uri: 'spotify:playlist:maxime2' },
    ],
    statePayload = mockState,
    forceStatus,
  }: {
    token?: string | null;
    searchItems?: unknown[];
    favoritePlaylists?: unknown[];
    statePayload?: unknown;
    forceStatus?: number;
  } = {},
) {
  return createTestModule(t, addon, {
    config: mockConfig,
    at: '2026-12-10T08:00:00Z',
    timeZone: 'Europe/Paris',
    ...(token ? { secrets: { haToken: token } } : {}),
    routes: (request: { url: string; method?: string }) => {
      if (forceStatus) return { status: forceStatus };
      if (request.url.includes('/api/states/')) {
        return { status: 200, body: statePayload };
      }
      if (request.url.includes('/api/services/spotifyplus/get_playlist_favorites')) {
        return {
          status: 200,
          body: { service_response: { result: { items: favoritePlaylists } } },
        };
      }
      if (request.url.includes('/api/services/spotifyplus/search_')) {
        return {
          status: 200,
          body: { service_response: { result: { items: searchItems } } },
        };
      }
      if (request.url.includes('/api/services/spotifyplus/')) {
        return { status: 200, body: [] };
      }
      return { status: 404 };
    },
  } as never);
}

test('Lecture initiale / Tester : récupère le titre en cours et remplit la carte', async (t) => {
  const f = setup(t);
  const result = await f.read();
  assert.ok(result.ok);
  assert.equal(result.card?.primaryValue, 'Back In Black');
  assert.deepEqual(result.card?.items, [
    { label: 'Artiste', value: 'AC/DC' },
    { label: 'Album', value: 'Back In Black' },
    { label: 'Appareil', value: 'Salon' },
  ]);
});

test('« lance l’album Discovery » : recherche l’album et lance la lecture sur l’appareil par défaut', async (t) => {
  const f = setup(t);
  const result = await f.invoke('control', {
    query: "l'album Discovery",
    action: 'search',
    categorie: 'album',
  });
  assert.deepEqual(f.contract(result.outcome), []);
  assert.equal(result.tool.status, 'succeeded', result.tool.error?.message);

  const searchCall = f.calls.find((c) => c.url.includes('search_albums'));
  assert.ok(searchCall, 'Appel search_albums attendu');
  assert.equal(
    (JSON.parse(searchCall.body as string) as { criteria: string }).criteria,
    'Discovery',
  );

  const playCall = f.calls.find((c) => c.url.includes('player_media_play_context'));
  assert.ok(playCall, 'Appel player_media_play_context attendu');
  const playBody = JSON.parse(playCall.body as string) as {
    context_uri: string;
    device_id: string;
  };
  assert.equal(playBody.context_uri, 'spotify:album:2noRn2Aes5aoNVsU6iWThc');
  assert.equal(playBody.device_id, 'Salon');
});

test('« mets ma playlist » (Maxime) puis « autre playlist » : joue les playlists favorites', async (t) => {
  const f = setup(t);
  const res1 = await f.invoke('control', {
    query: 'Maxime',
    action: 'search',
    categorie: 'playlist',
  });
  assert.equal(res1.tool.status, 'succeeded');
  const playCall1 = f.calls.find((c) => c.url.includes('player_media_play_context'));
  assert.equal(
    (JSON.parse(playCall1!.body as string) as { context_uri: string }).context_uri,
    'spotify:playlist:maxime1',
  );

  const res2 = await f.invoke('control', {
    query: 'playlist',
    action: 'another',
    categorie: 'playlist',
  });
  assert.equal(res2.tool.status, 'succeeded');
  const playCalls = f.calls.filter((c) => c.url.includes('player_media_play_context'));
  assert.equal(
    (JSON.parse(playCalls[1]!.body as string) as { context_uri: string }).context_uri,
    'spotify:playlist:maxime2',
  );
});

test('« change d’album » : cherche l’album suivant de l’artiste en cours', async (t) => {
  const f = setup(t);
  const res = await f.invoke('control', {
    query: 'album',
    action: 'another',
    categorie: 'album',
  });
  assert.equal(res.tool.status, 'succeeded');

  const searchCall = f.calls.find((c) => c.url.includes('search_albums'));
  assert.ok(searchCall);
  assert.equal((JSON.parse(searchCall.body as string) as { criteria: string }).criteria, 'AC/DC');

  const playCall = f.calls.find((c) => c.url.includes('player_media_play_context'));
  assert.equal(
    (JSON.parse(playCall!.body as string) as { context_uri: string }).context_uri,
    'spotify:album:4m2880jivSbbyEGAKfITCa',
  );
});

test('« bascule Spotify sur le Mac mini » : transfère la lecture vers le second appareil', async (t) => {
  const f = setup(t);
  const res = await f.invoke('control', {
    query: 'Mac mini',
    action: 'transfer',
  });
  assert.equal(res.tool.status, 'succeeded');

  const transferCall = f.calls.find((c) => c.url.includes('player_transfer_playback'));
  assert.ok(transferCall);
  const body = JSON.parse(transferCall.body as string) as { device_id: string; play: boolean };
  assert.equal(body.device_id, 'Mac mini de cyril');
  assert.equal(body.play, true);
});

test('Contrôle pause, volume et mode aléatoire (shuffle)', async (t) => {
  const f = setup(t);

  const pauseRes = await f.invoke('control', { query: 'pause', action: 'pause' });
  assert.equal(pauseRes.tool.status, 'succeeded');
  assert.ok(f.calls.some((c) => c.url.includes('player_media_pause')));

  const volRes = await f.invoke('control', { query: '65', action: 'volume' });
  assert.equal(volRes.tool.status, 'succeeded');
  const volCall = f.calls.find((c) => c.url.includes('player_set_volume_level'));
  assert.equal((JSON.parse(volCall!.body as string) as { volume_level: number }).volume_level, 65);

  const shuffleOn = await f.invoke('control', { query: 'active', action: 'shuffle' });
  assert.equal(shuffleOn.tool.status, 'succeeded');
  const shuffleCallOn = f.calls.find((c) => c.url.includes('player_set_shuffle_mode'));
  assert.equal((JSON.parse(shuffleCallOn!.body as string) as { state: boolean }).state, true);

  const shuffleOff = await f.invoke('control', { query: 'desactive', action: 'shuffle' });
  assert.equal(shuffleOff.tool.status, 'succeeded');
  const shuffleCalls = f.calls.filter((c) => c.url.includes('player_set_shuffle_mode'));
  assert.equal((JSON.parse(shuffleCalls[1]!.body as string) as { state: boolean }).state, false);
});

test('« C’est quoi cette chanson ? » (action info) : lit le titre sans relancer', async (t) => {
  const f = setup(t);
  const res = await f.invoke('control', { query: 'info', action: 'info' });
  assert.equal(res.tool.status, 'succeeded');
  assert.equal(f.calls.length, 1);
  assert.match(res.tool.summary ?? '', /Back In Black.*AC\/DC/u);
});

test('Sans jeton ou jeton refusé : retourne une erreur explicite', async (t) => {
  const fNoToken = setup(t, { token: null });
  const resNoToken = await fNoToken.invoke('control', { query: 'pause', action: 'pause' });
  assert.equal(resNoToken.tool.error?.code, 'config_invalid');

  const fBadToken = setup(t, { forceStatus: 401 });
  const resBadToken = await fBadToken.invoke('control', { query: 'pause', action: 'pause' });
  assert.equal(resBadToken.tool.error?.code, 'auth');
});

test('Validation des réglages par défaut et personnalisés', (t) => {
  const f = setup(t);
  assert.equal(f.runtime.validateConfig(addon.id, addon.configDefaults).ok, true);
  assert.equal(f.runtime.validateConfig(addon.id, mockConfig).ok, true);
});
