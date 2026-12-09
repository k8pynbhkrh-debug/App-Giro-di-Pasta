import {
  buildPreparationPlan,
  buildReminderExport,
  formatShoppingEntry,
  getAllRecipes,
  getImageCandidatesForRound
} from '../lib/recipe-engine.mjs';
import {
  GAME_MODE_GUESSING,
  GAME_MODE_OPEN,
  formatGameLabel,
  getDefaultPartyNames,
  isGuessingMode,
  isOpenMode,
  recomputeShoppingArtifacts
} from '../lib/game-session.mjs';
import {
  buildRecipeRecapExportText,
  formatRoundLabel as formatRoundLabelFromState,
  getCurrentRound as getCurrentRoundFromState,
  getPlayedRounds as getPlayedRoundsFromState,
  isRoundScoreEnabled as isRoundScoreEnabledFromState,
  getScoreEntriesInPlayerOrder as getScoreEntriesInPlayerOrderFromState,
  getScoreLeaders as getScoreLeadersFromState,
  getSpectatorRecipeNames as getSpectatorRecipeNamesFromState,
  isRoundScoringLocked as isRoundScoringLockedFromState
} from '../lib/gameplay-state.mjs';
import { createGameplayRenderer } from '../ui/gameplay-rendering.mjs';
import { createPlanningRenderer } from '../ui/planning-rendering.mjs';
import {
  describePeople,
  getInitialPeopleRows,
  renderPeopleEditor,
  renderTeamsStep
} from '../ui/people-teams-ui.mjs';
import { renderAntipastiPicker } from '../ui/antipasti-ui.mjs';

