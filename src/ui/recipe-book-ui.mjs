import {
  findRecipeByName,
  getAllRecipes,
  getCustomRecipes,
  getIngredientLabel,
  getUnit,
  prettyAmount,
  setCustomRecipes,
  classifyRecipe
} from '../lib/recipe-engine.mjs';
import {
  CUSTOM_RECIPE_UNITS,
  CUSTOM_RECIPE_LIMITS,
  HEAT_LABELS,
  HEAT_LEVELS,
  RECIPE_DIET_LABELS,
  describeDietMismatch,
  recipeDietOf,
  saveCustomRecipes,
  searchRecipes,
  validateCustomRecipe
} from '../lib/recipe-book.mjs';

import { getDeviceStorage as deviceStorage } from '../lib/game-session.mjs';

const DIET_ICONS = { meat: '🥩', fish: '🐟', veg: '🧀', vegan: '🌱' };

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function renderRecipeItem(recipe) {
  const li = el('li', 'recipe-book-item');
  const details = el('details');
  const summary = el('summary');
  const diet = recipeDietOf(recipe);
  const tags = classifyRecipe(recipe);
  summary.append(
    el('span', 'recipe-book-name', recipe.name),
    el('span', 'recipe-book-tags', [
      `${DIET_ICONS[diet]} ${RECIPE_DIET_LABELS[diet]}`,
      tags.isFish && tags.isMeat ? `+ ${DIET_ICONS.meat} Fleisch` : '',
      tags.isSpicy ? '🌶️' : '',
      recipe.isCustom ? '· eigenes' : ''
    ].filter(Boolean).join(' '))
  );
  details.appendChild(summary);

  const list = el('ul', 'recipe-book-ingredients');
  Object.entries(recipe.ingredients || {}).forEach(([key, amount]) => {
    list.appendChild(el('li', '', `${getIngredientLabel(key)}: ${prettyAmount(amount)} ${getUnit(key)}`.trim()));
  });
  details.appendChild(el('p', 'field-hint', 'Menge pro Person und Runde:'));
  details.appendChild(list);

  if (recipe.isCustom) {
    if (recipe.steps?.length) {
      const steps = el('ol', 'recipe-book-steps');
      recipe.steps.forEach(step => steps.appendChild(el('li', '', step)));
      details.appendChild(steps);
    }
    if (recipe.tip) details.appendChild(el('p', 'field-hint', `Tipp: ${recipe.tip}`));
    const mismatch = describeDietMismatch(recipe);
    if (mismatch) details.appendChild(el('p', 'field-hint', mismatch));
    const remove = el('button', 'danger recipe-book-delete', 'Rezept löschen');
    remove.type = 'button';
    remove.dataset.deleteCustomRecipe = recipe.name;
    details.appendChild(remove);
  }
  li.appendChild(details);
  return li;
}

function renderIngredientRow(row = {}) {
  const line = el('div', 'custom-ingredient-row');
  const name = el('input', 'custom-ingredient-name');
  name.type = 'text';
  name.placeholder = 'Zutat';
  name.maxLength = CUSTOM_RECIPE_LIMITS.ingredientNameMax;
  name.autocomplete = 'off';
  name.value = row.name || '';
  name.setAttribute('aria-label', 'Zutat');

  const amount = el('input', 'custom-ingredient-amount');
  amount.type = 'text';
  amount.inputMode = 'decimal';
  amount.placeholder = 'Menge';
  amount.value = row.amount || '';
  amount.setAttribute('aria-label', 'Menge pro Person');

  const unit = el('select', 'custom-ingredient-unit');
  unit.setAttribute('aria-label', 'Einheit');
  CUSTOM_RECIPE_UNITS.forEach(value => {
    const option = el('option', '', value);
    option.value = value;
    option.selected = (row.unit || 'g') === value;
    unit.appendChild(option);
  });

  const remove = el('button', 'person-remove', '✕');
  remove.type = 'button';
  remove.dataset.removeIngredient = '1';
  remove.setAttribute('aria-label', 'Zutat entfernen');

  line.append(name, amount, unit, remove);
  return line;
}

