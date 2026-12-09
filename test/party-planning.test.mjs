import assert from 'node:assert/strict';
import test from 'node:test';

import {
  addTeam,
  ANTIPASTI_CATALOG,
  ANTIPASTI_DEFAULT_STORAGE_KEY,
  buildParties,
  checkAntipastiFit,
  DEFAULT_ANTIPASTI_IDS,
  loadAntipastiDefault,
  sanitizeAntipastiSelection,
  saveAntipastiDefault,
  buildSideEntries,
  computeAntipasti,
  computeBread,
  countDiets,
  deriveRecipeRules,
  DIET_LABELS,
  DIETS,
  findPeopleWithoutDiet,
  formatTeamName,
  getEatingPersonCount,
  needsTeams,
  planDietMix,
  recipeDietGroup,
  sanitizePeople,
  selectRecipesByDietMix,
  validateTeams
} from '../src/lib/party-planning.mjs';
import { getAllRecipes } from '../src/lib/recipe-engine.mjs';
import { normalizeStoredGame, recomputeShoppingArtifacts } from '../src/lib/game-session.mjs';
import { sanitizeGamePayload } from '../src/lib/game-validation.mjs';

function people(spec) {
  // spec z. B. 'aavf' → Fleisch kein Fisch, Fleisch kein Fisch, vegetarisch, Fleisch & Fisch
  // a = Fleisch, kein Fisch · f = Fleisch & Fisch · p = Fisch, kein Fleisch · v = vegetarisch · n = vegan
  const map = { a: 'meat', f: 'meat_fish', p: 'pesc', v: 'veg', n: 'vegan' };
  return Array.from(spec, (c, i) => ({ name: `P${i + 1}`, diet: map[c] }));
}

const EIGHT = people('aaaaavvf'); // 8 Personen, 2 vegetarisch, 1 Fisch (Erics Beispiel)

// ---------- sanitizePeople ----------

test('sanitizePeople: Fallback-Name, Essensart wird nie geraten, Höchstzahl 24, kein Wurf bei Müll', () => {
  assert.deepEqual(sanitizePeople(null), []);
  assert.deepEqual(sanitizePeople([{ name: '  ', diet: 'xyz' }]), [{ name: 'Person 1', diet: '' }]);
  assert.deepEqual(sanitizePeople([{ name: '<b>Eric</b>', diet: 'veg' }]), [{ name: 'bEric/b', diet: 'veg' }]);
  assert.equal(sanitizePeople(Array.from({ length: 30 }, () => ({}))).length, 24);
});

test('sanitizePeople: alle fünf Essensarten bleiben erhalten, unbekannte → „noch ohne Essensart“', () => {
  const kept = sanitizePeople(people('fapvn')).map(p => p.diet);
  assert.deepEqual(kept, ['meat_fish', 'meat', 'pesc', 'veg', 'vegan']);
  assert.equal(sanitizePeople([{ name: 'X', diet: 'Vegan' }])[0].diet, '');
  assert.equal(sanitizePeople([{ name: 'X', diet: 'all' }])[0].diet, '', 'alte Kürzel gelten nicht mehr');
  assert.deepEqual(findPeopleWithoutDiet(sanitizePeople([{ name: 'X' }])), [0]);
  assert.deepEqual(Object.keys(sanitizePeople([{ name: 'X', diet: 'veg', extra: 1 }])[0]), ['name', 'diet']);
});

// ---------- countDiets ----------

test('Essensarten: fünf Stück, klare Namen, Reihenfolge von „isst alles“ bis vegan', () => {
  assert.deepEqual(DIETS.map(d => DIET_LABELS[d]), [
    'Fleisch & Fisch', 'Fleisch, kein Fisch', 'Fisch, kein Fleisch', 'Vegetarisch', 'Vegan'
  ]);
});

test('countDiets: total = veg + nonVeg, Fisch-und-Fleisch zählt bei beiden', () => {
  const c = countDiets(EIGHT);
  assert.equal(c.total, 8);
  assert.equal(c.veg, 2);
  assert.equal(c.meatEaters, 6);
  assert.equal(c.fishEaters, 1);
  assert.equal(c.nonVeg, 6);
});