export function initControllerRendering(context) {
  const {
    dom,
    controllerState,
    methods
  } = context;

  const {
    landingSection,
    configSection,
    summarySection,
    preparationSection,
    teamsSetupSection,
    playersSetupSection,
    gameSection,
    menuEl,
    currentGameLabelEl,
    peopleEditorEl,
    peopleSummaryEl,
    antipastiWantedEl,
    antipastiPickerEl,
    antipastiHintEl,
    recipesPerPersonEl,
    gameModeGuessingEl,
    gameModeOpenEl,
    spicyAllowedEl,
    statusEl,
    summaryRecipeHeadingEl,
    summaryModeNoteEl,
    summaryExtraRecipesSectionEl,
    startGameBtn,
    spectatorSection,
    skipRecipeBtn,
    finishGameBtn,
    bonusRoundPromptEl,
    bonusRoundBtn,
    startAnotherGameBtn
  } = dom;

  const planningRenderer = createPlanningRenderer({
    dom,
    formatGameLabel,
    canOpenPlanningEditor(game) {
      return methods.canOpenPlanningEditor?.(game) ?? false;
    },
    isGuessingMode,
    buildPreparationPlan,
    formatShoppingEntry,
    getDefaultPartyNames,
    recomputeShoppingArtifacts
  });

  const gameplayRenderer = createGameplayRenderer({
    dom,
    isGuessingMode,
    isOpenMode,
    getImageCandidatesForRound,
    getScoreEntriesInPlayerOrder: getScoreEntriesInPlayerOrderFromState,
    getScoreLeaders: getScoreLeadersFromState,
    getCurrentRound: getCurrentRoundFromState,
    getPlayedRounds: getPlayedRoundsFromState,
    isRoundScoringLocked(game) {
      return isRoundScoringLockedFromState(game, isGuessingMode);
    },
    isRoundScoreEnabled: isRoundScoreEnabledFromState,
    formatRoundLabel: formatRoundLabelFromState,
    getSpectatorRecipeNames(game) {
      return getSpectatorRecipeNamesFromState(game, { isOpenMode, getAllRecipes });
    }
  });

  methods.hideAllSections = function hideAllSections() {
    landingSection.classList.add('hidden');
    configSection.classList.add('hidden');
    summarySection.classList.add('hidden');
    preparationSection.classList.add('hidden');
    teamsSetupSection?.classList.add('hidden');
    playersSetupSection.classList.add('hidden');
    gameSection.classList.add('hidden');
    spectatorSection.classList.add('hidden');
  };

  methods.renderGameList = function renderGameList() {
    planningRenderer.renderGameList(controllerState.games, controllerState.currentGameId, {
      onLoadGame(gameId) {
        methods.setCurrentGame(gameId);
        menuEl.classList.remove('open');
      },
      onEditGame: methods.openPlanningEditor
    });
  };

  methods.renderLandingGameList = function renderLandingGameList() {
    planningRenderer.renderLandingGameList(controllerState.games, {
      onLoadGame: methods.setCurrentGame,
      onEditGame: methods.openPlanningEditor
    });
  };

  methods.renderRecipeList = function renderRecipeList(game) {
    planningRenderer.renderRecipeList(game);
  };

  methods.renderExtraRecipeOptions = function renderExtraRecipeOptions(game) {
    planningRenderer.renderExtraRecipeOptions(game, methods.getAvailableExtraRecipeGroups(game));
  };

  methods.renderExtraRecipePicker = function renderExtraRecipePicker() {
    planningRenderer.renderExtraRecipePicker();
  };

  methods.renderShoppingListFromGame = function renderShoppingListFromGame(game) {
    planningRenderer.renderShoppingListFromGame(game);
  };

  methods.renderPreparationSection = function renderPreparationSection(game) {
    planningRenderer.renderPreparationSection(game);
  };

  methods.renderPlayerInputs = function renderPlayerInputs(game) {
    planningRenderer.renderPlayerInputs(game);
  };

  methods.renderScoreStrip = function renderScoreStrip(game) {
    gameplayRenderer.renderScoreStrip(game);
  };

  methods.renderGameProgress = function renderGameProgress(game) {
    gameplayRenderer.renderGameProgress(game);
  };

  methods.getShoppingExportText = function getShoppingExportText(game = methods.getCurrentGame()) {
    if (!game) return '';
    return buildReminderExport(game.shoppingList || []).trim();
  };

  methods.getRecipeRecapExportText = function getRecipeRecapExportText(game = methods.getCurrentGame()) {
    return buildRecipeRecapExportText(game, context.methods.getRecipeGuide);
  };

  methods.isRoundScoringLocked = function isRoundScoringLocked(game) {
    return isRoundScoringLockedFromState(game, isGuessingMode);
  };

  methods.renderScoreboard = function renderScoreboard(game) {
    gameplayRenderer.renderScoreboard(game);
  };

  methods.getSelectedGameModeFromForm = function getSelectedGameModeFromForm() {
    return gameModeOpenEl.checked ? GAME_MODE_OPEN : GAME_MODE_GUESSING;
  };

  function getSummaryPrimaryActionLabel(game) {
    if (game?.summaryReturnTarget === 'game') return 'Zurück ins Spiel';
    if (game?.summaryReturnTarget === 'players') return 'Zurück zur Reihenfolge';
    return 'Weiter zur Vorbereitung';
  }

  methods.renderSummaryForMode = function renderSummaryForMode(game) {
    const guessing = isGuessingMode(game);

    summaryRecipeHeadingEl.textContent = guessing ? 'Verdeckte Auswahl' : 'Rundenplan';
    summaryModeNoteEl.classList.remove('hidden');
    if (guessing) {
      summaryModeNoteEl.textContent = game.summaryReturnTarget
        ? 'Die verdeckte Auswahl bleibt geschützt. Du kannst hier weiterhin Einkaufsliste und Export nutzen.'
        : 'Die Rezepte wurden intern ausgewählt. Sichtbar bleiben nur Einkaufsliste und Mengen.';
    } else if (game.summaryReturnTarget === 'game') {
      summaryModeNoteEl.textContent = 'Du bist zurück in der Planung. Bereits laufende oder vergangene Runden bleiben gesperrt; kommende Runden kannst du weiter anpassen.';
    } else {
      summaryModeNoteEl.textContent = 'Die vorgeschlagenen Rezepte sind sichtbar und können vor Spielstart angepasst werden.';
    }
    if (game.shoppingListLocked) {
      summaryModeNoteEl.textContent += ' Die Einkaufsliste bleibt eingefroren; Bonus-Runden laufen mit Resten.';
    }
    summaryExtraRecipesSectionEl.classList.toggle('hidden', guessing);
    startGameBtn.textContent = getSummaryPrimaryActionLabel(game);

    methods.renderRecipeList(game);
    methods.renderShoppingListFromGame(game);
    methods.renderExtraRecipeOptions(game);
  };

  methods.renderRecipeSteps = function renderRecipeSteps(steps) {
    gameplayRenderer.renderRecipeSteps(steps);
  };

  methods.renderRecap = function renderRecap(game) {
    gameplayRenderer.renderRecap(game);
  };

  methods.setGameSubView = function setGameSubView(mode, game = methods.getCurrentGame()) {
    gameplayRenderer.setGameSubView(mode, game);
  };

  methods.renderSpectator = function renderSpectator(game) {
    gameplayRenderer.renderSpectator(game, methods.hideAllSections);
  };

  methods.renderFromCurrentGame = function renderFromCurrentGame() {
    if (controllerState.spectatorMode) return;
    const game = methods.getCurrentGame();
    methods.hideAllSections();
    methods.updateMenuActionState();

    if (!game) {
      landingSection.classList.remove('hidden');
      methods.renderLandingGameList();
      return;
    }

    currentGameLabelEl.textContent = `Aktives Spiel: ${formatGameLabel(game)}`;
    methods.warmSpectatorQr(game);

    if (game.phase === 'config') {
      configSection.classList.remove('hidden');
      statusEl.classList.add('hidden');
      statusEl.textContent = '';
      game.settings.players = Math.max(1, Math.min(6, parseInt(game.settings.players, 10) || 1));
      const rows = getInitialPeopleRows(game.settings);
      if (peopleEditorEl) {
        renderPeopleEditor(peopleEditorEl, rows);
        peopleSummaryEl.textContent = describePeople(rows);
      }
      if (antipastiWantedEl) antipastiWantedEl.checked = game.settings.antipasti === true;
      renderAntipastiPicker(antipastiPickerEl, antipastiHintEl, {
        wanted: game.settings.antipasti === true,
        selectedIds: game.settings.antipastiItems,
        people: rows
      });
      recipesPerPersonEl.value = game.settings.recipesPerPerson || 6;
      gameModeGuessingEl.checked = isGuessingMode(game);
      gameModeOpenEl.checked = isOpenMode(game);
      spicyAllowedEl.checked = game.settings.spicyAllowed;
      return;
    }

    if (game.phase === 'teams') {
      teamsSetupSection.classList.remove('hidden');
      renderTeamsStep(dom, game);
      return;
    }

    if (game.phase === 'summary') {
      if ((game.rounds || []).length > 0) {
        recomputeShoppingArtifacts(game);
        methods.upsertCurrentGame(game);
      }
      summarySection.classList.remove('hidden');
      methods.renderSummaryForMode(game);
      return;
    }

    if (game.phase === 'preparation') {
      preparationSection.classList.remove('hidden');
      methods.renderPreparationSection(game);
      return;
    }

    if (game.phase === 'players') {
      playersSetupSection.classList.remove('hidden');
      methods.renderPlayerInputs(game);
      return;
    }

    gameSection.classList.remove('hidden');
    methods.renderScoreboard(game);
    skipRecipeBtn.disabled = false;
    finishGameBtn.disabled = false;
    bonusRoundPromptEl?.classList.add('hidden');
    bonusRoundBtn?.classList.add('hidden');
    startAnotherGameBtn.classList.add('hidden');

    if (game.finished || game.gameIndex >= game.rounds.length) {
      methods.renderFinal(game);
      return;
    }

    if (isGuessingMode(game)) {
      if (game.awaitingRecipeReveal) methods.renderRoundHandover(game);
      else methods.revealCurrentRecipe(game);
      return;
    }

    if (game.awaitingRecipeReveal) {
      game.awaitingRecipeReveal = false;
      methods.upsertCurrentGame(game);
    }
    methods.revealCurrentRecipe(game);
  };
}
