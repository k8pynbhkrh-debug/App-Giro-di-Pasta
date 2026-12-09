import {
  ANTIPASTI_CATALOG,
  ANTIPASTI_NEEDS_LABELS,
  checkAntipastiFit,
  sanitizeAntipastiSelection
} from '../lib/party-planning.mjs';

/** Zeichnet die Antipasti-Auswahl. Was niemand am Tisch essen darf, ist ausgegraut. */
export function renderAntipastiPicker(pickerEl, hintEl, { wanted, selectedIds, people }) {
  if (!pickerEl) return;
  const selected = new Set(sanitizeAntipastiSelection(selectedIds));
  const fit = checkAntipastiFit(people, [...selected]);

  pickerEl.classList.toggle('hidden', !wanted);
  pickerEl.innerHTML = '';
  ANTIPASTI_CATALOG.forEach(item => {
    const row = document.createElement('label');
    row.className = 'rule-row antipasti-item';
    const usable = fit.usable[item.id];
    row.classList.toggle('is-unusable', !usable);

    const text = document.createElement('span');
    text.textContent = item.label;
    const hint = document.createElement('span');
    hint.className = 'field-hint rule-hint';
    hint.textContent = usable
      ? `${ANTIPASTI_NEEDS_LABELS[item.needs]} · ${item.perPerson} ${item.unit} pro Person`
      : `${ANTIPASTI_NEEDS_LABELS[item.needs]} – isst heute niemand`;
    text.appendChild(hint);

    const box = document.createElement('input');
    box.type = 'checkbox';
    box.dataset.antipastoId = item.id;
    box.checked = selected.has(item.id);
    box.disabled = !usable;

    row.append(text, box);
    pickerEl.appendChild(row);
  });

  if (!hintEl) return;
  const messages = wanted ? [...fit.warnings] : [];
  if (wanted && selected.size === 0) messages.unshift('Noch kein Antipasto ausgewählt.');
  hintEl.textContent = messages.join(' ');
  hintEl.classList.toggle('hidden', messages.length === 0);
}

/** Liest die angehakten Antipasti (auch ausgegraute Häkchen bleiben gemerkt – sie zählen nur heute nicht). */
export function readAntipastiSelection(pickerEl) {
  if (!pickerEl) return [];
  return sanitizeAntipastiSelection(
    Array.from(pickerEl.querySelectorAll('input[data-antipasto-id]'))
      .filter(box => box.checked)
      .map(box => box.dataset.antipastoId)
  );
}
