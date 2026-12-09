/**
 * Rezeptbuch: Suche über alle Rezepte und eigene Rezepte (anlegen, prüfen, speichern).
 *
 * Reine Logik ohne DOM. Speichern/Laden bekommt den Speicher (localStorage-artig) übergeben.
 * Vertrag je Funktion: Vor = was der Aufrufer garantiert, Nach = was die Funktion garantiert.
 */
import { classifyRecipe, getIngredientLabel, normalizeForId, RECIPE_DIETS } from './recipe-engine.mjs';

export const CUSTOM_RECIPES_STORAGE_KEY = 'giroPastaNight.customRecipes.v1';

export const CUSTOM_RECIPE_LIMITS = Object.freeze({
  maxRecipes: 60,
  nameMin: 2,
  nameMax: 40,
  minIngredients: 1,
  maxIngredients: 12,
  ingredientNameMax: 30,
  maxAmountPerPerson: 500,
  steps: 5,
  stepMax: 140,
  tipMax: 120
});

/** Hitzestufen wie bei den festen Rezepten („[MITTEL] Zwiebeln glasig dünsten“). */
export const HEAT_LEVELS = Object.freeze(['NIEDRIG', 'MITTEL', 'HOCH', 'AUS']);
export const HEAT_LABELS = Object.freeze({ NIEDRIG: 'niedrige Hitze', MITTEL: 'mittlere Hitze', HOCH: 'hohe Hitze', AUS: 'Herd aus' });

/**
 * Ein Kochschritt im Format der festen Rezepte.
 * Vor:  raw = Text oder { heat, text }; heat eine von HEAT_LEVELS oder leer.
 * Nach: '' wenn kein Text; sonst „[HITZE] Text“ bzw. „Text“ (höchstens stepMax Zeichen Text).
 *       Steht die Hitzestufe schon im Text („[hoch] …“), wird sie übernommen.
 */
export function formatCustomStep(raw) {
  const input = typeof raw === 'string' ? { heat: '', text: raw } : (raw || {});
  let text = cleanText(input.text, 400);
  let heat = HEAT_LEVELS.includes(input.heat) ? input.heat : '';
  const tagged = text.match(/^\[(\w+)\]\s*(.*)$/);
  if (tagged && HEAT_LEVELS.includes(tagged[1].toUpperCase())) {
    heat = heat || tagged[1].toUpperCase();
    text = tagged[2];
  }
  text = text.replace(/[[\]]/g, '').trim().slice(0, CUSTOM_RECIPE_LIMITS.stepMax);
  if (!text) return '';
  return heat ? `[${heat}] ${text}` : text;
}

/** Einheiten für eigene Zutaten (Menge immer pro Person). */
export const CUSTOM_RECIPE_UNITS = Object.freeze(['g', 'ml', 'Stk', 'Zehen', 'EL', 'TL']);

export const RECIPE_DIET_LABELS = Object.freeze({
  meat: 'Fleisch',
  fish: 'Fisch',
  veg: 'Vegetarisch',
  vegan: 'Vegan'
});

/** Suchwörter, die eine Essensart meinen (z. B. „fisch“ findet alle Fischrezepte). */
const DIET_SEARCH_WORDS = Object.freeze({
  fish: ['fisch', 'fish', 'meer', 'pesce'],
  meat: ['fleisch', 'meat', 'wurst', 'carne'],
  veg: ['vegetarisch', 'veggie', 'vegetarian'],
  vegan: ['vegan'],
  spicy: ['scharf', 'spicy', 'piccante']
});

