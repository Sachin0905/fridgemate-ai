import { useEffect } from 'react';
import { Check, ShoppingCart, X } from 'lucide-react';
import type { GroceryItem, RecipeMatch } from '../types/recipe';

interface RecipeDetailModalProps {
  match: RecipeMatch | null;
  isSelected: boolean;
  groceryList: GroceryItem[];
  onClose: () => void;
  onSelectRecipeForShopping: (match: RecipeMatch) => void;
}

export function RecipeDetailModal({
  match,
  isSelected,
  groceryList,
  onClose,
  onSelectRecipeForShopping,
}: RecipeDetailModalProps) {
  useEffect(() => {
    if (!match) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [match, onClose]);

  if (!match) return null;

  const { recipe, matchedIngredients, missingIngredients, totalMinutes } = match;
  const matchedLocationMap = new Map(
    matchedIngredients.map((i) => [i.name.toLowerCase(), i.location])
  );
  const grocerySet = new Set(groceryList.map((g) => g.name.toLowerCase()));
  const allMissingAdded =
    missingIngredients.length > 0 &&
    missingIngredients.every((m) => grocerySet.has(m.name.toLowerCase()));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="recipe-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[88vh] overflow-y-auto bg-white border border-stone-200 rounded-xl shadow-xl p-6 sm:p-8 space-y-6"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500">
              <span>{recipe.cuisine}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">Prep {recipe.prepMinutes}m</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">Cook {recipe.cookMinutes}m</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">Total {totalMinutes}m</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{recipe.servings} servings</span>
            </div>
            <h2
              id="recipe-modal-title"
              className="font-display text-2xl sm:text-3xl font-semibold text-stone-900"
            >
              {recipe.title}
            </h2>
            <p className="text-sm text-stone-600">{recipe.description}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close recipe details"
            className="p-2 rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-100 hover:text-stone-950 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {/* Ingredients Table */}
        <div className="border-t border-stone-200 pt-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-stone-900">
              Ingredients Checklist
            </h3>
            <button
              type="button"
              onClick={() => onSelectRecipeForShopping(match)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                isSelected || allMissingAdded
                  ? 'bg-emerald-50 text-emerald-900 border border-emerald-300'
                  : 'bg-emerald-800 text-white hover:bg-emerald-900'
              }`}
            >
              {isSelected || allMissingAdded ? (
                <>
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {missingIngredients.length === 0
                      ? 'Selected for Cooking'
                      : 'Shopping List Generated'}
                  </span>
                </>
              ) : (
                <>
                  <ShoppingCart className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {missingIngredients.length === 0
                      ? 'Select This Recipe'
                      : `Generate Shopping List (${missingIngredients.length} missing)`}
                  </span>
                </>
              )}
            </button>
          </div>

          <ul className="divide-y divide-stone-100 border border-stone-200 rounded-lg">
            {recipe.ingredients.map((ing) => {
              const location = matchedLocationMap.get(ing.name.toLowerCase());
              return (
                <li
                  key={ing.name}
                  className="px-4 py-2.5 flex items-center justify-between gap-4 text-sm"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {location ? (
                      <Check
                        className={`w-4 h-4 shrink-0 ${
                          location === 'fridge' ? 'text-emerald-700' : 'text-stone-600'
                        }`}
                        aria-hidden="true"
                      />
                    ) : (
                      <ShoppingCart className="w-4 h-4 text-amber-700 shrink-0" aria-hidden="true" />
                    )}
                    <span className="capitalize font-medium text-stone-900">{ing.name}</span>
                    <span className="text-stone-500 font-mono text-xs">{ing.amount}</span>
                  </div>
                  <span
                    className={`text-xs font-medium shrink-0 ${
                      location === 'fridge'
                        ? 'text-emerald-800'
                        : location === 'pantry'
                          ? 'text-stone-600'
                          : 'text-amber-800'
                    }`}
                  >
                    {location === 'fridge'
                      ? 'In fridge'
                      : location === 'pantry'
                        ? 'In pantry'
                        : 'Missing'}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Step-by-Step Instructions */}
        <div className="border-t border-stone-200 pt-5 space-y-3">
          <h3 className="text-sm font-semibold text-stone-900">Cooking Steps</h3>
          <ol className="space-y-3">
            {recipe.steps.map((step, index) => (
              <li key={index} className="flex gap-3 text-sm text-stone-700 leading-relaxed">
                <span className="font-mono text-xs font-semibold text-emerald-800 pt-0.5 tabular-nums shrink-0">
                  0{index + 1}.
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
