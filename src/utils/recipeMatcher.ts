import type {
  DietaryFilter,
  GroceryItem,
  MatchedIngredient,
  MissingFilter,
  RecipeIngredient,
  RecipeMatch,
  RecipeTemplate,
  TimeFilter,
} from '../types/recipe';

const INGREDIENT_ALIASES: Record<string, string[]> = {
  'spinach': ['baby spinach', 'fresh spinach', 'spinach leaves'],
  'cheddar cheese': ['cheddar', 'sharp cheddar', 'shredded cheddar'],
  'feta cheese': ['feta', 'crumbled feta'],
  'parmesan cheese': ['parmesan', 'parmigiano', 'parmesan reggiano'],
  'cherry tomatoes': ['tomatoes', 'tomato', 'grape tomatoes', 'cherry tomato'],
  'red bell pepper': ['bell pepper', 'bell peppers', 'red pepper', 'sweet pepper'],
  'greek yogurt': ['yogurt', 'plain yogurt'],
  'kalamata olives': ['olives', 'black olives'],
  'chicken breast': ['chicken', 'chicken fillets', 'chicken tenders', 'rotisserie chicken'],
  'eggs': ['egg'],
  'garlic': ['garlic cloves', 'minced garlic', 'garlic clove'],
  'lemon': ['lemons', 'lemon juice'],
  'tortillas': ['tortilla', 'flour tortillas', 'corn tortillas', 'wraps'],
  'pasta': ['spaghetti', 'penne', 'fusilli', 'orzo', 'noodles'],
  'cooked rice': ['rice', 'leftover rice', 'white rice', 'jasmine rice'],
  'bread': ['sourdough', 'toast', 'sandwich bread'],
  'cucumber': ['cucumbers', 'english cucumber'],
  'parsley': ['fresh parsley', 'flat-leaf parsley', 'flat leaf parsley'],
  'salt and pepper': ['salt', 'black pepper', 'kosher salt', 'ground pepper', 'sea salt'],
  'olive oil': ['extra virgin olive oil', 'cooking oil', 'vegetable oil'],
};

export const DEFAULT_PERMANENT_PANTRY: string[] = [
  'olive oil',
  'salt and pepper',
  'butter',
  'garlic',
];

export function normalizeIngredient(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[•\-*]+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/[.,;!?]+$/g, '')
    .trim();
}

export function parseIngredientInput(raw: string): string[] {
  const parts = raw.split(/[,\n]+/);
  const seen = new Set<string>();
  const result: string[] = [];

  for (const part of parts) {
    const cleaned = normalizeIngredient(part);
    if (!cleaned) continue;
    if (!seen.has(cleaned)) {
      seen.add(cleaned);
      result.push(cleaned);
    }
  }
  return result;
}

export function mergeFridgeItems(existing: string[], incoming: string[]): string[] {
  const seen = new Set(existing.map(normalizeIngredient));
  const next = [...existing];
  for (const raw of incoming) {
    const cleaned = normalizeIngredient(raw);
    if (cleaned && !seen.has(cleaned)) {
      seen.add(cleaned);
      next.push(cleaned);
    }
  }
  return next;
}

function getComparableTerms(ingredientName: string): string[] {
  const norm = normalizeIngredient(ingredientName);
  const terms = new Set<string>([norm]);

  if (norm.endsWith('s') && norm.length > 3) {
    terms.add(norm.slice(0, -1));
  } else if (norm.length > 2) {
    terms.add(`${norm}s`);
  }

  const directAliases = INGREDIENT_ALIASES[norm] ?? [];
  for (const alias of directAliases) {
    terms.add(alias);
  }

  for (const [canonical, list] of Object.entries(INGREDIENT_ALIASES)) {
    if (list.includes(norm)) {
      terms.add(canonical);
      for (const sibling of list) {
        terms.add(sibling);
      }
    }
  }

  return Array.from(terms);
}

export function isIngredientInList(
  recipeIngredientName: string,
  inventoryItems: string[]
): boolean {
  if (inventoryItems.length === 0) return false;
  const normalizedInventory = inventoryItems.map(normalizeIngredient);
  const targetTerms = new Set(getComparableTerms(recipeIngredientName));

  for (const item of normalizedInventory) {
    const itemTerms = getComparableTerms(item);
    for (const candidate of itemTerms) {
      if (targetTerms.has(candidate)) {
        return true;
      }
    }
  }

  return false;
}

export const isIngredientInFridge = isIngredientInList;

export interface MatchOptions {
  timeFilter?: TimeFilter;
  dietaryFilter?: DietaryFilter;
  missingFilter?: MissingFilter;
  pantryItems?: string[];
  includePantry?: boolean;
}

