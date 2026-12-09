import recipesData from '../data/recipes.json' with { type: 'json' };
import {
  DEFAULT_RECIPE_GUIDE,
  JOKER_RECIPE_GUIDES,
  JOKER_TIPS,
  pdfRecipeNames,
  recipeGuidesById,
  RECIPE_IMAGE_IDS_IN_ORDER,
  supplementalRecipes
} from '../data/recipe-content.js';

export function shuffle(array) {
  const arr = array.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function containsAny(text, terms) {
  const normalized = String(text || '').toLowerCase();
  return terms.some(term => normalized.includes(term));
}

const FISH_TERMS = ['sardellen', 'thunfisch', 'lachs', 'garnelen', 'vongole', 'meeresfruechte', 'meeresfrüchte', 'bottarga', 'frutti di mare'];
const MEAT_TERMS = ['guanciale', 'pancetta', 'rinderhack', 'salsiccia', 'speck', 'haehnchen', 'hähnchen', 'pollo', 'ragu', 'ragù', 'nduja', 'spianata', 'salami', 'prosciutto', 'schinken'];
const ANIMAL_TERMS = ['pecorino', 'parmigiano', 'parmesan', 'ricotta', 'gorgonzola', 'stracchino', 'taleggio', 'mozzarella', 'käse', 'kaese', 'sahne', 'butter', 'milch', 'eier', 'honig'];
const SPICY_TERMS = ['chili', 'peperoncino', 'arrabbiata', 'assassina', 'nduja', 'spianata'];

/** Essensarten, die ein Rezept haben kann (eigene Rezepte wählen eine davon). */
export const RECIPE_DIETS = Object.freeze(['meat', 'fish', 'veg', 'vegan']);

/*
 * Eigene Rezepte (freie Eingabe) werden Wort für Wort geprüft – mit mehr Warnwörtern als die festen
 * Rezepte. Die festen Rezepte nutzen das bewusst nicht, damit ihre Einordnung unverändert bleibt.
 * Teilwort-Treffer innerhalb eines Wortes („Hühnerbrühe“ → „hühner“), ganze Wörter bei EXACT.
 */
const CUSTOM_FISH_TERMS = [...FISH_TERMS, 'sardelle', 'fisch', 'forelle', 'dorade', 'kabeljau', 'calamar', 'muschel',
  'krabbe', 'scampi', 'shrimp', 'anchovis', 'alici', 'acciughe', 'tonno', 'salmone', 'gamber', 'sardine', 'hering',
  'makrele', 'oktopus', 'pulpo', 'krebs', 'hummer', 'garnele', 'kaviar', 'auster', 'jakobsmuschel', 'lachs',
  'gamba', 'zander', 'barsch', 'pangasius', 'sepia', 'seppi', 'baccal', 'stockfisch', 'branzino', 'spigola',
  'cozze', 'pesce', 'tintenfisch'];
const CUSTOM_MEAT_TERMS = [...MEAT_TERMS, 'fleisch', 'hack', 'huhn', 'hühner', 'huehner', 'hühnchen', 'huehnchen',
  'hähnchen', 'pute', 'truthahn', 'wurst', 'würstchen', 'mortadella', 'bacon', 'chorizo', 'lamm', 'kalb', 'rinder',
  'rindfleisch', 'rinds', 'schwein', 'enten', 'gänse', 'gans', 'salame', 'gelatine', 'leber', 'schmalz', 'kaninchen',
  'lardo', 'knochen', 'hirsch', 'bolognese', 'kassler', 'bresaola', 'manzo', 'maiale', 'vitello', 'agnello',
  'anatra', 'carne', 'polpett'];
const CUSTOM_ANIMAL_TERMS = [...ANIMAL_TERMS, 'eigelb', 'eiweiß', 'eiweiss', 'eiklar', 'quark', 'joghurt', 'jogurt',
  'mascarpone', 'burrata', 'feta', 'schmand', 'fraiche', 'fraîche', 'rahm', 'grana', 'provolone', 'scamorza',
  'fontina', 'gouda', 'emmentaler', 'cheddar', 'ghee', 'molke', 'formagg', 'stracciatella', 'halloumi', 'asiago',
  'caciocavallo', 'tuorl'];
/** Eier sind tierisch, aber kein Fleisch – „Hühnerei“ darf nicht über „hühner“ zu Fleisch werden. */
const CUSTOM_EGG_WORDS = ['hühnerei', 'huehnerei', 'wachtelei', 'enteneier'];
/** Diese Wörter zählen nur als ganzes Wort (als Teilwort zu viele Fehlalarme, z. B. „Clementine“, „Lattenrost“). */
const CUSTOM_EXACT_TERMS = Object.freeze({
  isFish: ['polpo', 'orata'],
  isMeat: ['ente', 'mett', 'rind', 'reh', 'wild', 'coppa', 'gehacktes'],
  isAnimalProduct: ['ei', 'eier', 'uovo', 'uova', 'burro', 'panna', 'latte', 'miele', 'tuorlo', 'tuorli']
});
/** Wörter, die ein Warnwort enthalten, aber unbedenklich sind (Teilwort-Treffer). */
const CUSTOM_HARMLESS_WORDS = ['muschelnudel', 'butternut', 'butterbohne', 'granatapfel', 'austernpilz',
  'austernseitling', 'gemüseragu', 'gemüseragù', 'linsenragu', 'linsenragù', 'pilzragu', 'pilzragù'];
/** Ganze Wörter, die ein Warnwort enthalten, aber unbedenklich sind („Petersilie gehackt“). */
const CUSTOM_HARMLESS_EXACT = ['gehackt', 'gehackte', 'gehackter', 'gehacktem', 'grob', 'fein'];
/** Ein Wort mit diesen Teilen ist ein pflanzlicher Ersatz („Hafermilch“, „Sojahack“, „Tofu“). */
const PLANT_MARKERS = ['soja', 'hafer', 'mandel', 'kokos', 'reismilch', 'cashew', 'erdnuss', 'erbsenprotein',
  'pflanz', 'tofu', 'seitan', 'tempeh', 'vegan'];
/** Was ein pflanzlicher Wortteil entschärft (Milchprodukt-Ersatz, „Sojahack“, „Kokosfleisch“) – Fisch,
 *  Hähnchen & Co. im selben Wort („Kokosgarnelen“, „Sojahähnchen“) zählen trotzdem. */
const PLANT_SAFE_MEAT_TERMS = ['hack', 'fleisch'];
/** Diese Wörter machen das direkt folgende Wort pflanzlich („veganes Hack“, „pflanzliche Butter“). */
const PLANT_ADJECTIVES = ['vegan', 'pflanzlich', 'veggie'];
/** „Linsen-Ragù“, „Gemüse Ragù“: Ragù nach diesen Wörtern ist fleischlos. */
const VEGGIE_RAGU_PREFIXES = ['gemüse', 'linsen', 'pilz', 'pilze', 'tomaten', 'kichererbsen', 'auberginen'];

function customWordFlags(word) {
  const flags = { isFish: false, isMeat: false, isAnimalProduct: false };
  if (CUSTOM_HARMLESS_EXACT.includes(word) || containsAny(word, CUSTOM_HARMLESS_WORDS)) return flags;
  if (containsAny(word, CUSTOM_EGG_WORDS)) return { ...flags, isAnimalProduct: true };
  const plant = containsAny(word, PLANT_MARKERS);
  const meatHits = CUSTOM_MEAT_TERMS.filter(term => word.includes(term));
  flags.isFish = containsAny(word, CUSTOM_FISH_TERMS) || CUSTOM_EXACT_TERMS.isFish.includes(word);
  flags.isMeat = (plant ? meatHits.some(term => !PLANT_SAFE_MEAT_TERMS.includes(term)) : meatHits.length > 0)
    || CUSTOM_EXACT_TERMS.isMeat.includes(word);
  flags.isAnimalProduct = !plant
    && (containsAny(word, CUSTOM_ANIMAL_TERMS) || CUSTOM_EXACT_TERMS.isAnimalProduct.includes(word));
  return flags;
}

/**
 * Einordnung freier Texte eigener Rezepte (Name + Zutaten) – lieber zu streng als zu locker.
 * Nach: ein Flag ist gesetzt, sobald irgendein Wort es auslöst. Pflanzliche Wörter („Sojasauce“) und
 *       das Wort nach „vegan/pflanzlich“ zählen nicht – andere Wörter derselben Zeile aber schon
 *       („Lachs in Sojasauce“ bleibt Fisch).
 */
function classifyCustomTexts(texts) {
  const flags = { isFish: false, isMeat: false, isAnimalProduct: false };
  texts.forEach(text => {
    const label = String(text).replace(/\s*\([^)]*\)\s*$/, '').toLowerCase();
    const words = label.split(/[^\p{L}]+/u).filter(Boolean);
    words.forEach((word, index) => {
      const previous = words[index - 1] || '';
      if (PLANT_ADJECTIVES.some(adjective => previous.startsWith(adjective))) return;
      if (/^rag[uù]/.test(word) && VEGGIE_RAGU_PREFIXES.includes(previous)) return;
      const hit = customWordFlags(word);
      flags.isFish ||= hit.isFish;
      flags.isMeat ||= hit.isMeat;
      flags.isAnimalProduct ||= hit.isAnimalProduct;
    });
  });
  return flags;
}

