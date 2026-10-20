import assert from 'node:assert/strict';
import test from 'node:test';

import { initControllerFlow } from '../src/app/controller-flow.mjs';
import { initControllerRendering } from '../src/app/controller-rendering.mjs';
import { initControllerState } from '../src/app/controller-state.mjs';

function createClassList(initial = []) {
  const values = new Set(initial);
  return {
    add(...names) {
      names.forEach(name => values.add(name));
    },
    remove(...names) {
      names.forEach(name => values.delete(name));
    },
    contains(name) {
      return values.has(name);
    },
    toggle(name) {
      if (values.has(name)) {
        values.delete(name);
        return false;
      }
      values.add(name);
      return true;
    }
  };
}

function createElement() {
  const children = [];
  return {
    textContent: '',
    value: '',
    checked: false,
    disabled: false,
    dataset: {},
    style: {},
    classList: createClassList(),
    children,
    appendChild(child) {
      children.push(child);
      return child;
    },
    append(...nodes) {
      children.push(...nodes);
    },
    focus() {
      this.focused = true;
    }
  };
}

function createFlowContext() {
  const dom = {
    landingSection: createElement(),
    gameSection: createElement(),
    menuEl: createElement(),
    gameTitleInputEl: createElement(),
    extraRecipeModalEl: createElement(),
    bonusRoundModalEl: createElement(),
    handoverInfoEl: createElement(),
    recipeTitleEl: createElement(),
    recipeMetaEl: createElement(),
    difficultyIndicatorEl: createElement(),
    tipTextEl: createElement(),
    ingredientIllustrationEl: createElement(),
    stepListEl: createElement(),
    skipRecipeBtn: createElement(),
    finishGameBtn: createElement(),
    bonusRoundPromptEl: createElement(),
    bonusRoundBtn: createElement(),
    startAnotherGameBtn: createElement(),
    bonusRoundPickerListEl: createElement(),
    confirmBonusRoundsBtn: createElement(),
    cancelBonusRoundsBtn: createElement(),
    revealScreenEl: createElement(),
    revealPlayerEl: createElement()
  };

  const services = {
    requestScreenWakeLock() {}
  };

  const controllerState = {
    games: [],
    currentGameId: null
  };

  const methods = {
    hideAllSections() {},
    renderLandingGameList() {},
    renderGameList() {},
    renderFromCurrentGame() {},
    renderExtraRecipePicker() {},
    renderRecipeList() {},
    renderRoundHandover() {},
    revealCurrentRecipe() {},
    renderScoreboard() {},
    showStatus() {},
    setGameSubView() {},
    setGameFrameAccent() {},
    setRecipeIllustrationPlaceholder() {},
    renderScoreStrip() {},
    renderGameProgress() {},
    renderRecipeSteps() {},
    renderRecap() {},
    upsertCurrentGame() {},
    getCurrentGame() {
      return null;
    }
  };

  initControllerFlow({ dom, services, controllerState, methods });
  return { dom, services, controllerState, methods };
}

function createStateContext(overrides = {}) {
  const dom = {
    menuEl: createElement(),
    restartFromBeginningBtn: createElement(),
    restartGameBtn: createElement(),
    statusEl: createElement(),
    deleteGameModalEl: createElement(),
    restartFromBeginningModalEl: createElement(),
    ...overrides.dom
  };

  const services = {
    saveGames() {},
    getSpectatorUrl() {
      return '';
    },
    createLocalQrSource() {
      return '';
    },
    pushGameSync() {},
    triggerHaptic() {},
    ...overrides.services
  };

  const controllerState = {
    games: [],
    currentGameId: null,
    pendingDeleteGameId: null,
    pendingRestartFromBeginningGameId: null,
    qrCache: { source: '', url: '' },
    channel: null,
    spectatorMode: false,
    ...overrides.controllerState
  };

  const methods = {
    renderGameList() {},
    renderLandingGameList() {},
    renderFromCurrentGame() {},
    ...overrides.methods
  };

  initControllerState({ dom, services, controllerState, methods });
  return { dom, services, controllerState, methods };
}

