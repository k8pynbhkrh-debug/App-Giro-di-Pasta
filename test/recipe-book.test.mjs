import assert from 'node:assert/strict';
import test from 'node:test';

import {
  classifyRecipe,
  filterRecipes,
  findRecipeByName,
  getAllRecipes,
  getCustomRecipes,
  getRecipeGuide,
  setCustomRecipes
} from '../src/lib/recipe-engine.mjs';
import {
  CUSTOM_RECIPES_STORAGE_KEY,
  describeDietMismatch,
  formatCustomStep,
  loadCustomRecipes,
  recipeDietOf,
  sanitizeCustomRecipes,
  saveCustomRecipes,
  searchRecipes,
  validateCustomRecipe
} from '../src/lib/recipe-book.mjs';
import { normalizeStoredGame } from '../src/lib/game-session.mjs';
import { sanitizeGamePayload } from '../src/lib/game-validation.mjs';
import { recipeDietGroup } from '../src/lib/party-planning.mjs';

const names = list => list.map(recipe => recipe.name);

function memoryStorage() {
  const store = new Map();
  return { store, getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) };
}

const VALID_INPUT = Object.freeze({
  name: 'Omas Tomatensauce',
  diet: 'vegan',
  spicy: false,
  ingredients: [
    { name: 'Tomaten', amount: '30', unit: 'g' },
    { name: '', amount: '', unit: 'g' }, // leere Zeile wird ignoriert
    { name: 'Olivenöl', amount: '2,5', unit: 'ml' }
  ],
  steps: [
    { heat: 'MITTEL', text: 'Öl erhitzen' },
    { heat: '', text: 'Tomaten zugeben' },
    'Leise köcheln lassen',
    { heat: 'HOCH', text: 'Pasta und Nudelwasser zugeben' },
    { heat: 'AUS', text: 'Abschmecken und servieren' }
  ],
  tip: 'Tipp: Tomaten nicht anbrennen lassen'
});

// ---------- Neue feste Rezepte ----------

test('Katalog: Pasta alla ’Nduja und Spianata sind Fleisch und scharf', () => {
  const nduja = findRecipeByName('Pasta alla ’Nduja');
  const spianata = findRecipeByName('Spianata e pomodorini');
  assert.ok(nduja && spianata);
  for (const recipe of [nduja, spianata]) {
    const tags = classifyRecipe(recipe);
    assert.equal(tags.isMeat, true, recipe.name);
    assert.equal(tags.isSpicy, true, recipe.name);
    assert.equal(tags.isFish, false, recipe.name);
  }
  assert.equal(getRecipeGuide(nduja).steps.length, 5, 'eigene Kochschritte, nicht die Standardanleitung');
});

test('Katalog: mindestens 12 vegane Rezepte, davon mindestens 9 nicht scharf; keine doppelten Namen', () => {
  const all = getAllRecipes();
  const vegan = all.filter(recipe => recipeDietGroup(recipe) === 'vegan');
  assert.ok(vegan.length >= 12, `nur ${vegan.length} vegane`);
  assert.ok(vegan.filter(recipe => !classifyRecipe(recipe).isSpicy).length >= 9);
  assert.equal(new Set(names(all)).size, all.length);
  ['Pasta e ceci', 'Pesto alla trapanese', 'Funghi e prezzemolo', 'Zucchine e mandorle', 'Pomodorini e olive']
    .forEach(name => assert.equal(recipeDietGroup(findRecipeByName(name)), 'vegan', name));
});

test('Katalog: jedes feste Rezept hat eigene Kochschritte', () => {
  getAllRecipes().forEach(recipe => {
    assert.ok(getRecipeGuide(recipe).tip !== 'Hitze kontrollieren und Sauce mit Nudelwasser cremig ziehen.', recipe.name);
  });
});

// ---------- Suche ----------

test('searchRecipes: findet nach Name, Zutat, ohne Akzente/Apostroph und Groß/klein', () => {
  const all = getAllRecipes();
  assert.ok(names(searchRecipes(all, 'nduja')).includes('Pasta alla ’Nduja'));
  assert.ok(names(searchRecipes(all, 'NDUJA')).includes('Pasta alla ’Nduja'));
  assert.ok(names(searchRecipes(all, 'kichererbsen')).includes('Pasta e ceci'), 'Treffer über Zutat');
  const salsiccia = searchRecipes(all, 'salsiccia');
  assert.equal(salsiccia[0].name, 'Salsiccia e finocchio', 'Namenstreffer zuerst');
});