export function matchRecipes(
  fridgeItems: string[],
  recipes: RecipeTemplate[],
  options: MatchOptions = {}
): RecipeMatch[] {
  const {
    timeFilter = 'all',
    dietaryFilter = 'all',
    missingFilter = 'all',
    pantryItems = [],
    includePantry = true,
  } = options;

  const activePantry = includePantry ? pantryItems : [];
  const hasAnyInventory = fridgeItems.length > 0 || activePantry.length > 0;
  const matches: RecipeMatch[] = [];

  for (const recipe of recipes) {
    const totalMinutes = recipe.prepMinutes + recipe.cookMinutes;

    if (timeFilter === '15' && totalMinutes > 15) continue;
    if (timeFilter === '30' && totalMinutes > 30) continue;
    if (
      dietaryFilter !== 'all' &&
      !recipe.dietaryTags.includes(dietaryFilter)
    ) {
      continue;
    }

    const matchedIngredients: MatchedIngredient[] = [];
    const missingIngredients: RecipeIngredient[] = [];
    let fridgeMatchCount = 0;

    for (const ing of recipe.ingredients) {
      if (isIngredientInList(ing.name, fridgeItems)) {
        matchedIngredients.push({ ...ing, location: 'fridge' });
        fridgeMatchCount += 1;
      } else if (isIngredientInList(ing.name, activePantry)) {
        matchedIngredients.push({ ...ing, location: 'pantry' });
      } else if (includePantry && ing.isPantryBasic && activePantry.length > 0) {
        // Basic seasonings assumed covered if user hasn't cleared pantry completely
        matchedIngredients.push({ ...ing, location: 'pantry' });
      } else {
        missingIngredients.push(ing);
      }
    }

    // Require at least 1 fridge match when fridge has items (or at least 1 overall match if only pantry has items)
    if (fridgeItems.length > 0 && fridgeMatchCount === 0) {
      continue;
    }
    if (hasAnyInventory && matchedIngredients.length === 0) {
      continue;
    }

    if (missingFilter === '0' && missingIngredients.length > 0) continue;
    if (missingFilter === '2' && missingIngredients.length > 2) continue;

    const denominator = Math.max(recipe.ingredients.length, 1);
    const matchPercent = Math.round((matchedIngredients.length / denominator) * 100);

    matches.push({
      recipe,
      matchedIngredients,
      missingIngredients,
      matchPercent,
      totalMinutes,
    });
  }

  return matches.sort((a, b) => {
    if (a.missingIngredients.length !== b.missingIngredients.length) {
      return a.missingIngredients.length - b.missingIngredients.length;
    }
    if (a.matchPercent !== b.matchPercent) {
      return b.matchPercent - a.matchPercent;
    }
    return a.totalMinutes - b.totalMinutes;
  });
}

export function mergeMissingIntoGrocery(
  currentList: GroceryItem[],
  recipeTitle: string,
  missingItems: RecipeIngredient[]
): GroceryItem[] {
  const next = currentList.map((item) => ({
    ...item,
    fromRecipes: [...item.fromRecipes],
  }));

  for (const item of missingItems) {
    const norm = normalizeIngredient(item.name);
    if (!norm) continue;

    const existing = next.find((g) => normalizeIngredient(g.name) === norm);
    if (existing) {
      if (!existing.fromRecipes.includes(recipeTitle)) {
        existing.fromRecipes.push(recipeTitle);
      }
    } else {
      next.push({
        id: `groc-${norm.replace(/[^a-z0-9]+/g, '-')}-${next.length + 1}`,
        name: item.name,
        amount: item.amount,
        checked: false,
        fromRecipes: [recipeTitle],
      });
    }
  }

  return next;
}

export function generateShoppingListForSelection(
  currentList: GroceryItem[],
  match: RecipeMatch,
  mode: 'replace-auto' | 'append' = 'append'
): GroceryItem[] {
  if (mode === 'replace-auto') {
    const manualOrChecked = currentList.filter((item) => item.checked || item.fromRecipes.length === 0);
    return mergeMissingIntoGrocery(manualOrChecked, match.recipe.title, match.missingIngredients);
  }
  return mergeMissingIntoGrocery(currentList, match.recipe.title, match.missingIngredients);
}

export function extractCheckedForFridge(currentList: GroceryItem[]): {
  movedIngredients: string[];
  remainingList: GroceryItem[];
} {
  const movedIngredients: string[] = [];
  const remainingList: GroceryItem[] = [];

  for (const item of currentList) {
    if (item.checked) {
      movedIngredients.push(normalizeIngredient(item.name));
    } else {
      remainingList.push(item);
    }
  }

  return { movedIngredients, remainingList };
}