test('countDiets: pescetarisch isst Fisch, kein Fleisch; vegan zählt als vegetarisch', () => {
  const c = countDiets(people('fapvn'));
  assert.deepEqual(c.byDiet, { meat_fish: 1, meat: 1, pesc: 1, veg: 1, vegan: 1 });
  assert.deepEqual([c.meatEaters, c.fishEaters, c.nonVeg, c.veg, c.vegan], [2, 2, 3, 2, 1]);
});

test('countDiets: Vertragsverletzung bei ungültiger Essensart', () => {
  assert.throws(() => countDiets([{ name: 'X', diet: 'paleo' }]), TypeError);
  assert.throws(() => countDiets('kaputt'), TypeError);
});

// ---------- planDietMix ----------

test('planDietMix: Erics Beispiel (8 P., 2 veg, 1 Fisch, 5 Rezepte) → 3 veg, 1 Fisch, 1 Fleisch', () => {
  assert.deepEqual(planDietMix(5, EIGHT), { vegan: 0, veg: 3, fish: 1, meat: 1 });
});

test('planDietMix: Summe stimmt immer und nichts ist negativ', () => {
  const groups = ['a', 'v', 'f', 'p', 'n', 'av', 'af', 'vf', 'pn', 'ap', 'aavf', 'aaaaavvf', 'vvvvvvva',
    'ffffffff', 'aaaaaaaaaaaf', 'fapvn', 'nnnnnnnf', 'pppv', 'aaaaaaaaaaan'];
  for (const spec of groups) {
    for (let rounds = 0; rounds <= 10; rounds++) {
      const mix = planDietMix(rounds, people(spec));
      assert.equal(mix.vegan + mix.veg + mix.fish + mix.meat, rounds, `${spec}/${rounds}`);
      assert.ok(Object.values(mix).every(n => Number.isInteger(n) && n >= 0), `${spec}/${rounds}`);
    }
  }
});

test('planDietMix: Mindestregel – ein Vegetarier → mindestens die Hälfte vegetarisch', () => {
  for (const spec of ['aaaaaaav', 'fffffffv', 'av', 'aaaaavvf', 'pppppppv', 'aaaaaaan']) {
    for (let rounds = 1; rounds <= 10; rounds++) {
      const mix = planDietMix(rounds, people(spec));
      assert.ok(mix.vegan + mix.veg >= Math.ceil(rounds / 2), `${spec}/${rounds}: ${JSON.stringify(mix)}`);
    }
  }
});

test('planDietMix: eine vegane Person → mindestens die Hälfte vegan; keine → gar keine veganen Pflichtrunden', () => {
  for (const spec of ['aaaaaaan', 'fffffffn', 'vvvn', 'fapvn', 'pn']) {
    for (let rounds = 1; rounds <= 10; rounds++) {
      const mix = planDietMix(rounds, people(spec));
      assert.ok(mix.vegan >= Math.ceil(rounds / 2), `${spec}/${rounds}: ${JSON.stringify(mix)}`);
    }
  }
  assert.equal(planDietMix(8, people('aaav')).vegan, 0);
  assert.deepEqual(planDietMix(6, people('nnn')), { vegan: 6, veg: 0, fish: 0, meat: 0 });
  assert.deepEqual(planDietMix(6, people('vvn')), { vegan: 3, veg: 3, fish: 0, meat: 0 });
});

test('planDietMix: Fisch, kein Fleisch → Fischrunden, aber nie Fleisch', () => {
  assert.deepEqual(planDietMix(6, people('pppp')), { vegan: 0, veg: 0, fish: 6, meat: 0 });
  assert.deepEqual(planDietMix(6, people('ppvv')), { vegan: 0, veg: 3, fish: 3, meat: 0 });
  assert.equal(planDietMix(5, people('aaaaaaaaaaap')).fish, 1, 'eine pescetarische Person → mind. 1 Fischrunde');
  for (const spec of ['p', 'pv', 'pn', 'ppppppppn']) {
    for (let rounds = 0; rounds <= 10; rounds++) assert.equal(planDietMix(rounds, people(spec)).meat, 0, `${spec}/${rounds}`);
  }
});

test('planDietMix: ein Fischesser → mindestens eine Fischrunde (wenn Platz)', () => {
  assert.equal(planDietMix(5, people('aaaaaaaaaaaf')).fish, 1);
  assert.equal(planDietMix(2, people('vf')).fish, 1);
  // Kein Platz: 1 Runde + Vegetarier → Mindestregel hat Vorrang
  assert.deepEqual(planDietMix(1, people('vf')), { vegan: 0, veg: 1, fish: 0, meat: 0 });
});