test('searchRecipes: Essensart-Wörter („fisch“, „vegan“, „vegetarisch“, „scharf“) und mehrere Wörter', () => {
  const all = getAllRecipes();
  const fish = searchRecipes(all, 'Fisch');
  assert.ok(fish.length >= 10);
  assert.ok(fish.every(recipe => classifyRecipe(recipe).isFish));
  assert.ok(searchRecipes(all, 'vegan').every(recipe => recipeDietOf(recipe) === 'vegan'));
  assert.ok(searchRecipes(all, 'vegetarisch').every(recipe => ['veg', 'vegan'].includes(recipeDietOf(recipe))));
  const veganMild = searchRecipes(all, 'vegan zucchini');
  assert.deepEqual(names(veganMild).sort(), ['Zucchine e mandorle', 'Zucchine e menta'].sort());
  assert.ok(searchRecipes(all, 'scharf').every(recipe => classifyRecipe(recipe).isSpicy));
});

test('searchRecipes: angefangene Essensart-Wörter (ab 3 Buchstaben) wirken einheitlich', () => {
  const all = getAllRecipes();
  const fish = searchRecipes(all, 'fis');
  assert.ok(fish.length >= 10 && fish.every(recipe => classifyRecipe(recipe).isFish), '„fis“ = Fisch');
  const meat = searchRecipes(all, 'flei');
  assert.ok(meat.length >= 5 && meat.every(recipe => classifyRecipe(recipe).isMeat), '„flei“ = Fleisch');
  const veg = searchRecipes(all, 'veg');
  assert.ok(veg.some(recipe => recipeDietOf(recipe) === 'veg'), '„veg“ zeigt auch Vegetarisches, nicht nur Veganes');
  assert.ok(veg.every(recipe => ['veg', 'vegan'].includes(recipeDietOf(recipe))));
  assert.ok(searchRecipes(all, 'vegan').every(recipe => recipeDietOf(recipe) === 'vegan'));
  assert.ok(searchRecipes(all, 'scha').every(recipe => classifyRecipe(recipe).isSpicy));
});

test('searchRecipes: leere Suche = alles, nichts gefunden = leer, Vertragsverletzung', () => {
  const all = getAllRecipes();
  assert.equal(searchRecipes(all, '').length, all.length);
  assert.equal(searchRecipes(all, '   ').length, all.length);
  assert.equal(searchRecipes(all, null).length, all.length);
  assert.deepEqual(searchRecipes(all, 'xyzgibtsnicht'), []);
  assert.throws(() => searchRecipes('kaputt', 'a'), TypeError);
});

// ---------- Eigene Rezepte prüfen ----------

test('validateCustomRecipe: gültiges Rezept → Spielformat, Komma-Zahlen, leere Zeilen ignoriert', () => {
  const check = validateCustomRecipe(VALID_INPUT, []);
  assert.equal(check.ok, true, check.errors.join(' '));
  assert.deepEqual(check.recipe, {
    name: 'Omas Tomatensauce',
    ingredients: { 'Tomaten (g)': 30, 'Olivenöl (ml)': 2.5 },
    diet: 'vegan',
    spicy: false,
    steps: ['[MITTEL] Öl erhitzen', 'Tomaten zugeben', 'Leise köcheln lassen', '[HOCH] Pasta und Nudelwasser zugeben', '[AUS] Abschmecken und servieren'],
    tip: 'Tomaten nicht anbrennen lassen',
    isCustom: true
  });
});

