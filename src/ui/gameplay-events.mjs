import { canSkipCurrentRecipe } from '../lib/gameplay-state.mjs';

export function bindGameplayEvents(options) {
  const {
    dom,
    state,
    actions
  } = options;

  const {
    bonusRoundBtn,
    bonusRoundPickerListEl,
    confirmBonusRoundsBtn,
    cancelBonusRoundsBtn,
    scoreListEl,
    revealRecipeBtn,
    skipRecipeBtn,
    finishGameBtn,
    startAnotherGameBtn
  } = dom;

  const {
    getCurrentGame
  } = state;

  const {
    addSelectedBonusRounds,
    canRestartGameFromBeginning,
    closeBonusRoundModal,
    finalizeRoundScore,
    isGuessingMode,
    isRoundScoringLocked,
    openBonusRoundModal,
    openRestartFromBeginningModal,
    renderFinal,
    renderFromCurrentGame,
    renderRoundHandover,
    renderScoreboard,
    revealCurrentRecipe,
    showStatus,
    skipCurrentRecipe,
    syncBonusRoundConfirmState,
    triggerHaptic,
    tryLockPortrait,
    updateRoundActionButtons,
    upsertCurrentGame
  } = actions;

  scoreListEl.addEventListener('click', event => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;

    const game = getCurrentGame();
    if (!isGuessingMode(game)) return;
    if (isRoundScoringLocked(game)) return;

    const index = parseInt(target.dataset.score || '', 10);
    const delta = parseInt(target.dataset.delta || '', 10);
    const kind = target.dataset.kind || '';

    if (Number.isNaN(index) || Number.isNaN(delta)) return;
    if (index === game.activePlayerTurnIndex) return;
    if (kind === 'correct' && game.roundHasCorrectTip) return;

    game.scores[index] += delta;
    game.roundScoreTouched = true;
    if (kind === 'correct') {
      game.roundHasCorrectTip = true;
      showStatus(`${game.players[index]} hat richtig geraten. Die Wertung dieser Runde ist abgeschlossen.`);
    }

    triggerHaptic('score');
    upsertCurrentGame(game);
    renderScoreboard(game);
    updateRoundActionButtons(game);
    if (kind === 'correct') {
      // Kurzer Jubel-Effekt auf der neu gezeichneten Zeile (CSS: .celebrate).
      document
        .querySelector(`#scoreList [data-score="${index}"][data-kind="correct"]`)
        ?.closest('li')
        ?.classList.add('celebrate');
    }
  });

  revealRecipeBtn.addEventListener('click', () => {
    const game = getCurrentGame();
    if (!game || game.finished) return;
    if (!game.awaitingRecipeReveal) return;
    triggerHaptic('reveal');
    void tryLockPortrait();
    revealCurrentRecipe(game);
  });

  skipRecipeBtn.addEventListener('click', () => {
    const game = getCurrentGame();
    if (!game || game.finished) return;
    if (!canSkipCurrentRecipe(game)) {
      if (game.roundScoreTouched) {
        showStatus('In dieser Runde wurden schon Punkte vergeben – bitte die Runde beenden statt skippen.');
      }
      return;
    }
    triggerHaptic('skip');
    skipCurrentRecipe(game);
  });

  finishGameBtn.addEventListener('click', () => {
    const game = getCurrentGame();
    if (!game || game.finished) return;

    if (isGuessingMode(game) && game.awaitingRecipeReveal) {
      revealCurrentRecipe(game);
      return;
    }

    if (isGuessingMode(game)) finalizeRoundScore(game);
    game.gameIndex += 1;
    game.activePlayerTurnIndex = game.players.length > 0
      ? game.gameIndex % game.players.length
      : 0;
    game.awaitingRecipeReveal = isGuessingMode(game);
    game.roundHasCorrectTip = false;
    game.roundScoreTouched = false;

    if (game.gameIndex >= game.rounds.length) {
      renderFinal(game);
    } else if (isGuessingMode(game)) {
      renderRoundHandover(game);
    } else {
      revealCurrentRecipe(game);
    }
  });

  bonusRoundBtn.addEventListener('click', () => {
    const game = getCurrentGame();
    if (!game || !game.finished) return;
    openBonusRoundModal();
  });

  bonusRoundPickerListEl.addEventListener('change', () => {
    syncBonusRoundConfirmState();
  });

  confirmBonusRoundsBtn.addEventListener('click', () => {
    const game = getCurrentGame();
    if (!game || !game.finished) return;

    const selectedKeys = Array.from(
      bonusRoundPickerListEl.querySelectorAll('input[type="checkbox"]:checked')
    ).map(input => input.value).filter(Boolean);

    const addedCount = addSelectedBonusRounds(game, selectedKeys);
    closeBonusRoundModal();
    if (addedCount === 0) return;

    triggerHaptic('confirm');
    upsertCurrentGame(game);
    void tryLockPortrait();
    renderFromCurrentGame();
    showStatus(`${addedCount} Bonus-Runde(n) angehängt. Die Einkaufsliste bleibt unverändert.`);
  });

  cancelBonusRoundsBtn.addEventListener('click', () => {
    closeBonusRoundModal();
  });

  // Neustart vom Endbildschirm löscht alle Punkte – deshalb wie im Menü erst nachfragen.
  startAnotherGameBtn.addEventListener('click', () => {
    const game = getCurrentGame();
    if (!canRestartGameFromBeginning(game)) return;

    triggerHaptic('newGame');
    openRestartFromBeginningModal();
  });
}