function createRenderingContext(game) {
  const dom = {
    landingSection: createElement(),
    configSection: createElement(),
    summarySection: createElement(),
    preparationSection: createElement(),
    playersSetupSection: createElement(),
    gameSection: createElement(),
    gameProgressEl: createElement(),
    menuEl: createElement(),
    currentGameLabelEl: createElement(),
    playersInputEl: createElement(),
    recipesPerPersonEl: createElement(),
    gameModeGuessingEl: createElement(),
    gameModeOpenEl: createElement(),
    meatAllowedEl: createElement(),
    animalAllowedEl: createElement(),
    fishAllowedEl: createElement(),
    spicyAllowedEl: createElement(),
    statusEl: createElement(),
    summaryRecipeHeadingEl: createElement(),
    summaryModeNoteEl: createElement(),
    summaryExtraRecipesSectionEl: createElement(),
    startGameBtn: createElement(),
    spectatorSection: createElement(),
    spectatorProgressEl: createElement(),
    skipRecipeBtn: createElement(),
    finishGameBtn: createElement(),
    bonusRoundPromptEl: createElement(),
    bonusRoundBtn: createElement(),
    startAnotherGameBtn: createElement()
  };

  const controllerState = {
    games: [game],
    currentGameId: game.id,
    spectatorMode: false
  };

  const methods = {
    getCurrentGame() {
      return game;
    },
    updateMenuActionState() {},
    warmSpectatorQr() {},
    upsertCurrentGame() {},
    renderFinal() {},
    revealCurrentRecipe() {},
    renderRoundHandover() {},
    openPlanningEditor() {},
    setCurrentGame() {}
  };

  initControllerRendering({ dom, controllerState, methods });
  return { dom, controllerState, methods };
}

test('addSelectedExtraRecipes appends selected extra recipes and removes them from the pool', () => {
  const { methods } = createFlowContext();

  const game = {
    id: 'game_open',
    phase: 'summary',
    gameMode: 'open',
    settings: {
      players: 2,
      recipesPerPerson: 6,
      meatAllowed: true,
      animalAllowed: true,
      fishAllowed: true,
      spicyAllowed: true
    },
    rounds: [],
    eligibleExtraRecipes: [
      { name: 'Extra Eins', ingredients: { 'Basilikum (g)': 3 } },
      { name: 'Extra Zwei', ingredients: { 'Knoblauch (Zehen)': 1 } }
    ],
    shoppingList: [],
    shoppingExport: ''
  };

  const addedCount = methods.addSelectedExtraRecipes(game, ['Extra Eins']);

  assert.equal(addedCount, 1);
  assert.equal(game.rounds.length, 1);
  assert.equal(game.rounds[0].name, 'Extra Eins');
  assert.equal(game.rounds[0].isExtraSelection, true);
  assert.deepEqual(game.eligibleExtraRecipes.map(recipe => recipe.name), ['Extra Zwei']);
  assert.ok(game.shoppingList.some(entry => entry.ingredient === 'Basilikum (g)'));
});

test('skipCurrentRecipe rotates rounds and keeps the active player in guessing mode', () => {
  const { methods } = createFlowContext();
  let renderedRounds = null;
  let handoverArgs = null;
  let revealCalls = 0;

  methods.renderRecipeList = game => {
    renderedRounds = game.rounds.map(round => round.name);
  };
  methods.renderRoundHandover = (game, fixedPlayerIndex) => {
    handoverArgs = {
      fixedPlayerIndex,
      rounds: game.rounds.map(round => round.name)
    };
  };
  methods.revealCurrentRecipe = () => {
    revealCalls += 1;
  };

  const game = {
    gameMode: 'guessing',
    gameIndex: 0,
    activePlayerTurnIndex: 1,
    rounds: [
      { name: 'Carbonara', isJoker: false },
      { name: 'Cacio e pepe', isJoker: false }
    ]
  };

  methods.skipCurrentRecipe(game);

  assert.deepEqual(renderedRounds, ['Cacio e pepe', 'Carbonara']);
  assert.deepEqual(handoverArgs, {
    fixedPlayerIndex: 1,
    rounds: ['Cacio e pepe', 'Carbonara']
  });
  assert.equal(revealCalls, 0);
});

