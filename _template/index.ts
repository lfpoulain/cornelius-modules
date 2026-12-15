/** Exemple pédagogique : remplacer le fournisseur fictif avant toute installation. */
import { AddonCollectError, type AddonDefinition } from '#cornelius/addons';
import { compile } from '#cornelius/validation';
import configSchema from './config.schema.json' with { type: 'json' };
import dataSchema from './data.schema.json' with { type: 'json' };

type ParkingConfig = { parkingId: string };
type ParkingData = { name: string; available: number };

// Ici le fournisseur fictif utilise déjà le format normalisé du module.
// Avec une API réelle, valider sa réponse puis convertir vers ParkingData.
const validatePayload = compile<ParkingData>(dataSchema);
const baseUrl = 'https://parking.example.invalid';

const addon: AddonDefinition<ParkingConfig, ParkingData> = {
  id: 'parking',
  apiVersion: 1,
  version: '1.0.0',
  // Les extensions de Cornelius 0.2.0 (display, arguments, refreshAt, timeZone…) : le
  // déclarer fait refuser proprement le module par un Cornelius plus ancien.
  minCoreVersion: '0.2.0',
  sourceLabel: 'Parkings (démonstration)',
  // Présentation dans l'administration : nom, phrase, icône (liste dans la référence),
  // exemple de source et tournure de la phrase à prononcer (« les places de la gare »).
  display: {
    name: 'Parking',
    description: 'Places libres du parking de votre choix.',
    icon: 'car',
    keywords: ['parking', 'places', 'stationnement'],
    example: { label: 'Parking de la gare', ref: 'gare' },
    spoken: { head: 'les places', repeats: ['parking', 'places'] },
  },
  // Si le fournisseur demande un jeton, déclarez-le ici et lisez context.secret('parkingToken').
  // Par défaut, le jeton commun est obligatoire avant de pouvoir ajouter une source.
  // Ajoutez optional: true si le module fonctionne aussi sans clé (Cornelius 0.4.1).
  // Avec perSource: true (0.5.0), le cœur cherche la clé dans la source, puis dans
  // l’administration du module, puis dans .env. Adaptez minCoreVersion en conséquence.
  // secrets: [
  //   {
  //     name: 'parkingToken',
  //     env: 'CORNELIUS_PARKING_TOKEN',
  //     label: 'un jeton Parkings',
  //     url: 'https://parking.example.invalid/inscription',
  //     note: 'gratuit',
  //   },
  // ],
  configVersion: 1,
  configSchema,
  configDefaults: { parkingId: 'demo' },
  dataVersion: 1,
  dataSchema,
  freshMs: 60_000,
  // Une question (query), des arguments fournis ou play: true déclenchent une collecte
  // à la demande. Pour play, collect renvoie playback (flux direct dès 0.4.1, HLS dès 0.5.0).
  tools: [
    {
      name: 'read',
      description:
        'Lire les places disponibles du parking configuré et afficher sa carte. ' +
        'Utiliser pour « reste-t-il des places au parking ? ».',
      parameters: {
        type: 'object',
        additionalProperties: false,
        required: ['instanceRef'],
        properties: { instanceRef: { type: ['string', 'null'] } },
      },
    },
  ],
  async collect(context) {
    const response = await context.http.fetch({
      url: `${baseUrl}/parkings/${encodeURIComponent(context.config.parkingId)}`,
      method: 'GET',
      signal: context.signal,
      timeoutMs: 4000,
      maxBytes: 32 * 1024,
    });
    if (response.status === 401 || response.status === 403)
      throw new AddonCollectError('auth', 'Accès au fournisseur refusé.');
    if (response.status === 404) throw new AddonCollectError('not_found', 'Parking introuvable.');
    if (response.status === 429)
      throw new AddonCollectError('quota', 'Quota du fournisseur atteint.', true);
    if (response.status >= 500)
      throw new AddonCollectError('unavailable', 'Fournisseur indisponible.', true);
    if (response.status !== 200)
      throw new AddonCollectError('upstream', `Réponse HTTP ${response.status} inattendue.`);
    let payload: unknown;
    try {
      payload = response.json();
    } catch {
      throw new AddonCollectError('malformed', 'Réponse du fournisseur illisible.');
    }
    if (!validatePayload(payload))
      throw new AddonCollectError('malformed', 'Disponibilité du parking invalide.');
    return {
      data: { name: payload.name, available: payload.available },
      // Zéro place est une information utile : ce n'est pas un résultat « empty ».
      source: { provider: 'parking-demo', sourceId: context.config.parkingId },
      // Pas de date d'observation inventée : fetchedAt sera fourni par le cœur.
    };
  },
  ambient: {
    present(snapshot) {
      const data = snapshot.data;
      if (!data) throw new Error('Aucune disponibilité à afficher.');
      return {
        layout: 'metric',
        title: 'Parking',
        value: `${data.available} places`,
        subtitle: data.name,
        items: [],
      };
    },
  },
  present(snapshot) {
    const data = snapshot.data;
    if (!data) throw new Error('Aucune disponibilité à présenter.');
    const stale = snapshot.status === 'stale';
    return {
      title: 'Parking',
      primaryValue: `${data.available} place${data.available === 1 ? '' : 's'}`,
      subtitle: data.name,
      description: stale ? 'Dernière disponibilité connue, à vérifier.' : null,
      items: [],
      summary: stale
        ? `Dernière disponibilité connue à ${data.name} : ${data.available} places ; à vérifier.`
        : `${data.name} : ${data.available} places disponibles.`,
      sources: ['parking'],
    };
  },
};

export default addon;