test('planDietMix: niemand isst Fisch → keine Fischrunde', () => {
  assert.equal(planDietMix(8, people('aaav')).fish, 0);
  assert.equal(planDietMix(8, people('aaan')).fish, 0);
});

test('planDietMix: niemand isst Fleisch → alles vegetarisch (wie Schalter aus)', () => {
  assert.deepEqual(planDietMix(6, people('vvv')), { vegan: 0, veg: 6, fish: 0, meat: 0 });
});

test('planDietMix: nur Fleischesser → nach Anteil alles Fleisch/Fisch', () => {
  assert.deepEqual(planDietMix(5, people('aaaa')), { vegan: 0, veg: 0, fish: 0, meat: 5 });
  assert.deepEqual(planDietMix(5, people('aaaf')), { vegan: 0, veg: 0, fish: 1, meat: 4 });
});

test('planDietMix: Vertragsverletzungen', () => {
  assert.throws(() => planDietMix(-1, EIGHT), RangeError);
  assert.throws(() => planDietMix(2.5, EIGHT), RangeError);
  assert.throws(() => planDietMix(5, []), RangeError);
});

// ---------- selectRecipesByDietMix ----------

const firstN = (list, n) => list.slice(0, n);

function groupCount(recipes) {
  const out = { vegan: 0, veg: 0, fish: 0, meat: 0 };
  recipes.forEach(r => { out[recipeDietGroup(r)] += 1; });
  return out;
}

/** vegane Rezepte zählen auch als vegetarisch (für Tests aus der Zeit vor „Vegan“). */
function vegLikeCount(recipes) {
  const { vegan, veg, fish, meat } = groupCount(recipes);
  return { veg: vegan + veg, fish, meat };
}

test('recipeDietGroup: vegan = weder Fleisch, Fisch noch Käse/Ei/Sahne/Butter', () => {
  const group = name => recipeDietGroup(getAllRecipes().find(r => r.name === name));
  assert.equal(group('Marinara'), 'vegan');
  assert.equal(group('Cacio e pepe'), 'veg');
  assert.equal(group('Carbonara'), 'meat');
  assert.equal(group('Puttanesca'), 'fish');
});

test('selectRecipesByDietMix: vegane Runden bekommen vegane Rezepte', () => {
  const picked = selectRecipesByDietMix(getAllRecipes(), { vegan: 3, veg: 1, fish: 1, meat: 0 });
  const counts = groupCount(picked);
  assert.equal(picked.length, 5);
  assert.ok(counts.vegan >= 3, JSON.stringify(counts));
  assert.equal(counts.vegan + counts.veg, 4);
  assert.equal(counts.meat, 0);
});

test('selectRecipesByDietMix: trifft die Mischung genau, ohne Doppelte', () => {
  const catalog = getAllRecipes();
  const picked = selectRecipesByDietMix(catalog, { veg: 3, fish: 1, meat: 1 });
  assert.equal(picked.length, 5);
  assert.deepEqual(vegLikeCount(picked), { veg: 3, fish: 1, meat: 1 });
  assert.equal(new Set(picked.map(r => r.name)).size, 5);
});

test('selectRecipesByDietMix: zu wenig Fleisch-Rezepte → mit vegetarischen auffüllen', () => {
  const pool = [
    { name: 'Carbonara', ingredients: { 'Guanciale/Pancetta (g)': 10 } },
    { name: 'Pomodoro', ingredients: { 'Tomaten (g)': 50 } },
    { name: 'Pesto', ingredients: { 'Basilikum (g)': 5 } }
  ];
  const picked = selectRecipesByDietMix(pool, { veg: 0, fish: 0, meat: 3 }, firstN);
  assert.equal(picked.length, 3);
  assert.deepEqual(vegLikeCount(picked), { veg: 2, fish: 0, meat: 1 });
});

test('selectRecipesByDietMix: nie mehr als vorhanden', () => {
  const pool = [{ name: 'Pomodoro', ingredients: { 'Tomaten (g)': 50 } }];
  assert.equal(selectRecipesByDietMix(pool, { veg: 5, fish: 0, meat: 0 }, firstN).length, 1);
  assert.deepEqual(selectRecipesByDietMix([], { veg: 2, fish: 1, meat: 1 }, firstN), []);
});

