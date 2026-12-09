import { MAX_PARTIES, sanitizeAntipastiSelection, sanitizePeople } from './party-planning.mjs';
import { RECIPE_DIETS } from './recipe-engine.mjs';
import { CUSTOM_RECIPE_LIMITS } from './recipe-book.mjs';

const VALID_PHASES = new Set(['config', 'teams', 'summary', 'preparation', 'players', 'game']);
const VALID_SUMMARY_RETURN_TARGETS = new Set(['', 'game', 'players']);
const VALID_GAME_MODES = new Set(['guessing', 'open']);
const VALID_BONUS_SOURCES = new Set(['', 'leftover', 'repeat', 'joker']);

function replaceControlCharacters(value) {
  return Array.from(value, char => {
    const code = char.charCodeAt(0);
    return code <= 31 || code === 127 ? ' ' : char;
  }).join('');
}

function clampNumber(value, min, max, fallback) {
  const number = Number(value);
  if (!Number.isFinite(number)) return fallback;
  return Math.max(min, Math.min(max, number));
}

function sanitizeString(value, maxLength = 80, fallback = '') {
  if (typeof value !== 'string') return fallback;
  const normalized = replaceControlCharacters(value)
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return normalized.slice(0, maxLength) || fallback;
}

function sanitizeBoolean(value, fallback = false) {
  return typeof value === 'boolean' ? value : fallback;
}

function sanitizeIngredients(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {};

  return Object.fromEntries(
    Object.entries(value)
      .slice(0, 24)
      .map(([key, amount]) => {
        const label = sanitizeString(key, 80);
        const numericAmount = Number(amount);
        if (!label || !Number.isFinite(numericAmount)) return null;
        return [label, numericAmount];
      })
      .filter(Boolean)
  );
}

const HEAT_PREFIX_MAX = '[NIEDRIG] '.length;

/** Felder eigener Rezepte (Essensart, scharf, Kochschritte). Feste Rezepte: Felder fehlen. */
function sanitizeCustomRoundFields(rawRound) {
  if (rawRound.isCustom !== true) return {};
  return {
    isCustom: true,
    diet: RECIPE_DIETS.includes(rawRound.diet) ? rawRound.diet : 'meat', // unbekannt → vorsichtig „Fleisch“
    spicy: rawRound.spicy === true,
    steps: Array.isArray(rawRound.steps)
      ? rawRound.steps
        .slice(0, CUSTOM_RECIPE_LIMITS.steps)
        .map(step => sanitizeString(step, CUSTOM_RECIPE_LIMITS.stepMax + HEAT_PREFIX_MAX))
        .filter(Boolean)
      : [],
    tip: sanitizeString(rawRound.tip, CUSTOM_RECIPE_LIMITS.tipMax)
  };
}

function sanitizeRound(rawRound) {
  if (!rawRound || typeof rawRound !== 'object') return null;

  const name = sanitizeString(rawRound.name, 80);
  if (!name) return null;

  const rest = { ...rawRound };
  ['isCustom', 'diet', 'spicy', 'steps', 'tip'].forEach(key => delete rest[key]);
  return {
    ...rest,
    name,
    isJoker: !!rawRound.isJoker,
    isExtraSelection: !!rawRound.isExtraSelection,
    isBonusRound: !!rawRound.isBonusRound,
    bonusSource: VALID_BONUS_SOURCES.has(rawRound.bonusSource) ? rawRound.bonusSource : '',
    scoreEnabled: rawRound.scoreEnabled !== false,
    ingredients: sanitizeIngredients(rawRound.ingredients),
    ...sanitizeCustomRoundFields(rawRound)
  };
}

function sanitizeRecipeCollection(value, maxItems) {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, maxItems)
    .map(sanitizeRound)
    .filter(Boolean);
}

function sanitizeScoreArray(value, maxItems) {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, maxItems)
    .map(score => clampNumber(score, -999, 999, 0));
}

function sanitizePlayerArray(value, maxItems) {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, maxItems)
    .map(name => sanitizeString(name, 60))
    .map((name, index) => name || `Spieler ${index + 1}`);
}

function sanitizeShoppingList(value) {
  if (!Array.isArray(value)) return [];

  return value
    .slice(0, 200)
    .map(entry => {
      if (!entry || typeof entry !== 'object') return null;
      const ingredient = sanitizeString(entry.ingredient, 80);
      const label = sanitizeString(entry.label, 80);
      const unit = sanitizeString(entry.unit, 20);
      const amount = Number(entry.amount);
      if ((!ingredient && !label) || !Number.isFinite(amount)) return null;

      const note = sanitizeString(entry.note, 120);
      return {
        ingredient: ingredient || label,
        label: label || ingredient,
        amount,
        unit,
        ...(note ? { note } : {}),
        ...(entry.isSide === true ? { isSide: true } : {})
      };
    })
    .filter(Boolean);
}

