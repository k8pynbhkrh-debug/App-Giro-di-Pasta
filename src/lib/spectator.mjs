import { sanitizeGamePayload } from './game-validation.mjs';
import {
  GAME_MODE_GUESSING,
  GAME_MODE_OPEN,
  getSyncEndpointBase,
  isGuessingMode,
  isOpenMode,
  normalizeGameMode
} from './game-session.mjs';

function getDefaultFetch() {
  return typeof fetch === 'function' ? fetch.bind(globalThis) : null;
}

/**
 * Öffentliche Adresse der Web-App – Ziel für Zuschauer-Links aus der iOS-App.
 * Einzige Stelle im Code; bei Domainwechsel auch README.md, SPIELEN.md und
 * APP_STORE_METADATA_CURRENT.md anpassen.
 */
export const PUBLIC_APP_URL = 'https://giro-pasta-night.vercel.app/';

/**
 * Basis für Zuschauer-Links.
 * Vertrag: liefert immer eine http(s)-Adresse, die andere Geräte öffnen können.
 * Läuft die Seite nicht unter http(s) (iOS-App: giro://app/…, file://) oder ist
 * die Adresse ungültig, wird PUBLIC_APP_URL genommen – sonst die aktuelle Seite.
 */
export function resolveSpectatorBaseHref(href) {
  try {
    const url = new URL(href);
    if (url.protocol === 'http:' || url.protocol === 'https:') return url.toString();
  } catch {
    // ungültige Adresse → öffentliche Adresse
  }
  return PUBLIC_APP_URL;
}

function getDefaultCurrentHref() {
  if (typeof window === 'undefined') return 'http://localhost/';
  return resolveSpectatorBaseHref(window.location.href);
}

function getBase64Encode(binary) {
  if (typeof btoa === 'function') return btoa(binary);
  return globalThis.Buffer?.from(binary, 'binary').toString('base64') || '';
}

function getBase64Decode(base64) {
  if (typeof atob === 'function') return atob(base64);
  return globalThis.Buffer?.from(base64, 'base64').toString('binary') || '';
}

export function getSpectatorSnapshotPhaseCode(game) {
  const phase = game?.phase;
  if (phase === 'summary') return 's';
  if (phase === 'preparation') return 'p';
  if (phase === 'players') return 'n';
  if (phase === 'config' || phase === 'teams') return 'c';
  return 'g';
}

export function decodeSpectatorSnapshotPhase(code) {
  if (code === 's') return 'summary';
  if (code === 'p') return 'preparation';
  if (code === 'n') return 'players';
  if (code === 'c') return 'config';
  return 'game';
}

export function createSpectatorSnapshot(game) {
  if (!game) return null;
  const guessing = normalizeGameMode(game.gameMode) !== GAME_MODE_OPEN;
  const snapshot = {
    i: game.id,
    m: guessing ? 'g' : 'o',
    h: getSpectatorSnapshotPhaseCode(game),
    f: game.finished ? 1 : 0,
    t: Array.isArray(game.rounds) ? game.rounds.length : 0,
    p: Array.isArray(game.players) ? [...game.players] : [],
    g: Number.isFinite(game.gameIndex) ? game.gameIndex : 0,
    a: Number.isFinite(game.activePlayerTurnIndex) ? game.activePlayerTurnIndex : 0
  };

  if (guessing) {
    snapshot.s = Array.isArray(game.scores) ? [...game.scores] : [];
  } else {
    snapshot.r = (game.rounds || []).map(round => (round.isJoker ? '*' : round.name));
  }

  return snapshot;
}

