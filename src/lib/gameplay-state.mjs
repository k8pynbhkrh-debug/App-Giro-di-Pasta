export function isRoundScoringLocked(game, isGuessingMode) {
  return !game
    || !isGuessingMode(game)
    || !!game.awaitingRecipeReveal
    || !!game.finished
    || !!game.roundHasCorrectTip
    || !isRoundScoreEnabled(getCurrentRound(game));
}

/**
 * Skippen ist nur erlaubt, solange in der laufenden Runde noch keine Punkte
 * vergeben wurden – sonst würde dasselbe Rezept später ein zweites Mal gewertet.
 */
export function canSkipCurrentRecipe(game) {
  if (!game || game.finished || game.awaitingRecipeReveal) return false;
  if (!Array.isArray(game.rounds)) return false;
  const index = Number.isFinite(game.gameIndex) ? game.gameIndex : 0;
  if (index >= game.rounds.length - 1) return false;
  return !game.roundScoreTouched;
}

export function getCurrentRound(game) {
  if (!game || !Array.isArray(game.rounds)) return null;
  const index = Number.isFinite(game.gameIndex) ? game.gameIndex : 0;
  return game.rounds[index] || null;
}

export function isRoundScoreEnabled(round) {
  return !round || round.scoreEnabled !== false;
}

export function getRoundBadges(round) {
  const badges = [];
  if (round?.isJoker) badges.push('Freie Wahl');
  if (round?.isBonusRound) badges.push('Bonus');
  if (round?.scoreEnabled === false) badges.push('ohne Wertung');
  return badges;
}

export function formatRoundLabel(round, index = null) {
  const name = round?.name || 'Unbekannte Runde';
  const prefix = Number.isFinite(index) ? `${index + 1}. ` : '';
  const badges = getRoundBadges(round);
  return badges.length > 0
    ? `${prefix}${name} - ${badges.join(' · ')}`
    : `${prefix}${name}`;
}

export function getScoreEntriesInPlayerOrder(game) {
  if (!game || !Array.isArray(game.players)) return [];
  return game.players.map((name, idx) => ({
    name,
    score: game.scores?.[idx] ?? 0,
    index: idx
  }));
}

export function getScoreLeaders(game) {
  const entries = getScoreEntriesInPlayerOrder(game);
  if (entries.length === 0) return [];
  const highestScore = Math.max(...entries.map(entry => entry.score));
  return entries.filter(entry => entry.score === highestScore);
}

export function getPlayedRounds(game) {
  const rounds = Array.isArray(game?.rounds) ? game.rounds : [];
  if (game?.finished) return [...rounds];
  const playedCount = Math.max(0, Math.min(Number.isFinite(game?.gameIndex) ? game.gameIndex : 0, rounds.length));
  return rounds.slice(0, playedCount);
}

export function getPlayedRecipeRounds(game) {
  return getPlayedRounds(game).filter(round => !round?.isJoker);
}

export function buildRecipeRecapExportText(game, getRecipeGuide) {
  const playedRounds = getPlayedRounds(game);
  if (playedRounds.length === 0) return '';

  const lines = [];

  playedRounds.forEach((round, idx) => {
    const recipeGuide = getRecipeGuide(round, game);
    lines.push(formatRoundLabel(round, idx));
    if (round.isJoker) {
      lines.push('- Freie Wahl');
    } else {
      recipeGuide.steps.forEach(step => {
        lines.push(`- ${step}`);
      });
    }
    lines.push('');
  });

  return ['Pasta Night - Gespielte Rezepte', ...lines].join('\n').trim();
}

export function getSpectatorRecipeNames(game, options = {}) {
  const { isOpenMode, getAllRecipes } = options;
  if (!game) return [];

  if (isOpenMode(game)) {
    return (game.rounds || []).map((round, index) => ({
      name: formatRoundLabel(round),
      isCurrent: !game.finished && game.phase === 'game' && index === game.gameIndex
    }));
  }

  return getAllRecipes()
    .map(recipe => recipe.name)
    .filter((name, index, list) => list.indexOf(name) === index)
    .sort((a, b) => a.localeCompare(b, 'de-DE'));
}
