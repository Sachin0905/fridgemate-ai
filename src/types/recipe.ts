export type DietaryFilter = 'all' | 'vegetarian' | 'high-protein';
export type TimeFilter = 'all' | '15' | '30';
export type MissingFilter = 'all' | '0' | '2';

export interface RecipeIngredient {
  name: string;
  amount: string;
  isPantryBasic?: boolean;
}

export interface RecipeTemplate {
  id: string;
  title: string;
  description: string;
  prepMinutes: number;
  cookMinutes: number;
  servings: number;
  cuisine: string;
  dietaryTags: ('vegetarian' | 'high-protein' | 'dairy-free')[];
  ingredients: RecipeIngredient[];
  steps: string[];
  source: 'curated' | 'ai';
}

export interface MatchedIngredient extends RecipeIngredient {
  location: 'fridge' | 'pantry';
}

export interface RecipeMatch {
  recipe: RecipeTemplate;
  matchedIngredients: MatchedIngredient[];
  missingIngredients: RecipeIngredient[];
  matchPercent: number;
  totalMinutes: number;
}

export interface GroceryItem {
  id: string;
  name: string;
  amount: string;
  checked: boolean;
  fromRecipes: string[];
}

export interface FridgePreset {
  id: string;
  label: string;
  subtitle: string;
  imageUrl: string;
  ingredients: string[];
}