test('finalizeRoundScore awards the active cook once when no correct guess was made', () => {
  const { methods } = createFlowContext();
  let scoreboardCalls = 0;
  let lastStatus = '';

  methods.renderScoreboard = () => {
    scoreboardCalls += 1;
  };
  methods.showStatus = message => {
    lastStatus = message;
  };

  const game = {
    gameMode: 'guessing',
    activePlayerTurnIndex: 1,
    roundHasCorrectTip: false,
    players: ['Anna', 'Ben'],
    scores: [0, 0]
  };

  methods.finalizeRoundScore(game);
  methods.finalizeRoundScore(game);

  assert.deepEqual(game.scores, [0, 3]);
  assert.equal(game.roundHasCorrectTip, true);
  assert.equal(scoreboardCalls, 1);
  assert.match(lastStatus, /Ben bekommt automatisch \+3 Punkte/);
});

test('addSelectedBonusRounds appends leftover, repeat, and joker rounds without changing the shopping list', () => {
  const { methods } = createFlowContext();

  const originalShoppingList = [
    { ingredient: 'Pasta', label: 'Pasta', amount: 500, unit: 'g' }
  ];

  const game = {
    id: 'game_bonus',
    phase: 'game',
    finished: true,
    gameMode: 'guessing',
    settings: {
      players: 2,
      recipesPerPerson: 6,
      meatAllowed: true,
      animalAllowed: true,
      fishAllowed: true,
      spicyAllowed: true
    },
    rounds: [
      { name: 'Carbonara', isJoker: false, ingredients: {} },
      { name: 'Joker-Runde 1', isJoker: true, ingredients: {} }
    ],
    eligibleExtraRecipes: [
      { name: 'Amatriciana', ingredients: { 'Tomaten (g)': 200 } }
    ],
    shoppingList: originalShoppingList.map(entry => ({ ...entry })),
    shoppingExport: 'Pasta 500 g',
    shoppingListLocked: false,
    players: ['Anna', 'Ben'],
    scores: [2, 4],
    gameIndex: 2,
    activePlayerTurnIndex: 1,
    awaitingRecipeReveal: false,
    roundHasCorrectTip: true,
    countedRunId: 'run_finished'
  };

  const addedCount = methods.addSelectedBonusRounds(game, [
    'leftover:amatriciana',
    'repeat:carbonara',
    'joker:bonus'
  ]);

  assert.equal(addedCount, 3);
  assert.equal(game.finished, false);
  assert.equal(game.shoppingListLocked, true);
  assert.deepEqual(game.shoppingList, originalShoppingList);
  assert.equal(game.awaitingRecipeReveal, true);
  assert.equal(game.roundHasCorrectTip, false);
  assert.equal(game.activePlayerTurnIndex, 0);
  assert.equal(game.countedRunId, '');
  assert.deepEqual(game.eligibleExtraRecipes, []);
  assert.deepEqual(
    game.rounds.slice(2).map(round => ({
      name: round.name,
      bonusSource: round.bonusSource,
      isJoker: round.isJoker,
      isBonusRound: round.isBonusRound,
      scoreEnabled: round.scoreEnabled
    })),
    [
      {
        name: 'Amatriciana',
        bonusSource: 'leftover',
        isJoker: false,
        isBonusRound: true,
        scoreEnabled: true
      },
      {
        name: 'Carbonara',
        bonusSource: 'repeat',
        isJoker: false,
        isBonusRound: true,
        scoreEnabled: false
      },
      {
        name: 'Bonus-Joker 1',
        bonusSource: 'joker',
        isJoker: true,
        isBonusRound: true,
        scoreEnabled: false
      }
    ]
  );
});