test('validateCustomRecipe: Vorbedingungen verletzt → klare Fehlermeldungen, nie ein Wurf', () => {
  const errorsFor = (patch, taken = []) => validateCustomRecipe({ ...VALID_INPUT, ...patch }, taken).errors.join(' | ');
  assert.match(errorsFor({ name: 'A' }), /Namen/);
  assert.match(errorsFor({ name: 'x'.repeat(41) }), /zu lang/);
  assert.match(errorsFor({}, ['omas tomatensauce']), /gibt es schon/);
  assert.match(errorsFor({ name: 'Carbonara' }, ['Carbonara']), /gibt es schon/);
  assert.match(errorsFor({ diet: '' }), /Essensart/);
  assert.match(errorsFor({ diet: 'meat_fish' }), /Essensart/, 'nur Rezept-Essensarten, keine Personen-Essensarten');
  assert.match(errorsFor({ ingredients: [] }), /mindestens eine Zutat/);
  assert.match(errorsFor({ ingredients: [{ name: 'Tomaten', amount: '0', unit: 'g' }] }), /Menge/);
  assert.match(errorsFor({ ingredients: [{ name: 'Tomaten', amount: '501', unit: 'g' }] }), /Menge/);
  assert.match(errorsFor({ ingredients: [{ name: 'Tomaten', amount: 'viel', unit: 'g' }] }), /Menge/);
  assert.match(errorsFor({ ingredients: [{ name: 'Tomaten', amount: '5', unit: 'Liter' }] }), /Einheit/);
  assert.match(errorsFor({ ingredients: [{ name: '', amount: '5', unit: 'g' }] }), /Namen/);
  assert.match(errorsFor({ steps: Array.from({ length: 6 }, (_, i) => `Schritt ${i}`) }), /genau 5 Kochschritte/);
  assert.match(errorsFor({ steps: ['a', 'b', 'c', 'd'] }), /genau 5 Kochschritte.*bisher 4/);
  assert.match(errorsFor({ steps: ['a', 'b', 'c', 'd', { heat: 'HOCH', text: '  ' }] }), /bisher 4/, 'nur Hitze ohne Text zählt nicht');
  assert.match(errorsFor({ steps: undefined }), /bisher 0/);
  assert.doesNotThrow(() => validateCustomRecipe(null));
  assert.equal(validateCustomRecipe(undefined).ok, false);
});

test('validateCustomRecipe: Grenzfälle – 12 Zutaten ok, 13 zu viel; gleiche Zutat wird addiert; < > ( ) werden entfernt', () => {
  const rows = n => Array.from({ length: n }, (_, i) => ({ name: `Zutat ${i}`, amount: '1', unit: 'g' }));
  assert.equal(validateCustomRecipe({ ...VALID_INPUT, ingredients: rows(12) }).ok, true);
  assert.match(validateCustomRecipe({ ...VALID_INPUT, ingredients: rows(13) }).errors.join(), /Höchstens 12/);

  const twice = validateCustomRecipe({ ...VALID_INPUT, ingredients: [
    { name: 'Tomaten', amount: '10', unit: 'g' }, { name: 'Tomaten', amount: '5', unit: 'g' }
  ] });
  assert.deepEqual(twice.recipe.ingredients, { 'Tomaten (g)': 15 });

  const odd = validateCustomRecipe({ ...VALID_INPUT, name: '<b>Pasta (scharf)</b>', ingredients: [{ name: 'Chili (rot)', amount: '1', unit: 'g' }] });
  assert.equal(odd.recipe.name, 'bPasta scharf/b');
  assert.deepEqual(Object.keys(odd.recipe.ingredients), ['Chili rot (g)']);
});

test('Eigene Rezepte: Essensart ist nie lockerer als die Zutaten', () => {
  const check = validateCustomRecipe({ ...VALID_INPUT, ingredients: [{ name: 'Parmesan', amount: '5', unit: 'g' }] });
  assert.equal(check.ok, true);
  assert.equal(recipeDietOf(check.recipe), 'veg', '„vegan“ gewählt, aber Käse → zählt als vegetarisch');
  assert.match(describeDietMismatch(check.recipe), /Vegetarisch/);
  assert.equal(describeDietMismatch(validateCustomRecipe(VALID_INPUT).recipe), '');

  const fish = validateCustomRecipe({ ...VALID_INPUT, name: 'Fischpfanne', diet: 'fish' }).recipe;
  assert.equal(classifyRecipe(fish).isFish, true, 'gewählte Essensart zählt, auch ohne erkanntes Stichwort');
  const spicy = validateCustomRecipe({ ...VALID_INPUT, name: 'Feuer', spicy: true }).recipe;
  assert.equal(classifyRecipe(spicy).isSpicy, true);
  assert.equal(filterRecipes([spicy], { spicyAllowed: false, meatAllowed: true, fishAllowed: true, animalAllowed: true }).length, 0);
  assert.equal(filterRecipes([fish], { spicyAllowed: true, meatAllowed: true, fishAllowed: false, animalAllowed: true }).length, 0);
});