/**
 * Ordnet ein Rezept ein.
 * Nach: Feste Rezepte werden über Stichwörter in Name/Zutaten erkannt.
 *       Eigene Rezepte (isCustom) bekommen zusätzlich ihre gewählte Essensart und eine strengere
 *       Prüfung der freien Zutaten (z. B. „Ei“, „Hackfleisch“, „Hühnchen“, „Fisch“) – die Einordnung
 *       ist nie lockerer als die Zutaten (wer „vegan“ wählt und Ei einträgt, gilt als vegetarisch).
 *       Pflanzliche Ersatzprodukte („Hafermilch“, „veganes Hack“) lösen das nicht aus.
 *       recipe.spicy === true macht ein Rezept scharf.
 */
export function classifyRecipe(recipe = {}) {
  const ingredientNames = Object.keys(recipe.ingredients || {});
  const fullText = [recipe.name || '', ...ingredientNames].join(' ').toLowerCase();
  const chosen = RECIPE_DIETS.includes(recipe.diet) ? recipe.diet : '';
  const isCustom = recipe.isCustom === true;
  // Feste Rezepte: Stichwörter im Gesamttext (unverändert). Eigene Rezepte: Wort für Wort, strenger.
  const found = isCustom
    ? classifyCustomTexts([recipe.name || '', ...ingredientNames])
    : {
      isFish: containsAny(fullText, FISH_TERMS),
      isMeat: containsAny(fullText, MEAT_TERMS),
      isAnimalProduct: containsAny(fullText, ANIMAL_TERMS)
    };

  const isFish = chosen === 'fish' || found.isFish;
  const isMeat = chosen === 'meat' || found.isMeat;
  const isAnimalProduct = chosen === 'veg' || found.isAnimalProduct;
  const isSpicy = recipe.spicy === true || containsAny(fullText, SPICY_TERMS);

  let sauceFamily = 'sonstiges';
  if (containsAny(fullText, ['zucker', 'dolce'])) sauceFamily = 'suess';
  else if (containsAny(fullText, ['pesto'])) sauceFamily = 'pesto';
  else if (containsAny(fullText, ['tomaten', 'pomodoro', 'arrabbiata', 'marinara'])) sauceFamily = 'tomate';
  else if (isFish) sauceFamily = 'meer';
  else if (isMeat) sauceFamily = 'fleisch';
  else if (containsAny(fullText, ['ricotta', 'sahne', 'milch', 'butter', 'gorgonzola', 'pecorino', 'parmigiano', 'formaggi'])) sauceFamily = 'cremig';
  else if (containsAny(fullText, ['zucchini', 'aubergine', 'spinat', 'kürbis', 'kuerbis', 'funghi', 'pilze', 'champignons', 'brokkoli', 'kichererbsen'])) sauceFamily = 'gemuese';
  else if (containsAny(fullText, ['aglio', 'olio'])) sauceFamily = 'olio';

  return { isFish, isMeat, isAnimalProduct, isSpicy, sauceFamily };
}

