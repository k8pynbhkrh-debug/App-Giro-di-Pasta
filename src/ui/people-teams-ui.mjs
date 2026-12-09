import {
  DIETS,
  DIET_LABELS,
  DIET_VEG,
  DIET_VEGAN,
  MAX_PARTIES,
  MAX_PERSON_NAME_LENGTH,
  countDiets,
  findPeopleWithoutDiet,
  formatTeamName,
  needsTeams,
  sanitizePeople,
  validateTeams
} from '../lib/party-planning.mjs';

/** Startzeilen für die Personenliste: gespeicherte Personen, sonst leere Zeilen nach alter Spielerzahl. */
export function getInitialPeopleRows(settings) {
  const people = Array.isArray(settings?.people) ? settings.people : [];
  if (people.length > 0) return people.map(person => ({ ...person }));
  const count = Math.max(1, Math.min(6, parseInt(settings?.players, 10) || 4));
  return Array.from({ length: count }, () => ({ name: '', diet: '' }));
}

export function renderPeopleEditor(containerEl, rows) {
  containerEl.innerHTML = '';
  rows.forEach((row, index) => {
    const line = document.createElement('div');
    line.className = 'person-row';
    line.dataset.personIndex = String(index);

    const name = document.createElement('input');
    name.type = 'text';
    name.className = 'person-name';
    name.placeholder = `Person ${index + 1}`;
    name.maxLength = MAX_PERSON_NAME_LENGTH;
    name.autocomplete = 'off';
    name.value = row.name || '';
    name.setAttribute('aria-label', `Name Person ${index + 1}`);

    const diet = document.createElement('select');
    diet.className = 'person-diet';
    diet.setAttribute('aria-label', `Essensart Person ${index + 1}`);
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = 'Essensart wählen…';
    placeholder.disabled = true;
    placeholder.selected = !DIETS.includes(row.diet);
    diet.appendChild(placeholder);
    diet.classList.toggle('is-missing', !DIETS.includes(row.diet));
    DIETS.forEach(value => {
      const option = document.createElement('option');
      option.value = value;
      option.textContent = DIET_LABELS[value];
      option.selected = row.diet === value;
      diet.appendChild(option);
    });

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'person-remove';
    remove.dataset.removePerson = String(index);
    remove.textContent = '✕';
    remove.title = 'Person entfernen';
    remove.setAttribute('aria-label', `Person ${index + 1} entfernen`);
    remove.disabled = rows.length <= 1;

    line.append(name, diet, remove);
    containerEl.appendChild(line);
  });
}

/** Liest die Zeilen roh (Namen dürfen leer sein – Fallback kommt in sanitizePeople). */
export function readPeopleRows(containerEl) {
  return Array.from(containerEl.querySelectorAll('.person-row')).map(line => ({
    name: line.querySelector('.person-name')?.value || '',
    diet: line.querySelector('.person-diet')?.value || ''
  }));
}

export function describePeople(rows) {
  if (!Array.isArray(rows) || rows.length === 0) return 'Noch niemand eingetragen.';
  const total = rows.length;
  const missing = findPeopleWithoutDiet(rows).length;
  const { byDiet, fishEaters } = countDiets(sanitizePeople(rows.filter(row => DIETS.includes(row?.diet))));
  const parts = [`${total} ${total === 1 ? 'Person' : 'Personen'}`];
  if (missing > 0) parts.push(`${missing} noch ohne Essensart`);
  // Nur was die Rezeptmischung verändert – Fleisch ist der Normalfall.
  if (byDiet[DIET_VEG] > 0) parts.push(`${byDiet[DIET_VEG]} vegetarisch`);
  if (byDiet[DIET_VEGAN] > 0) parts.push(`${byDiet[DIET_VEGAN]} vegan`);
  if (fishEaters > 0) parts.push(`${fishEaters} mit Fisch`);
  const next = needsTeams(rows) ? ' · danach Teams einteilen' : ' · jede Person spielt für sich';
  return parts.join(' · ') + next;
}

/** Zeichnet den Schritt „Wer ist in Team n?“. */
export function renderTeamsStep(dom, game) {
  const {
    teamsHeadingEl,
    teamsHintEl,
    teamsPickerEl,
    teamsDoneListEl,
    teamsConfirmBtn,
    teamsUndoBtn
  } = dom;
  const people = game.settings.people || [];
  const teams = game.settings.teams || [];
  const check = validateTeams(people.length, teams);
  const unassigned = check.ok ? check.unassigned : people.map((_, i) => i);
  const nextNumber = teams.length + 1;
  const isLastPossible = nextNumber === MAX_PARTIES;

  teamsDoneListEl.innerHTML = '';
  teams.forEach(team => {
    const li = document.createElement('li');
    li.textContent = formatTeamName(team.map(index => people[index]?.name || '?'));
    teamsDoneListEl.appendChild(li);
  });

  teamsPickerEl.innerHTML = '';
  teamsUndoBtn.disabled = teams.length === 0;

  if (check.complete) {
    teamsHeadingEl.textContent = 'Alle eingeteilt';
    teamsHintEl.textContent = `${teams.length} Teams – jedes Team kocht reihum und sammelt gemeinsam Punkte.`;
    teamsPickerEl.classList.add('hidden');
    teamsConfirmBtn.textContent = 'Rezepte generieren';
    return;
  }

  teamsPickerEl.classList.remove('hidden');
  teamsHeadingEl.textContent = `Wer ist in Team ${nextNumber}?`;
  teamsHintEl.textContent = isLastPossible
    ? `Höchstens ${MAX_PARTIES} Teams: alle Übrigen kommen in Team ${nextNumber}.`
    : `Noch ${unassigned.length} ohne Team. Bereits eingeteilte Personen sind nicht mehr wählbar.`;
  teamsConfirmBtn.textContent = `Team ${nextNumber} festlegen`;

  people.forEach((person, index) => {
    const free = unassigned.includes(index);
    const label = document.createElement('label');
    label.className = 'rule-row';
    if (!free) label.classList.add('is-assigned');

    const text = document.createElement('span');
    text.textContent = `${person.name} · ${DIET_LABELS[person.diet] || ''}`;

    const box = document.createElement('input');
    box.type = 'checkbox';
    box.value = String(index);
    box.disabled = !free || isLastPossible;
    box.checked = free && isLastPossible;

    label.append(text, box);
    teamsPickerEl.appendChild(label);
  });
}

export function readTeamSelection(teamsPickerEl) {
  return Array.from(teamsPickerEl.querySelectorAll('input[type="checkbox"]:checked'))
    .map(box => parseInt(box.value, 10))
    .filter(Number.isInteger);
}