function sanitizeTeams(value) {
  if (!Array.isArray(value)) return [];
  return value
    .slice(0, MAX_PARTIES)
    .filter(Array.isArray)
    .map(team => team.filter(index => Number.isInteger(index) && index >= 0 && index < 100).slice(0, 24));
}

export function sanitizeGameMode(value, fallback = 'guessing') {
  return VALID_GAME_MODES.has(value) ? value : fallback;
}

export function sanitizeSummaryReturnTarget(value) {
  return VALID_SUMMARY_RETURN_TARGETS.has(value) ? value : '';
}

export function sanitizeGamePayload(rawGame, options = {}) {
  if (!rawGame || typeof rawGame !== 'object') return null;

  const fallbackPhase = options.allowSpectatorPhaseFallback ? 'game' : 'config';
  const rounds = sanitizeRecipeCollection(rawGame.rounds, 24);
  const players = sanitizePlayerArray(rawGame.players, 6);
  const gameMode = sanitizeGameMode(rawGame.gameMode);

  return {
    ...rawGame,
    id: sanitizeString(rawGame.id, 80),
    title: sanitizeString(rawGame.title, 80),
    phase: VALID_PHASES.has(rawGame.phase) ? rawGame.phase : fallbackPhase,
    gameMode,
    finished: !!rawGame.finished,
    createdAt: sanitizeString(rawGame.createdAt, 40),
    updatedAt: clampNumber(rawGame.updatedAt, 0, Number.MAX_SAFE_INTEGER, Date.now()),
    settings: {
      players: clampNumber(rawGame.settings?.players, 1, 6, 4),
      recipesPerPerson: clampNumber(rawGame.settings?.recipesPerPerson, 6, 10, 6),
      meatAllowed: sanitizeBoolean(rawGame.settings?.meatAllowed, true),
      animalAllowed: sanitizeBoolean(rawGame.settings?.animalAllowed, true),
      fishAllowed: sanitizeBoolean(rawGame.settings?.fishAllowed, true),
      spicyAllowed: sanitizeBoolean(rawGame.settings?.spicyAllowed, true),
      people: sanitizePeople(rawGame.settings?.people),
      teams: sanitizeTeams(rawGame.settings?.teams),
      antipasti: sanitizeBoolean(rawGame.settings?.antipasti, false),
      antipastiItems: sanitizeAntipastiSelection(rawGame.settings?.antipastiItems)
    },
    summaryReturnTarget: sanitizeSummaryReturnTarget(rawGame.summaryReturnTarget),
    rounds,
    shoppingList: sanitizeShoppingList(rawGame.shoppingList),
    shoppingExport: sanitizeString(rawGame.shoppingExport, 12000),
    shoppingListLocked: sanitizeBoolean(rawGame.shoppingListLocked, false),
    eligibleExtraRecipes: sanitizeRecipeCollection(rawGame.eligibleExtraRecipes, 80),
    addedExtraRecipes: clampNumber(rawGame.addedExtraRecipes, 0, 80, 0),
    players,
    scores: sanitizeScoreArray(rawGame.scores, players.length || 6),
    gameIndex: clampNumber(rawGame.gameIndex, 0, Math.max(0, rounds.length), 0),
    activePlayerTurnIndex: clampNumber(rawGame.activePlayerTurnIndex, 0, Math.max(0, players.length - 1), 0),
    awaitingRecipeReveal: !!rawGame.awaitingRecipeReveal,
    roundHasCorrectTip: !!rawGame.roundHasCorrectTip,
    roundScoreTouched: !!rawGame.roundScoreTouched,
    runId: sanitizeString(rawGame.runId, 80),
    countedRunId: sanitizeString(rawGame.countedRunId, 80)
  };
}

export function sanitizeEndpointUrl(rawValue) {
  const value = sanitizeString(rawValue, 500);
  if (!value) return '';

  try {
    const url = new URL(value);
    const isHttps = url.protocol === 'https:';
    const isLocalhost = url.protocol === 'http:' && (
      url.hostname === 'localhost'
      || url.hostname === '127.0.0.1'
      || url.hostname === '::1'
    );

    if (!isHttps && !isLocalhost) return '';
    return `${url.origin}${url.pathname}`.replace(/\/+$/, '');
  } catch {
    return '';
  }
}
