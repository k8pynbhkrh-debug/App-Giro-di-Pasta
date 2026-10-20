import assert from 'node:assert/strict';
import test from 'node:test';

import {
  buildRecipeRecapExportText,
  formatRoundLabel,
  getPlayedRecipeRounds,
  getScoreLeaders,
  isRoundScoringLocked
} from '../src/lib/gameplay-state.mjs';

test('getScoreLeaders returns all tied leaders', () => {
  const leaders = getScoreLeaders({
    players: ['Anna', 'Ben', 'Clara'],
    scores: [5, 7, 7]
  });

  assert.deepEqual(
    leaders.map(entry => ({ name: entry.name, score: entry.score })),
    [
      { name: 'Ben', score: 7 },
      { name: 'Clara', score: 7 }
    ]
  );
});

test('buildRecipeRecapExportText includes played rounds and bonus markers', () => {
  const recap = buildRecipeRecapExportText({
    finished: false,
    gameIndex: 3,
    rounds: [
      { name: 'Carbonara', isJoker: false },
      { name: 'Bonus-Joker 1', isJoker: true, isBonusRound: true, scoreEnabled: false },
      { name: 'Cacio e pepe', isJoker: false, isBonusRound: true, scoreEnabled: false },
      { name: 'Amatriciana', isJoker: false }
    ]
  }, round => ({
    steps: [`Schritt fuer ${round.name}`]
  }));

  assert.deepEqual(
    getPlayedRecipeRounds({
      finished: false,
      gameIndex: 3,
      rounds: [
        { name: 'Carbonara', isJoker: false },
        { name: 'Joker-Runde 1', isJoker: true },
        { name: 'Cacio e pepe', isJoker: false }
      ]
    }).map(round => round.name),
    ['Carbonara', 'Cacio e pepe']
  );

  assert.match(recap, /1\. Carbonara/);
  assert.match(recap, /2\. Bonus-Joker 1 - Freie Wahl · Bonus · ohne Wertung/);
  assert.match(recap, /3\. Cacio e pepe - Bonus · ohne Wertung/);
  assert.doesNotMatch(recap, /Amatriciana/);
});

test('isRoundScoringLocked disables scoring for bonus rounds without points', () => {
  assert.equal(
    isRoundScoringLocked({
      gameMode: 'guessing',
      awaitingRecipeReveal: false,
      finished: false,
      roundHasCorrectTip: false,
      gameIndex: 0,
      rounds: [{ name: 'Carbonara', scoreEnabled: false }]
    }, game => game?.gameMode === 'guessing'),
    true
  );

  assert.equal(
    formatRoundLabel({ name: 'Carbonara', isBonusRound: true, scoreEnabled: false }),
    'Carbonara - Bonus · ohne Wertung'
  );
});
