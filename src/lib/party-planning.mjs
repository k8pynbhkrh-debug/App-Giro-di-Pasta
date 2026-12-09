/**
 * Personen, Teams, Essens-Mischung und Beilagen (Brot, Antipasti) für einen Kochabend.
 *
 * Reine Logik ohne DOM. Jede öffentliche Funktion nennt ihren Vertrag:
 *   Vor:  was der Aufrufer garantieren muss (Verletzung → TypeError/RangeError, früh und laut)
 *   Nach: was die Funktion im Erfolgsfall garantiert
 */
import { classifyRecipe, selectDiverseRecipes } from './recipe-engine.mjs';

/* Essensarten – genau eine pro Person, schließen sich gegenseitig aus. */
export const DIET_MEAT_FISH = 'meat_fish';
export const DIET_MEAT = 'meat';
export const DIET_PESC = 'pesc';
export const DIET_VEG = 'veg';
export const DIET_VEGAN = 'vegan';
/** Noch keine Essensart gewählt (es gibt bewusst keine Vorauswahl). Gilt nicht als gültige Essensart. */
export const DIET_UNSET = '';

/** Reihenfolge = Reihenfolge in der Auswahlliste (von „isst alles“ bis „vegan“). */
export const DIETS = Object.freeze([DIET_MEAT_FISH, DIET_MEAT, DIET_PESC, DIET_VEG, DIET_VEGAN]);
export const DIET_LABELS = Object.freeze({
  [DIET_MEAT_FISH]: 'Fleisch & Fisch',
  [DIET_MEAT]: 'Fleisch, kein Fisch',
  [DIET_PESC]: 'Fisch, kein Fleisch',
  [DIET_VEG]: 'Vegetarisch',
  [DIET_VEGAN]: 'Vegan'
});

/** Was eine Essensart erlaubt. Eine Stelle für alle Regeln. */
const DIET_RULES = Object.freeze({
  [DIET_MEAT_FISH]: { meat: true, fish: true, animal: true },
  [DIET_MEAT]: { meat: true, fish: false, animal: true },
  [DIET_PESC]: { meat: false, fish: true, animal: true },
  [DIET_VEG]: { meat: false, fish: false, animal: true },
  [DIET_VEGAN]: { meat: false, fish: false, animal: false }
});

/** Darf jemand mit dieser Essensart Fleisch / Fisch / Käse, Ei & Co. essen? */
export function dietAllows(diet) {
  const rules = DIET_RULES[diet];
  if (!rules) fail(TypeError, `unbekannte Essensart ${diet}`);
  return rules;
}

export const MAX_PEOPLE = 24;
export const MAX_PARTIES = 6;
export const MAX_PERSON_NAME_LENGTH = 20;

export const BREAD_G_PER_ROUND = 40;
export const BREAD_G_PER_PERSON_WITH_ANTIPASTI = 20;
export const BREAD_G_PER_LOAF = 250;

export const ANTIPASTI_PER_PERSON = Object.freeze({
  grissiniPieces: 2,
  olivesG: 15,
  mozzarellaG: 10, // vegane Personen: stattdessen gleich viel eingelegtes Gemüse
  pickledVegG: 10,
  curedMeatG: 10, // nur pro Fleischesser
  anchoviesG: 10 // nur pro Person „Fisch, kein Fleisch“ (statt Salami)
});

function fail(ErrorType, message) {
  throw new ErrorType(`[party-planning] ${message}`);
}

function assertNonNegativeInteger(value, name) {
  if (!Number.isInteger(value) || value < 0) fail(RangeError, `${name} muss eine ganze Zahl ≥ 0 sein, war ${value}`);
}

function assertPeople(people) {
  if (!Array.isArray(people)) fail(TypeError, 'people muss eine Liste sein');
  people.forEach((person, index) => {
    if (!person || !DIETS.includes(person.diet)) {
      fail(TypeError, `Person ${index + 1} hat keine gültige Essensart`);
    }
  });
}

function sanitizePersonName(raw, index) {
  const name = (typeof raw === 'string' ? raw : '')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_PERSON_NAME_LENGTH);
  return name || `Person ${index + 1}`;
}