export function filterRecipes(recipes, settings = {}) {
  return (recipes || []).filter(recipe => {
    const tags = classifyRecipe(recipe);

    if (!settings.meatAllowed && tags.isMeat) return false;
    if (!settings.fishAllowed && tags.isFish) return false;
    if (!settings.animalAllowed && tags.isAnimalProduct) return false;
    if (!settings.spicyAllowed && tags.isSpicy) return false;

    return true;
  });
}

export function selectDiverseRecipes(recipes, count) {
  const buckets = new Map();

  recipes.forEach(recipe => {
    const family = classifyRecipe(recipe).sauceFamily;
    if (!buckets.has(family)) buckets.set(family, []);
    buckets.get(family).push(recipe);
  });

  const families = shuffle(Array.from(buckets.keys()));
  families.forEach(family => {
    buckets.set(family, shuffle(buckets.get(family)));
  });

  const selected = [];
  let cursor = 0;

  while (selected.length < count) {
    let pickedInPass = false;

    for (let i = 0; i < families.length && selected.length < count; i++) {
      const family = families[(cursor + i) % families.length];
      const bucket = buckets.get(family);
      if (bucket && bucket.length > 0) {
        selected.push(bucket.shift());
        pickedInPass = true;
      }
    }

    if (!pickedInPass) break;
    cursor = (cursor + 1) % Math.max(1, families.length);
  }

  return selected;
}