test('revealCurrentRecipe marks the last round as a final action and disables skipping', () => {
  const { dom, methods } = createFlowContext();
  methods.setRecipeIllustration = () => {};

  const game = {
    gameMode: 'guessing',
    gameIndex: 1,
    activePlayerTurnIndex: 0,
    players: ['Anna', 'Ben'],
    rounds: [
      { name: 'Carbonara', isJoker: false, ingredients: {} },
      { name: 'Cacio e pepe', isJoker: false, ingredients: {} }
    ],
    awaitingRecipeReveal: true,
    roundHasCorrectTip: false
  };

  methods.revealCurrentRecipe(game);

  assert.equal(dom.finishGameBtn.textContent, 'Letzte Runde abschließen');
  assert.equal(dom.skipRecipeBtn.disabled, true);
  assert.equal(dom.skipRecipeBtn.title, 'In der letzten Runde nicht verfügbar');
});

test('revealCurrentRecipe keeps the normal round action state before the final round', () => {
  const { dom, methods } = createFlowContext();
  methods.setRecipeIllustration = () => {};

  const game = {
    gameMode: 'guessing',
    gameIndex: 0,
    activePlayerTurnIndex: 0,
    players: ['Anna', 'Ben'],
    rounds: [
      { name: 'Carbonara', isJoker: false, ingredients: {} },
      { name: 'Cacio e pepe', isJoker: false, ingredients: {} }
    ],
    awaitingRecipeReveal: true,
    roundHasCorrectTip: false
  };

  methods.revealCurrentRecipe(game);

  assert.equal(dom.finishGameBtn.textContent, 'Runde beenden');
  assert.equal(dom.skipRecipeBtn.disabled, false);
  assert.equal(dom.skipRecipeBtn.title, 'Rezept skippen');
});

test('confirmDeleteGame removes the selected game and falls back to the latest remaining game', () => {
  let saveCalls = 0;
  let renderGameListCalls = 0;
  let renderLandingGameListCalls = 0;
  let renderCurrentCalls = 0;

  const { dom, controllerState, methods } = createStateContext({
    controllerState: {
      games: [{ id: 'game_a' }, { id: 'game_b' }],
      currentGameId: 'game_a'
    },
    services: {
      saveGames() {
        saveCalls += 1;
      }
    },
    methods: {
      renderGameList() {
        renderGameListCalls += 1;
      },
      renderLandingGameList() {
        renderLandingGameListCalls += 1;
      },
      renderFromCurrentGame() {
        renderCurrentCalls += 1;
      }
    }
  });

  methods.openDeleteGameModal('game_a');
  assert.equal(dom.deleteGameModalEl.classList.contains('open'), true);

  methods.confirmDeleteGame();

  assert.deepEqual(controllerState.games.map(game => game.id), ['game_b']);
  assert.equal(controllerState.currentGameId, 'game_b');
  assert.equal(dom.deleteGameModalEl.classList.contains('open'), false);
  assert.equal(saveCalls, 1);
  assert.equal(renderGameListCalls, 1);
  assert.equal(renderLandingGameListCalls, 1);
  assert.equal(renderCurrentCalls, 1);
});

test('confirmRestartFromBeginning resets progress and reports the restart to the user', () => {
  let hapticCalls = 0;
  let renderCurrentCalls = 0;
  let upsertedGame = null;

  const game = {
    id: 'game_restart',
    gameMode: 'guessing',
    rounds: [{ name: 'Carbonara', isJoker: false }],
    players: ['Anna', 'Ben'],
    scores: [5, 2],
    gameIndex: 1,
    activePlayerTurnIndex: 1,
    awaitingRecipeReveal: false,
    roundHasCorrectTip: true,
    finished: true
  };

  const { dom, methods } = createStateContext({
    controllerState: {
      games: [game],
      currentGameId: game.id
    },
    services: {
      triggerHaptic() {
        hapticCalls += 1;
      }
    },
    methods: {
      renderFromCurrentGame() {
        renderCurrentCalls += 1;
      }
    }
  });

  methods.upsertCurrentGame = nextGame => {
    upsertedGame = JSON.parse(JSON.stringify(nextGame));
  };

  methods.openRestartFromBeginningModal();
  assert.equal(dom.restartFromBeginningModalEl.classList.contains('open'), true);

  methods.confirmRestartFromBeginning();

  assert.equal(dom.restartFromBeginningModalEl.classList.contains('open'), false);
  assert.equal(hapticCalls, 1);
  assert.equal(renderCurrentCalls, 1);
  assert.deepEqual(upsertedGame.scores, [0, 0]);
  assert.equal(upsertedGame.gameIndex, 0);
  assert.equal(upsertedGame.finished, false);
  assert.equal(upsertedGame.awaitingRecipeReveal, true);
  assert.match(upsertedGame.runId, /^run_/);
  assert.equal(dom.statusEl.textContent, 'Spiel startet wieder bei Runde 1.');
});