export function encodeSpectatorSnapshot(game, options = {}) {
  const { reportError } = options;
  const snapshot = createSpectatorSnapshot(game);
  if (!snapshot) return '';

  try {
    const bytes = new TextEncoder().encode(JSON.stringify(snapshot));
    let binary = '';
    bytes.forEach(byte => {
      binary += String.fromCharCode(byte);
    });
    return getBase64Encode(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
  } catch (error) {
    reportError?.('encode-spectator-snapshot', error, {
      level: 'warn',
      onceKey: 'encode-spectator-snapshot'
    });
    return '';
  }
}

export function expandSpectatorSnapshot(parsed) {
  if (!parsed || typeof parsed !== 'object') return null;
  if (!('i' in parsed) && !('r' in parsed)) return parsed;

  const gameMode = parsed.m === 'o' ? GAME_MODE_OPEN : GAME_MODE_GUESSING;
  const totalRounds = Number.isFinite(parsed.t)
    ? Math.max(0, parsed.t)
    : (Array.isArray(parsed.r) ? parsed.r.length : 0);

  return {
    id: parsed.i || '',
    title: '',
    gameMode,
    phase: decodeSpectatorSnapshotPhase(parsed.h),
    finished: !!parsed.f,
    players: Array.isArray(parsed.p) ? [...parsed.p] : [],
    scores: gameMode === GAME_MODE_GUESSING && Array.isArray(parsed.s) ? [...parsed.s] : [],
    gameIndex: Number.isFinite(parsed.g) ? parsed.g : 0,
    activePlayerTurnIndex: Number.isFinite(parsed.a) ? parsed.a : 0,
    rounds: Array.isArray(parsed.r)
      ? parsed.r.map(entry => (
        typeof entry === 'string' && entry === '*'
          ? { name: 'Joker', isJoker: true }
          : { name: entry, isJoker: false }
      ))
      : Array.from({ length: totalRounds }, (_, index) => ({
        name: `Runde ${index + 1}`,
        isJoker: false
      }))
  };
}

export function normalizeSpectatorSnapshotGame(game) {
  if (!game || typeof game !== 'object') return null;
  const sanitizedGame = sanitizeGamePayload(game, { allowSpectatorPhaseFallback: true });
  if (!sanitizedGame) return null;

  game = sanitizedGame;
  if (!game.id) return null;
  game.gameMode = normalizeGameMode(game.gameMode);
  if (!Array.isArray(game.players)) game.players = [];
  if (!Array.isArray(game.scores)) game.scores = [];
  if (!Array.isArray(game.rounds)) game.rounds = [];
  game.finished = !!game.finished || (game.rounds.length > 0 && game.gameIndex >= game.rounds.length);
  if (isOpenMode(game) && game.scores.length > 0) game.scores = [];
  return game;
}

export function decodeSpectatorSnapshot(value, options = {}) {
  const { reportError } = options;
  if (!value) return null;

  try {
    const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
    const binary = getBase64Decode(padded);
    const bytes = Uint8Array.from(binary, char => char.charCodeAt(0));
    const parsed = expandSpectatorSnapshot(JSON.parse(new TextDecoder().decode(bytes)));
    return normalizeSpectatorSnapshotGame(parsed);
  } catch (error) {
    reportError?.('decode-spectator-snapshot', error, {
      level: 'warn',
      onceKey: 'decode-spectator-snapshot'
    });
    return null;
  }
}

export function createLocalQrSource(spectatorUrl, options = {}) {
  const {
    reportError,
    localQr = typeof window !== 'undefined' ? window.LocalQRCode : null
  } = options;

  if (!localQr?.createSvgDataUrl) return '';

  try {
    return localQr.createSvgDataUrl(spectatorUrl, {
      cellSize: 6,
      quietZone: 4,
      foreground: '#2a211d',
      background: '#ffffff'
    });
  } catch (error) {
    reportError?.('create-local-qr-source', error, {
      level: 'warn',
      onceKey: 'create-local-qr-source'
    });
    return '';
  }
}

export function getSpectatorUrl(gameOrId, options = {}) {
  const { currentHref = getDefaultCurrentHref(), reportError } = options;
  const gameId = typeof gameOrId === 'string' ? gameOrId : gameOrId?.id;
  if (!gameId) return currentHref;

  const url = new URL(currentHref);
  url.searchParams.set('watch', gameId);

  if (typeof gameOrId === 'object' && gameOrId) {
    const snapshot = encodeSpectatorSnapshot(gameOrId, { reportError });
    if (snapshot) url.searchParams.set('snapshot', snapshot);
  }

  return url.toString();
}

export function getSpectatorShareHint(game, syncEndpointBase = '') {
  if (!game) {
    return 'QR wird lokal in der App erzeugt.';
  }

  if (syncEndpointBase) {
    return isGuessingMode(game)
      ? 'Live-Sync aktiv. Geteilt werden Spielstatus, Spielernamen und Punktestand. Die verdeckte Rezeptauswahl bleibt im Modus Mit Raten geschützt.'
      : 'Live-Sync aktiv. Geteilt werden Spielstatus, Spielernamen und die offen geplanten Rezepte dieses Spiels.';
  }

  return isGuessingMode(game)
    ? 'Der Link enthält einen Snapshot mit Spielernamen, Punktestand und Spielstatus. Die verdeckte tatsächliche Rezeptauswahl wird im Modus Mit Raten nicht geteilt.'
    : 'Der Link enthält einen Snapshot mit Spielernamen, Spielstatus und den offen geplanten Rezepten dieses Spiels.';
}

export async function pushGameSync(game, options = {}) {
  const {
    fetchImpl = getDefaultFetch(),
    storage,
    reportError,
    clearReportedError
  } = options;
  const base = getSyncEndpointBase({ storage, reportError });
  if (!base || !fetchImpl) return;

  try {
    await fetchImpl(`${base}/${encodeURIComponent(game.id)}.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(game)
    });
    clearReportedError?.('push-game-sync');
  } catch (error) {
    reportError?.('push-game-sync', error, {
      level: 'warn',
      onceKey: 'push-game-sync',
      userMessage: 'Live-Sync ist momentan nicht erreichbar.'
    });
  }
}

export async function fetchSyncedGame(gameId, options = {}) {
  const {
    fetchImpl = getDefaultFetch(),
    storage,
    reportError,
    clearReportedError
  } = options;
  const base = getSyncEndpointBase({ storage, reportError });
  if (!base || !fetchImpl) return null;

  try {
    const response = await fetchImpl(`${base}/${encodeURIComponent(gameId)}.json`, { cache: 'no-store' });
    if (!response.ok) return null;
    const payload = await response.json();
    clearReportedError?.('fetch-synced-game');
    return sanitizeGamePayload(payload, { allowSpectatorPhaseFallback: true });
  } catch (error) {
    reportError?.('fetch-synced-game', error, {
      level: 'warn',
      onceKey: 'fetch-synced-game'
    });
    return null;
  }
}