test('selectRecipesByDietMix: Vertragsverletzungen', () => {
  assert.throws(() => selectRecipesByDietMix(null, { veg: 1, fish: 0, meat: 0 }), TypeError);
  assert.throws(() => selectRecipesByDietMix([], { veg: -1, fish: 0, meat: 0 }), RangeError);
  assert.throws(() => selectRecipesByDietMix([], {}), RangeError);
});

// ---------- Teams ----------

test('needsTeams: erst ab 7 Personen', () => {
  assert.equal(needsTeams(people('aaaaaa')), false);
  assert.equal(needsTeams(people('aaaaaaa')), true);
  assert.equal(needsTeams(undefined), false);
});

test('formatTeamName: 1, 2 und 3 Namen; leer ist verboten', () => {
  assert.equal(formatTeamName(['Eric']), 'Eric');
  assert.equal(formatTeamName(['Eric', 'Anna']), 'Eric & Anna');
  assert.equal(formatTeamName(['Eric', 'Anna', 'Tom']), 'Eric, Anna & Tom');
  assert.throws(() => formatTeamName([]), RangeError);
});

test('validateTeams: unfertig ist ok, vollständig ist complete', () => {
  assert.deepEqual(validateTeams(4, [[0, 1]]), { ok: true, complete: false, error: '', unassigned: [2, 3] });
  assert.equal(validateTeams(4, [[0, 1], [2, 3]]).complete, true);
  assert.equal(validateTeams(4, []).ok, true);
});

test('validateTeams: leeres Team, doppelte Person, fremder Index, >6 Teams, Rest nach Team 6', () => {
  assert.match(validateTeams(4, [[]]).error, /leer/);
  assert.match(validateTeams(4, [[0], [0]]).error, /doppelt/);
  assert.match(validateTeams(4, [[7]]).error, /unbekannt/);
  assert.match(validateTeams(8, [[0], [1], [2], [3], [4], [5], [6]]).error, /Höchstens/);
  assert.match(validateTeams(8, [[0], [1], [2], [3], [4], [5]]).error, /übrig/);
  assert.equal(validateTeams(4, 'x').ok, false);
});

test('addTeam: Team für Team bis alle verteilt (8 Personen / 4 Teams)', () => {
  let teams = [];
  teams = addTeam(8, teams, [0, 1]);
  teams = addTeam(8, teams, [3, 2]);
  teams = addTeam(8, teams, [4, 5]);
  assert.equal(validateTeams(8, teams).complete, false);
  teams = addTeam(8, teams, [6, 7]);
  assert.deepEqual(teams, [[0, 1], [2, 3], [4, 5], [6, 7]]);
  assert.equal(validateTeams(8, teams).complete, true);
});

test('addTeam: bereits eingeteilte Person, leere Auswahl und Rest nach Team 6 werden abgelehnt', () => {
  const original = [[0, 1]];
  assert.throws(() => addTeam(8, original, [1, 2]), /doppelt/);
  assert.throws(() => addTeam(8, original, []), /mindestens eine Person/);
  assert.throws(() => addTeam(8, [[0], [1], [2], [3], [4]], [5]), /übrig/);
  assert.deepEqual(original, [[0, 1]], 'Original bleibt unverändert');
});

test('buildParties: bis 6 Personen spielt jede für sich, Teams werden ignoriert', () => {
  const parties = buildParties(people('aav'), [[0, 1, 2]]);
  assert.deepEqual(parties.map(p => p.name), ['P1', 'P2', 'P3']);
});

test('buildParties: ab 7 Personen Teamnamen aus Mitgliedern, jede Person genau einmal', () => {
  const parties = buildParties(EIGHT, [[0, 1], [2, 3], [4, 5], [6, 7]]);
  assert.deepEqual(parties.map(p => p.name), ['P1 & P2', 'P3 & P4', 'P5 & P6', 'P7 & P8']);
  assert.deepEqual(parties.flatMap(p => p.members).sort(), [0, 1, 2, 3, 4, 5, 6, 7]);
});

test('buildParties: ab 7 Personen ohne vollständige Teams → Fehler', () => {
  assert.throws(() => buildParties(EIGHT, [[0, 1]]), RangeError);
  assert.throws(() => buildParties([], []), RangeError);
});

// ---------- Brot & Antipasti ----------