function renderStepRows(containerEl) {
  containerEl.innerHTML = '';
  for (let i = 0; i < CUSTOM_RECIPE_LIMITS.steps; i++) {
    const line = el('div', 'custom-step-row');
    const heat = el('select', 'custom-step-heat');
    heat.setAttribute('aria-label', `Hitze Schritt ${i + 1}`);
    const none = el('option', '', 'Hitze –');
    none.value = '';
    heat.appendChild(none);
    HEAT_LEVELS.forEach(level => {
      const option = el('option', '', HEAT_LABELS[level]);
      option.value = level;
      heat.appendChild(option);
    });
    const text = el('input', 'custom-step-text');
    text.type = 'text';
    text.maxLength = CUSTOM_RECIPE_LIMITS.stepMax;
    text.autocomplete = 'off';
    text.placeholder = `Schritt ${i + 1}`;
    text.setAttribute('aria-label', `Schritt ${i + 1}`);
    line.append(el('span', 'custom-step-number', `${i + 1}.`), heat, text);
    containerEl.appendChild(line);
  }
}

function readStepRows(containerEl) {
  return Array.from(containerEl.querySelectorAll('.custom-step-row')).map(line => ({
    heat: line.querySelector('.custom-step-heat')?.value || '',
    text: line.querySelector('.custom-step-text')?.value || ''
  }));
}

function readIngredientRows(containerEl) {
  return Array.from(containerEl.querySelectorAll('.custom-ingredient-row')).map(line => ({
    name: line.querySelector('.custom-ingredient-name')?.value || '',
    amount: line.querySelector('.custom-ingredient-amount')?.value || '',
    unit: line.querySelector('.custom-ingredient-unit')?.value || ''
  }));
}

/**
 * Rezeptbuch-Fenster: alle Rezepte durchsuchen, eigene anlegen und löschen.
 * Eigene Rezepte liegen nur auf diesem Gerät (localStorage) und gelten ab der nächsten Planung.
 */