/**
 * Eine Person. Datenmodell (Erweiterungspunkt für Getränke pro Person, T-2026-463:
 * neues Feld hier ergänzen – Speichern/Laden läuft über diese Funktion):
 *   { name: string (1–20 Zeichen), diet: eine von DIETS oder DIET_UNSET }
 * Vor:  beliebiger Wert.
 * Nach: name nie leer (Fallback „Person n“); unbekannte/fehlende Essensart → DIET_UNSET
 *       (wird nie geraten – die Eingabe markiert die Person, „Weiter“ verlangt eine Wahl). Kein Wurf.
 */
export function sanitizePerson(raw, index = 0) {
  return {
    name: sanitizePersonName(raw?.name, index),
    diet: DIETS.includes(raw?.diet) ? raw.diet : DIET_UNSET
  };
}

/**
 * Bereinigt eine Personenliste aus Formular oder Speicher.
 * Vor:  beliebiger Wert.
 * Nach: Liste mit höchstens MAX_PEOPLE gültigen Personen (siehe sanitizePerson). Kein Wurf.
 */
export function sanitizePeople(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, MAX_PEOPLE).map(sanitizePerson);
}

/**
 * Wer hat in der Eingabe noch keine Essensart gewählt? (Es gibt bewusst keine Vorauswahl.)
 * Vor:  rows ist eine Liste (rohe Formularzeilen).
 * Nach: aufsteigende Indizes aller Zeilen, deren diet nicht in DIETS liegt; leer = alle gewählt.
 */
export function findPeopleWithoutDiet(rows) {
  if (!Array.isArray(rows)) fail(TypeError, 'rows muss eine Liste sein');
  return rows.flatMap((row, index) => (DIETS.includes(row?.diet) ? [] : [index]));
}

/**
 * Zählt die Essensarten.
 * Vor:  people ist eine Liste mit gültiger diet je Eintrag.
 * Nach: byDiet zählt jede Essensart einzeln (Summe = total);
 *       veg = alle ohne Fleisch und Fisch (vegetarisch + vegan), vegan ≤ veg;
 *       meatEaters = wer Fleisch isst, fishEaters = wer Fisch isst;
 *       nonVeg = wer Fleisch oder Fisch isst = total − veg.
 */
export function countDiets(people) {
  assertPeople(people);
  const byDiet = Object.fromEntries(DIETS.map(diet => [diet, 0]));
  people.forEach(person => { byDiet[person.diet] += 1; });
  const sum = rule => people.filter(person => rule(DIET_RULES[person.diet])).length;
  const result = {
    total: people.length,
    byDiet,
    veg: byDiet[DIET_VEG] + byDiet[DIET_VEGAN],
    vegan: byDiet[DIET_VEGAN],
    pesc: byDiet[DIET_PESC],
    meatEaters: sum(rule => rule.meat),
    fishEaters: sum(rule => rule.fish),
    nonVeg: sum(rule => rule.meat || rule.fish)
  };
  console.assert(result.veg + result.nonVeg === result.total, 'countDiets: Summe stimmt nicht');
  return result;
}

/**
 * Welche Rezeptarten dürfen an diesem Abend überhaupt vorkommen?
 * Nach: meatAllowed/fishAllowed = mindestens eine Person isst das;
 *       animalAllowed = mindestens eine Person ist nicht vegan (sonst nur vegane Rezepte).
 */
export function deriveRecipeRules(people) {
  const counts = countDiets(people);
  return {
    meatAllowed: counts.meatEaters > 0,
    fishAllowed: counts.fishEaters > 0,
    animalAllowed: counts.vegan < counts.total
  };
}

/**
 * Verteilt die echten Rezept-Runden (ohne Joker) nach Anteil der Essensarten.
 *
 * Vor:  realRounds ganze Zahl ≥ 0; people nicht leer, gültige diets.
 * Nach: vegan + veg + fish + meat = realRounds, alle ≥ 0;
 *       niemand isst Fleisch → meat = 0;  niemand isst Fisch → fish = 0;
 *       mindestens 1 Vegetarier/Veganer → vegan + veg ≥ ceil(realRounds / 2)  (Mindestregel, hat Vorrang);
 *       mindestens 1 Veganer → vegan ≥ ceil(realRounds / 2);  kein Veganer → vegan = 0;
 *       mindestens 1 Fischesser und Platz für Fleisch/Fisch → fish ≥ 1.
 * Sonst: Fleisch+Fisch-Runden ≈ realRounds × (wer Fleisch oder Fisch isst)/Personen (gerundet),
 *        davon Fisch ≈ realRounds × Fischesser/Personen; vegane Runden ≈ Anteil der Veganer.
 */
