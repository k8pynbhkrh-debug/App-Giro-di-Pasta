import { GAME_MODE_OPEN, normalizeGameMode } from './game-session.mjs';

function pluralizeRounds(count) {
  return count === 1 ? 'Runde' : 'Runden';
}

export function buildRoundProgressModel(game) {
  const rounds = Array.isArray(game?.rounds) ? game.rounds : [];
  const totalRounds = rounds.length;
  const modeLabel = normalizeGameMode(game?.gameMode) === GAME_MODE_OPEN ? 'Ohne Raten' : 'Mit Raten';

  if (totalRounds === 0) {
    return {
      caption: 'Noch keine Runden geplant',
      detail: modeLabel,
      steps: []
    };
  }

  const gameIndex = Number.isFinite(game?.gameIndex) ? game.gameIndex : 0;
  const finished = !!game?.finished || gameIndex >= totalRounds;
  const phase = game?.phase || 'config';
  const currentIndex = finished
    ? totalRounds - 1
    : Math.max(0, Math.min(gameIndex, totalRounds - 1));

  let caption = `Runde ${currentIndex + 1} von ${totalRounds}`;
  let detail;

  if (finished) {
    caption = 'Spiel beendet';
    detail = `${totalRounds} von ${totalRounds} Runden gespielt · ${modeLabel}`;
  } else if (phase !== 'game') {
    caption = `Bereit für ${totalRounds} ${pluralizeRounds(totalRounds)}`;
    detail = `Start mit Runde 1 · ${modeLabel}`;
  } else {
    const remainingAfterCurrent = Math.max(totalRounds - currentIndex - 1, 0);
    detail = remainingAfterCurrent === 0
      ? `Letzte Runde · ${modeLabel}`
      : `Noch ${remainingAfterCurrent} ${pluralizeRounds(remainingAfterCurrent)} · ${modeLabel}`;
  }

  const steps = Array.from({ length: totalRounds }, (_, index) => {
    let state = 'pending';

    if (finished) {
      state = 'done';
    } else if (phase !== 'game') {
      state = index === 0 ? 'current' : 'pending';
    } else if (index < currentIndex) {
      state = 'done';
    } else if (index === currentIndex) {
      state = 'current';
    }

    return {
      label: `Runde ${index + 1}`,
      state
    };
  });

  return { caption, detail, steps };
}
