import test from 'node:test';
import assert from 'node:assert/strict';
import { CURATED_RECIPES } from '../data/recipes';
import {
  DEFAULT_PERMANENT_PANTRY,
  extractCheckedForFridge,
  generateShoppingListForSelection,
  isIngredientInFridge,
  matchRecipes,
  mergeFridgeItems,
  mergeMissingIntoGrocery,
  parseIngredientInput,
} from './recipeMatcher';

test('parseIngredientInput splits commas/newlines, trims, normalizes, and deduplicates', () => {
  const parsed = parseIngredientInput(' Eggs, baby spinach ,\nEGGS,  Cheddar Cheese. ');
  assert.deepEqual(parsed, ['eggs', 'baby spinach', 'cheddar cheese']);
});

test('mergeFridgeItems appends only new normalized ingredients', () => {
  const merged = mergeFridgeItems(['eggs', 'spinach'], ['Eggs', 'feta cheese', 'garlic']);
  assert.deepEqual(merged, ['eggs', 'spinach', 'feta cheese', 'garlic']);
});

test('isIngredientInFridge resolves natural culinary aliases without false positives', () => {
  assert.equal(isIngredientInFridge('spinach', ['baby spinach']), true);
  assert.equal(isIngredientInFridge('cheddar cheese', ['sharp cheddar']), true);
  assert.equal(isIngredientInFridge('eggs', ['egg']), true);
  assert.equal(isIngredientInFridge('chicken breast', ['tofu']), false);
  assert.equal(isIngredientInFridge('parmesan cheese', ['cheddar cheese']), false);
  assert.equal(isIngredientInFridge('feta cheese', ['cheddar cheese']), false);
  assert.equal(isIngredientInFridge('red bell pepper', ['salt and pepper']), false);
});

test('matchRecipes combines fridge items and permanent pantry staples', () => {
  const fridge = ['eggs', 'baby spinach', 'cheddar cheese', 'cherry tomatoes', 'milk'];
  const results = matchRecipes(fridge, CURATED_RECIPES, {
    pantryItems: DEFAULT_PERMANENT_PANTRY,
    includePantry: true,
    missingFilter: '0',
  });

  assert.ok(results.length >= 1);
  assert.equal(results[0].recipe.id, 'spinach-cheddar-frittata');
  assert.equal(results[0].missingIngredients.length, 0);
  assert.equal(results[0].matchPercent, 100);
  assert.ok(results[0].matchedIngredients.some((i) => i.location === 'pantry'));
});

test('permanent pantry custom staples reduce missing ingredients automatically', () => {
  const fridge = ['spinach', 'lemon'];
  const withoutPasta = matchRecipes(fridge, CURATED_RECIPES, {
    pantryItems: DEFAULT_PERMANENT_PANTRY,
    includePantry: true,
  }).find((m) => m.recipe.id === 'garlic-lemon-pasta');

  const withPastaInPantry = matchRecipes(fridge, CURATED_RECIPES, {
    pantryItems: [...DEFAULT_PERMANENT_PANTRY, 'pasta'],
    includePantry: true,
  }).find((m) => m.recipe.id === 'garlic-lemon-pasta');

  assert.ok(withoutPasta && withPastaInPantry);
  assert.equal(
    withPastaInPantry.missingIngredients.length,
    withoutPasta.missingIngredients.length - 1
  );
  assert.ok(
    withPastaInPantry.matchedIngredients.some(
      (i) => i.name === 'pasta' && i.location === 'pantry'
    )
  );
});

test('matchRecipes respects timeFilter and dietaryFilter strictly', () => {
  const fridge = ['chicken breast', 'lemon', 'garlic', 'spinach', 'cherry tomatoes', 'eggs'];
  const vegQuick = matchRecipes(fridge, CURATED_RECIPES, {
    timeFilter: '15',
    dietaryFilter: 'vegetarian',
    pantryItems: DEFAULT_PERMANENT_PANTRY,
  });

  assert.ok(vegQuick.every((m) => m.totalMinutes <= 15));
  assert.ok(vegQuick.every((m) => m.recipe.dietaryTags.includes('vegetarian')));
});

test('generateShoppingListForSelection populates missing ingredients from selected recipe', () => {
  const fridge = ['eggs', 'spinach'];
  const frittata = matchRecipes(fridge, CURATED_RECIPES, {
    pantryItems: DEFAULT_PERMANENT_PANTRY,
  }).find((m) => m.recipe.id === 'spinach-cheddar-frittata');

  assert.ok(frittata);
  const generated = generateShoppingListForSelection([], frittata, 'append');
  assert.equal(generated.length, frittata.missingIngredients.length);
  assert.ok(generated.every((g) => g.fromRecipes.includes(frittata.recipe.title)));
});

test('mergeMissingIntoGrocery deduplicates items and tracks source recipes', () => {
  const step1 = mergeMissingIntoGrocery([], 'Skillet Pasta', [
    { name: 'pasta', amount: '200 g' },
    { name: 'parmesan cheese', amount: '1/3 cup' },
  ]);
  const step2 = mergeMissingIntoGrocery(step1, 'Broccoli Pasta', [
    { name: 'pasta', amount: '200 g' },
    { name: 'broccoli', amount: '2 cups' },
  ]);

  assert.equal(step2.length, 3);
  const pastaItem = step2.find((i) => i.name === 'pasta');
  assert.deepEqual(pastaItem?.fromRecipes, ['Skillet Pasta', 'Broccoli Pasta']);
});

test('extractCheckedForFridge separates bought items from remaining grocery list', () => {
  const list = [
    { id: '1', name: 'pasta', amount: '200 g', checked: true, fromRecipes: ['Pasta'] },
    { id: '2', name: 'broccoli', amount: '2 cups', checked: false, fromRecipes: ['Pasta'] },
  ];
  const { movedIngredients, remainingList } = extractCheckedForFridge(list);
  assert.deepEqual(movedIngredients, ['pasta']);
  assert.equal(remainingList.length, 1);
  assert.equal(remainingList[0].name, 'broccoli');
});