export function planDietMix(realRounds, people) {
  assertNonNegativeInteger(realRounds, 'realRounds');
  assertPeople(people);
  if (people.length === 0) fail(RangeError, 'mindestens eine Person nötig');

  const { total, veg, vegan, nonVeg: nonVegEaters, meatEaters, fishEaters } = countDiets(people);
  const half = Math.floor(realRounds / 2);

  let nonVeg = 0;
  let fishRounds = 0;
  if (nonVegEaters > 0 && realRounds > 0) {
    nonVeg = Math.round(realRounds * nonVegEaters / total);
    if (veg > 0) nonVeg = Math.min(nonVeg, half);

    if (fishEaters > 0) {
      fishRounds = Math.max(1, Math.round(realRounds * fishEaters / total));
      const cap = veg > 0 ? half : realRounds;
      nonVeg = Math.min(cap, Math.max(nonVeg, fishRounds));
      fishRounds = Math.min(fishRounds, nonVeg);
    }
    if (meatEaters === 0) fishRounds = nonVeg; // nur Fisch, kein Fleisch → alle Nicht-veg-Runden mit Fisch
  }

  const vegRounds = realRounds - nonVeg;
  const veganRounds = vegan > 0
    ? Math.min(vegRounds, Math.max(Math.ceil(realRounds / 2), Math.round(realRounds * vegan / total)))
    : 0;

  const result = { vegan: veganRounds, veg: vegRounds - veganRounds, fish: fishRounds, meat: nonVeg - fishRounds };
  console.assert(result.vegan + result.veg + result.fish + result.meat === realRounds, 'planDietMix: Summe stimmt nicht');
  return result;
}

/** 'fish' | 'meat' | 'veg' (vegetarisch mit Käse, Ei & Co.) | 'vegan'. */
export function recipeDietGroup(recipe) {
  const tags = classifyRecipe(recipe);
  if (tags.isFish) return 'fish';
  if (tags.isMeat) return 'meat';
  if (tags.isAnimalProduct) return 'veg';
  return 'vegan';
}

/**
 * Wählt Rezepte passend zur Mischung.
 *
 * Vor:  eligible ist eine Liste von Rezepten; mix = {vegan, veg, fish, meat} ganze Zahlen ≥ 0
 *       (vegan darf fehlen → 0, für ältere Aufrufer).
 * Nach: Länge = min(Summe, eligible.length); keine Doppelten;
 *       Fisch-Rezepte ≤ mix.fish, Fleisch-Rezepte ≤ mix.meat, solange genug vegetarische da sind;
 *       vegane Rezepte ≥ min(mix.vegan, Zahl der veganen Rezepte);
 *       „veg“-Runden dürfen auch vegane Rezepte bekommen;
 *       reicht ein Topf nicht, wird zuerst mit vegetarischen/veganen, dann mit den übrigen aufgefüllt.
 */
export function selectRecipesByDietMix(eligible, mix, selectFn = selectDiverseRecipes) {
  if (!Array.isArray(eligible)) fail(TypeError, 'eligible muss eine Liste sein');
  const want = { vegan: 0, ...mix };
  ['vegan', 'veg', 'fish', 'meat'].forEach(key => assertNonNegativeInteger(want[key], `mix.${key}`));

  const pools = { vegan: [], veg: [], fish: [], meat: [] };
  eligible.forEach(recipe => pools[recipeDietGroup(recipe)].push(recipe));

  const target = Math.min(want.vegan + want.veg + want.fish + want.meat, eligible.length);
  const picked = [
    ...selectFn(pools.fish, Math.min(want.fish, pools.fish.length)),
    ...selectFn(pools.meat, Math.min(want.meat, pools.meat.length)),
    ...selectFn(pools.vegan, Math.min(want.vegan, pools.vegan.length))
  ];
  const remainingVeg = [...pools.veg, ...pools.vegan].filter(r => !picked.includes(r));
  picked.push(...selectFn(remainingVeg, Math.min(target - picked.length, remainingVeg.length)));

  if (picked.length < target) {
    const rest = eligible.filter(r => !picked.includes(r));
    picked.push(...selectFn(rest, Math.min(target - picked.length, rest.length)));
  }
  return picked;
}

