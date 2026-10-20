import assert from 'node:assert/strict';
import test from 'node:test';

import { sanitizeGamePayload } from '../src/lib/game-validation.mjs';
import {
  STORAGE_KEY,
  canRestartGameFromBeginning,
  loadGames,
  normalizeStoredGame,
  resetGameProgressToBeginning
} from '../src/lib/game-session.mjs';
import { canSkipCurrentRecipe } from '../src/lib/gameplay-state.mjs';
import {
  getAllRecipes,
  insertJokers,
  normalizeForId,
  selectDiverseRecipes
} from '../src/lib/recipe-engine.mjs';
import { createLocalQrSource } from '../src/lib/spectator.mjs';

function createRunningGame(overrides = {}) {
  return {
    finished: false,
    awaitingRecipeReveal: false,
    gameIndex: 0,
    rounds: [{ name: 'A' }, { name: 'B' }, { name: 'C' }],
    roundScoreTouched: false,
    ...overrides
  };
}

function createMemoryStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: key => (values.has(key) ? values.get(key) : null),
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)
  };
}

test('canSkipCurrentRecipe allows skipping a revealed round without points', () => {
  assert.equal(canSkipCurrentRecipe(createRunningGame()), true);
});

test('canSkipCurrentRecipe refuses once points were given in the round', () => {
  assert.equal(canSkipCurrentRecipe(createRunningGame({ roundScoreTouched: true })), false);
});

test('canSkipCurrentRecipe refuses missing, finished, hidden and last rounds', () => {
  assert.equal(canSkipCurrentRecipe(null), false);
  assert.equal(canSkipCurrentRecipe(createRunningGame({ finished: true })), false);
  assert.equal(canSkipCurrentRecipe(createRunningGame({ awaitingRecipeReveal: true })), false);
  assert.equal(canSkipCurrentRecipe(createRunningGame({ gameIndex: 2 })), false);
  assert.equal(canSkipCurrentRecipe(createRunningGame({ rounds: 'kaputt' })), false);
});

test('sanitizeGamePayload keeps roundScoreTouched as a strict boolean', () => {
  assert.equal(sanitizeGamePayload({ roundScoreTouched: true }).roundScoreTouched, true);
  assert.equal(sanitizeGamePayload({ roundScoreTouched: 'ja' }).roundScoreTouched, true);
  assert.equal(sanitizeGamePayload({}).roundScoreTouched, false);
});

test('resetGameProgressToBeginning zeroes scores and starts at round 1', () => {
  const game = {
    gameMode: 'guessing',
    players: ['Anna', 'Ben'],
    scores: [4, 7],
    rounds: [{ name: 'A' }, { name: 'B' }],
    gameIndex: 2,
    finished: true,
    roundHasCorrectTip: true,
    roundScoreTouched: true
  };
  assert.equal(canRestartGameFromBeginning(game), true);

  resetGameProgressToBeginning(game);

  assert.deepEqual(game.scores, [0, 0]);
  assert.equal(game.gameIndex, 0);
  assert.equal(game.finished, false);
  assert.equal(game.awaitingRecipeReveal, true);
  assert.equal(game.roundHasCorrectTip, false);
  assert.equal(game.roundScoreTouched, false);
});

test('restart in open mode clears a leftover score lock so skip works in round 1', () => {
  const game = {
    gameMode: 'open',
    players: ['Anna', 'Ben'],
    scores: [],
    rounds: [{ name: 'A' }, { name: 'B' }],
    gameIndex: 1,
    finished: false,
    roundScoreTouched: true
  };

  resetGameProgressToBeginning(game);

  assert.equal(game.roundScoreTouched, false);
  assert.equal(canSkipCurrentRecipe({ ...game, phase: 'game', awaitingRecipeReveal: false }), true);
});

test('canRestartGameFromBeginning refuses games without rounds or players', () => {
  assert.equal(canRestartGameFromBeginning(null), false);
  assert.equal(canRestartGameFromBeginning({ rounds: [], players: ['Anna'] }), false);
  assert.equal(canRestartGameFromBeginning({ rounds: [{ name: 'A' }], players: [] }), false);
});

test('loadGames survives corrupt storage without throwing', () => {
  const reported = [];
  const storage = createMemoryStorage({ [STORAGE_KEY]: '{kaputt' });

  const games = loadGames({ storage, reportError: key => reported.push(key) });

  assert.deepEqual(games, []);
  assert.deepEqual(reported, ['load-games']);
});

test('loadGames drops entries that are not valid games', () => {
  const storage = createMemoryStorage({
    [STORAGE_KEY]: JSON.stringify([null, 42, 'text', { title: 'ohne id' }, { id: 'g1', title: 'Gut' }])
  });

  const games = loadGames({ storage });

  assert.deepEqual(games.map(game => game.id), ['g1']);
});

test('normalizeStoredGame clamps an out-of-range round index', () => {
  const [recipe] = getAllRecipes();
  const game = normalizeStoredGame({
    id: 'g1',
    phase: 'game',
    gameMode: 'guessing',
    players: ['Anna', 'Ben'],
    scores: [0, 0],
    rounds: [{ ...recipe }],
    gameIndex: 99
  });

  assert.equal(game.gameIndex, 1);
});

test('selectDiverseRecipes never returns the same recipe twice', () => {
  const recipes = getAllRecipes();
  for (let run = 0; run < 25; run += 1) {
    const selected = selectDiverseRecipes(recipes, 12);
    const ids = selected.map(recipe => normalizeForId(recipe.name));
    assert.equal(new Set(ids).size, ids.length);
    assert.equal(selected.length, Math.min(12, recipes.length));
  }
});

test('selectDiverseRecipes stops when fewer recipes than requested exist', () => {
  const recipes = getAllRecipes().slice(0, 3);
  assert.equal(selectDiverseRecipes(recipes, 10).length, 3);
});

test('insertJokers keeps all recipes in order and adds the requested jokers', () => {
  const recipes = [{ name: 'A' }, { name: 'B' }, { name: 'C' }];
  const rounds = insertJokers(recipes, 2);

  assert.equal(rounds.length, 5);
  assert.equal(rounds.filter(round => round.isJoker).length, 2);
  assert.deepEqual(rounds.filter(round => !round.isJoker).map(round => round.name), ['A', 'B', 'C']);
});

test('createLocalQrSource returns an empty string when no local QR library is available', () => {
  assert.equal(createLocalQrSource('https://example.test/?watch=1', { localQr: null }), '');
});

test('createLocalQrSource reports errors and never falls back to a remote service', () => {
  const reported = [];
  const failingQr = {
    createSvgDataUrl() {
      throw new Error('zu lang');
    }
  };

  const source = createLocalQrSource('https://example.test/?watch=1', {
    localQr: failingQr,
    reportError: key => reported.push(key)
  });

  assert.equal(source, '');
  assert.deepEqual(reported, ['create-local-qr-source']);
});

test('createLocalQrSource returns the locally generated data URL', () => {
  const localQr = {
    createSvgDataUrl: url => `data:image/svg+xml,${encodeURIComponent(url)}`
  };

  const source = createLocalQrSource('https://example.test/?watch=1', { localQr });

  assert.match(source, /^data:image\/svg\+xml,/);
});
