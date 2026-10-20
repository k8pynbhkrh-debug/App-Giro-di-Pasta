import test from 'node:test';
import assert from 'node:assert/strict';

import {
  sanitizeEndpointUrl,
  sanitizeGamePayload
} from '../src/lib/game-validation.mjs';

test('sanitizeEndpointUrl accepts https and localhost http only', () => {
  assert.equal(sanitizeEndpointUrl('https://sync.example.com/game/'), 'https://sync.example.com/game');
  assert.equal(sanitizeEndpointUrl('http://localhost:8787/sync'), 'http://localhost:8787/sync');
  assert.equal(sanitizeEndpointUrl('http://evil.example.com/sync'), '');
  assert.equal(sanitizeEndpointUrl('javascript:alert(1)'), '');
});

test('sanitizeGamePayload clamps and sanitizes incoming state', () => {
  const game = sanitizeGamePayload({
    id: 'game_1',
    title: '  Demo\u0000Spiel  ',
    gameMode: 'guessing',
    phase: 'game',
    shoppingListLocked: true,
    settings: {
      players: 99,
      recipesPerPerson: 2,
      meatAllowed: false
    },
    players: [' Alice ', '', 'Bob<script>'],
    scores: [12, -9999, '4'],
    rounds: [
      {
        name: ' Carbonara ',
        isJoker: false,
        isBonusRound: true,
        bonusSource: 'repeat',
        scoreEnabled: false,
        ingredients: { 'Knoblauch (Zehen)': 1, bad: 'x' }
      },
      { name: '', isJoker: false }
    ]
  });

  assert.ok(game);
  assert.equal(game.title, 'Demo Spiel');
  assert.equal(game.settings.players, 6);
  assert.equal(game.settings.recipesPerPerson, 6);
  assert.deepEqual(game.players, ['Alice', 'Spieler 2', 'Bobscript']);
  assert.deepEqual(game.scores, [12, -999, 4]);
  assert.equal(game.shoppingListLocked, true);
  assert.equal(game.rounds.length, 1);
  assert.equal(game.rounds[0].isBonusRound, true);
  assert.equal(game.rounds[0].bonusSource, 'repeat');
  assert.equal(game.rounds[0].scoreEnabled, false);
  assert.deepEqual(game.rounds[0].ingredients, { 'Knoblauch (Zehen)': 1 });
});