test('computeBread: 40 g pro Runde, +20 g pro Person mit Antipasti, auf 250-g-Brote aufrunden', () => {
  assert.deepEqual(computeBread(6, 8, false), { grams: 240, loaves: 1 });
  assert.deepEqual(computeBread(6, 8, true), { grams: 400, loaves: 2 });
  assert.deepEqual(computeBread(10, 4, true), { grams: 480, loaves: 2 });
  assert.deepEqual(computeBread(0, 8, false), { grams: 0, loaves: 0 });
  assert.deepEqual(computeBread(7, 0, true), { grams: 280, loaves: 2 });
});

test('computeBread: Vertragsverletzungen', () => {
  assert.throws(() => computeBread(-1, 4, false), RangeError);
  assert.throws(() => computeBread(6, 1.5, false), RangeError);
});

test('computeAntipasti: Vorauswahl ohne Grissini, Mengen pro Person, die es essen darf', () => {
  const byLabel = Object.fromEntries(computeAntipasti(EIGHT).map(e => [e.label, `${e.amount} ${e.unit}`]));
  assert.deepEqual(byLabel, {
    'Antipasti: Oliven': '120 g',
    'Antipasti: eingelegtes Gemüse': '80 g',
    'Antipasti: Mozzarella-Kugeln': '80 g',
    'Antipasti: Salami/Prosciutto': '60 g',
    'Antipasti: eingelegte Sardellen': '10 g' // nur die eine Person „Fleisch & Fisch“
  });
  assert.ok(!DEFAULT_ANTIPASTI_IDS.includes('grissini'), 'Grissini mag niemand – nicht vorausgewählt');
});

test('computeAntipasti: nur gewählte Antipasti; Käse nie für Veganer, Wurst nur Fleisch, Sardellen nur Fisch', () => {
  const all = ANTIPASTI_CATALOG.map(item => item.id);
  const byLabel = Object.fromEntries(computeAntipasti(people('fapvn'), all).map(e => [e.label, e.amount]));
  assert.equal(byLabel['Antipasti: Grissini'], 10); // 5 Personen × 2 Stk
  assert.equal(byLabel['Antipasti: Mozzarella-Kugeln'], 40); // ohne die vegane Person
  assert.equal(byLabel['Antipasti: Parmesan-Stückchen'], 40);
  assert.equal(byLabel['Antipasti: Salami/Prosciutto'], 20); // f + a
  assert.equal(byLabel['Antipasti: Spianata (scharfe Salami)'], 20);
  assert.equal(byLabel['Antipasti: eingelegte Sardellen'], 20); // f + p

  const labels = computeAntipasti(people('nnn'), all).map(e => e.label);
  assert.ok(!labels.some(l => /Mozzarella|Parmesan|Salami|Spianata|Sardellen/.test(l)), 'Veganer bekommen nur Pflanzliches');
  assert.deepEqual(computeAntipasti(people('fv'), ['grissini']).map(e => e.label), ['Antipasti: Grissini']);
});

test('computeAntipasti: Grenzfälle und Vertragsverletzung', () => {
  assert.deepEqual(computeAntipasti([]), []);
  assert.deepEqual(computeAntipasti(EIGHT, []), [], 'leere Auswahl → nichts');
  assert.deepEqual(computeAntipasti(people('v'), ['gibtsnicht', 'olives', 'olives']).map(e => e.amount), [15]);
  assert.deepEqual(computeAntipasti(people('v'), ['curedMeat']), [], 'niemand isst Fleisch → Eintrag fehlt');
  assert.throws(() => computeAntipasti([{ name: 'X', diet: 'paleo' }]), TypeError);
});

test('sanitizeAntipastiSelection: bekannte IDs in Katalog-Reihenfolge, kein Array → Vorauswahl', () => {
  assert.deepEqual(sanitizeAntipastiSelection(['anchovies', 'x', 'olives', 'olives']), ['olives', 'anchovies']);
  assert.deepEqual(sanitizeAntipastiSelection([]), []);
  assert.deepEqual(sanitizeAntipastiSelection(undefined), [...DEFAULT_ANTIPASTI_IDS]);
  assert.deepEqual(sanitizeAntipastiSelection('olives'), [...DEFAULT_ANTIPASTI_IDS]);
});

