import assert from 'node:assert/strict';
import test from 'node:test';

import {
  normalizeStoredGame
} from '../src/lib/game-session.mjs';
import {
  PUBLIC_APP_URL,
  decodeSpectatorSnapshot,
  encodeSpectatorSnapshot,
  getSpectatorUrl,
  resolveSpectatorBaseHref
} from '../src/lib/spectator.mjs';

test('Zuschauer-Basis: http(s)-Seite bleibt erhalten', () => {
  assert.equal(resolveSpectatorBaseHref('https://example.org/spiel?x=1'), 'https://example.org/spiel?x=1');
  assert.equal(resolveSpectatorBaseHref('http://localhost:5173/'), 'http://localhost:5173/');
});

test('Zuschauer-Basis: iOS-App (giro://) und file:// nutzen die öffentliche Adresse', () => {
  assert.equal(resolveSpectatorBaseHref('giro://app/index.html'), PUBLIC_APP_URL);
  assert.equal(resolveSpectatorBaseHref('file:///x/index.html'), PUBLIC_APP_URL);
});

test('Zuschauer-Basis: ungültige oder leere Adresse → öffentliche Adresse', () => {
  assert.equal(resolveSpectatorBaseHref(''), PUBLIC_APP_URL);
  assert.equal(resolveSpectatorBaseHref(undefined), PUBLIC_APP_URL);
});

function withWindowHref(href, fn) {
  const hadWindow = 'window' in globalThis;
  const previous = globalThis.window;
  globalThis.window = { location: { href } };
  try {
    return fn();
  } finally {
    if (hadWindow) globalThis.window = previous;
    else delete globalThis.window;
  }
}

test('Zuschauer-Link in der iOS-App zeigt ohne Vorgabe auf die öffentliche Adresse', () => {
  const url = new URL(withWindowHref('giro://app/index.html', () => getSpectatorUrl('abc')));
  assert.equal(url.origin, new URL(PUBLIC_APP_URL).origin);
  assert.equal(url.searchParams.get('watch'), 'abc');
});

test('Zuschauer-Link im Browser bleibt auf der aktuellen Seite', () => {
  const url = new URL(withWindowHref('https://example.org/', () => getSpectatorUrl('abc')));
  assert.equal(url.origin, 'https://example.org');
  assert.equal(url.searchParams.get('watch'), 'abc');
});

test('normalizeStoredGame resets scoring state for open mode games', () => {
  const normalized = normalizeStoredGame({
    id: 'game_open',
    title: 'Offenes Spiel',
    createdAt: '2026-04-02T10:00:00.000Z',
    phase: 'game',
    gameMode: 'open',
    settings: {
      players: 2,
      recipesPerPerson: 6,
      meatAllowed: true,
      animalAllowed: true,
      fishAllowed: true,
      spicyAllowed: true
    },
    rounds: [
      {
        name: 'Carbonara',
        isJoker: false,
        ingredients: {
          'Eier (Stk)': 2
        }
      }
    ],
    players: ['Anna', 'Ben'],
    scores: [5, 3],
    gameIndex: 0,
    activePlayerTurnIndex: 0,
    awaitingRecipeReveal: false,
    roundHasCorrectTip: true,
    finished: false,
    runId: '',
    countedRunId: ''
  });

  assert.equal(normalized.gameMode, 'open');
  assert.deepEqual(normalized.scores, []);
  assert.equal(normalized.roundHasCorrectTip, false);
  assert.match(normalized.runId, /^run_/);
});

test('guessing-mode spectator snapshots round-trip without exposing recipe names', () => {
  const snapshot = encodeSpectatorSnapshot({
    id: 'game_watch',
    gameMode: 'guessing',
    phase: 'game',
    finished: false,
    rounds: [
      { name: 'Carbonara', isJoker: false, ingredients: {} },
      { name: 'Joker-Runde 1', isJoker: true, ingredients: {} }
    ],
    players: ['Anna', 'Ben'],
    scores: [2, 4],
    gameIndex: 1,
    activePlayerTurnIndex: 1
  });

  const decoded = decodeSpectatorSnapshot(snapshot);

  assert.equal(decoded.id, 'game_watch');
  assert.equal(decoded.gameMode, 'guessing');
  assert.deepEqual(decoded.players, ['Anna', 'Ben']);
  assert.deepEqual(decoded.scores, [2, 4]);
  assert.equal(decoded.rounds.length, 2);
  assert.equal(decoded.rounds[0].name, 'Runde 1');
  assert.equal(decoded.rounds[1].name, 'Runde 2');
});

test('normalizeStoredGame preserves frozen shopping lists for finished bonus-round games', () => {
  const normalized = normalizeStoredGame({
    id: 'game_bonus_finished',
    title: 'Bonus Finale',
    createdAt: '2026-04-02T10:00:00.000Z',
    phase: 'game',
    gameMode: 'guessing',
    settings: {
      players: 2,
      recipesPerPerson: 6,
      meatAllowed: true,
      animalAllowed: true,
      fishAllowed: true,
      spicyAllowed: true
    },
    rounds: [
      { name: 'Carbonara', isJoker: false, ingredients: {} },
      { name: 'Bonus-Joker 1', isJoker: true, isBonusRound: true, bonusSource: 'joker', scoreEnabled: false, ingredients: {} }
    ],
    shoppingList: [
      { ingredient: 'Pasta', label: 'Pasta', amount: 500, unit: 'g' }
    ],
    shoppingExport: 'Pasta 500 g',
    shoppingListLocked: true,
    players: ['Anna', 'Ben'],
    scores: [7, 5],
    gameIndex: 2,
    activePlayerTurnIndex: 0,
    awaitingRecipeReveal: false,
    roundHasCorrectTip: false,
    finished: true,
    runId: 'run_bonus_1',
    countedRunId: ''
  });

  assert.equal(normalized.gameIndex, 2);
  assert.equal(normalized.shoppingListLocked, true);
  assert.deepEqual(normalized.shoppingList, [
    { ingredient: 'Pasta', label: 'Pasta', amount: 500, unit: 'g' }
  ]);
  assert.equal(normalized.countedRunId, 'run_bonus_1');
});
