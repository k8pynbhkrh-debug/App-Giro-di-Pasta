import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  DEFAULT_RECIPE_GUIDE,
  JOKER_RECIPE_GUIDES,
  recipeGuidesById
} from '../src/data/recipe-content.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function normalizeForId(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

function getDifficultyIndicator(difficulty) {
  if (difficulty === 'schwer') return 'Schwierigkeit ●●●';
  if (difficulty === 'leicht') return 'Schwierigkeit ●○○';
  return 'Schwierigkeit ●●○';
}

function readRecipes() {
  const recipesPath = path.join(rootDir, 'recipes.json');
  return JSON.parse(fs.readFileSync(recipesPath, 'utf8'));
}

function getRecipeGuide(recipe) {
  if (recipe.id === 'joker') {
    return JOKER_RECIPE_GUIDES.guessing;
  }

  const key = normalizeForId(recipe.name);
  return recipeGuidesById[key] || DEFAULT_RECIPE_GUIDE;
}

function buildCard(recipe) {
  const guide = getRecipeGuide(recipe);

  return {
    id: recipe.id,
    title: recipe.name,
    difficulty: guide.difficulty,
    difficultyIndicator: getDifficultyIndicator(guide.difficulty),
    steps: guide.steps,
    tip: guide.tip,
    imageSourcePath: `assets_source/recipes/${recipe.id}.png`,
    imagePublicPath: `public/assets/recipes_optimized/${recipe.id}.png`
  };
}

function parseArgs(argv) {
  const args = {
    includeJoker: false,
    output: ''
  };

  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];

    if (value === '--include-joker') {
      args.includeJoker = true;
      continue;
    }

    if (value === '--output') {
      args.output = argv[index + 1] || '';
      index += 1;
    }
  }

  return args;
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const recipes = readRecipes().filter(recipe => args.includeJoker || recipe.id !== 'joker');
  const cards = recipes.map(buildCard);

  const payload = {
    generatedAt: new Date().toISOString(),
    includeJoker: args.includeJoker,
    recipeCount: cards.length,
    frontOnlyPageCount: cards.length,
    doubleSidedPageCount: cards.length * 2,
    cards
  };

  const output = JSON.stringify(payload, null, 2);

  if (args.output) {
    const outputPath = path.resolve(rootDir, args.output);
    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, output);
    console.log(outputPath);
    return;
  }

  console.log(output);
}

main();