test('checkAntipastiFit: graut aus, was niemand isst, und warnt, wenn eine Essensart fast leer ausgeht', () => {
  const fit = checkAntipastiFit(people('vn'), ['olives', 'mozzarella', 'curedMeat']);
  assert.equal(fit.usable.curedMeat, false);
  assert.equal(fit.usable.anchovies, false);
  assert.equal(fit.usable.mozzarella, true);
  assert.deepEqual(fit.unused, ['curedMeat']);
  assert.deepEqual(fit.perDiet, { veg: 2, vegan: 1 });
  assert.deepEqual(fit.warnings, ['Für „Vegan“ ist nur 1 Antipasto dabei.']);

  assert.deepEqual(checkAntipastiFit(people('n'), ['mozzarella']).warnings, ['Für „Vegan“ ist kein Antipasto dabei.']);
  assert.deepEqual(checkAntipastiFit(people('fvn'), DEFAULT_ANTIPASTI_IDS).warnings, []);
  // unfertiges Formular: Personen ohne Essensart zählen nicht
  assert.deepEqual(checkAntipastiFit([{ name: 'A', diet: '' }], ['olives']).perDiet, {});
  assert.throws(() => checkAntipastiFit('kaputt'), TypeError);
});

test('Antipasti-Wahl merken: speichern und laden, kaputter oder fehlender Speicher → Vorauswahl', () => {
  const store = new Map();
  const storage = { getItem: key => store.get(key) ?? null, setItem: (key, value) => store.set(key, value) };
  assert.deepEqual(loadAntipastiDefault(storage), [...DEFAULT_ANTIPASTI_IDS]);
  assert.equal(saveAntipastiDefault(storage, ['taralli', 'olives']), true);
  assert.deepEqual(loadAntipastiDefault(storage), ['olives', 'taralli']);
  store.set(ANTIPASTI_DEFAULT_STORAGE_KEY, '{kaputt');
  assert.deepEqual(loadAntipastiDefault(storage), [...DEFAULT_ANTIPASTI_IDS]);
  assert.deepEqual(loadAntipastiDefault(null), [...DEFAULT_ANTIPASTI_IDS]);
  assert.equal(saveAntipastiDefault({ setItem() { throw new Error('voll'); } }, ['olives']), false);
});

// ---------- Rezept-Regeln und Übernahme alter Spielstände ----------

test('deriveRecipeRules: erlaubt nur, was mindestens eine Person isst', () => {
  assert.deepEqual(deriveRecipeRules(people('nnn')), { meatAllowed: false, fishAllowed: false, animalAllowed: false });
  assert.deepEqual(deriveRecipeRules(people('pn')), { meatAllowed: false, fishAllowed: true, animalAllowed: true });
  assert.deepEqual(deriveRecipeRules(people('av')), { meatAllowed: true, fishAllowed: false, animalAllowed: true });
  assert.deepEqual(deriveRecipeRules(people('f')), { meatAllowed: true, fishAllowed: true, animalAllowed: true });
});

test('findPeopleWithoutDiet: keine Vorauswahl – leere/unbekannte Essensart wird gemeldet', () => {
  assert.deepEqual(findPeopleWithoutDiet([{ diet: 'veg' }, { diet: '' }, {}, { diet: 'paleo' }, { diet: 'pesc' }]), [1, 2, 3]);
  assert.deepEqual(findPeopleWithoutDiet(people('fapvn')), []);
  assert.deepEqual(findPeopleWithoutDiet([]), []);
  assert.throws(() => findPeopleWithoutDiet('kaputt'), TypeError);
});

test('getEatingPersonCount: echte Personen, sonst alte Spielerzahl', () => {
  assert.equal(getEatingPersonCount({ players: 4, people: EIGHT }), 8);
  assert.equal(getEatingPersonCount({ players: 3 }), 3);
  assert.equal(getEatingPersonCount({}), 1);
});

test('buildSideEntries: Brot immer (auch alte Spiele), Antipasti nur wenn gewählt', () => {
  const rounds = Array.from({ length: 6 }, (_, i) => ({ name: `R${i}`, ingredients: {} }));
  const old = buildSideEntries({ rounds, settings: { players: 4 } });
  assert.deepEqual(old.map(e => e.label), ['Brot (Baguette/Ciabatta)']);
  assert.equal(old[0].amount, 1);
  assert.match(old[0].note, /Auswischen des Woks/);

  const withAntipasti = buildSideEntries({ rounds, settings: { people: EIGHT, antipasti: true } });
  assert.equal(withAntipasti[0].amount, 2);
  assert.equal(withAntipasti.length, 6, 'altes Spiel ohne Auswahl → Brot + 5 vorausgewählte Antipasti');

  const chosen = buildSideEntries({ rounds, settings: { people: EIGHT, antipasti: true, antipastiItems: ['taralli'] } });
  assert.deepEqual(chosen.map(e => e.label), ['Brot (Baguette/Ciabatta)', 'Antipasti: Taralli']);
  assert.equal(chosen[1].amount, 16);
});

