import {
  sanitizeEndpointUrl,
  sanitizeGameMode,
  sanitizeGamePayload,
  sanitizeSummaryReturnTarget
} from './game-validation.mjs';
import {
  buildReminderExport,
  buildShoppingList,
  getAllRecipes,
  normalizeForId
} from './recipe-engine.mjs';
import {
  buildParties,
  buildSideEntries,
  getEatingPersonCount,
  needsTeams
} from './party-planning.mjs';

export const STORAGE_KEY = 'giro_pasta_night_games_v1';
export const LEGACY_STORAGE_KEY = 'giro_di_pasta_games_v1';
export const SYNC_ENDPOINT_KEY = 'giro_pasta_night_sync_endpoint';
export const LEGACY_SYNC_ENDPOINT_KEY = 'giro_di_pasta_sync_endpoint';

export const GAME_MODE_GUESSING = 'guessing';
export const GAME_MODE_OPEN = 'open';

/**
 * Gerätespeicher (localStorage) – eine Stelle für die ganze App.
 * Nach: der Speicher, oder null, wenn es keinen gibt oder der Browser ihn sperrt (z. B. privater Modus). Kein Wurf.
 */
export function getDeviceStorage() {
  try {
    if (typeof window === 'undefined') return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

const getDefaultStorage = getDeviceStorage;

export function createRunId() {
  return `run_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
}

export function normalizeGameMode(value) {
  return sanitizeGameMode(value, GAME_MODE_GUESSING);
}

export function isGuessingMode(game) {
  return normalizeGameMode(game?.gameMode) === GAME_MODE_GUESSING;
}

export function isOpenMode(game) {
  return normalizeGameMode(game?.gameMode) === GAME_MODE_OPEN;
}

export function normalizeSummaryReturnTarget(value) {
  return sanitizeSummaryReturnTarget(value);
}

export function getPlayerDefaultNames(count) {
  return Array.from({ length: count }, (_, idx) => `Spieler ${idx + 1}`);
}

/**
 * Vorschlag für die Namen der Parteien (wer reihum kocht).
 * Neue Spiele: Personen bzw. Teamnamen („Eric & Anna“). Alte Spiele / unfertige Teams: „Spieler n“.
 */
export function getDefaultPartyNames(game) {
  const people = Array.isArray(game?.settings?.people) ? game.settings.people : [];
  if (people.length > 0) {
    try {
      return buildParties(people, game.settings.teams).map(party => party.name);
    } catch {
      // unvollständige Teams → Fallback unten
    }
  }
  const count = Math.max(1, Math.min(6, parseInt(game?.settings?.players, 10) || 1));
  return getPlayerDefaultNames(count);
}

export function isTeamGame(game) {
  return needsTeams(game?.settings?.people);
}

export function recomputeShoppingArtifacts(game, options = {}) {
  const { force = false } = options;
  if (!Array.isArray(game?.rounds) || game.rounds.length === 0) {
    game.shoppingList = [];
    game.shoppingExport = '';
    game.shoppingListLocked = false;
    return;
  }

  if (game.shoppingListLocked && !force) {
    if (!Array.isArray(game.shoppingList)) game.shoppingList = [];
    if (typeof game.shoppingExport !== 'string' || !game.shoppingExport.trim()) {
      game.shoppingExport = buildReminderExport(game.shoppingList);
    }
    return;
  }

  game.shoppingList = [
    ...buildShoppingList(game.rounds || [], getEatingPersonCount(game.settings)),
    ...buildSideEntries(game)
  ];
  game.shoppingExport = buildReminderExport(game.shoppingList);
}

export function getSyncEndpointBase(options = {}) {
  const { storage = getDefaultStorage(), reportError } = options;
  if (!storage) return '';

  const raw = storage.getItem(SYNC_ENDPOINT_KEY)
    || storage.getItem(LEGACY_SYNC_ENDPOINT_KEY)
    || '';
  const sanitized = sanitizeEndpointUrl(raw);

  if (sanitized && sanitized !== storage.getItem(SYNC_ENDPOINT_KEY)) {
    storage.setItem(SYNC_ENDPOINT_KEY, sanitized);
  }

  if (raw && !sanitized) {
    reportError?.('sync-endpoint-invalid', new Error(`Rejected sync endpoint: ${raw}`), {
      level: 'warn',
      onceKey: 'sync-endpoint-invalid'
    });
    storage.removeItem(SYNC_ENDPOINT_KEY);
  }

  if (SYNC_ENDPOINT_KEY !== LEGACY_SYNC_ENDPOINT_KEY) {
    storage.removeItem(LEGACY_SYNC_ENDPOINT_KEY);
  }

  return sanitized;
}

function isStoredRecipeStillAvailable(recipe, activeRecipeNames) {
  if (!recipe || typeof recipe !== 'object') return false;
  if (recipe.isJoker) return true;
  // Eigene Rezepte tragen alles Nötige selbst mit (auch nach dem Löschen aus dem Rezeptbuch
  // oder auf einem anderen Gerät) – nie still aus einem geplanten Abend entfernen.
  if (recipe.isCustom === true) return true;
  return activeRecipeNames.has(normalizeForId(recipe.name || ''));
}

export function normalizeStoredGame(game) {
  if (!game || typeof game !== 'object' || Array.isArray(game)) return null;

  const sanitizedGame = sanitizeGamePayload(game);
  if (!sanitizedGame) return null;
  game = sanitizedGame;
  if (!game.id) return null;
  if (!game.title) game.title = 'Gespeichertes Spiel';

  game.gameMode = normalizeGameMode(game.gameMode);
  game.summaryReturnTarget = normalizeSummaryReturnTarget(game.summaryReturnTarget);
  if (!Array.isArray(game.rounds)) game.rounds = [];
  if (!Array.isArray(game.players)) game.players = [];
  if (!Array.isArray(game.scores)) game.scores = [];
  if (!Array.isArray(game.shoppingList)) game.shoppingList = [];
  if (typeof game.shoppingListLocked !== 'boolean') game.shoppingListLocked = false;
  if (!Array.isArray(game.eligibleExtraRecipes)) game.eligibleExtraRecipes = [];
  if (typeof game.runId !== 'string') game.runId = '';
  if (typeof game.countedRunId !== 'string') game.countedRunId = '';
  if (!game.runId && game.rounds.length > 0 && !game.finished) {
    game.runId = createRunId();
  }
  if (game.finished && !game.countedRunId) {
    game.countedRunId = game.runId || `legacy_finished_${game.id || Date.now()}`;
  }

  const activeRecipeNames = new Set(getAllRecipes().map(recipe => normalizeForId(recipe.name)));
  game.rounds = game.rounds.filter(recipe => isStoredRecipeStillAvailable(recipe, activeRecipeNames));
  game.eligibleExtraRecipes = game.eligibleExtraRecipes.filter(recipe => isStoredRecipeStillAvailable(recipe, activeRecipeNames));
  if (Number.isFinite(game.gameIndex)) {
    game.gameIndex = Math.max(0, Math.min(game.gameIndex, game.rounds.length));
  } else {
    game.gameIndex = 0;
  }

  if (game.rounds.length === 0 && game.phase !== 'config' && game.phase !== 'teams') {
    game.phase = 'config';
    game.summaryReturnTarget = '';
    game.shoppingList = [];
    game.shoppingExport = '';
    game.shoppingListLocked = false;
    game.eligibleExtraRecipes = [];
    game.addedExtraRecipes = 0;
    game.players = [];
    game.scores = [];
    game.gameIndex = 0;
    game.activePlayerTurnIndex = 0;
    game.awaitingRecipeReveal = isGuessingMode(game);
    game.roundHasCorrectTip = false;
    game.roundScoreTouched = false;
    game.finished = false;
    game.runId = '';
    game.countedRunId = '';
  }

  recomputeShoppingArtifacts(game, { force: !game.shoppingListLocked });

  if (isOpenMode(game)) {
    game.scores = [];
    game.roundHasCorrectTip = false;
    game.roundScoreTouched = false;
  }

  return game;
}

export function loadGames(options = {}) {
  const { storage = getDefaultStorage(), reportError } = options;
  if (!storage) return [];

  try {
    const raw = storage.getItem(STORAGE_KEY) || storage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    const normalizedGames = Array.isArray(parsed) ? parsed.map(normalizeStoredGame).filter(Boolean) : [];
    if (!storage.getItem(STORAGE_KEY) && normalizedGames.length > 0) {
      storage.setItem(STORAGE_KEY, JSON.stringify(normalizedGames));
      if (STORAGE_KEY !== LEGACY_STORAGE_KEY) {
        storage.removeItem(LEGACY_STORAGE_KEY);
      }
    }
    return normalizedGames;
  } catch (error) {
    reportError?.('load-games', error, {
      userMessage: 'Gespeicherte Spiele konnten nicht geladen werden. Bitte prüfe die Browserdaten.'
    });
    return [];
  }
}

export function saveGames(games, options = {}) {
  const {
    storage = getDefaultStorage(),
    reportError,
    clearReportedError
  } = options;
  if (!storage) return;

  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(games));
    if (STORAGE_KEY !== LEGACY_STORAGE_KEY) {
      storage.removeItem(LEGACY_STORAGE_KEY);
    }
    clearReportedError?.('save-games');
  } catch (error) {
    reportError?.('save-games', error, {
      onceKey: 'save-games',
      userMessage: 'Spiele konnten nicht gespeichert werden. Speicherplatz oder Browserdaten prüfen.'
    });
  }
}

export function formatGameLabel(game) {
  const date = new Date(game.createdAt).toLocaleDateString('de-DE');
  return `${game.title} (${date})`;
}

export function clearGeneratedGameState(game) {
  if (!game) return;

  game.phase = 'config';
  game.rounds = [];
  game.shoppingList = [];
  game.shoppingExport = '';
  game.shoppingListLocked = false;
  game.eligibleExtraRecipes = [];
  game.addedExtraRecipes = 0;
  game.summaryReturnTarget = '';
  game.players = [];
  game.scores = [];
  game.gameIndex = 0;
  game.activePlayerTurnIndex = 0;
  game.awaitingRecipeReveal = isGuessingMode(game);
  game.roundHasCorrectTip = false;
  game.roundScoreTouched = false;
  game.finished = false;
  game.runId = '';
  game.countedRunId = '';
}

export function createGame(title) {
  const date = new Date();
  const fallback = `Spiel ${date.toLocaleDateString('de-DE')}`;
  return normalizeStoredGame({
    id: `game_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
    title: title && title.trim() ? title.trim() : fallback,
    createdAt: date.toISOString(),
    phase: 'config',
    gameMode: GAME_MODE_GUESSING,
    settings: {
      players: 4,
      people: [],
      teams: [],
      antipasti: false,
      recipesPerPerson: 6,
      meatAllowed: true,
      animalAllowed: true,
      fishAllowed: true,
      spicyAllowed: true
    },
    summaryReturnTarget: '',
    rounds: [],
    shoppingList: [],
    shoppingExport: '',
    shoppingListLocked: false,
    eligibleExtraRecipes: [],
    addedExtraRecipes: 0,
    players: [],
    scores: [],
    gameIndex: 0,
    activePlayerTurnIndex: 0,
    awaitingRecipeReveal: true,
    roundHasCorrectTip: false,
    roundScoreTouched: false,
    finished: false,
    runId: '',
    countedRunId: '',
    updatedAt: Date.now()
  });
}

export function canRestartGameFromBeginning(game) {
  return !!game
    && Array.isArray(game.rounds)
    && game.rounds.length > 0
    && Array.isArray(game.players)
    && game.players.length > 0;
}

export function resetGameProgressToBeginning(game) {
  if (!game) return;

  game.runId = createRunId();
  game.countedRunId = '';
  game.phase = 'game';
  game.summaryReturnTarget = '';
  game.gameIndex = 0;
  game.activePlayerTurnIndex = 0;
  game.awaitingRecipeReveal = isGuessingMode(game);
  game.roundHasCorrectTip = false;
  game.roundScoreTouched = false;
  game.finished = false;
  game.scores = isGuessingMode(game)
    ? game.players.map(() => 0)
    : [];
}