function fold(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[’'`´]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * 'fish' | 'meat' | 'veg' | 'vegan' – dieselbe Einordnung wie im Spiel.
 * Nach: fish vor meat vor veg (Käse, Ei & Co.) vor vegan.
 */
export function recipeDietOf(recipe) {
  const tags = classifyRecipe(recipe);
  if (tags.isFish) return 'fish';
  if (tags.isMeat) return 'meat';
  if (tags.isAnimalProduct) return 'veg';
  return 'vegan';
}

/** Ab so vielen Buchstaben zählt ein angefangenes Wort („fis“, „veg“) schon als Essensart. */
const DIET_WORD_MIN_PREFIX = 3;

function meansDietWord(list, word) {
  return list.some(w => w === word || (word.length >= DIET_WORD_MIN_PREFIX && w.startsWith(word)));
}

function matchesDietWord(word, recipe) {
  const tags = classifyRecipe(recipe);
  const diet = recipeDietOf(recipe);
  if (word.startsWith('vegan')) return diet === 'vegan';
  if (meansDietWord(DIET_SEARCH_WORDS.veg, word) || meansDietWord(DIET_SEARCH_WORDS.vegan, word)) {
    return diet === 'veg' || diet === 'vegan'; // „veg…“ beim Tippen: alles Fleischlose
  }
  if (meansDietWord(DIET_SEARCH_WORDS.spicy, word)) return tags.isSpicy;
  if (meansDietWord(DIET_SEARCH_WORDS.fish, word)) return tags.isFish;
  if (meansDietWord(DIET_SEARCH_WORDS.meat, word)) return tags.isMeat;
  return false;
}

/**
 * Sucht Rezepte nach Name, Zutat oder Essensart.
 *
 * Vor:  recipes ist eine Liste; query beliebig (leer/kein String = alles).
 * Nach: Teilmenge von recipes in derselben Reihenfolge, Treffer im Namen zuerst.
 *       Groß-/Kleinschreibung, Akzente und Apostrophe egal („nduja“ findet „’Nduja“).
 *       Mehrere Wörter = alle müssen passen. Ein Wort passt, wenn es in Name oder einer Zutat
 *       steckt oder eine Essensart meint („fisch“, „vegan“, „vegetarisch“, „fleisch“, „scharf“).
 */
export function searchRecipes(recipes, query) {
  if (!Array.isArray(recipes)) throw new TypeError('[recipe-book] recipes muss eine Liste sein');
  const words = fold(typeof query === 'string' ? query : '').split(' ').filter(Boolean);
  if (words.length === 0) return recipes.slice();

  const nameHits = [];
  const otherHits = [];
  recipes.forEach(recipe => {
    const name = fold(recipe?.name);
    const ingredients = Object.keys(recipe?.ingredients || {}).map(key => fold(getIngredientLabel(key)));
    const haystack = [name, ...ingredients].join(' | ');
    const all = words.every(word => haystack.includes(word) || matchesDietWord(word, recipe));
    if (!all) return;
    (words.some(word => name.includes(word)) ? nameHits : otherHits).push(recipe);
  });
  return nameHits.concat(otherHits);
}

function cleanText(value, max) {
  const text = Array.from(typeof value === 'string' ? value : '', char => {
    const code = char.charCodeAt(0);
    return code <= 31 || code === 127 ? ' ' : char;
  }).join('');
  return text
    .replace(/[<>()]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

/**
 * Prüft ein eigenes Rezept aus dem Formular.
 *
 * Vor:  raw = { name, diet, spicy, ingredients: [{ name, amount, unit }],
 *              steps: Liste aus Texten oder { heat, text } (oder ein Text mit einer Zeile pro Schritt), tip };
 *       takenNames = Namen, die schon vergeben sind (feste + andere eigene Rezepte).
 * Nach: { ok: true, recipe, errors: [] } oder { ok: false, recipe: null, errors: [Text …] }.
 *       recipe hat das Spiel-Format: { name, ingredients: { 'Zutat (Einheit)': Menge pro Person },
 *       diet (eine von RECIPE_DIETS), spicy (bool), steps (genau 5 Texte, ggf. mit „[HITZE] “ davor),
 *       tip (Text, darf leer sein), isCustom: true }.
 *       Leere Zutatenzeilen werden ignoriert; gleiche Zutat+Einheit wird zusammengezählt.
 *       Nie ein Wurf – Fehler stehen in errors.
 */
export function validateCustomRecipe(raw, takenNames = []) {
  const L = CUSTOM_RECIPE_LIMITS;
  const errors = [];
  const name = cleanText(raw?.name, L.nameMax + 1);

  if (name.length < L.nameMin) errors.push('Bitte einen Namen eingeben (mindestens 2 Zeichen).');
  else if (name.length > L.nameMax) errors.push(`Der Name ist zu lang (höchstens ${L.nameMax} Zeichen).`);
  else if (takenNames.some(taken => normalizeForId(taken) === normalizeForId(name))) {
    errors.push(`Ein Rezept „${name}“ gibt es schon.`);
  }

  const diet = RECIPE_DIETS.includes(raw?.diet) ? raw.diet : '';
  if (!diet) errors.push('Bitte die Essensart wählen (Fleisch, Fisch, vegetarisch oder vegan).');

  const rows = Array.isArray(raw?.ingredients) ? raw.ingredients : [];
  const ingredients = {};
  rows.forEach((row, index) => {
    const label = cleanText(row?.name, L.ingredientNameMax + 1);
    const amountText = String(row?.amount ?? '').replace(',', '.').trim();
    if (!label && !amountText) return; // leere Zeile
    const amount = Number(amountText);
    const unit = CUSTOM_RECIPE_UNITS.includes(row?.unit) ? row.unit : '';
    if (!label) { errors.push(`Zutat ${index + 1}: Bitte einen Namen eingeben.`); return; }
    if (label.length > L.ingredientNameMax) { errors.push(`Zutat „${label.slice(0, 20)}…“: Name zu lang.`); return; }
    if (!unit) { errors.push(`Zutat „${label}“: Bitte eine Einheit wählen.`); return; }
    if (!Number.isFinite(amount) || amount <= 0 || amount > L.maxAmountPerPerson) {
      errors.push(`Zutat „${label}“: Menge pro Person muss zwischen 0 und ${L.maxAmountPerPerson} liegen.`);
      return;
    }
    const key = `${label} (${unit})`;
    ingredients[key] = Math.round(((ingredients[key] || 0) + amount) * 100) / 100;
  });

  const count = Object.keys(ingredients).length;
  if (count < L.minIngredients) errors.push('Bitte mindestens eine Zutat mit Menge eintragen.');
  if (count > L.maxIngredients) errors.push(`Höchstens ${L.maxIngredients} Zutaten.`);

  const rawSteps = Array.isArray(raw?.steps) ? raw.steps : String(raw?.steps || '').split('\n');
  const steps = rawSteps.map(formatCustomStep).filter(Boolean);
  if (steps.length !== L.steps) {
    errors.push(`Bitte genau ${L.steps} Kochschritte eintragen (wie bei den festen Rezepten) – bisher ${steps.length}.`);
  }
  const tip = cleanText(raw?.tip, L.tipMax).replace(/^tipp:\s*/i, '');

  if (errors.length > 0) return { ok: false, recipe: null, errors };

  const recipe = { name, ingredients, diet, spicy: raw?.spicy === true, steps, tip, isCustom: true };
  const actual = recipeDietOf(recipe);
  console.assert(actual === diet || stricterThan(actual, diet), 'validateCustomRecipe: Einordnung lockerer als gewählt');
  return { ok: true, recipe, errors: [] };
}

const STRICTNESS = { vegan: 0, veg: 1, meat: 2, fish: 2 };
function stricterThan(a, b) {
  return STRICTNESS[a] >= STRICTNESS[b];
}

/**
 * Hinweis, wenn die gewählte Essensart nicht zu den Zutaten passt
 * (z. B. „vegan“ gewählt, aber Parmesan eingetragen).
 * Vor:  recipe im Spiel-Format mit diet.
 * Nach: '' wenn alles passt, sonst ein Satz für die Anzeige. Enthält ein Rezept Fisch UND Fleisch,
 *       sagt der Satz das immer (es kommt dann nur ins Spiel, wenn am Tisch Fisch und Fleisch gegessen wird).
 */
export function describeDietMismatch(recipe) {
  if (!recipe?.diet) return '';
  const tags = classifyRecipe(recipe);
  if (tags.isFish && tags.isMeat) {
    return 'Achtung: Das Rezept enthält Fisch und Fleisch – es kommt nur ins Spiel, wenn am Tisch jemand Fisch und jemand Fleisch isst.';
  }
  const actual = recipeDietOf(recipe);
  if (actual === recipe.diet) return '';
  return `Achtung: Wegen der Zutaten zählt das Rezept als „${RECIPE_DIET_LABELS[actual]}“, nicht als „${RECIPE_DIET_LABELS[recipe.diet]}“.`;
}

/**
 * Bereinigt gespeicherte eigene Rezepte (Speicher kann alt oder kaputt sein).
 * Vor:  beliebiger Wert.
 * Nach: Liste gültiger Rezepte (siehe validateCustomRecipe), ohne doppelte Namen, höchstens maxRecipes. Kein Wurf.
 */
export function sanitizeCustomRecipes(raw) {
  if (!Array.isArray(raw)) return [];
  const result = [];
  raw.slice(0, CUSTOM_RECIPE_LIMITS.maxRecipes).forEach(entry => {
    const rows = Object.entries(entry?.ingredients || {}).map(([key, amount]) => {
      const match = String(key).match(/^(.*)\s+\(([^)]+)\)$/);
      return { name: match ? match[1] : key, unit: match ? match[2] : '', amount };
    });
    const check = validateCustomRecipe(
      { name: entry?.name, diet: entry?.diet, spicy: entry?.spicy, steps: entry?.steps, tip: entry?.tip, ingredients: rows },
      result.map(recipe => recipe.name)
    );
    if (check.ok) result.push(check.recipe);
  });
  return result;
}

/**
 * Lädt eigene Rezepte vom Gerät.
 * Vor:  storage hat getItem (z. B. window.localStorage) oder fehlt.
 * Nach: bereinigte Liste; bei fehlendem/kaputtem Speicher leere Liste. Kein Wurf.
 */
export function loadCustomRecipes(storage) {
  try {
    const text = storage?.getItem?.(CUSTOM_RECIPES_STORAGE_KEY);
    return text ? sanitizeCustomRecipes(JSON.parse(text)) : [];
  } catch {
    return [];
  }
}

/**
 * Speichert eigene Rezepte auf dem Gerät.
 * Vor:  storage hat setItem; recipes geprüfte Liste.
 * Nach: true bei Erfolg, false wenn der Speicher voll/gesperrt ist (kein Wurf).
 */
export function saveCustomRecipes(storage, recipes) {
  try {
    storage.setItem(CUSTOM_RECIPES_STORAGE_KEY, JSON.stringify(sanitizeCustomRecipes(recipes)));
    return true;
  } catch {
    return false;
  }
}