test('buildSideEntries: Person ohne Essensart (kaputte Daten) → kein Absturz, zählt vorsichtig als vegan', () => {
  const rounds = [{ name: 'R', ingredients: {} }];
  const entries = buildSideEntries({ rounds, settings: { people: [{ name: 'X', diet: 'kaputt' }], antipasti: true } });
  const labels = entries.map(e => e.label);
  assert.ok(!labels.includes('Antipasti: Salami/Prosciutto'));
  assert.ok(!labels.includes('Antipasti: Mozzarella-Kugeln'));
  assert.ok(labels.includes('Antipasti: Oliven'));
});

// ---------- Einbindung: Einkaufsliste, Speichern ----------

test('Einkaufsliste rechnet mit 8 Personen, auch wenn nur 4 Teams spielen', () => {
  const game = {
    rounds: [{ name: 'Pomodoro', ingredients: { 'Tomaten (g)': 50 } }, { name: 'Joker-Runde 1', ingredients: {}, isJoker: true }],
    settings: { players: 4, people: EIGHT, teams: [[0, 1], [2, 3], [4, 5], [6, 7]], antipasti: false }
  };
  recomputeShoppingArtifacts(game);
  const pasta = game.shoppingList.find(e => e.label === 'Pasta');
  const tomaten = game.shoppingList.find(e => e.label === 'Tomaten');
  assert.equal(pasta.amount, 2 * 8 * 25);
  assert.equal(tomaten.amount, 400);
  assert.ok(game.shoppingList.some(e => e.label.startsWith('Brot')));
  assert.match(game.shoppingExport, /Brot \(Baguette\/Ciabatta\): 1 Stk \(ca\. 80 g – zum Auswischen/);
});

test('Speichern/Laden behält Personen, Teams, Antipasti; alte Spiele ohne Personen laufen weiter', () => {
  const saved = sanitizeGamePayload({
    id: 'g1',
    settings: { players: 4, people: EIGHT, teams: [[0, 1], [2, 3], [4, 5], [6, 7]], antipasti: true },
    players: ['P1 & P2 & sehr langer Name damit es über dreißig Zeichen geht']
  });
  assert.equal(saved.settings.people.length, 8);
  assert.deepEqual(saved.settings.teams[3], [6, 7]);
  assert.equal(saved.settings.antipasti, true);
  assert.deepEqual(saved.settings.antipastiItems, [...DEFAULT_ANTIPASTI_IDS], 'alte Spiele ohne Auswahl → Vorauswahl');
  assert.deepEqual(
    sanitizeGamePayload({ id: 'g2', settings: { antipasti: true, antipastiItems: ['spianata', '<b>'] } }).settings.antipastiItems,
    ['spianata']
  );
  assert.ok(saved.players[0].length > 30, 'Teamnamen dürfen länger als 30 Zeichen sein');

  const legacy = normalizeStoredGame({
    id: 'alt', phase: 'summary', settings: { players: 3, meatAllowed: false, fishAllowed: true },
    rounds: [{ name: 'Aglio e olio e peperoncino', ingredients: { 'Olivenöl (ml)': 5 } }]
  });
  assert.deepEqual(legacy.settings.people, []);
  assert.equal(legacy.settings.antipasti, false);
  assert.equal(legacy.settings.meatAllowed, false);
  assert.equal(legacy.shoppingList.find(e => e.label === 'Pasta').amount, 75);
});

test('Phase „teams“ ist gültig und übersteht das Speichern (noch ohne Rezepte)', () => {
  assert.equal(sanitizeGamePayload({ id: 'g', phase: 'teams' }).phase, 'teams');
  const game = normalizeStoredGame({ id: 'g', phase: 'teams', rounds: [], settings: { people: EIGHT, teams: [[0, 1]] } });
  assert.equal(game.phase, 'teams');
  assert.deepEqual(game.settings.teams, [[0, 1]]);
});