export function getUnit(ingredientName) {
  const match = String(ingredientName || '').match(/\(([^)]+)\)$/);
  return match ? match[1] : '';
}

export function getIngredientLabel(ingredientName) {
  return String(ingredientName || '').replace(/\s*\([^)]+\)\s*$/, '').trim();
}

export function prettyAmount(value) {
  if (Number.isInteger(value)) return String(value);
  return Number(value || 0).toFixed(1).replace(/\.0$/, '');
}

const PASTA_PER_PERSON_PER_ROUND_G = 25;

export const SHOPPING_RECOMMENDATION = Object.freeze({
  isRecommendation: true,
  label: 'Empfehlung',
  text: 'Küchenpapier / Küchenrolle für Wok oder Tischpfanne zwischen den Runden mitnehmen'
});

function roundUpAmount(value, unit) {
  const normalizedUnit = (unit || '').toLowerCase();

  if (normalizedUnit.includes('g') || normalizedUnit.includes('ml')) {
    return Math.ceil(value);
  }

  if (normalizedUnit.includes('stk') || normalizedUnit.includes('zehen')) {
    return Math.ceil(value);
  }

  return Math.ceil(value * 2) / 2;
}

export function buildShoppingList(recipes, players) {
  const aggregated = {
    'Pasta (g)': Math.max(0, recipes.length) * players * PASTA_PER_PERSON_PER_ROUND_G
  };

  recipes.filter(recipe => !recipe.isJoker).forEach(recipe => {
    Object.entries(recipe.ingredients).forEach(([ingredient, amount]) => {
      if (!aggregated[ingredient]) aggregated[ingredient] = 0;
      aggregated[ingredient] += amount * players;
    });
  });

  return Object.entries(aggregated)
    .sort((a, b) => {
      if (a[0] === 'Pasta (g)') return -1;
      if (b[0] === 'Pasta (g)') return 1;
      return a[0].localeCompare(b[0], 'de');
    })
    .map(([ingredient, amount]) => {
      const unit = getUnit(ingredient);
      return {
        ingredient,
        label: getIngredientLabel(ingredient),
        amount: roundUpAmount(amount, unit),
        unit
      };
    });
}

export function formatShoppingEntry(entry) {
  if (entry?.isRecommendation) {
    return `${entry.label}: ${entry.text}`.trim();
  }
  const base = `${entry.label}: ${prettyAmount(entry.amount)} ${entry.unit}`.trim();
  return entry?.note ? `${base} (${entry.note})` : base;
}

export function buildReminderExport(entries) {
  return [...entries, SHOPPING_RECOMMENDATION]
    .map(formatShoppingEntry)
    .join('\n');
}

