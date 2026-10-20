import assert from 'node:assert/strict';
import test from 'node:test';

import { buildRoundProgressModel } from '../src/lib/game-progress.mjs';

test('buildRoundProgressModel marks the current round while a game is running', () => {
  const model = buildRoundProgressModel({
    gameMode: 'guessing',
    phase: 'game',
    finished: false,
    gameIndex: 2,
    rounds: [{}, {}, {}, {}]
  });

  assert.equal(model.caption, 'Runde 3 von 4');
  assert.equal(model.detail, 'Noch 1 Runde · Mit Raten');
  assert.deepEqual(model.steps.map(step => step.state), ['done', 'done', 'current', 'pending']);
});

test('buildRoundProgressModel marks all rounds as complete when the game is finished', () => {
  const model = buildRoundProgressModel({
    gameMode: 'open',
    phase: 'game',
    finished: true,
    gameIndex: 3,
    rounds: [{}, {}, {}]
  });

  assert.equal(model.caption, 'Spiel beendet');
  assert.equal(model.detail, '3 von 3 Runden gespielt · Ohne Raten');
  assert.deepEqual(model.steps.map(step => step.state), ['done', 'done', 'done']);
});

test('buildRoundProgressModel previews the first round before the game starts', () => {
  const model = buildRoundProgressModel({
    gameMode: 'guessing',
    phase: 'summary',
    finished: false,
    gameIndex: 0,
    rounds: [{}, {}, {}]
  });

  assert.equal(model.caption, 'Bereit für 3 Runden');
  assert.equal(model.detail, 'Start mit Runde 1 · Mit Raten');
  assert.deepEqual(model.steps.map(step => step.state), ['current', 'pending', 'pending']);
});
