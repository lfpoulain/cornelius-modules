import assert from 'node:assert/strict';
import test from 'node:test';
import { createTestModule } from '#cornelius/testing';
import addon from './index.js';

const mockConfig = {
  haUrl: 'http://127.0.0.1:8123',
  entityId: 'media_player.spotify_test',
  devices: [
    { label: 'Salon', deviceId: 'Salon' },
    { label: 'Mac mini', deviceId: 'Mac mini' },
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
    ],
    statePayload = mockState,
    forceStatus,
  }: {
    token?: string | null;
    searchItems?: unknown[];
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

test('« lance l’album Discovery » : recherche l’album et lance la lecture', async (t) => {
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
  const searchBody = JSON.parse(searchCall.body as string) as { criteria: string };
  assert.equal(searchBody.criteria, 'Discovery');

  const playCall = f.calls.find((c) => c.url.includes('player_media_play_context'));
  assert.ok(playCall, 'Appel player_media_play_context attendu');
  const playBody = JSON.parse(playCall.body as string) as {
    context_uri: string;
    device_id: string;
  };
  assert.equal(playBody.context_uri, 'spotify:album:2noRn2Aes5aoNVsU6iWThc');
  assert.equal(playBody.device_id, 'Salon');
});

test('Contrôle pause et volume : envoie les bonnes commandes à SpotifyPlus', async (t) => {
  const f = setup(t);

  const pauseRes = await f.invoke('control', { query: 'pause', action: 'pause' });
  assert.equal(pauseRes.tool.status, 'succeeded');
  assert.ok(f.calls.some((c) => c.url.includes('player_media_pause')));

  const volRes = await f.invoke('control', { query: '65', action: 'volume' });
  assert.equal(volRes.tool.status, 'succeeded');
  const volCall = f.calls.find((c) => c.url.includes('player_set_volume_level'));
  assert.ok(volCall);
  assert.equal((JSON.parse(volCall.body as string) as { volume_level: number }).volume_level, 65);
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