export function normalizeForId(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

const PREPARATION_CATEGORY_PREPARE = 'prepare';
const PREPARATION_CATEGORY_READY = 'ready';

const DEFAULT_PREPARATION_RULE = Object.freeze({
  category: PREPARATION_CATEGORY_READY,
  instruction: 'bereitstellen'
});

const PREPARATION_RULES = Object.freeze({
  [normalizeForId('Pasta')]: Object.freeze({
    category: PREPARATION_CATEGORY_PREPARE,
    instruction: 'vor dem Spiel al dente kochen und warm bereitstellen'
  }),
  [normalizeForId('Parmigiano')]: Object.freeze({
    category: PREPARATION_CATEGORY_PREPARE,
    instruction: 'fein reiben'
  }),
  [normalizeForId('Pecorino')]: Object.freeze({
    category: PREPARATION_CATEGORY_PREPARE,
    instruction: 'fein reiben'
  }),
  [normalizeForId('Walnüsse')]: Object.freeze({
    category: PREPARATION_CATEGORY_PREPARE,
    instruction: 'grob hacken'
  }),
  [normalizeForId('Zwiebeln')]: Object.freeze({
    category: PREPARATION_CATEGORY_PREPARE,
    instruction: 'fein würfeln'
  }),
  [normalizeForId('Zucchini')]: Object.freeze({
    category: PREPARATION_CATEGORY_PREPARE,
    instruction: 'fein würfeln'
  }),
  [normalizeForId('Champignons')]: Object.freeze({
    category: PREPARATION_CATEGORY_PREPARE,
    instruction: 'in Scheiben schneiden'
  }),
  [normalizeForId('Knoblauch')]: Object.freeze({
    category: PREPARATION_CATEGORY_PREPARE,
    instruction: 'fein hacken'
  }),
  [normalizeForId('Petersilie')]: Object.freeze({
    category: PREPARATION_CATEGORY_PREPARE,
    instruction: 'fein hacken'
  }),
  [normalizeForId('Basilikum')]: Object.freeze({
    category: PREPARATION_CATEGORY_PREPARE,
    instruction: 'grob zupfen'
  }),
  [normalizeForId('Minze')]: Object.freeze({
    category: PREPARATION_CATEGORY_PREPARE,
    instruction: 'grob zupfen'
  }),
  [normalizeForId('Salbei')]: Object.freeze({
    category: PREPARATION_CATEGORY_PREPARE,
    instruction: 'grob zupfen'
  }),
  [normalizeForId('Fenchel')]: Object.freeze({
    category: PREPARATION_CATEGORY_PREPARE,
    instruction: 'fein würfeln'
  }),
  [normalizeForId('Aubergine')]: Object.freeze({
    category: PREPARATION_CATEGORY_PREPARE,
    instruction: 'fein würfeln'
  }),
  [normalizeForId('Chili/Peperoncino')]: Object.freeze({
    category: PREPARATION_CATEGORY_PREPARE,
    instruction: 'fein hacken'
  }),
  [normalizeForId('Spinat')]: Object.freeze({
    category: PREPARATION_CATEGORY_PREPARE,
    instruction: 'waschen und grob hacken'
  }),
  [normalizeForId('Milch')]: Object.freeze({
    category: PREPARATION_CATEGORY_READY,
    instruction: 'bereitstellen'
  }),
  [normalizeForId('Ricotta')]: Object.freeze({
    category: PREPARATION_CATEGORY_READY,
    instruction: 'bereitstellen'
  }),
  [normalizeForId('Salz')]: Object.freeze({
    category: PREPARATION_CATEGORY_READY,
    instruction: 'bereitstellen'
  }),
  [normalizeForId('Schwarzer Pfeffer')]: Object.freeze({
    category: PREPARATION_CATEGORY_READY,
    instruction: 'bereitstellen'
  }),
  [normalizeForId('Olivenöl')]: Object.freeze({
    category: PREPARATION_CATEGORY_READY,
    instruction: 'bereitstellen'
  }),
  [normalizeForId('Sahne')]: Object.freeze({
    category: PREPARATION_CATEGORY_READY,
    instruction: 'bereitstellen'
  }),
  [normalizeForId('Butter')]: Object.freeze({
    category: PREPARATION_CATEGORY_READY,
    instruction: 'bereitstellen'
  }),
  [normalizeForId('Eier')]: Object.freeze({
    category: PREPARATION_CATEGORY_READY,
    instruction: 'bereitstellen'
  }),
  [normalizeForId('Tomaten')]: Object.freeze({
    category: PREPARATION_CATEGORY_READY,
    instruction: 'bereitstellen'
  }),
  [normalizeForId('Oliven')]: Object.freeze({
    category: PREPARATION_CATEGORY_READY,
    instruction: 'bereitstellen'
  }),
  [normalizeForId('Kapern')]: Object.freeze({
    category: PREPARATION_CATEGORY_READY,
    instruction: 'bereitstellen'
  }),
  [normalizeForId('Oregano')]: Object.freeze({
    category: PREPARATION_CATEGORY_READY,
    instruction: 'bereitstellen'
  }),
  [normalizeForId('Pangrattato')]: Object.freeze({
    category: PREPARATION_CATEGORY_READY,
    instruction: 'bereitstellen'
  }),
  [normalizeForId('Gorgonzola')]: Object.freeze({
    category: PREPARATION_CATEGORY_READY,
    instruction: 'bereitstellen'
  }),
  [normalizeForId('Taleggio')]: Object.freeze({
    category: PREPARATION_CATEGORY_READY,
    instruction: 'bereitstellen'
  }),
  [normalizeForId('Stracchino')]: Object.freeze({
    category: PREPARATION_CATEGORY_READY,
    instruction: 'bereitstellen'
  }),
  [normalizeForId('Guanciale/Pancetta')]: Object.freeze({
    category: PREPARATION_CATEGORY_READY,
    instruction: 'bereitstellen'
  }),
  [normalizeForId('Speck')]: Object.freeze({
    category: PREPARATION_CATEGORY_READY,
    instruction: 'bereitstellen'
  }),
  [normalizeForId('Salsiccia')]: Object.freeze({
    category: PREPARATION_CATEGORY_READY,
    instruction: 'bereitstellen'
  }),
  [normalizeForId('Hähnchen')]: Object.freeze({
    category: PREPARATION_CATEGORY_READY,
    instruction: 'bereitstellen'
  }),
  [normalizeForId('Thunfisch')]: Object.freeze({
    category: PREPARATION_CATEGORY_READY,
    instruction: 'bereitstellen'
  }),
  [normalizeForId('Lachs')]: Object.freeze({
    category: PREPARATION_CATEGORY_READY,
    instruction: 'bereitstellen'
  }),
  [normalizeForId('Garnelen')]: Object.freeze({
    category: PREPARATION_CATEGORY_READY,
    instruction: 'bereitstellen'
  }),
  [normalizeForId('Vongole')]: Object.freeze({
    category: PREPARATION_CATEGORY_READY,
    instruction: 'bereitstellen'
  }),
  [normalizeForId('Meeresfrüchte-Mix')]: Object.freeze({
    category: PREPARATION_CATEGORY_READY,
    instruction: 'bereitstellen'
  }),
  [normalizeForId('Bottarga')]: Object.freeze({
    category: PREPARATION_CATEGORY_READY,
    instruction: 'bereitstellen'
  }),
  [normalizeForId('Weißwein')]: Object.freeze({
    category: PREPARATION_CATEGORY_READY,
    instruction: 'bereitstellen'
  }),
  [normalizeForId('Kichererbsen')]: Object.freeze({
    category: PREPARATION_CATEGORY_READY,
    instruction: 'abgießen und bereitstellen'
  }),
  [normalizeForId('Mandeln')]: Object.freeze({
    category: PREPARATION_CATEGORY_PREPARE,
    instruction: 'grob hacken'
  }),
  [normalizeForId('Brokkoli')]: Object.freeze({
    category: PREPARATION_CATEGORY_PREPARE,
    instruction: 'in kleine Röschen schneiden'
  }),
  [normalizeForId('Kirschtomaten')]: Object.freeze({
    category: PREPARATION_CATEGORY_PREPARE,
    instruction: 'halbieren'
  }),
  [normalizeForId('Rosmarin')]: Object.freeze({
    category: PREPARATION_CATEGORY_PREPARE,
    instruction: 'fein hacken'
  }),
  [normalizeForId('’Nduja')]: Object.freeze({
    category: PREPARATION_CATEGORY_READY,
    instruction: 'bereitstellen'
  }),
  [normalizeForId('Spianata')]: Object.freeze({
    category: PREPARATION_CATEGORY_PREPARE,
    instruction: 'in feine Streifen schneiden'
  }),
  [normalizeForId('Zitrone')]: Object.freeze({
    category: PREPARATION_CATEGORY_READY,
    instruction: 'bereitstellen'
  })
});

function getPreparationRule(ingredientName) {
  const label = getIngredientLabel(ingredientName);
  const key = normalizeForId(label);
  return PREPARATION_RULES[key] || DEFAULT_PREPARATION_RULE;
}

export function buildPreparationPlan(game) {
  const uniqueEntries = new Map();
  const shoppingEntries = game?.shoppingList || [];

  shoppingEntries.forEach(entry => {
    const label = entry?.label || getIngredientLabel(entry?.ingredient || '');
    const key = normalizeForId(label);
    if (!key || uniqueEntries.has(key)) return;

    const rule = getPreparationRule(entry?.ingredient || label);
    uniqueEntries.set(key, {
      label,
      amount: entry?.amount ?? 0,
      unit: entry?.unit || getUnit(entry?.ingredient || ''),
      category: rule.category,
      instruction: entry?.note || rule.instruction,
      isSide: !!entry?.isSide
    });
  });

  const prepare = [];
  const ready = [];

  Array.from(uniqueEntries.values())
    .sort((a, b) => {
      if (a.isSide !== b.isSide) return a.isSide ? 1 : -1;
      if (a.label === 'Pasta') return -1;
      if (b.label === 'Pasta') return 1;
      return a.label.localeCompare(b.label, 'de-DE');
    })
    .forEach(entry => {
      if (entry.category === PREPARATION_CATEGORY_PREPARE) prepare.push(entry);
      else ready.push(entry);
    });

  return { prepare, ready };
}

export function insertJokers(realRecipes, jokerCount) {
  const totalRounds = realRecipes.length + jokerCount;
  const jokerPositions = new Set();

  while (jokerPositions.size < jokerCount) {
    jokerPositions.add(Math.floor(Math.random() * totalRounds));
  }

  const rounds = [];
  let recipeIndex = 0;
  let jokerNumber = 1;

  for (let slot = 0; slot < totalRounds; slot++) {
    if (jokerPositions.has(slot)) {
      rounds.push({
        name: `Joker-Runde ${jokerNumber}`,
        ingredients: {},
        isJoker: true
      });
      jokerNumber += 1;
    } else if (recipeIndex < realRecipes.length) {
      rounds.push({ ...realRecipes[recipeIndex], isJoker: false });
      recipeIndex += 1;
    }
  }

  return rounds;
}

const INACTIVE_RECIPE_IDS = new Set();

export function isRecipeActive(recipe) {
  const key = normalizeForId(recipe?.id || recipe?.name || '');
  return !INACTIVE_RECIPE_IDS.has(key);
}

function resolveGameMode(gameOrMode) {
  if (typeof gameOrMode === 'string') {
    return gameOrMode === 'open' ? 'open' : 'guessing';
  }
  return gameOrMode?.gameMode === 'open' ? 'open' : 'guessing';
}

function pickJokerTip(seed = '') {
  const safeSeed = String(seed || 'joker');
  let hash = 0;
  for (let i = 0; i < safeSeed.length; i++) {
    hash = ((hash * 31) + safeSeed.charCodeAt(i)) >>> 0;
  }
  return JOKER_TIPS[hash % JOKER_TIPS.length];
}

function getJokerRecipeGuide(recipe, gameOrMode = 'guessing') {
  const mode = resolveGameMode(gameOrMode);
  return {
    ...JOKER_RECIPE_GUIDES[mode],
    tip: pickJokerTip(recipe?.name || 'joker')
  };
}

const recipeImageIdByName = (() => {
  const map = Object.create(null);
  const baseCount = Math.min(recipesData.length, RECIPE_IMAGE_IDS_IN_ORDER.length);

  for (let i = 0; i < baseCount; i++) {
    map[normalizeForId(recipesData[i].name)] = RECIPE_IMAGE_IDS_IN_ORDER[i];
  }

  map.ricotta_e_pomodoro_al_peperoncino = 'ricotta_pomodoro_peperoncino';
  map.pasta_all_assassina = 'pasta_assassina';

  return map;
})();

export function getCardImageForRecipe(recipeName) {
  if (!recipeName) return '';
  const key = normalizeForId(recipeName);
  const imageId = recipeImageIdByName[key];
  if (!imageId) return '';
  return `assets/recipes_optimized/${imageId}.png`;
}

export function getImageCandidatesForRound(round) {
  if (!round) return [];
  if (round.isJoker) {
    return ['assets/recipes_optimized/joker.png'];
  }
  return [getCardImageForRecipe(round.name || '')].filter(Boolean);
}

export function getAccentForRound(round) {
  if (round.isJoker) return '#2b0b0b';
  const tags = classifyRecipe(round);
  if (tags.isMeat || tags.isFish) return '#C0392B';
  if (tags.isAnimalProduct) return '#F4B400';
  return '#3A7D44';
}

let customRecipes = [];

/**
 * Meldet die eigenen Rezepte (vom Gerät geladen) beim Katalog an.
 * Vor:  list ist eine Liste bereits geprüfter Rezepte (siehe recipe-book.mjs, sanitizeCustomRecipes).
 * Nach: getAllRecipes() = feste Rezepte + diese eigenen; eigene mit dem Namen eines festen
 *       Rezepts werden ignoriert (feste gewinnen).
 */
export function setCustomRecipes(list) {
  if (!Array.isArray(list)) throw new TypeError('[recipe-engine] setCustomRecipes erwartet eine Liste');
  const builtIn = new Set(recipesData.concat(supplementalRecipes).map(recipe => normalizeForId(recipe.name)));
  customRecipes = list.filter(recipe => recipe && !builtIn.has(normalizeForId(recipe.name)));
}

export function getCustomRecipes() {
  return customRecipes.slice();
}

export function getCompleteRecipeCatalog() {
  return recipesData.concat(supplementalRecipes).filter(isRecipeActive).concat(customRecipes);
}

export function getAllRecipes() {
  return getCompleteRecipeCatalog();
}

export function findRecipeByName(recipeName) {
  const key = normalizeForId(recipeName || '');
  return getAllRecipes().find(recipe => normalizeForId(recipe.name) === key) || null;
}

export function getCatalogCheck() {
  const pdfSet = new Set(pdfRecipeNames.map(name => normalizeForId(name)));
  const missingFromPdf = recipesData
    .filter(recipe => !pdfSet.has(normalizeForId(recipe.name)))
    .map(recipe => recipe.name);

  return {
    missingFromPdfCount: missingFromPdf.length,
    supplementalCount: supplementalRecipes.length
  };
}

export function getDifficultyIndicatorText(difficulty) {
  if (difficulty === 'schwer') return 'Schwierigkeit ●●●';
  if (difficulty === 'leicht') return 'Schwierigkeit ●○○';
  return 'Schwierigkeit ●●○';
}

export function getRecipeGuide(recipe, gameOrMode = 'guessing') {
  if (recipe?.isJoker) {
    return getJokerRecipeGuide(recipe, gameOrMode);
  }

  const key = normalizeForId(recipe?.name || '');
  if (recipeGuidesById[key]) return recipeGuidesById[key];
  if (recipe?.isCustom && Array.isArray(recipe.steps) && recipe.steps.length > 0) {
    return { difficulty: 'mittel', steps: recipe.steps.slice(), tip: recipe.tip || 'Eigenes Rezept – nach Gefühl abschmecken.' };
  }
  return DEFAULT_RECIPE_GUIDE;
}

export function getRecipeSteps(recipe, gameOrMode = 'guessing') {
  return getRecipeGuide(recipe, gameOrMode).steps;
}

export function dedupeRecipesByName(recipes) {
  return (recipes || []).filter((recipe, index, list) =>
    list.findIndex(entry => normalizeForId(entry.name) === normalizeForId(recipe.name)) === index
  );
}

export function recipeMatchesSettings(recipe, settings) {
  return filterRecipes([recipe], settings).length > 0;
}
