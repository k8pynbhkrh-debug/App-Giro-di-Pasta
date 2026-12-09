import {
  addTeam,
  loadAntipastiDefault,
  saveAntipastiDefault,
  buildParties,
  deriveRecipeRules,
  DIETS,
  findPeopleWithoutDiet,
  needsTeams,
  planDietMix,
  sanitizePeople,
  selectRecipesByDietMix
} from '../lib/party-planning.mjs';
import {
  describePeople,
  readPeopleRows,
  readTeamSelection,
  renderPeopleEditor
} from './people-teams-ui.mjs';
import { readAntipastiSelection, renderAntipastiPicker } from './antipasti-ui.mjs';

function deviceStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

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
    peopleEditorEl,
    peopleSummaryEl,
    addPersonBtn,
    antipastiWantedEl,
    antipastiPickerEl,
    antipastiHintEl,
    recipesPerPersonEl,
    spicyAllowedEl,
    teamsPickerEl,
    teamsConfirmBtn,
    teamsUndoBtn,
    teamsBackBtn,
    teamsStatusEl,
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
    game.settings.antipastiItems = loadAntipastiDefault(deviceStorage());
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

  function updateAntipastiPicker() {
    renderAntipastiPicker(antipastiPickerEl, antipastiHintEl, {
      wanted: antipastiWantedEl.checked,
      selectedIds: readAntipastiSelection(antipastiPickerEl),
      people: readPeopleRows(peopleEditorEl)
    });
  }

  function updatePeopleSummary() {
    peopleSummaryEl.textContent = describePeople(readPeopleRows(peopleEditorEl));
    updateAntipastiPicker();
  }

  antipastiWantedEl.addEventListener('change', updateAntipastiPicker);
  antipastiPickerEl?.addEventListener('change', updateAntipastiPicker);

  addPersonBtn.addEventListener('click', () => {
    const rows = readPeopleRows(peopleEditorEl);
    if (rows.length >= 24) return;
    rows.push({ name: '', diet: '' });
    renderPeopleEditor(peopleEditorEl, rows);
    updatePeopleSummary();
    peopleEditorEl.querySelector('.person-row:last-child .person-name')?.focus();
  });

  peopleEditorEl.addEventListener('click', event => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const removeIndex = parseInt(target.dataset.removePerson || '', 10);
    if (Number.isNaN(removeIndex)) return;
    const rows = readPeopleRows(peopleEditorEl);
    if (rows.length <= 1) return;
    rows.splice(removeIndex, 1);
    renderPeopleEditor(peopleEditorEl, rows);
    updatePeopleSummary();
  });

  peopleEditorEl.addEventListener('input', updatePeopleSummary);
  peopleEditorEl.addEventListener('change', event => {
    const target = event.target;
    if (target instanceof HTMLSelectElement && target.classList.contains('person-diet')) {
      target.classList.toggle('is-missing', !DIETS.includes(target.value));
    }
    updatePeopleSummary();
  });

  function showTeamsStatus(message) {
    teamsStatusEl.textContent = message;
    teamsStatusEl.style.color = 'var(--danger)';
    teamsStatusEl.classList.toggle('hidden', !message);
  }

  function samePeopleOrder(a, b) {
    return a.length === b.length && a.every((person, index) => person.name === b[index]?.name);
  }

  function generateRounds(game) {
    const people = game.settings.people;
    if (findPeopleWithoutDiet(people).length > 0) {
      showStatus('Bitte für jede Person eine Essensart wählen.', true);
      game.phase = 'config';
      upsertCurrentGame(game);
      renderFromCurrentGame();
      return;
    }
    const parties = buildParties(people, game.settings.teams);
    game.settings.players = parties.length;
    Object.assign(game.settings, deriveRecipeRules(people));

    const recipeCatalog = getAllRecipes();
    const eligibleRecipes = filterRecipes(recipeCatalog, game.settings);
    const totalRoundsTarget = game.settings.recipesPerPerson;
    const jokerRecipes = Math.max(1, Math.round(totalRoundsTarget * 0.2));
    const realRecipeTarget = Math.max(1, totalRoundsTarget - jokerRecipes);

    if (eligibleRecipes.length === 0) {
      showStatus('Keine Rezepte passen zu den gewählten Regeln. Passe die Filter an.', true);
      game.phase = 'config';
      upsertCurrentGame(game);
      renderFromCurrentGame();
      return;
    }

    const mix = planDietMix(realRecipeTarget, people);
    const selectedRealRecipes = selectRecipesByDietMix(eligibleRecipes, mix, selectDiverseRecipes);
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
  }

  generateBtn.addEventListener('click', () => {
    const game = getCurrentGame();
    if (!game) return;

    const rawRows = readPeopleRows(peopleEditorEl);
    const withoutDiet = findPeopleWithoutDiet(rawRows);
    if (withoutDiet.length > 0) {
      const names = withoutDiet.map(index => rawRows[index].name.trim() || `Person ${index + 1}`).join(', ');
      showStatus(`Bitte für jede Person eine Essensart wählen – fehlt noch bei: ${names}.`, true);
      return;
    }
    const people = sanitizePeople(rawRows);
    if (people.length === 0) {
      showStatus('Bitte mindestens eine Person eintragen.', true);
      return;
    }

    const previousPeople = Array.isArray(game.settings.people) ? game.settings.people : [];
    const recipesPerPerson = Math.max(6, Math.min(10, parseInt(recipesPerPersonEl.value, 10) || 6));
    game.gameMode = getSelectedGameModeFromForm();
    game.settings = {
      ...game.settings,
      people,
      teams: samePeopleOrder(people, previousPeople) ? (game.settings.teams || []) : [],
      antipasti: antipastiWantedEl.checked,
      antipastiItems: readAntipastiSelection(antipastiPickerEl),
      recipesPerPerson,
      spicyAllowed: spicyAllowedEl.checked
    };

    if (game.settings.antipasti) saveAntipastiDefault(deviceStorage(), game.settings.antipastiItems);

    if (needsTeams(people)) {
      showTeamsStatus('');
      game.phase = 'teams';
      upsertCurrentGame(game);
      renderFromCurrentGame();
      return;
    }

    game.settings.teams = [];
    generateRounds(game);
  });

  teamsConfirmBtn.addEventListener('click', () => {
    const game = getCurrentGame();
    if (!game || game.phase !== 'teams') return;

    const people = game.settings.people || [];
    try {
      buildParties(people, game.settings.teams);
      showTeamsStatus('');
      generateRounds(game);
      return;
    } catch {
      // noch nicht vollständig → nächstes Team festlegen
    }

    try {
      game.settings.teams = addTeam(people.length, game.settings.teams || [], readTeamSelection(teamsPickerEl));
      showTeamsStatus('');
      triggerHaptic('confirm');
    } catch (error) {
      showTeamsStatus(String(error.message || error).replace(/^\[party-planning\]\s*/, ''));
      return;
    }
    upsertCurrentGame(game);
    renderFromCurrentGame();
  });

  teamsUndoBtn.addEventListener('click', () => {
    const game = getCurrentGame();
    if (!game || game.phase !== 'teams') return;
    game.settings.teams = (game.settings.teams || []).slice(0, -1);
    showTeamsStatus('');
    upsertCurrentGame(game);
    renderFromCurrentGame();
  });

  teamsBackBtn.addEventListener('click', () => {
    const game = getCurrentGame();
    if (!game) return;
    game.phase = 'config';
    showTeamsStatus('');
    upsertCurrentGame(game);
    renderFromCurrentGame();
  });
}