test('Eigene Rezepte: Warnwörter (Ei, Hack, Hühnchen, Fisch …) ordnen strenger ein', () => {
  const dietWith = (name, diet = 'vegan') => recipeDietOf(validateCustomRecipe({
    ...VALID_INPUT, diet, ingredients: [{ name, amount: '5', unit: 'g' }]
  }).recipe);
  assert.equal(dietWith('Ei'), 'veg');
  assert.equal(dietWith('Eier'), 'veg');
  assert.equal(dietWith('Eigelb'), 'veg');
  assert.equal(dietWith('Quark'), 'veg');
  assert.equal(dietWith('Hackfleisch'), 'meat');
  assert.equal(dietWith('Hühnchen', 'veg'), 'meat');
  assert.equal(dietWith('Mortadella'), 'meat');
  assert.equal(dietWith('Fleischbrühe'), 'meat');
  assert.equal(dietWith('Fisch'), 'fish');
  assert.equal(dietWith('Tintenfisch', 'meat'), 'fish');
  assert.match(describeDietMismatch(validateCustomRecipe({
    ...VALID_INPUT, ingredients: [{ name: 'Ei', amount: '1', unit: 'Stk' }]
  }).recipe), /Vegetarisch/);
});

test('Eigene Rezepte: pflanzliche Zutaten lösen keine Warnung aus (keine Fehlalarme)', () => {
  const dietWith = name => recipeDietOf(validateCustomRecipe({
    ...VALID_INPUT, ingredients: [{ name, amount: '5', unit: 'g' }]
  }).recipe);
  ['Hafermilch', 'vegane Butter', 'Sojasahne', 'veganes Hack', 'Petersilie gehackt', 'Mandeln',
    'Granatapfel', 'Weizenmehl', 'Reis', 'Zwiebeln', 'Kokosmilch', 'Tofu', 'Muschelnudeln',
    'Butternut-Kürbis', 'Erdnussbutter', 'Butterbohnen', 'Brotrinde', 'Clementine', 'Balsamicocreme',
    'Wildkräuter', 'pflanzlicher Käse', 'Sojasauce'].forEach(name => {
    assert.equal(dietWith(name), 'vegan', name);
  });
});

test('Eigene Rezepte: Pflanzen-Wort entschärft nur sich selbst – Tierisches in derselben Zeile zählt', () => {
  const dietWith = name => recipeDietOf(validateCustomRecipe({
    ...VALID_INPUT, ingredients: [{ name, amount: '5', unit: 'g' }]
  }).recipe);
  assert.equal(dietWith('Lachs in Sojasauce'), 'fish');
  assert.equal(dietWith('Thunfisch mit Mandeln'), 'fish');
  assert.equal(dietWith('Speck mit Mandeln'), 'meat');
  assert.equal(dietWith('Hähnchen in Kokosmilch'), 'meat');
  assert.equal(dietWith('Sojasauce mit Ei'), 'veg');
  assert.equal(dietWith('Lammfleisch gehackt'), 'meat');
  assert.equal(dietWith('vegane Butter und Sahne'), 'veg', 'nur das Wort direkt nach „vegan“ ist pflanzlich');
});

test('Eigene Rezepte: weitere übliche tierische Zutaten werden erkannt', () => {
  const dietWith = name => recipeDietOf(validateCustomRecipe({
    ...VALID_INPUT, ingredients: [{ name, amount: '5', unit: 'g' }]
  }).recipe);
  ['Hühnerbrühe', 'Hühnerfond', 'Ente', 'Entenbrust', 'Schmalz', 'Mett', 'Kaninchen', 'Lardo',
    'Rinderhack', 'Rind', 'Gelatine'].forEach(name => assert.equal(dietWith(name), 'meat', name));
  ['Kaviar', 'Austern', 'Sardelle', 'Garnelen'].forEach(name => assert.equal(dietWith(name), 'fish', name));
  ['Hühnerei', 'Gouda', 'Emmentaler', 'Ghee', 'Crème fraîche', 'Schlagsahne', 'Parmesanrinde']
    .forEach(name => assert.equal(dietWith(name), 'veg', name));
});

