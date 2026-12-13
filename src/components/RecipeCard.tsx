import { ArrowRight, Check, ShoppingCart } from 'lucide-react';
import type { GroceryItem, RecipeMatch } from '../types/recipe';

interface RecipeCardProps {
  match: RecipeMatch;
  isSelected: boolean;
  groceryList: GroceryItem[];
  onViewRecipe: (match: RecipeMatch) => void;
  onSelectRecipeForShopping: (match: RecipeMatch) => void;
}

export function RecipeCard({
  match,
  isSelected,
  groceryList,
  onViewRecipe,
  onSelectRecipeForShopping,
}: RecipeCardProps) {
  const { recipe, matchedIngredients, missingIngredients, matchPercent, totalMinutes } = match;
  const isReady = missingIngredients.length === 0;

  const fridgeMatched = matchedIngredients.filter((i) => i.location === 'fridge');
  const pantryMatched = matchedIngredients.filter((i) => i.location === 'pantry');

  const groceryNames = new Set(groceryList.map((g) => g.name.toLowerCase()));
  const allMissingInList =
    missingIngredients.length > 0 &&
    missingIngredients.every((m) => groceryNames.has(m.name.toLowerCase()));

  return (
    <article
      data-testid={`recipe-card-${recipe.id}`}
      className={`bg-white border rounded-xl p-5 flex flex-col justify-between gap-4 transition-colors ${
        isSelected
          ? 'border-emerald-800 ring-1 ring-emerald-800/20'
          : 'border-stone-200 hover:border-stone-300'
      }`}
    >
      <div className="space-y-3">
        {/* Zero-Pill Metadata Kicker */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-500">
          {isSelected && (
            <>
              <span className="font-semibold text-emerald-800">Selected Meal</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          {recipe.source === 'ai' && (
            <>
              <span className="font-semibold text-stone-800">Chef Idea</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span>{recipe.cuisine}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{totalMinutes} min</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            {recipe.servings} {recipe.servings === 1 ? 'serving' : 'servings'}
          </span>
          {recipe.dietaryTags.includes('vegetarian') && (
            <>
              <span aria-hidden="true">·</span>
              <span>Vegetarian</span>
            </>
          )}
        </div>

        <div>
          <h3 className="font-display text-xl font-semibold text-stone-900 leading-snug">
            {recipe.title}
          </h3>
          <p className="mt-1.5 text-sm text-stone-600 leading-relaxed">
            {recipe.description}
          </p>
        </div>

        {/* Readiness Indicator + Progress Bar */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between gap-2 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 font-semibold ${
                isReady ? 'text-emerald-800' : 'text-amber-800'
              }`}
            >
              {isReady ? (
                <>
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ready to cook now</span>
                </>
              ) : (
                <>
                  <ShoppingCart className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    Missing {missingIngredients.length}{' '}
                    {missingIngredients.length === 1 ? 'grocery item' : 'grocery items'}
                  </span>
                </>
              )}
            </span>
            <span className="font-mono text-stone-600 tabular-nums">
              {matchPercent}% match
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-stone-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isReady ? 'bg-emerald-700' : 'bg-amber-600'
              }`}
              style={{ width: `${matchPercent}%` }}
            />
          </div>
        </div>

        {/* Fridge + Pantry vs Missing Breakdown */}
        <div className="pt-1 space-y-1.5 text-xs">
          <p className="text-stone-700 leading-relaxed">
            <span className="font-semibold text-stone-900">In fridge: </span>
            {fridgeMatched.length > 0
              ? fridgeMatched.map((i) => i.name).join(', ')
              : 'None matched'}
          </p>
          {pantryMatched.length > 0 && (
            <p className="text-stone-600 leading-relaxed">
              <span className="font-semibold text-stone-800">From pantry: </span>
              {pantryMatched.map((i) => i.name).join(', ')}
            </p>
          )}
          {!isReady && (
            <p className="text-amber-900 leading-relaxed">
              <span className="font-semibold">Missing: </span>
              {missingIngredients.map((i) => `${i.name} (${i.amount})`).join(', ')}
            </p>
          )}
        </div>
      </div>

      {/* Card Actions */}
      <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => onViewRecipe(match)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-stone-300 bg-white text-stone-900 text-xs font-semibold hover:bg-stone-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>View Steps</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onSelectRecipeForShopping(match)}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            isSelected || allMissingInList
              ? 'bg-emerald-50 text-emerald-900 border border-emerald-300 hover:bg-emerald-100'
              : 'bg-emerald-800 text-white hover:bg-emerald-900'
          }`}
        >
          {isSelected ? (
            <>
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {isReady ? 'Selected' : 'List Generated'}
              </span>
            </>
          ) : isReady ? (
            <span>Select Meal</span>
          ) : (
            <>
              <ShoppingCart className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Select &amp; Build List ({missingIngredients.length})</span>
            </>
          )}
        </button>
      </div>
    </article>
  );
}