export function bindRecipeBook({ dom, actions = {} }) {
  const {
    openRecipeBookBtn,
    openRecipeBookMenuBtn,
    recipeBookModalEl,
    closeRecipeBookBtn,
    recipeSearchEl,
    recipeSearchCountEl,
    recipeBookListEl,
    customRecipeDetailsEl,
    customRecipeFormEl,
    customRecipeNameEl,
    customRecipeDietEl,
    customRecipeSpicyEl,
    customRecipeIngredientsEl,
    addCustomIngredientBtn,
    customRecipeStepsEl,
    customRecipeTipEl,
    customRecipeStatusEl,
    menuEl
  } = dom;
  if (!recipeBookModalEl) return;

  function showFormStatus(message, isError) {
    customRecipeStatusEl.textContent = message;
    customRecipeStatusEl.style.color = isError ? 'var(--danger)' : 'var(--success)';
    customRecipeStatusEl.classList.toggle('hidden', !message);
  }

  function renderList() {
    const all = getAllRecipes();
    const hits = searchRecipes(all, recipeSearchEl.value);
    recipeBookListEl.innerHTML = '';
    const ownHits = hits.filter(recipe => recipe.isCustom);
    const fixedHits = hits.filter(recipe => !recipe.isCustom);
    if (ownHits.length > 0) {
      recipeBookListEl.appendChild(el('li', 'recipe-book-heading', 'Eigene Rezepte (nur auf diesem Gerät)'));
      ownHits.forEach(recipe => recipeBookListEl.appendChild(renderRecipeItem(recipe)));
      if (fixedHits.length > 0) recipeBookListEl.appendChild(el('li', 'recipe-book-heading', 'Rezepte der App'));
    }
    fixedHits.forEach(recipe => recipeBookListEl.appendChild(renderRecipeItem(recipe)));
    const custom = all.filter(recipe => recipe.isCustom).length;
    recipeSearchCountEl.textContent = recipeSearchEl.value.trim()
      ? `${hits.length} von ${all.length} Rezepten`
      : `${all.length} Rezepte${custom ? `, davon ${custom} eigene` : ''}`;
    if (hits.length === 0) recipeBookListEl.appendChild(el('li', 'picker-empty', 'Nichts gefunden.'));
  }

  function resetForm() {
    customRecipeFormEl.reset();
    customRecipeDietEl.value = '';
    customRecipeIngredientsEl.innerHTML = '';
    for (let i = 0; i < 3; i++) customRecipeIngredientsEl.appendChild(renderIngredientRow());
    renderStepRows(customRecipeStepsEl);
  }

  function open() {
    menuEl?.classList.remove('open');
    recipeSearchEl.value = '';
    showFormStatus('', false);
    resetForm();
    renderList();
    recipeBookModalEl.classList.add('open');
  }

  function close() {
    recipeBookModalEl.classList.remove('open');
  }

  function persist(list) {
    const ok = saveCustomRecipes(deviceStorage(), list);
    setCustomRecipes(list);
    return ok;
  }

  openRecipeBookBtn?.addEventListener('click', open);
  openRecipeBookMenuBtn?.addEventListener('click', open);
  closeRecipeBookBtn.addEventListener('click', close);
  recipeBookModalEl.addEventListener('click', event => {
    if (event.target === recipeBookModalEl) close();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && recipeBookModalEl.classList.contains('open')) close();
  });
  recipeSearchEl.addEventListener('input', renderList);

  addCustomIngredientBtn.addEventListener('click', () => {
    if (customRecipeIngredientsEl.children.length >= CUSTOM_RECIPE_LIMITS.maxIngredients) return;
    customRecipeIngredientsEl.appendChild(renderIngredientRow());
    customRecipeIngredientsEl.lastElementChild?.querySelector('input')?.focus();
  });

  customRecipeIngredientsEl.addEventListener('click', event => {
    const target = event.target;
    if (!(target instanceof HTMLElement) || !target.dataset.removeIngredient) return;
    target.closest('.custom-ingredient-row')?.remove();
    if (customRecipeIngredientsEl.children.length === 0) customRecipeIngredientsEl.appendChild(renderIngredientRow());
  });

  // Löschen in zwei Schritten (kein Browser-Dialog): erst „Wirklich löschen?“, dann weg.
  recipeBookListEl.addEventListener('click', event => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const name = target.dataset.deleteCustomRecipe;
    if (!name) return;
    if (target.dataset.confirm !== '1') {
      target.dataset.confirm = '1';
      target.textContent = 'Wirklich löschen?';
      return;
    }
    persist(getCustomRecipes().filter(recipe => recipe.name !== name));
    actions.onCustomRecipesChanged?.();
    renderList();
  });

  customRecipeFormEl.addEventListener('submit', event => {
    event.preventDefault();
    const existing = getCustomRecipes();
    const takenNames = getAllRecipes().map(recipe => recipe.name);
    const check = validateCustomRecipe({
      name: customRecipeNameEl.value,
      diet: customRecipeDietEl.value,
      spicy: customRecipeSpicyEl.checked,
      ingredients: readIngredientRows(customRecipeIngredientsEl),
      steps: readStepRows(customRecipeStepsEl),
      tip: customRecipeTipEl?.value || ''
    }, takenNames);

    if (!check.ok) {
      showFormStatus(check.errors.join(' '), true);
      return;
    }
    if (existing.length >= CUSTOM_RECIPE_LIMITS.maxRecipes) {
      showFormStatus(`Höchstens ${CUSTOM_RECIPE_LIMITS.maxRecipes} eigene Rezepte.`, true);
      return;
    }
    const saved = persist(existing.concat(check.recipe));
    const mismatch = describeDietMismatch(check.recipe);
    showFormStatus(
      saved
        ? `„${check.recipe.name}“ gespeichert.${mismatch ? ` ${mismatch}` : ''}`
        : 'Gespeichert, aber nur bis zum Schließen – der Gerätespeicher ist gesperrt oder voll.',
      !saved
    );
    actions.onCustomRecipesChanged?.();
    resetForm();
    customRecipeDetailsEl.open = true;
    recipeSearchEl.value = check.recipe.name;
    renderList();
  });
}

/** Für die Zusatzrezepte-Auswahl: blendet Häkchen aus, die nicht zur Suche passen. */
export function filterPickerBySearch(pickerListEl, query) {
  const labels = Array.from(pickerListEl.querySelectorAll('.picker-option'));
  const recipes = labels.map(label => findRecipeByName(label.querySelector('input')?.value || '')
    || { name: label.querySelector('input')?.value || '', ingredients: {} });
  const hits = new Set(searchRecipes(recipes, query).map(recipe => recipe.name));
  labels.forEach((label, index) => {
    label.classList.toggle('hidden', !hits.has(recipes[index].name));
  });
}