/** Teams sind nur bei mehr als MAX_PARTIES Personen nötig. */
export function needsTeams(people) {
  return Array.isArray(people) && people.length > MAX_PARTIES;
}

/**
 * „Eric“, „Eric & Anna“, „Eric, Anna & Tom“.
 * Vor:  names nicht leere Liste von Strings.
 */
export function formatTeamName(names) {
  if (!Array.isArray(names) || names.length === 0) fail(RangeError, 'Team braucht mindestens einen Namen');
  if (names.length === 1) return names[0];
  return `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}`;
}

/**
 * Prüft eine (auch unfertige) Team-Einteilung.
 *
 * Vor:  peopleCount ganze Zahl ≥ 0.
 * Nach: {ok, complete, error, unassigned}
 *       ok = false, wenn: keine Liste, ein Team leer, Index ungültig, Person doppelt,
 *            mehr als MAX_PARTIES Teams, oder nach MAX_PARTIES Teams noch jemand übrig ist.
 *       complete = ok und jede Person genau einmal zugeordnet.
 *       unassigned = Indizes der noch freien Personen (aufsteigend).
 */
export function validateTeams(peopleCount, teams) {
  assertNonNegativeInteger(peopleCount, 'peopleCount');
  const allIndexes = Array.from({ length: peopleCount }, (_, i) => i);
  const bad = error => ({ ok: false, complete: false, error, unassigned: allIndexes });

  if (!Array.isArray(teams)) return bad('Teams fehlen');
  if (teams.length > MAX_PARTIES) return bad(`Höchstens ${MAX_PARTIES} Teams`);

  const seen = new Set();
  for (let t = 0; t < teams.length; t++) {
    const team = teams[t];
    if (!Array.isArray(team) || team.length === 0) return bad(`Team ${t + 1} ist leer`);
    for (const index of team) {
      if (!Number.isInteger(index) || index < 0 || index >= peopleCount) return bad(`Team ${t + 1}: unbekannte Person`);
      if (seen.has(index)) return bad('Eine Person ist doppelt eingeteilt');
      seen.add(index);
    }
  }

  const unassigned = allIndexes.filter(i => !seen.has(i));
  if (teams.length === MAX_PARTIES && unassigned.length > 0) {
    return { ok: false, complete: false, error: `Nach ${MAX_PARTIES} Teams sind noch Personen übrig`, unassigned };
  }
  return { ok: true, complete: unassigned.length === 0, error: '', unassigned };
}

/**
 * Fügt ein Team hinzu und gibt die neue Einteilung zurück (Original bleibt unverändert).
 * Vor:  bisherige Einteilung gültig; selected nicht leer, nur freie Personen;
 *       ist es das letzte mögliche Team (Nr. MAX_PARTIES), muss es alle Übrigen enthalten.
 * Nach: validateTeams(peopleCount, ergebnis).ok === true.
 */
export function addTeam(peopleCount, teams, selected) {
  const before = validateTeams(peopleCount, teams);
  if (!before.ok) fail(RangeError, before.error);
  if (!Array.isArray(selected) || selected.length === 0) fail(RangeError, 'Bitte mindestens eine Person auswählen');
  const next = [...teams.map(team => [...team]), [...new Set(selected)].sort((a, b) => a - b)];
  const after = validateTeams(peopleCount, next);
  if (!after.ok) fail(RangeError, after.error);
  return next;
}

/**
 * Parteien (wer reihum kocht und Punkte bekommt).
 *
 * Vor:  people gültig und nicht leer.
 *       ≤ MAX_PARTIES Personen: teams wird ignoriert.
 *       > MAX_PARTIES Personen: teams muss vollständig sein (validateTeams(...).complete).
 * Nach: 1 ≤ Länge ≤ MAX_PARTIES; jede Person steckt in genau einer Partei;
 *       Name = Personenname bzw. formatTeamName der Mitglieder.
 */
export function buildParties(people, teams) {
  assertPeople(people);
  if (people.length === 0) fail(RangeError, 'mindestens eine Person nötig');

  if (!needsTeams(people)) {
    return people.map((person, index) => ({ name: person.name, members: [index] }));
  }

  const check = validateTeams(people.length, teams);
  if (!check.complete) fail(RangeError, check.error || 'Noch nicht alle Personen eingeteilt');
  return teams.map(team => ({
    name: formatTeamName(team.map(index => people[index].name)),
    members: [...team]
  }));
}