test('Eigene Rezepte (Runde 3): Gehacktes, italienische Namen, Zusammensetzungen, keine Fehlalarme', () => {
  const dietWith = name => recipeDietOf(validateCustomRecipe({
    ...VALID_INPUT, ingredients: [{ name, amount: '5', unit: 'g' }]
  }).recipe);
  ['Gehacktes', 'Manzo', 'Maiale', 'Vitello', 'Agnello', 'Anatra', 'Bolognese', 'Kassler', 'Coppa',
    'Bresaola', 'Sojahähnchen'].forEach(name => assert.equal(dietWith(name), 'meat', name));
  ['Cozze', 'Polpo', 'Baccalà', 'Gambas', 'Zander', 'Wolfsbarsch', 'Pangasius', 'Sepiatinte', 'Kokosgarnelen']
    .forEach(name => assert.equal(dietWith(name), 'fish', name));
  ['Burro', 'Panna', 'Latte', 'Uova', 'Uovo', 'Tuorlo', 'Formaggio', 'Miele', 'Halloumi', 'Stracciatella',
    'Asiago', 'Caciocavallo'].forEach(name => assert.equal(dietWith(name), 'veg', name));
  ['Austernpilze', 'Linsen-Ragù', 'Gemüseragù', 'Pilz Ragu', 'Sojahack', 'Kokosfleisch', 'Sojamilch',
    'Petersilie grob gehackt', 'gehackte Nüsse', 'Lattich', 'Polenta'].forEach(name => assert.equal(dietWith(name), 'vegan', name));
});

test('describeDietMismatch: Fisch und Fleisch zusammen wird immer angesagt', () => {
  const recipe = validateCustomRecipe({
    ...VALID_INPUT, diet: 'fish', ingredients: [{ name: 'Hackfleisch', amount: '20', unit: 'g' }]
  }).recipe;
  assert.equal(classifyRecipe(recipe).isMeat, true, 'intern Fleisch – Pescetarier bekommen es nicht');
  assert.match(describeDietMismatch(recipe), /Fisch und Fleisch/);
  assert.equal(filterRecipes([recipe], { spicyAllowed: true, meatAllowed: false, fishAllowed: true, animalAllowed: true }).length, 0);
});

test('Warnwörter gelten nur für eigene Rezepte – feste Rezepte bleiben unverändert eingeordnet', () => {
  const fixed = { name: 'Test', ingredients: { 'Ei (Stk)': 1, 'Hackfleisch (g)': 5 } };
  assert.deepEqual(
    [classifyRecipe(fixed).isMeat, classifyRecipe(fixed).isAnimalProduct],
    [false, false],
    'ohne isCustom zählen nur die bisherigen Stichwörter'
  );
});

test('formatCustomStep: Hitzestufe wie bei festen Rezepten, auch aus dem Text übernommen', () => {
  assert.equal(formatCustomStep({ heat: 'NIEDRIG', text: ' Knoblauch  ansetzen ' }), '[NIEDRIG] Knoblauch ansetzen');
  assert.equal(formatCustomStep('[hoch] Pilze anbraten'), '[HOCH] Pilze anbraten');
  assert.equal(formatCustomStep({ heat: 'AUS', text: '[MITTEL] Käse einrühren' }), '[AUS] Käse einrühren', 'Auswahl gewinnt');
  assert.equal(formatCustomStep({ heat: 'GLUT', text: 'Grillen [x]' }), 'Grillen x', 'unbekannte Stufe/Klammern fallen weg');
  assert.equal(formatCustomStep({ heat: 'HOCH', text: '' }), '');
  assert.equal(formatCustomStep(null), '');
  assert.equal(formatCustomStep('x'.repeat(300)).length, 140);
});

test('Jedes feste Rezept hat genau 5 Schritte – eigene Rezepte folgen derselben Regel', () => {
  getAllRecipes().forEach(recipe => assert.equal(getRecipeGuide(recipe).steps.length, 5, recipe.name));
  assert.equal(validateCustomRecipe(VALID_INPUT).recipe.steps.length, 5);
});

// ---------- Speichern, Katalog, Spielstände ----------