test('renderFromCurrentGame clears open-mode reveal locks before showing the recipe', () => {
  const game = {
    id: 'game_open_mode',
    title: 'Open Mode',
    createdAt: '2026-04-02T10:00:00.000Z',
    phase: 'game',
    gameMode: 'open',
    settings: {
      players: 2,
      recipesPerPerson: 6,
      meatAllowed: true,
      animalAllowed: true,
      fishAllowed: true,
      spicyAllowed: true
    },
    rounds: [
      { name: 'Carbonara', isJoker: false, ingredients: {} }
    ],
    players: ['Anna', 'Ben'],
    scores: [],
    gameIndex: 0,
    activePlayerTurnIndex: 0,
    awaitingRecipeReveal: true,
    finished: false
  };

  const { methods } = createRenderingContext(game);
  let scoreboards = 0;
  let upsertAwaitingValue = null;
  let revealAwaitingValue = null;
  let roundHandoverCalls = 0;

  methods.renderScoreboard = () => {
    scoreboards += 1;
  };
  methods.upsertCurrentGame = currentGame => {
    upsertAwaitingValue = currentGame.awaitingRecipeReveal;
  };
  methods.revealCurrentRecipe = currentGame => {
    revealAwaitingValue = currentGame.awaitingRecipeReveal;
  };
  methods.renderRoundHandover = () => {
    roundHandoverCalls += 1;
  };

  methods.renderFromCurrentGame();

  assert.equal(scoreboards, 1);
  assert.equal(roundHandoverCalls, 0);
  assert.equal(game.awaitingRecipeReveal, false);
  assert.equal(upsertAwaitingValue, false);
  assert.equal(revealAwaitingValue, false);
});

function createTwoRoundGuessingGame(overrides = {}) {
  return {
    gameMode: 'guessing',
    gameIndex: 0,
    activePlayerTurnIndex: 0,
    players: ['Anna', 'Ben'],
    scores: [0, 0],
    rounds: [
      { name: 'Carbonara', isJoker: false, ingredients: {} },
      { name: 'Cacio e pepe', isJoker: false, ingredients: {} }
    ],
    awaitingRecipeReveal: true,
    roundHasCorrectTip: false,
    ...overrides
  };
}

test('revealCurrentRecipe clears a stale score marker from the previous round', () => {
  const { dom, methods } = createFlowContext();
  methods.setRecipeIllustration = () => {};
  const game = createTwoRoundGuessingGame({ roundScoreTouched: true });

  methods.revealCurrentRecipe(game);

  assert.equal(game.roundScoreTouched, false);
  assert.equal(dom.skipRecipeBtn.disabled, false);
});

test('updateRoundActionButtons blocks skipping once points were given in the round', () => {
  const { dom, methods } = createFlowContext();
  methods.setRecipeIllustration = () => {};
  const game = createTwoRoundGuessingGame();
  methods.revealCurrentRecipe(game);

  game.roundScoreTouched = true;
  methods.updateRoundActionButtons(game);

  assert.equal(dom.skipRecipeBtn.disabled, true);
  assert.equal(dom.skipRecipeBtn.title, 'Nach vergebenen Punkten nicht mehr möglich');
});
