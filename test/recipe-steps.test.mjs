import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { recipeGuidesById } from '../src/data/recipe-content.js';

const recipes = JSON.parse(readFileSync(new URL('../src/data/recipes.json', import.meta.url), 'utf8'));

// Einkaufslisten-Name → Wörter, von denen eines im Kochtext stehen muss.
const STEP_KEYWORDS = {
  'Aubergine': ['Auberginen'],
  'Chili': ['Chili'],
  'Eier': ['Eier', 'Eigelb', 'Eimasse'],
  'Guanciale': ['Guanciale'],
  'Meeresfrüchte-Mix': ['Meeresfrüchte'],
  'Pancetta': ['Pancetta', 'Speck'],
  'Peperoncino': ['Chili', 'Peperoncino'],
  'Schwarzer Pfeffer': ['Pfeffer'],
  'Tomaten': ['Tomate'],
  'Zitrone': ['Zitrone'],
  'Zwiebeln': ['Zwiebel']
};

function normalizeId(name) {
  return name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, ' ').replace(/,/g, '').trim().replace(/\s+/g, '_');
}

function findGuide(recipeName) {
  const id = normalizeId(recipeName);
  if (recipeGuidesById[id]) return recipeGuidesById[id];
  const fallback = Object.keys(recipeGuidesById).find(key => key.includes(id) || id.includes(key));
  return fallback ? recipeGuidesById[fallback] : null;
}

function ingredientName(key) {
  return key.replace(/ \(.*\)/, '').trim();
}

test('jedes Rezept hat eine Kochanleitung mit fünf Schritten', () => {
  for (const recipe of recipes) {
    const guide = findGuide(recipe.name);
    assert.ok(guide, `${recipe.name}: keine Kochanleitung`);
    assert.equal(guide.steps.length, 5, `${recipe.name}: nicht genau fünf Schritte`);
  }
});

test('jede Zutat der Einkaufsliste kommt im Kochtext vor', () => {
  const missing = [];
  for (const recipe of recipes) {
    const guide = findGuide(recipe.name);
    const stepText = guide.steps.join(' ').toLowerCase();
    for (const key of Object.keys(recipe.ingredients)) {
      const name = ingredientName(key);
      // „Guanciale/Pancetta“ = eins von beiden; es reicht, wenn eines genannt wird.
      const keywords = name.split('/').flatMap(part => STEP_KEYWORDS[part] || [part]);
      if (!keywords.some(word => stepText.includes(word.toLowerCase()))) {
        missing.push(`${recipe.name}: ${name}`);
      }
    }
  }
  assert.deepEqual(missing, []);
});

test('der Kochtext verlangt nichts Optionales, das nicht gekauft wird', () => {
  const optional = recipes
    .map(recipe => ({ name: recipe.name, steps: findGuide(recipe.name).steps }))
    .filter(({ steps }) => steps.some(step => /\boptional\b/i.test(step)))
    .map(({ name }) => name);
  assert.deepEqual(optional, []);
});