test('Eigene Rezepte speichern/laden; kaputter Speicher → leere Liste', () => {
  const storage = memoryStorage();
  assert.deepEqual(loadCustomRecipes(storage), []);
  const recipe = validateCustomRecipe(VALID_INPUT).recipe;
  assert.equal(saveCustomRecipes(storage, [recipe]), true);
  assert.deepEqual(loadCustomRecipes(storage), [recipe]);

  storage.store.set(CUSTOM_RECIPES_STORAGE_KEY, '{kaputt');
  assert.deepEqual(loadCustomRecipes(storage), []);
  assert.deepEqual(loadCustomRecipes(null), []);
  assert.equal(saveCustomRecipes({ setItem() { throw new Error('voll'); } }, [recipe]), false);
  assert.deepEqual(sanitizeCustomRecipes([recipe, recipe, { name: 'x' }, null]), [recipe], 'Doppelte und Kaputtes fliegen raus');
});

test('setCustomRecipes: eigene Rezepte kommen in den Katalog, feste Namen gewinnen', () => {
  const before = getAllRecipes().length;
  const recipe = validateCustomRecipe(VALID_INPUT).recipe;
  try {
    setCustomRecipes([recipe, { ...recipe, name: 'Carbonara' }]);
    assert.equal(getAllRecipes().length, before + 1);
    assert.equal(findRecipeByName('omas tomatensauce').isCustom, true);
    assert.equal(findRecipeByName('Carbonara').isCustom, undefined);
    assert.deepEqual(getRecipeGuide(recipe).steps, ['[MITTEL] Öl erhitzen', 'Tomaten zugeben', 'Leise köcheln lassen', '[HOCH] Pasta und Nudelwasser zugeben', '[AUS] Abschmecken und servieren']);
    assert.equal(getRecipeGuide(recipe).tip, 'Tomaten nicht anbrennen lassen');
    assert.ok(names(searchRecipes(getAllRecipes(), 'omas')).includes('Omas Tomatensauce'));
    assert.throws(() => setCustomRecipes('kaputt'), TypeError);
  } finally {
    setCustomRecipes([]);
  }
  assert.equal(getAllRecipes().length, before);
  assert.deepEqual(getCustomRecipes(), []);
});

test('Spielstand: eigenes Rezept bleibt im Abend, auch wenn es aus dem Rezeptbuch gelöscht wurde', () => {
  const recipe = validateCustomRecipe(VALID_INPUT).recipe;
  const game = normalizeStoredGame({
    id: 'g', phase: 'summary', gameMode: 'open',
    rounds: [{ ...recipe, isJoker: false }, { name: 'Gibt es nicht mehr', ingredients: {} }]
  });
  assert.deepEqual(names(game.rounds), ['Omas Tomatensauce'], 'eigenes bleibt, unbekanntes festes fliegt raus');
  assert.equal(game.rounds[0].diet, 'vegan');
  assert.deepEqual(game.rounds[0].steps, ['[MITTEL] Öl erhitzen', 'Tomaten zugeben', 'Leise köcheln lassen', '[HOCH] Pasta und Nudelwasser zugeben', '[AUS] Abschmecken und servieren']);
  assert.equal(game.rounds[0].tip, 'Tomaten nicht anbrennen lassen');
});

test('Spielstand: Felder eigener Rezepte werden bereinigt, feste Rezepte bekommen keine', () => {
  const saved = sanitizeGamePayload({
    id: 'g',
    rounds: [
      { name: 'Eigen', isCustom: true, diet: 'quatsch', spicy: 'ja', steps: ['<b>a</b>', 3, '', 'b', 'c', 'd', 'e'], tip: '<i>t</i>', ingredients: { 'Tomaten (g)': 1 } },
      { name: 'Carbonara', diet: 'vegan', spicy: true, ingredients: {} }
    ]
  });
  assert.equal(saved.rounds[0].diet, 'meat', 'unbekannte Essensart → vorsichtig Fleisch');
  assert.equal(saved.rounds[0].spicy, false);
  assert.deepEqual(saved.rounds[0].steps, ['ba/b', 'b', 'c'], 'höchstens 5 Einträge, Leeres fliegt raus');
  assert.equal(saved.rounds[0].tip, 'it/i');
  assert.equal('tip' in saved.rounds[1], false);
  assert.equal('diet' in saved.rounds[1], false);
  assert.equal('spicy' in saved.rounds[1], false);
});