/**
 * Brotmenge (immer dabei, zum Auswischen des Woks).
 *
 * Vor:  rounds, people ganze Zahlen ≥ 0.
 * Nach: grams = 40 × rounds + (antipasti ? 20 × people : 0);
 *       loaves = ceil(grams / 250), mindestens 1 sobald grams > 0.
 */
export function computeBread(rounds, people, antipasti) {
  assertNonNegativeInteger(rounds, 'rounds');
  assertNonNegativeInteger(people, 'people');
  const grams = rounds * BREAD_G_PER_ROUND + (antipasti ? people * BREAD_G_PER_PERSON_WITH_ANTIPASTI : 0);
  return { grams, loaves: Math.ceil(grams / BREAD_G_PER_LOAF) };
}

/**
 * Antipasti-Mengen, bewusst klein (~50 g pro Person).
 *
 * Vor:  people gültige Liste.
 * Nach: Grissini 2 Stk, Oliven 15 g, eingelegtes Gemüse 10 g je Person;
 *       Mozzarella 10 g je nicht-veganer Person, je veganer Person stattdessen +10 g Gemüse;
 *       Salami/Prosciutto 10 g nur je Fleischesser; eingelegte Sardellen 10 g je Person „Fisch, kein Fleisch“;
 *       Einträge mit Menge 0 fehlen. Leere Personenliste → leere Liste.
 */
export function computeAntipasti(people) {
  const { total, vegan, pesc, meatEaters } = countDiets(people);
  if (total === 0) return [];

  const a = ANTIPASTI_PER_PERSON;
  const entries = [
    { label: 'Antipasti: Grissini', amount: total * a.grissiniPieces, unit: 'Stk' },
    { label: 'Antipasti: Oliven', amount: total * a.olivesG, unit: 'g' },
    { label: 'Antipasti: Mozzarella-Kugeln', amount: (total - vegan) * a.mozzarellaG, unit: 'g' },
    { label: 'Antipasti: eingelegtes Gemüse', amount: total * a.pickledVegG + vegan * a.mozzarellaG, unit: 'g' },
    { label: 'Antipasti: Salami/Prosciutto', amount: meatEaters * a.curedMeatG, unit: 'g' },
    { label: 'Antipasti: eingelegte Sardellen', amount: pesc * a.anchoviesG, unit: 'g' }
  ];
  return entries
    .filter(entry => entry.amount > 0)
    .map(entry => ({ ...entry, ingredient: `${entry.label} (${entry.unit})`, isSide: true }));
}

/**
 * Wie viele Personen essen mit? Neue Spiele: echte Personenliste. Alte Spiele: Spielerzahl.
 * Nach: ganze Zahl ≥ 1.
 */
export function getEatingPersonCount(settings) {
  const people = Array.isArray(settings?.people) ? settings.people : [];
  if (people.length > 0) return people.length;
  return Math.max(1, parseInt(settings?.players, 10) || 1);
}

/**
 * Feste Beilagen-Einträge für Einkaufsliste und Vorbereitung.
 * Nach: erster Eintrag ist immer Brot (auch bei alten Spielen); Antipasti nur wenn gewählt;
 *       Person ohne Essensart (nur bei kaputten Daten) zählt dabei vorsichtshalber als vegan. Kein Wurf.
 */
export function buildSideEntries(game) {
  const settings = game?.settings || {};
  const rounds = Array.isArray(game?.rounds) ? game.rounds.length : 0;
  const people = sanitizePeople(settings.people);
  const antipasti = settings.antipasti === true && people.length > 0;
  const bread = computeBread(rounds, getEatingPersonCount(settings), antipasti);

  const entries = [];
  if (bread.loaves > 0) {
    entries.push({
      ingredient: 'Brot (Baguette/Ciabatta) (Stk)',
      label: 'Brot (Baguette/Ciabatta)',
      amount: bread.loaves,
      unit: 'Stk',
      note: `ca. ${bread.grams} g – zum Auswischen des Woks zwischen den Runden`,
      isSide: true
    });
  }
  if (antipasti) {
    const cautious = people.map(person => (DIETS.includes(person.diet) ? person : { ...person, diet: DIET_VEGAN }));
    entries.push(...computeAntipasti(cautious));
  }
  return entries;
}
