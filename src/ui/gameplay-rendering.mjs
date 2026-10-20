import { buildRoundProgressModel } from '../lib/game-progress.mjs';

export function createGameplayRenderer(options) {
  const {
    dom,
    formatRoundLabel,
    getCurrentRound,
    getPlayedRounds,
    isGuessingMode,
    isOpenMode,
    isRoundScoreEnabled,
    getImageCandidatesForRound,
    getScoreEntriesInPlayerOrder,
    getScoreLeaders,
    isRoundScoringLocked,
    getSpectatorRecipeNames
  } = options;

  const {
    gameSection,
    handoverInfoEl,
    gameCardEl,
    recipeSecondaryInfoEl,
    ingredientIllustrationEl,
    stepListEl,
    scoreSectionEl,
    scoreSummaryEl,
    scoreSummaryLeaderEl,
    scoreListEl,
    recapSectionEl,
    recapScorePanelEl,
    recapWinnerEl,
    recapScoreListEl,
    recapRecipeListEl,
    bonusRoundPromptEl,
    exportRecipesWhatsappBtn,
    exportRecipesClipboardBtn,
    bonusRoundBtn,
    skipRecipeBtn,
    finishGameBtn,
    startAnotherGameBtn,
    gameProgressEl,
    spectatorSection,
    spectatorProgressEl,
    spectatorRoundInfoEl,
    spectatorStatusEl,
    spectatorScorePanelEl,
    spectatorScoreListEl,
    spectatorRecipeListEl,
    scoreStripEl,
    revealScreenEl,
    revealPlayerEl
  } = dom;

  let illustrationRequestToken = 0;

  function resetElement(target) {
    target.textContent = '';
    if (Array.isArray(target.children)) target.children.length = 0;
  }

  function renderProgress(targetEl, game) {
    if (!targetEl) return;

    resetElement(targetEl);
    const model = buildRoundProgressModel(game);
    if (!game || model.steps.length === 0) {
      targetEl.classList.add('hidden');
      return;
    }

    targetEl.classList.remove('hidden');

    const header = document.createElement('div');
    const caption = document.createElement('strong');
    const detail = document.createElement('span');
    const track = document.createElement('div');

    header.className = 'game-progress-header';
    caption.className = 'game-progress-caption';
    caption.textContent = model.caption;
    detail.className = 'game-progress-detail';
    detail.textContent = model.detail;
    track.className = 'game-progress-track';

    model.steps.forEach(step => {
      const marker = document.createElement('span');
      marker.className = 'game-progress-step';
      marker.dataset.state = step.state;
      marker.title = step.label;
      track.appendChild(marker);
    });

    header.append(caption, detail);
    targetEl.append(header, track);
  }

  function setGameFrameAccent(accent) {
    gameSection.style.borderColor = accent || 'var(--line-strong)';
  }

  function setRecipeIllustrationPlaceholder() {
    ingredientIllustrationEl.style.backgroundImage = 'none';
    ingredientIllustrationEl.style.backgroundColor = 'var(--surface-2)';
    ingredientIllustrationEl.style.border = 'none';
    ingredientIllustrationEl.dataset.placeholder = 'Bild Platzhalter';
  }

  function setRecipeIllustration(round) {
    const imageCandidates = getImageCandidatesForRound(round);
    const token = ++illustrationRequestToken;

    if (!imageCandidates.length) {
      setRecipeIllustrationPlaceholder();
      return;
    }

    setRecipeIllustrationPlaceholder();

    const tryLoadCandidate = candidateIndex => {
      if (candidateIndex >= imageCandidates.length) {
        if (token !== illustrationRequestToken) return;
        setRecipeIllustrationPlaceholder();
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
  }

  function renderScoreStrip(game) {
    if (!scoreStripEl) return;
    scoreStripEl.classList.add('hidden');
    if (!game || !isGuessingMode(game) || !Array.isArray(game.players) || game.players.length === 0) {
      scoreStripEl.textContent = '';
      return;
    }

    scoreStripEl.textContent = game.players
      .map((name, idx) => `${name} ${game.scores?.[idx] ?? 0}`)
      .join('   ');
  }

  function renderScoreboard(game) {
    if (!game || !isGuessingMode(game)) {
      scoreSectionEl.classList.add('hidden');
      scoreListEl.innerHTML = '';
      scoreSummaryEl.textContent = 'Punktestand';
      scoreSummaryLeaderEl.textContent = '';
      renderScoreStrip(null);
      return;
    }

    scoreSectionEl.classList.remove('hidden');
    scoreListEl.innerHTML = '';
    scoreSummaryEl.textContent = 'Punktestand';
    const scoringLocked = isRoundScoringLocked(game);
    const scoreEnabled = isRoundScoreEnabled(getCurrentRound(game));
    const entries = getScoreEntriesInPlayerOrder(game);

    entries.forEach(entry => {
      const isCook = !scoringLocked && entry.index === game.activePlayerTurnIndex;
      const wrongDisabled = scoringLocked || isCook;
      const correctDisabled = scoringLocked || isCook || !!game.roundHasCorrectTip;
      const li = document.createElement('li');
      const label = document.createElement('strong');
      const controls = document.createElement('div');
      const wrongBtn = document.createElement('button');
      const correctBtn = document.createElement('button');

      li.className = 'score-item';
      label.textContent = `${entry.name}: ${entry.score} Pkt`;
      controls.className = 'score-controls';

      wrongBtn.dataset.score = String(entry.index);
      wrongBtn.dataset.delta = '-1';
      wrongBtn.dataset.kind = 'wrong';
      wrongBtn.title = 'Falscher Tipp (-1)';
      wrongBtn.disabled = wrongDisabled;
      wrongBtn.textContent = 'Falsch';

      correctBtn.dataset.score = String(entry.index);
      correctBtn.dataset.delta = '2';
      correctBtn.dataset.kind = 'correct';
      correctBtn.title = 'Richtiger Tipp (+2)';
      correctBtn.disabled = correctDisabled;
      correctBtn.textContent = 'Richtig';

      controls.append(wrongBtn, correctBtn);
      li.append(label, controls);
      scoreListEl.appendChild(li);
    });

    const leaders = getScoreLeaders(game);
    scoreSummaryLeaderEl.textContent = !scoreEnabled
      ? 'Diese Bonus-Runde läuft ohne Wertung.'
      : leaders.length > 0
        ? leaders.length === 1
          ? `Führung: ${leaders[0].name} (${leaders[0].score} Pkt)`
          : `Geteilt vorne: ${leaders.map(entry => entry.name).join(', ')} (${leaders[0].score} Pkt)`
        : 'Noch keine Punkte';
    renderScoreStrip(game);
  }

  function renderRecipeSteps(steps) {
    stepListEl.innerHTML = '';
    const preparedSteps = steps.filter(step => !step.toLowerCase().startsWith('tipp:'));

    preparedSteps.forEach(step => {
      const li = document.createElement('li');
      li.textContent = step;
      stepListEl.appendChild(li);
    });
  }

  function renderRecap(game) {
    recapSectionEl.classList.remove('hidden');
    const guessing = isGuessingMode(game);
    recapScorePanelEl.classList.toggle('hidden', !guessing);
    recapScoreListEl.innerHTML = '';
    recapWinnerEl.textContent = '';
    recapRecipeListEl.innerHTML = '';
    exportRecipesWhatsappBtn.disabled = getPlayedRounds(game).length === 0;
    exportRecipesClipboardBtn.disabled = getPlayedRounds(game).length === 0;

    if (guessing) {
      const entries = getScoreEntriesInPlayerOrder(game);
      const leaders = getScoreLeaders(game);
      recapWinnerEl.textContent = leaders.length === 0
        ? 'Kein Punktestand vorhanden.'
        : leaders.length === 1
          ? `Gewonnen hat ${leaders[0].name} mit ${leaders[0].score} Punkten.`
          : `Geteilter 1. Platz: ${leaders.map(entry => entry.name).join(', ')} mit jeweils ${leaders[0].score} Punkten.`;

      entries.forEach(entry => {
        const li = document.createElement('li');
        li.textContent = `${entry.name}: ${entry.score} Pkt`;
        recapScoreListEl.appendChild(li);
      });
    }

    getPlayedRounds(game).forEach((round, idx) => {
      const li = document.createElement('li');
      li.textContent = formatRoundLabel(round, idx);
      recapRecipeListEl.appendChild(li);
    });
  }

  function setGameSubView(mode, game) {
    const isHandover = mode === 'handover';
    const isRecipe = mode === 'recipe';
    const isFinal = mode === 'final';
    const guessing = isGuessingMode(game);
    const showReveal = guessing && isHandover;

    gameSection.classList.toggle('handover-mode', showReveal);
    revealScreenEl.classList.toggle('open', showReveal);
    skipRecipeBtn.classList.toggle('hidden', showReveal || isFinal);
    finishGameBtn.classList.toggle('hidden', showReveal || isFinal);
    gameCardEl.classList.toggle('hidden', isFinal || showReveal);
    if (handoverInfoEl.parentElement) {
      handoverInfoEl.parentElement.classList.toggle('hidden', isFinal || showReveal);
    }
    recipeSecondaryInfoEl.classList.toggle('hidden', !isRecipe);
    scoreSectionEl.classList.toggle('hidden', !guessing || !isRecipe);
    ingredientIllustrationEl.classList.toggle('hidden', !isRecipe);
    stepListEl.classList.toggle('hidden', isFinal);
    recapSectionEl.classList.toggle('hidden', !isFinal);
    bonusRoundPromptEl?.classList.toggle('hidden', !isFinal);
    bonusRoundBtn?.classList.toggle('hidden', !isFinal);
    startAnotherGameBtn?.classList.toggle('hidden', !isFinal);
    scoreSectionEl.open = false;
  }

  function renderSpectator(game, hideAllSections) {
    hideAllSections();
    spectatorSection.classList.remove('hidden');
    renderProgress(spectatorProgressEl, game);
    spectatorRoundInfoEl.textContent = '';
    spectatorStatusEl.textContent = isOpenMode(game) ? 'Ohne Raten' : 'Aktiv';
    spectatorScoreListEl.innerHTML = '';
    spectatorRecipeListEl.innerHTML = '';
    spectatorScorePanelEl.classList.toggle('hidden', !game || isOpenMode(game));

    if (!game) {
      spectatorRoundInfoEl.textContent = 'Kein aktives Spiel gefunden.';
      spectatorStatusEl.textContent = 'Offline';
      const li = document.createElement('li');
      li.textContent = 'Kein Spiel gefunden.';
      spectatorRecipeListEl.appendChild(li);
      return;
    }

    const players = game.players || [];
    const rounds = game.rounds || [];
    const currentPlayerName = players[game.activePlayerTurnIndex] || 'Unbekannt';

    if (game.phase !== 'game' && !game.finished) {
      spectatorRoundInfoEl.textContent = isOpenMode(game)
        ? 'Planung aktiv.'
        : 'Spiel vorbereitet.';
      spectatorStatusEl.textContent = isOpenMode(game) ? 'Ohne Raten' : 'Bereit';
    } else if (game.finished || game.gameIndex >= rounds.length) {
      spectatorRoundInfoEl.textContent = 'Spiel beendet.';
      spectatorStatusEl.textContent = 'Beendet';
    } else {
      spectatorRoundInfoEl.textContent = `${currentPlayerName} ist dran.`;
      spectatorStatusEl.textContent = isOpenMode(game) ? 'Ohne Raten' : 'Aktiv';
    }

    if (isGuessingMode(game)) {
      (game.players || []).forEach((name, idx) => {
        const li = document.createElement('li');
        const points = game.scores?.[idx] ?? 0;
        li.textContent = `${name}: ${points} Pkt`;
        spectatorScoreListEl.appendChild(li);
      });
    }

    const allVisibleRecipes = getSpectatorRecipeNames(game);

    if (allVisibleRecipes.length === 0) {
      const li = document.createElement('li');
      li.textContent = 'Keine Rezepte vorhanden.';
      spectatorRecipeListEl.appendChild(li);
      return;
    }

    allVisibleRecipes.forEach((entry, idx) => {
      const li = document.createElement('li');
      if (typeof entry === 'string') {
        li.textContent = `${idx + 1}. ${entry}`;
      } else {
        li.textContent = entry.isCurrent
          ? `${idx + 1}. ${entry.name} - Aktuell`
          : `${idx + 1}. ${entry.name}`;
        li.classList.toggle('spectator-recipe-current', !!entry.isCurrent);
      }
      spectatorRecipeListEl.appendChild(li);
    });
  }

  return {
    renderGameProgress(game) {
      renderProgress(gameProgressEl, game);
    },
    setGameFrameAccent,
    setRecipeIllustrationPlaceholder,
    setRecipeIllustration,
    renderScoreStrip,
    renderScoreboard,
    renderRecipeSteps,
    renderRecap,
    setGameSubView,
    renderSpectator,
    setRevealPlayerName(name) {
      revealPlayerEl.textContent = name || 'Nächste Person';
    }
  };
}
