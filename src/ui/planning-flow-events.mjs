import { filterPickerBySearch } from './recipe-book-ui.mjs';

export function bindPlanningFlowEvents(options) {
  const {
    dom,
    state,
    actions
  } = options;

  const {
    startGameBtn,
    newRoundBtn,
    extraRecipeSelectEl,
    addExtraRecipesBtn,
    preparationNextBtn,
    preparationBackBtn,
    confirmPlayersBtn,
    backToSummaryBtn,
    recipeListEl,
    extraRecipePickerListEl,
    confirmExtraRecipesBtn,
    cancelExtraRecipesBtn,
    confirmDeleteGameBtn,
    cancelDeleteGameBtn,
    confirmRestartFromBeginningBtn,
    cancelRestartFromBeginningBtn
  } = dom;

  const {
    getCurrentGame
  } = state;

  const {
    addSelectedExtraRecipes,
    clearGeneratedGameState,
    closeDeleteGameModal,
    closeExtraRecipeModal,
    closeRestartFromBeginningModal,
    confirmDeleteGame,
    confirmRestartFromBeginning,
    createRunId,
    getDefaultPartyNames,
    isGuessingMode,
    isOpenMode,
    openExtraRecipeModal,
    recomputeShoppingArtifacts,
    renderFromCurrentGame,
    restoreRemovedRecipeToPool,
    showStatus,
    shuffle,
    triggerHaptic,
    tryLockPortrait,
    upsertCurrentGame
  } = actions;

  addExtraRecipesBtn.addEventListener('click', () => {
    openExtraRecipeModal();
  });

  dom.extraRecipeSearchEl?.addEventListener('input', () => {
    filterPickerBySearch(extraRecipePickerListEl, dom.extraRecipeSearchEl.value);
  });

  recipeListEl.addEventListener('click', event => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;

    const removeBtn = target.closest('[data-remove-round-index]');
    if (!(removeBtn instanceof HTMLElement)) return;

    const game = getCurrentGame();
    if (!game || game.phase !== 'summary' || isGuessingMode(game)) return;

    const removeIndex = parseInt(removeBtn.dataset.removeRoundIndex || '', 10);
    if (Number.isNaN(removeIndex)) return;

    const removedRound = game.rounds.splice(removeIndex, 1)[0];
    if (!removedRound) return;

    if (game.summaryReturnTarget === 'game' && !game.finished) {
      if (removeIndex < game.gameIndex) {
        game.gameIndex = Math.max(0, game.gameIndex - 1);
      } else if (game.gameIndex >= game.rounds.length) {
        game.gameIndex = Math.max(0, game.rounds.length - 1);
      }
    }

    if (removedRound.isExtraSelection && (game.addedExtraRecipes || 0) > 0) {
      game.addedExtraRecipes -= 1;
    }
    restoreRemovedRecipeToPool(game, removedRound);
    recomputeShoppingArtifacts(game);

    upsertCurrentGame(game);
    renderFromCurrentGame();
    showStatus(`${removedRound.name} wurde entfernt.`);
  });

  confirmExtraRecipesBtn.addEventListener('click', () => {
    const game = getCurrentGame();
    if (!game || game.phase !== 'summary' || isGuessingMode(game)) return;

    const selectedNames = Array.from(
      extraRecipePickerListEl.querySelectorAll('input[type="checkbox"]:checked')
    ).map(input => input.value).filter(Boolean);

    Array.from(extraRecipeSelectEl.options).forEach(option => {
      option.selected = selectedNames.includes(option.value);
    });

    const addedCount = addSelectedExtraRecipes(game, selectedNames);
    triggerHaptic('confirm');
    closeExtraRecipeModal();

    if (addedCount === 0) return;

    upsertCurrentGame(game);
    renderFromCurrentGame();
    showStatus(`${addedCount} Zusatzrezept(e) hinzugefügt.`);
  });

  cancelExtraRecipesBtn.addEventListener('click', () => {
    closeExtraRecipeModal();
  });

  confirmDeleteGameBtn.addEventListener('click', () => {
    confirmDeleteGame();
  });

  cancelDeleteGameBtn.addEventListener('click', () => {
    closeDeleteGameModal();
  });

  confirmRestartFromBeginningBtn.addEventListener('click', () => {
    confirmRestartFromBeginning();
  });

  cancelRestartFromBeginningBtn.addEventListener('click', () => {
    closeRestartFromBeginningModal();
  });

  startGameBtn.addEventListener('click', () => {
    const game = getCurrentGame();
    if (!game || game.rounds.length === 0) return;

    if (game.summaryReturnTarget) {
      game.phase = game.summaryReturnTarget;
      game.summaryReturnTarget = '';
      upsertCurrentGame(game);
      renderFromCurrentGame();
      return;
    }

    game.phase = 'preparation';
    upsertCurrentGame(game);
    renderFromCurrentGame();
  });

  preparationNextBtn.addEventListener('click', () => {
    const game = getCurrentGame();
    if (!game || game.rounds.length === 0) return;

    const defaultNames = getDefaultPartyNames(game);
    game.settings.players = defaultNames.length;
    game.phase = 'players';
    if (game.players.length !== game.settings.players) {
      game.players = defaultNames;
    }

    upsertCurrentGame(game);
    renderFromCurrentGame();
  });

  preparationBackBtn.addEventListener('click', () => {
    const game = getCurrentGame();
    if (!game) return;

    game.phase = 'summary';
    upsertCurrentGame(game);
    renderFromCurrentGame();
  });

  newRoundBtn.addEventListener('click', () => {
    const game = getCurrentGame();
    if (!game) return;

    clearGeneratedGameState(game);
    upsertCurrentGame(game);
    renderFromCurrentGame();
  });

  confirmPlayersBtn.addEventListener('click', () => {
    const game = getCurrentGame();
    if (!game) return;

    game.settings.players = Math.max(1, Math.min(6, parseInt(game.settings.players, 10) || 1));
    const names = [];
    for (let i = 0; i < game.settings.players; i++) {
      const input = document.getElementById(`playerName${i + 1}`);
      const name = input && input.value.trim() ? input.value.trim() : `Spieler ${i + 1}`;
      names.push(name);
    }

    game.players = names;
    if (isGuessingMode(game) && game.scores.length !== names.length) {
      game.scores = names.map(() => 0);
    } else if (isOpenMode(game)) {
      game.scores = [];
    }
    game.rounds = shuffle(game.rounds);
    game.phase = 'game';
    game.summaryReturnTarget = '';
    game.gameIndex = 0;
    game.awaitingRecipeReveal = isGuessingMode(game);
    game.roundHasCorrectTip = false;
    game.roundScoreTouched = false;
    game.activePlayerTurnIndex = 0;
    game.finished = false;
    if (!game.runId) game.runId = createRunId();

    upsertCurrentGame(game);
    void tryLockPortrait();
    renderFromCurrentGame();
  });

  backToSummaryBtn.addEventListener('click', () => {
    const game = getCurrentGame();
    if (!game) return;

    game.phase = 'preparation';
    game.summaryReturnTarget = '';
    upsertCurrentGame(game);
    renderFromCurrentGame();
  });
}
