export function bindPlanningConfigEvents(options) {
  const {
    dom,
    state,
    actions
  } = options;

  const {
    gameListEl,
    landingGameListEl,
    startNewGameBtn,
    createGameBtn,
    restartFromBeginningBtn,
    restartGameBtn,
    gameTitleInputEl,
    playersInputEl,
    recipesPerPersonEl,
    meatAllowedEl,
    animalAllowedEl,
    fishAllowedEl,
    spicyAllowedEl,
    generateBtn,
    statusEl,
    menuEl
  } = dom;

  const {
    getGames,
    setGames,
    getCurrentGame
  } = state;

  const {
    clearGeneratedGameState,
    createGame,
    createRunId,
    filterRecipes,
    getAllRecipes,
    getSelectedGameModeFromForm,
    isGuessingMode,
    openDeleteGameModal,
    openNewGameLanding,
    openRestartFromBeginningModal,
    recomputeShoppingArtifacts,
    renderFromCurrentGame,
    saveGames,
    selectDiverseRecipes,
    setCurrentGame,
    showStatus,
    triggerHaptic,
    upsertCurrentGame,
    insertJokers
  } = actions;

  gameListEl.addEventListener('click', event => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;

    const deleteId = target.dataset.deleteId;
    if (deleteId) {
      openDeleteGameModal(deleteId);
    }
  });

  landingGameListEl.addEventListener('click', event => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;

    const deleteId = target.dataset.landingDeleteId;
    if (deleteId) {
      openDeleteGameModal(deleteId);
    }
  });

  startNewGameBtn.addEventListener('click', () => {
    triggerHaptic('newGame');
    menuEl.classList.remove('open');
    const game = createGame(gameTitleInputEl.value);
    setGames(getGames().concat(game));
    saveGames();
    setCurrentGame(game.id);
    gameTitleInputEl.value = '';
  });

  createGameBtn.addEventListener('click', () => {
    triggerHaptic('newGame');
    openNewGameLanding();
    menuEl.classList.remove('open');
  });

  restartFromBeginningBtn.addEventListener('click', () => {
    openRestartFromBeginningModal();
  });

  restartGameBtn.addEventListener('click', () => {
    const game = getCurrentGame();
    if (!game) return;

    clearGeneratedGameState(game);
    upsertCurrentGame(game);
    menuEl.classList.remove('open');
    renderFromCurrentGame();
  });

  generateBtn.addEventListener('click', () => {
    const game = getCurrentGame();
    if (!game) return;

    const players = Math.max(1, Math.min(6, parseInt(playersInputEl.value, 10) || 1));
    const recipesPerPerson = Math.max(6, Math.min(10, parseInt(recipesPerPersonEl.value, 10) || 6));
    const gameMode = getSelectedGameModeFromForm();
    game.settings = {
      players,
      recipesPerPerson,
      meatAllowed: meatAllowedEl.checked,
      animalAllowed: animalAllowedEl.checked,
      fishAllowed: fishAllowedEl.checked,
      spicyAllowed: spicyAllowedEl.checked
    };
    game.gameMode = gameMode;

    const recipeCatalog = getAllRecipes();
    const eligibleRecipes = filterRecipes(recipeCatalog, game.settings);
    const totalRoundsTarget = recipesPerPerson;
    const jokerRecipes = Math.max(1, Math.round(totalRoundsTarget * 0.2));
    const realRecipeTarget = Math.max(1, totalRoundsTarget - jokerRecipes);
    const realRecipeCount = Math.min(realRecipeTarget, eligibleRecipes.length);

    if (eligibleRecipes.length === 0) {
      showStatus('Keine Rezepte passen zu den gewählten Regeln. Passe die Filter an.', true);
      return;
    }

    const selectedRealRecipes = selectDiverseRecipes(eligibleRecipes, realRecipeCount);
    game.rounds = insertJokers(selectedRealRecipes, jokerRecipes);
    game.shoppingListLocked = false;
    recomputeShoppingArtifacts(game);
    game.eligibleExtraRecipes = eligibleRecipes.filter(
      recipe => !selectedRealRecipes.some(selected => selected.name === recipe.name)
    );
    game.addedExtraRecipes = 0;
    game.summaryReturnTarget = '';
    game.players = [];
    game.scores = [];
    game.gameIndex = 0;
    game.activePlayerTurnIndex = 0;
    game.awaitingRecipeReveal = isGuessingMode(game);
    game.roundHasCorrectTip = false;
    game.roundScoreTouched = false;
    game.phase = 'summary';
    game.finished = false;
    game.runId = createRunId();
    game.countedRunId = '';

    statusEl.classList.add('hidden');

    upsertCurrentGame(game);
    renderFromCurrentGame();
  });
}
