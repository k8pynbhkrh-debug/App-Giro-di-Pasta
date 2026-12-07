import { SHOPPING_RECOMMENDATION, prettyAmount } from '../lib/recipe-engine.mjs';
import { formatRoundLabel } from '../lib/gameplay-state.mjs';

export function createPlanningRenderer(options) {
  const {
    dom,
    formatGameLabel,
    canOpenPlanningEditor,
    isGuessingMode,
    buildPreparationPlan,
    formatShoppingEntry,
    getDefaultPartyNames,
    recomputeShoppingArtifacts
  } = options;

  const {
    gameListEl,
    landingGameListEl,
    recipeListEl,
    extraRecipeSelectEl,
    addExtraRecipesBtn,
    extraRecipePickerListEl,
    confirmExtraRecipesBtn,
    shoppingListEl,
    prepPrepareListEl,
    prepReadyListEl,
    playerInputsEl
  } = dom;

  function getShoppingDisplayEntries(game) {
    const baseEntries = Array.isArray(game?.shoppingList) ? game.shoppingList : [];
    return [...baseEntries, SHOPPING_RECOMMENDATION];
  }

  function renderGameList(games, currentGameId, handlers) {
    const { onLoadGame, onEditGame } = handlers;
    gameListEl.innerHTML = '';

    if (games.length === 0) {
      const row = document.createElement('div');
      row.className = 'subtle';
      row.textContent = 'Keine Spiele gespeichert';
      gameListEl.appendChild(row);
      return;
    }

    games.forEach(game => {
      const row = document.createElement('div');
      row.className = 'game-row';

      const loadBtn = document.createElement('button');
      loadBtn.className = 'game-load';
      loadBtn.dataset.gameId = game.id;
      loadBtn.textContent = formatGameLabel(game);
      loadBtn.addEventListener('click', () => {
        onLoadGame(game.id);
      });
      if (game.id === currentGameId) {
        loadBtn.classList.add('is-current');
        loadBtn.setAttribute('aria-current', 'true');
      }

      const editBtn = document.createElement('button');
      editBtn.className = 'game-edit';
      editBtn.textContent = '✎';
      editBtn.title = canOpenPlanningEditor(game) ? 'Planung öffnen' : 'Spiel öffnen';
      editBtn.disabled = !canOpenPlanningEditor(game);
      editBtn.addEventListener('click', () => {
        onEditGame(game.id);
      });

      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'game-delete';
      deleteBtn.dataset.deleteId = game.id;
      deleteBtn.textContent = '✕';
      deleteBtn.title = 'Spiel löschen';

      row.append(loadBtn, editBtn, deleteBtn);
      gameListEl.appendChild(row);
    });
  }

  function renderLandingGameList(games, handlers) {
    const { onLoadGame, onEditGame } = handlers;
    landingGameListEl.innerHTML = '';
    if (games.length === 0) {
      const row = document.createElement('div');
      row.className = 'subtle';
      row.textContent = 'Noch keine Spiele vorhanden';
      landingGameListEl.appendChild(row);
      return;
    }

    games.slice().reverse().forEach(game => {
      const row = document.createElement('div');
      row.className = 'game-row';

      const button = document.createElement('button');
      button.className = 'game-load';
      button.dataset.gameId = game.id;
      button.textContent = formatGameLabel(game);
      button.addEventListener('click', () => {
        onLoadGame(game.id);
      });

      const editBtn = document.createElement('button');
      editBtn.className = 'game-edit';
      editBtn.textContent = '✎';
      editBtn.title = canOpenPlanningEditor(game) ? 'Planung öffnen' : 'Spiel öffnen';
      editBtn.disabled = !canOpenPlanningEditor(game);
      editBtn.addEventListener('click', () => {
        onEditGame(game.id);
      });

      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'game-delete';
      deleteBtn.dataset.landingDeleteId = game.id;
      deleteBtn.textContent = '✕';
      deleteBtn.title = 'Spiel löschen';

      row.append(button, editBtn, deleteBtn);
      landingGameListEl.appendChild(row);
    });
  }

  function renderRecipeList(game) {
    recipeListEl.innerHTML = '';

    const rounds = game?.rounds || [];
    if (isGuessingMode(game)) {
      const totalRecipes = rounds.length;
      const jokerCount = rounds.filter(round => round.isJoker).length;
      const li = document.createElement('li');
      li.textContent = jokerCount > 0
        ? `${totalRecipes} Rezepte wurden ausgewählt, inklusive ${jokerCount} Joker-Runde(n).`
        : `${totalRecipes} Rezepte wurden ausgewählt.`;
      recipeListEl.appendChild(li);
      return;
    }

    rounds.forEach((round, index) => {
      const li = document.createElement('li');
      const wrapper = document.createElement('div');
      const label = document.createElement('span');
      const button = document.createElement('button');

      wrapper.className = 'recipe-plan-item';
      label.className = 'recipe-plan-label';
      label.textContent = formatRoundLabel(round, index);

      button.type = 'button';
      button.className = 'recipe-remove';
      button.dataset.removeRoundIndex = String(index);
      button.setAttribute('aria-label', `${round.name} entfernen`);
      button.title = 'Entfernen';
      button.textContent = '✕';

      wrapper.append(label, button);
      li.appendChild(wrapper);
      recipeListEl.appendChild(li);
    });
  }

  function appendExtraRecipeOptions(selectEl, recipes, groupName, selectedNames) {
    recipes.forEach(recipe => {
      const option = document.createElement('option');
      option.value = recipe.name;
      option.textContent = recipe.name;
      option.selected = selectedNames.has(recipe.name);
      option.dataset.group = groupName;
      selectEl.appendChild(option);
    });
  }

  function renderExtraRecipeOptions(game, groups) {
    if (isGuessingMode(game)) {
      extraRecipeSelectEl.innerHTML = '';
      extraRecipeSelectEl.disabled = true;
      addExtraRecipesBtn.disabled = true;
      addExtraRecipesBtn.textContent = 'Zusatzrezepte auswählen';
      return;
    }

    const selectedNames = new Set(
      Array.from(extraRecipeSelectEl.options)
        .filter(option => option.selected)
        .map(option => option.value)
    );
    extraRecipeSelectEl.innerHTML = '';

    if (groups.filtered.length === 0 && groups.override.length === 0) {
      extraRecipeSelectEl.disabled = true;
      addExtraRecipesBtn.disabled = false;
      addExtraRecipesBtn.textContent = 'Zusatzrezepte auswählen';
      return;
    }

    appendExtraRecipeOptions(extraRecipeSelectEl, groups.filtered, 'filtered', selectedNames);
    appendExtraRecipeOptions(extraRecipeSelectEl, groups.override, 'override', selectedNames);

    extraRecipeSelectEl.disabled = false;
    addExtraRecipesBtn.disabled = false;
    addExtraRecipesBtn.textContent = 'Zusatzrezepte auswählen';
  }

  function renderExtraRecipePicker() {
    extraRecipePickerListEl.innerHTML = '';
    const options = Array.from(extraRecipeSelectEl.options);

    if (options.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'picker-empty';
      empty.textContent = 'Keine weiteren Rezepte verfügbar.';
      extraRecipePickerListEl.appendChild(empty);
      confirmExtraRecipesBtn.disabled = true;
      return;
    }

    confirmExtraRecipesBtn.disabled = false;
    const groups = [
      {
        key: 'filtered',
        title: 'Passend zu deinen Filtern',
        note: 'Diese Rezepte erfüllen die aktuell gesetzten Regeln und können direkt ergänzt werden.'
      },
      {
        key: 'override',
        title: 'Weitere Rezepte außerhalb der Filter',
        note: 'Nur im Modus Ohne Raten: Diese Rezepte ignorieren bewusst die zuvor gesetzten Filter.'
      }
    ];

    groups.forEach(group => {
      const groupOptions = options.filter(option => option.dataset.group === group.key);
      if (groupOptions.length === 0) return;

      const section = document.createElement('section');
      section.className = 'picker-section';

      const title = document.createElement('h4');
      title.className = 'picker-section-title';
      title.textContent = group.title;

      const note = document.createElement('p');
      note.className = 'picker-section-note';
      note.textContent = group.note;

      section.append(title, note);

      groupOptions.forEach(option => {
        const label = document.createElement('label');
        label.className = 'picker-option';

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.value = option.value;
        checkbox.checked = option.selected;

        const text = document.createElement('span');
        text.textContent = option.textContent;

        label.append(checkbox, text);
        section.appendChild(label);
      });

      extraRecipePickerListEl.appendChild(section);
    });
  }

  function renderShoppingListFromGame(game) {
    shoppingListEl.innerHTML = '';
    getShoppingDisplayEntries(game).forEach(entry => {
      const li = document.createElement('li');
      li.textContent = formatShoppingEntry(entry);
      if (entry.isRecommendation) li.classList.add('shopping-recommendation');
      shoppingListEl.appendChild(li);
    });
  }

  function renderPreparationItems(listEl, items, emptyText, options = {}) {
    const { showInstruction = true } = options;
    listEl.innerHTML = '';

    if (items.length === 0) {
      const li = document.createElement('li');
      li.className = 'subtle';
      li.textContent = emptyText;
      listEl.appendChild(li);
      return;
    }

    items.forEach(entry => {
      const li = document.createElement('li');
      li.className = 'prep-item';
      if (entry.label === 'Pasta') {
        li.classList.add('important');
      }

      const title = document.createElement('strong');
      title.textContent = `${entry.label}: ${prettyAmount(entry.amount)} ${entry.unit}`.trim();

      li.appendChild(title);
      if (showInstruction || entry.isSide) {
        const note = document.createElement('span');
        note.className = 'prep-item-note';
        note.textContent = entry.instruction;
        li.appendChild(note);
      }
      listEl.appendChild(li);
    });
  }

  function renderPreparationSection(game) {
    renderPreparationItems(prepPrepareListEl, [], 'Keine Zutaten zum Vorbereiten.', { showInstruction: true });
    renderPreparationItems(prepReadyListEl, [], 'Keine Zutaten zum Bereitstellen.', { showInstruction: false });
    if (!game) return;
    recomputeShoppingArtifacts(game);
    const plan = buildPreparationPlan(game);
    renderPreparationItems(prepPrepareListEl, plan.prepare, 'Keine Zutaten zum Vorbereiten.', { showInstruction: true });
    renderPreparationItems(prepReadyListEl, plan.ready, 'Keine Zutaten zum Bereitstellen.', { showInstruction: false });
  }

  function renderPlayerInputs(game) {
    const defaults = getDefaultPartyNames(game);
    const playersCount = defaults.length;
    game.settings.players = playersCount;
    const existing = game.players.length === playersCount ? game.players : defaults;
    const partyWord = (game.settings.people || []).length > 6 ? 'Team' : 'Spieler';

    playerInputsEl.innerHTML = '';
    for (let i = 0; i < playersCount; i++) {
      const label = document.createElement('label');
      label.setAttribute('for', `playerName${i + 1}`);
      label.textContent = `${partyWord} ${i + 1}`;

      const input = document.createElement('input');
      input.type = 'text';
      input.id = `playerName${i + 1}`;
      input.value = existing[i];

      label.appendChild(input);
      playerInputsEl.appendChild(label);
    }
  }

  return {
    getShoppingDisplayEntries,
    renderGameList,
    renderLandingGameList,
    renderRecipeList,
    renderExtraRecipeOptions,
    renderExtraRecipePicker,
    renderShoppingListFromGame,
    renderPreparationSection,
    renderPlayerInputs
  };
}
