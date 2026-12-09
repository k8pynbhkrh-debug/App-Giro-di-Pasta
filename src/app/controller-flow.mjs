import {
  dedupeRecipesByName,
  findRecipeByName,
  getAccentForRound,
  getAllRecipes,
  getDifficultyIndicatorText,
  getImageCandidatesForRound,
  getRecipeGuide,
  isRecipeActive,
  normalizeForId,
  recipeMatchesSettings
} from '../lib/recipe-engine.mjs';
import {
  isGuessingMode,
  isOpenMode,
  recomputeShoppingArtifacts
} from '../lib/game-session.mjs';
import { canSkipCurrentRecipe, isRoundScoreEnabled } from '../lib/gameplay-state.mjs';

export function initControllerFlow(context) {
  const {
    dom,
    services,
    controllerState,
    methods
  } = context;

  const {
    gameSection,
    menuEl,
    gameTitleInputEl,
    extraRecipeModalEl,
    bonusRoundModalEl,
    handoverInfoEl,
    recipeTitleEl,
    recipeMetaEl,
    difficultyIndicatorEl,
    tipTextEl,
    ingredientIllustrationEl,
    stepListEl,
    skipRecipeBtn,
    finishGameBtn,
    bonusRoundPromptEl,
    bonusRoundBtn,
    startAnotherGameBtn,
    bonusRoundPickerListEl,
    confirmBonusRoundsBtn,
    revealScreenEl,
    revealPlayerEl
  } = dom;

  let illustrationRequestToken = 0;

  function updateRoundActionButtons(game) {
    const totalRounds = Array.isArray(game?.rounds) ? game.rounds.length : 0;
    const currentIndex = Number.isFinite(game?.gameIndex) ? game.gameIndex : 0;
    const isLastRound = totalRounds > 0 && currentIndex >= totalRounds - 1;

    finishGameBtn.textContent = isLastRound ? 'Letzte Runde abschließen' : 'Runde beenden';
    skipRecipeBtn.disabled = !canSkipCurrentRecipe(game);
    if (isLastRound) {
      skipRecipeBtn.title = 'In der letzten Runde nicht verfügbar';
    } else if (game?.roundScoreTouched) {
      skipRecipeBtn.title = 'Nach vergebenen Punkten nicht mehr möglich';
    } else {
      skipRecipeBtn.title = 'Rezept skippen';
    }
  }

  methods.updateRoundActionButtons = updateRoundActionButtons;

  function getBonusJokerName(game, offset = 0) {
    const existingBonusJokers = (game?.rounds || [])
      .filter(round => round?.isBonusRound && round?.bonusSource === 'joker')
      .length;
    return `Bonus-Joker ${existingBonusJokers + offset + 1}`;
  }

  function getRoundMetaParts(round, game) {
    const parts = [`Runde ${game.gameIndex + 1} von ${game.rounds.length}`];
    if (round?.isJoker) parts.push('Freie Wahl');
    if (round?.isBonusRound) parts.push('Bonus-Runde');
    if (isGuessingMode(game) && !isRoundScoreEnabled(round)) parts.push('ohne Wertung');
    return parts;
  }

  function buildBonusRoundOptionGroups(game) {
    if (!game || !game.finished) return [];

    const activeRoundNames = new Set((game.rounds || []).map(round => normalizeForId(round.name)));
    const leftovers = dedupeRecipesByName(
      (game.eligibleExtraRecipes || [])
        .filter(isRecipeActive)
        .filter(recipe => !activeRoundNames.has(normalizeForId(recipe.name)))
    ).sort((a, b) => a.name.localeCompare(b.name, 'de-DE'));

    const repeats = dedupeRecipesByName(
      (game.rounds || [])
        .filter(round => !round?.isJoker)
        .map(round => findRecipeByName(round.name) || round)
        .filter(Boolean)
    ).sort((a, b) => a.name.localeCompare(b.name, 'de-DE'));

    return [
      {
        key: 'leftover',
        title: 'Ungespielte Restrezepte',
        note: 'Diese Runden nutzen noch offene Rezepte aus eurem vorhandenen Pool und bleiben ganz normal wertbar.',
        options: leftovers.map(recipe => ({
          key: `leftover:${normalizeForId(recipe.name)}`,
          label: recipe.name,
          source: 'leftover',
          recipe
        }))
      },
      {
        key: 'repeat',
        title: 'Bereits gekochte Rezepte nochmal',
        note: 'Wiederholungen laufen als Bonus-Runde standardmäßig ohne Wertung.',
        options: repeats.map(recipe => ({
          key: `repeat:${normalizeForId(recipe.name)}`,
          label: recipe.name,
          source: 'repeat',
          recipe
        }))
      },
      {
        key: 'joker',
        title: 'Joker-Runde',
        note: 'Freie Wahl mit Resten. Joker-Bonus läuft ebenfalls ohne Wertung.',
        options: [
          {
            key: 'joker:bonus',
            label: getBonusJokerName(game),
            source: 'joker'
          }
        ]
      }
    ];
  }

  methods.getRecipeGuide = getRecipeGuide;

  methods.setGameFrameAccent = function setGameFrameAccent(accent) {
    gameSection.style.borderColor = accent || 'var(--line-strong)';
  };

  methods.setRecipeIllustrationPlaceholder = function setRecipeIllustrationPlaceholder() {
    ingredientIllustrationEl.style.backgroundImage = 'none';
    ingredientIllustrationEl.style.backgroundColor = 'var(--surface-2)';
    ingredientIllustrationEl.style.border = 'none';
    ingredientIllustrationEl.dataset.placeholder = 'Bild Platzhalter';
  };

  methods.setRecipeIllustration = function setRecipeIllustration(round) {
    const imageCandidates = getImageCandidatesForRound(round);
    const token = ++illustrationRequestToken;

    if (!imageCandidates.length) {
      methods.setRecipeIllustrationPlaceholder();
      return;
    }

    // Show placeholder while loading; switch only when image is confirmed available.
    methods.setRecipeIllustrationPlaceholder();

    const tryLoadCandidate = candidateIndex => {
      if (candidateIndex >= imageCandidates.length) {
        if (token !== illustrationRequestToken) return;
        methods.setRecipeIllustrationPlaceholder();
        return;
      }

      const imagePath = imageCandidates[candidateIndex];
      const probe = new Image();
      probe.decoding = 'async';
      probe.onload = () => {
        if (token !== illustrationRequestToken) return;
        ingredientIllustrationEl.style.border = 'none';
        ingredientIllustrationEl.style.backgroundColor = 'transparent';
        ingredientIllustrationEl.style.backgroundImage = `url("${imagePath}")`;
        delete ingredientIllustrationEl.dataset.placeholder;
      };
      probe.onerror = () => {
        if (token !== illustrationRequestToken) return;
        tryLoadCandidate(candidateIndex + 1);
      };
      probe.src = imagePath;
    };

    tryLoadCandidate(0);
  };

  methods.openNewGameLanding = function openNewGameLanding() {
    methods.hideAllSections();
    dom.landingSection.classList.remove('hidden');
    methods.renderLandingGameList();
    gameTitleInputEl.value = '';
    setTimeout(() => gameTitleInputEl.focus(), 0);
  };

  methods.canOpenPlanningEditor = function canOpenPlanningEditor(game) {
    return !!game && Array.isArray(game.rounds) && game.rounds.length > 0;
  };

  methods.openPlanningEditor = function openPlanningEditor(gameId) {
    const game = controllerState.games.find(entry => entry.id === gameId);
    if (!game) return;

    controllerState.currentGameId = gameId;
    menuEl.classList.remove('open');

    if (!methods.canOpenPlanningEditor(game)) {
      methods.renderGameList();
      methods.renderLandingGameList();
      methods.renderFromCurrentGame();
      return;
    }

    game.summaryReturnTarget = game.phase === 'game' || game.finished
      ? 'game'
      : game.phase === 'players'
        ? 'players'
        : '';
    game.phase = 'summary';

    methods.upsertCurrentGame(game);
    methods.renderFromCurrentGame();
  };

  methods.getAvailableExtraRecipeGroups = function getAvailableExtraRecipeGroups(game) {
    if (!game || isGuessingMode(game)) {
      return { filtered: [], override: [] };
    }

    const activeRoundNames = new Set((game.rounds || []).map(entry => normalizeForId(entry.name)));
    const filtered = dedupeRecipesByName(
      (game.eligibleExtraRecipes || [])
        .filter(isRecipeActive)
        .filter(recipe => !activeRoundNames.has(normalizeForId(recipe.name)))
    ).sort((a, b) => a.name.localeCompare(b.name, 'de-DE'));
    const filteredNames = new Set(filtered.map(recipe => normalizeForId(recipe.name)));
    const override = dedupeRecipesByName(
      getAllRecipes()
        .filter(isRecipeActive)
        .filter(recipe => !activeRoundNames.has(normalizeForId(recipe.name)))
        .filter(recipe => !filteredNames.has(normalizeForId(recipe.name)))
    ).sort((a, b) => a.name.localeCompare(b.name, 'de-DE'));

    return { filtered, override };
  };

  methods.openExtraRecipeModal = function openExtraRecipeModal() {
    const game = methods.getCurrentGame();
    if (!game || game.phase !== 'summary' || isGuessingMode(game)) return;
    methods.renderExtraRecipePicker(game);
    if (dom.extraRecipeSearchEl) dom.extraRecipeSearchEl.value = '';
    extraRecipeModalEl.classList.add('open');
  };

  methods.closeExtraRecipeModal = function closeExtraRecipeModal() {
    extraRecipeModalEl.classList.remove('open');
  };

  methods.getAvailableBonusRoundGroups = function getAvailableBonusRoundGroups(game) {
    return buildBonusRoundOptionGroups(game);
  };

  methods.syncBonusRoundConfirmState = function syncBonusRoundConfirmState() {
    if (!confirmBonusRoundsBtn || !bonusRoundPickerListEl) return;
    const hasSelection = bonusRoundPickerListEl.querySelector('input[type="checkbox"]:checked');
    confirmBonusRoundsBtn.disabled = !hasSelection;
  };

  methods.renderBonusRoundPicker = function renderBonusRoundPicker(game) {
    if (!bonusRoundPickerListEl) return;

    bonusRoundPickerListEl.innerHTML = '';
    const groups = methods.getAvailableBonusRoundGroups(game);
    const availableGroups = groups.filter(group => group.options.length > 0);

    if (availableGroups.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'picker-empty';
      empty.textContent = 'Keine Bonus-Runden verfügbar.';
      bonusRoundPickerListEl.appendChild(empty);
      if (confirmBonusRoundsBtn) confirmBonusRoundsBtn.disabled = true;
      return;
    }

    availableGroups.forEach(group => {
      const section = document.createElement('section');
      section.className = 'picker-section';

      const title = document.createElement('h4');
      title.className = 'picker-section-title';
      title.textContent = group.title;

      const note = document.createElement('p');
      note.className = 'picker-section-note';
      note.textContent = group.note;

      section.append(title, note);

      group.options.forEach(option => {
        const label = document.createElement('label');
        label.className = 'picker-option';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.value = option.key;

        const text = document.createElement('span');
        text.textContent = option.label;

        label.append(checkbox, text);
        section.appendChild(label);
      });

      bonusRoundPickerListEl.appendChild(section);
    });

    methods.syncBonusRoundConfirmState();
  };

  methods.openBonusRoundModal = function openBonusRoundModal() {
    const game = methods.getCurrentGame();
    if (!game || !game.finished) return;
    methods.renderBonusRoundPicker(game);
    bonusRoundModalEl.classList.add('open');
  };

  methods.closeBonusRoundModal = function closeBonusRoundModal() {
    bonusRoundModalEl.classList.remove('open');
  };

  methods.addSelectedBonusRounds = function addSelectedBonusRounds(game, selectedKeys) {
    if (!game || !game.finished) return 0;
    if (!Array.isArray(selectedKeys) || selectedKeys.length === 0) return 0;

    const optionMap = new Map(
      buildBonusRoundOptionGroups(game)
        .flatMap(group => group.options)
        .map(option => [option.key, option])
    );

    const selectedOptions = selectedKeys
      .map(key => optionMap.get(key))
      .filter(Boolean);
    if (selectedOptions.length === 0) return 0;

    let jokerOffset = 0;
    const newRounds = selectedOptions.map(option => {
      if (option.source === 'leftover') {
        return {
          ...option.recipe,
          isJoker: false,
          isExtraSelection: true,
          isBonusRound: true,
          bonusSource: 'leftover',
          scoreEnabled: true
        };
      }

      if (option.source === 'repeat') {
        return {
          ...option.recipe,
          isJoker: false,
          isExtraSelection: false,
          isBonusRound: true,
          bonusSource: 'repeat',
          scoreEnabled: false
        };
      }

      const bonusJokerRound = {
        name: getBonusJokerName(game, jokerOffset),
        ingredients: {},
        isJoker: true,
        isExtraSelection: false,
        isBonusRound: true,
        bonusSource: 'joker',
        scoreEnabled: false
      };
      jokerOffset += 1;
      return bonusJokerRound;
    });

    const addedLeftoverKeys = new Set(
      selectedOptions
        .filter(option => option.source === 'leftover')
        .map(option => normalizeForId(option.recipe.name))
    );

    game.rounds = game.rounds.concat(newRounds);
    game.shoppingListLocked = true;
    game.finished = false;
    game.countedRunId = '';
    game.phase = 'game';
    game.awaitingRecipeReveal = isGuessingMode(game);
    game.roundHasCorrectTip = false;
    game.roundScoreTouched = false;
    game.activePlayerTurnIndex = game.players.length > 0
      ? game.gameIndex % game.players.length
      : 0;
    game.eligibleExtraRecipes = (game.eligibleExtraRecipes || [])
      .filter(recipe => !addedLeftoverKeys.has(normalizeForId(recipe.name)));

    return newRounds.length;
  };

  methods.addSelectedExtraRecipes = function addSelectedExtraRecipes(game, selectedNames) {
    if (!game || game.phase !== 'summary' || isGuessingMode(game)) return 0;
    if (!Array.isArray(selectedNames) || selectedNames.length === 0) return 0;

    const groups = methods.getAvailableExtraRecipeGroups(game);
    const availableByName = new Map(
      dedupeRecipesByName(groups.filtered.concat(groups.override))
        .map(recipe => [normalizeForId(recipe.name), recipe])
    );
    const toAdd = selectedNames
      .map(name => availableByName.get(normalizeForId(name)))
      .filter(Boolean);
    if (toAdd.length === 0) return 0;

    const newRounds = toAdd.map(recipe => ({ ...recipe, isJoker: false, isExtraSelection: true }));
    game.rounds = game.rounds.concat(newRounds);
    const addedKeys = new Set(toAdd.map(recipe => normalizeForId(recipe.name)));
    game.eligibleExtraRecipes = (game.eligibleExtraRecipes || [])
      .filter(recipe => !addedKeys.has(normalizeForId(recipe.name)));
    recomputeShoppingArtifacts(game);
    return newRounds.length;
  };

  methods.restoreRemovedRecipeToPool = function restoreRemovedRecipeToPool(game, round) {
    if (!game || !round || round.isJoker) return;
    const restoredRecipe = findRecipeByName(round.name);
    if (!restoredRecipe) return;

    const activeRoundNames = new Set((game.rounds || []).map(entry => normalizeForId(entry.name)));
    const eligibleNames = new Set((game.eligibleExtraRecipes || []).map(entry => normalizeForId(entry.name)));
    const restoredKey = normalizeForId(restoredRecipe.name);
    if (activeRoundNames.has(restoredKey) || eligibleNames.has(restoredKey)) return;
    if (!recipeMatchesSettings(restoredRecipe, game?.settings)) return;

    game.eligibleExtraRecipes = [...(game.eligibleExtraRecipes || []), restoredRecipe];
  };

  methods.renderRoundHandover = function renderRoundHandover(game, fixedPlayerIndex = null) {
    if (isOpenMode(game)) {
      game.awaitingRecipeReveal = false;
      methods.revealCurrentRecipe(game);
      return;
    }

    if (game.gameIndex >= game.rounds.length) {
      methods.renderFinal(game);
      return;
    }

    if (fixedPlayerIndex === null) {
      game.activePlayerTurnIndex = game.gameIndex % game.players.length;
    } else {
      game.activePlayerTurnIndex = fixedPlayerIndex;
    }
    game.awaitingRecipeReveal = true;
    game.roundHasCorrectTip = false;
    game.roundScoreTouched = false;
    methods.setGameSubView('handover', game);

    const currentName = game.players[game.activePlayerTurnIndex];
    revealPlayerEl.textContent = currentName || 'Nächste Person';
    handoverInfoEl.textContent = `${currentName} ist dran`;
    recipeTitleEl.textContent = '';
    recipeMetaEl.textContent = '';
    difficultyIndicatorEl.textContent = 'Schwierigkeit ●●○';
    tipTextEl.textContent = 'Tipp: Rezeptkarte wird nach der Übergabe angezeigt.';
    stepListEl.innerHTML = '';
    {
      const li = document.createElement('li');
      li.textContent = 'Wenn das Handy übergeben wurde, drücke auf "Rezept anzeigen".';
      stepListEl.appendChild(li);
    }
    methods.setRecipeIllustrationPlaceholder();
    recipeTitleEl.style.borderBottomColor = 'var(--line-strong)';
    methods.setGameFrameAccent('var(--line-strong)');
    updateRoundActionButtons(game);
    methods.renderScoreStrip(game);
    methods.renderGameProgress(game);

    methods.upsertCurrentGame(game);
  };

  methods.skipCurrentRecipe = function skipCurrentRecipe(game) {
    if (game.gameIndex >= game.rounds.length) return;

    const skippedRound = game.rounds.splice(game.gameIndex, 1)[0];
    if (!skippedRound) return;

    game.rounds.push(skippedRound);
    methods.renderRecipeList(game);

    if (isGuessingMode(game)) {
      methods.renderRoundHandover(game, game.activePlayerTurnIndex);
      return;
    }

    game.awaitingRecipeReveal = false;
    methods.revealCurrentRecipe(game);
  };

  methods.revealCurrentRecipe = function revealCurrentRecipe(game) {
    void services.requestScreenWakeLock();
    const round = game.rounds[game.gameIndex];
    const playerName = game.players[game.activePlayerTurnIndex];
    methods.setGameSubView('recipe', game);

    handoverInfoEl.textContent = `${playerName} ist dran`;
    recipeTitleEl.textContent = round.name;
    recipeMetaEl.textContent = getRoundMetaParts(round, game).join(' · ');
    const accent = getAccentForRound(round);
    recipeTitleEl.style.borderBottomColor = accent;
    methods.setGameFrameAccent(accent);
    const recipeGuide = getRecipeGuide(round, game);
    difficultyIndicatorEl.textContent = getDifficultyIndicatorText(recipeGuide.difficulty);
    methods.setRecipeIllustration(round);

    tipTextEl.textContent = `Tipp: ${recipeGuide.tip}`;
    methods.renderRecipeSteps(recipeGuide.steps);

    // Frisch aufgedeckte Runde: noch keine Punkte vergeben. Beim Wiederherstellen
    // (Neuladen mitten in der Runde) bleibt die Markierung erhalten.
    if (game.awaitingRecipeReveal) game.roundScoreTouched = false;
    game.awaitingRecipeReveal = false;
    updateRoundActionButtons(game);
    finishGameBtn.disabled = false;
    methods.renderScoreboard(game);
    methods.renderGameProgress(game);
    methods.upsertCurrentGame(game);
  };

  methods.finalizeRoundScore = function finalizeRoundScore(game) {
    if (!isGuessingMode(game)) return;
    if (!isRoundScoreEnabled(game.rounds?.[game.gameIndex])) return;
    if (game.roundHasCorrectTip) return;

    const cookIndex = game.activePlayerTurnIndex;
    game.scores[cookIndex] += 3;
    game.roundHasCorrectTip = true;
    methods.renderScoreboard(game);
    methods.showStatus(`Kein richtiger Tipp: ${game.players[cookIndex]} bekommt automatisch +3 Punkte.`);
  };

  methods.renderFinal = function renderFinal(game) {
    game.finished = true;
    game.phase = 'game';
    methods.setGameSubView('final', game);
    revealScreenEl.classList.remove('open');
    handoverInfoEl.textContent = '';
    recipeTitleEl.textContent = '';
    recipeMetaEl.textContent = '';
    difficultyIndicatorEl.textContent = 'Schwierigkeit ●●○';
    tipTextEl.textContent = '';
    methods.setRecipeIllustrationPlaceholder();
    recipeTitleEl.style.borderBottomColor = 'transparent';
    methods.setGameFrameAccent('var(--line-strong)');
    methods.renderGameProgress(game);
    methods.renderRecap(game);

    skipRecipeBtn.disabled = true;
    skipRecipeBtn.title = 'Spiel beendet';
    finishGameBtn.disabled = true;
    if (bonusRoundPromptEl) {
      bonusRoundPromptEl.textContent = 'Seid ihr satt oder geht noch eine Bonus-Runde mit Resten?';
      bonusRoundPromptEl.classList.remove('hidden');
    }
    if (bonusRoundBtn) {
      bonusRoundBtn.textContent = 'Noch eine Runde';
      bonusRoundBtn.disabled = false;
      bonusRoundBtn.classList.remove('hidden');
    }
    startAnotherGameBtn.textContent = 'Spiel neu starten';
    startAnotherGameBtn.classList.remove('hidden');
    methods.upsertCurrentGame(game);
  };
}
