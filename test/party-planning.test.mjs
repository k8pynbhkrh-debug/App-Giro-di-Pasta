import assert from 'node:assert/strict';
import test from 'node:test';

import {
  addTeam,
  buildParties,
  buildSideEntries,
  computeAntipasti,
  computeBread,
  countDiets,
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
  // spec z. B. 'aavf' → all, all, veg, fish
  const map = { a: 'all', v: 'veg', f: 'fish' };
  return Array.from(spec, (c, i) => ({ name: `P${i + 1}`, diet: map[c] }));
}

const EIGHT = people('aaaaavvf'); // 8 Personen, 2 vegetarisch, 1 Fisch (Erics Beispiel)

// ---------- sanitizePeople ----------

test('sanitizePeople: Fallback-Name, Fallback-Essensart, Höchstzahl 24, kein Wurf bei Müll', () => {
  assert.deepEqual(sanitizePeople(null), []);
  assert.deepEqual(sanitizePeople([{ name: '  ', diet: 'xyz' }]), [{ name: 'Person 1', diet: 'all' }]);
  assert.deepEqual(sanitizePeople([{ name: '<b>Eric</b>', diet: 'veg' }]), [{ name: 'bEric/b', diet: 'veg' }]);
  assert.equal(sanitizePeople(Array.from({ length: 30 }, () => ({}))).length, 24);
});

// ---------- countDiets ----------

test('countDiets: total = veg + Fleischesser, Fisch zählt als Fleischesser', () => {
  assert.deepEqual(countDiets(EIGHT), { total: 8, veg: 2, fish: 1, meatEaters: 6 });
});

test('countDiets: Vertragsverletzung bei ungültiger Essensart', () => {
  assert.throws(() => countDiets([{ name: 'X', diet: 'vegan' }]), TypeError);
  assert.throws(() => countDiets('kaputt'), TypeError);
});

// ---------- planDietMix ----------

test('planDietMix: Erics Beispiel (8 P., 2 veg, 1 Fisch, 5 Rezepte) → 3 veg, 1 Fisch, 1 Fleisch', () => {
  assert.deepEqual(planDietMix(5, EIGHT), { veg: 3, fish: 1, meat: 1 });
});

test('planDietMix: Summe stimmt immer und nichts ist negativ', () => {
  const groups = ['a', 'v', 'f', 'av', 'af', 'vf', 'aavf', 'aaaaavvf', 'vvvvvvva', 'ffffffff', 'aaaaaaaaaaaf'];
  for (const spec of groups) {
    for (let rounds = 0; rounds <= 10; rounds++) {
      const mix = planDietMix(rounds, people(spec));
      assert.equal(mix.veg + mix.fish + mix.meat, rounds, `${spec}/${rounds}`);
      assert.ok(mix.veg >= 0 && mix.fish >= 0 && mix.meat >= 0, `${spec}/${rounds}`);
    }
  }
});

test('planDietMix: Mindestregel – ein Vegetarier → mindestens die Hälfte vegetarisch', () => {
  for (const spec of ['aaaaaaav', 'fffffffv', 'av', 'aaaaavvf']) {
    for (let rounds = 1; rounds <= 10; rounds++) {
      const mix = planDietMix(rounds, people(spec));
      assert.ok(mix.veg >= Math.ceil(rounds / 2), `${spec}/${rounds}: ${JSON.stringify(mix)}`);
    }
  }
});

test('planDietMix: ein Fischesser → mindestens eine Fischrunde (wenn Platz)', () => {
  assert.equal(planDietMix(5, people('aaaaaaaaaaaf')).fish, 1);
  assert.equal(planDietMix(2, people('vf')).fish, 1);
  // Kein Platz: 1 Runde + Vegetarier → Mindestregel hat Vorrang
  assert.deepEqual(planDietMix(1, people('vf')), { veg: 1, fish: 0, meat: 0 });
});

test('planDietMix: niemand isst Fisch → keine Fischrunde', () => {
  assert.equal(planDietMix(8, people('aaav')).fish, 0);
});

test('planDietMix: niemand isst Fleisch → alles vegetarisch (wie Schalter aus)', () => {
  assert.deepEqual(planDietMix(6, people('vvv')), { veg: 6, fish: 0, meat: 0 });
});

test('planDietMix: nur Fleischesser → nach Anteil alles Fleisch/Fisch', () => {
  assert.deepEqual(planDietMix(5, people('aaaa')), { veg: 0, fish: 0, meat: 5 });
  assert.deepEqual(planDietMix(5, people('aaaf')), { veg: 0, fish: 1, meat: 4 });
});

test('planDietMix: Vertragsverletzungen', () => {
  assert.throws(() => planDietMix(-1, EIGHT), RangeError);
  assert.throws(() => planDietMix(2.5, EIGHT), RangeError);
  assert.throws(() => planDietMix(5, []), RangeError);
});

// ---------- selectRecipesByDietMix ----------

const firstN = (list, n) => list.slice(0, n);

function groupCount(recipes) {
  const out = { veg: 0, fish: 0, meat: 0 };
  recipes.forEach(r => { out[recipeDietGroup(r)] += 1; });
  return out;
}

test('selectRecipesByDietMix: trifft die Mischung genau, ohne Doppelte', () => {
  const catalog = getAllRecipes();
  const picked = selectRecipesByDietMix(catalog, { veg: 3, fish: 1, meat: 1 });
  assert.equal(picked.length, 5);
  assert.deepEqual(groupCount(picked), { veg: 3, fish: 1, meat: 1 });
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
  assert.deepEqual(groupCount(picked), { veg: 2, fish: 0, meat: 1 });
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

test('computeAntipasti: Mengen pro Person, Salami nur für Fleischesser', () => {
  const byLabel = Object.fromEntries(computeAntipasti(EIGHT).map(e => [e.label, `${e.amount} ${e.unit}`]));
  assert.deepEqual(byLabel, {
    'Antipasti: Grissini': '16 Stk',
    'Antipasti: Oliven': '120 g',
    'Antipasti: Mozzarella-Kugeln': '80 g',
    'Antipasti: eingelegtes Gemüse': '80 g',
    'Antipasti: Salami/Prosciutto': '60 g'
  });
});

test('computeAntipasti: ohne tierische Produkte kein Mozzarella, ohne Fleischesser keine Salami', () => {
  const labels = computeAntipasti(people('vvv'), { animalAllowed: false }).map(e => `${e.label} ${e.amount}`);
  assert.deepEqual(labels, ['Antipasti: Grissini 6', 'Antipasti: Oliven 45', 'Antipasti: eingelegtes Gemüse 60']);
  assert.deepEqual(computeAntipasti([]), []);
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
  assert.equal(withAntipasti.length, 6);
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
