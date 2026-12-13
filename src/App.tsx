import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ChefHat, Loader2, RotateCcw, ShoppingBag, X } from 'lucide-react';
import { CURATED_RECIPES, FRIDGE_PRESETS } from './data/recipes';
import {
  DEFAULT_PERMANENT_PANTRY,
  extractCheckedForFridge,
  generateShoppingListForSelection,
  matchRecipes,
  mergeFridgeItems,
  parseIngredientInput,
} from './utils/recipeMatcher';
import type {
  DietaryFilter,
  FridgePreset,
  GroceryItem,
  MissingFilter,
  RecipeMatch,
  RecipeTemplate,
  TimeFilter,
} from './types/recipe';
import { Header } from './components/Header';
import { HeroStrip } from './components/HeroStrip';
import { FridgePanel } from './components/FridgePanel';
import { RecipeCard } from './components/RecipeCard';
import { RecipeDetailModal } from './components/RecipeDetailModal';
import { GroceryListContent } from './components/GroceryListContent';
import { GroceryDrawer } from './components/GroceryDrawer';

const STORAGE_FRIDGE_KEY = 'pantry_skillet_fridge_v1';
const STORAGE_PANTRY_KEY = 'pantry_skillet_permanent_pantry_v1';
const STORAGE_INCLUDE_PANTRY_KEY = 'pantry_skillet_include_pantry_v1';
const STORAGE_GROCERY_KEY = 'pantry_skillet_grocery_v1';

function loadStoredArray(key: string, fallback: string[]): string[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : fallback;
  } catch {
    return fallback;
  }
}

function loadStoredGrocery(): GroceryItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_GROCERY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [fridgeItems, setFridgeItems] = useState<string[]>(() =>
    loadStoredArray(STORAGE_FRIDGE_KEY, FRIDGE_PRESETS[0].ingredients)
  );
  const [pantryItems, setPantryItems] = useState<string[]>(() =>
    loadStoredArray(STORAGE_PANTRY_KEY, DEFAULT_PERMANENT_PANTRY)
  );
  const [includePantry, setIncludePantry] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_INCLUDE_PANTRY_KEY);
      return raw === null ? true : raw === 'true';
    } catch {
      return true;
    }
  });
  const [groceryList, setGroceryList] = useState<GroceryItem[]>(loadStoredGrocery);

  const [aiRecipes, setAiRecipes] = useState<RecipeTemplate[]>([]);
  const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(null);
  const [activeModalMatch, setActiveModalMatch] = useState<RecipeMatch | null>(null);
  const [isGroceryDrawerOpen, setIsGroceryDrawerOpen] = useState(false);

  const [timeFilter, setTimeFilter] = useState<TimeFilter>('all');
  const [dietaryFilter, setDietaryFilter] = useState<DietaryFilter>('all');
  const [missingFilter, setMissingFilter] = useState<MissingFilter>('all');

  const [isScanning, setIsScanning] = useState(false);
  const [scanSummary, setScanSummary] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);

  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [selectionFeedback, setSelectionFeedback] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_FRIDGE_KEY, JSON.stringify(fridgeItems));
    } catch {
      // ignore storage quota errors
    }
  }, [fridgeItems]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PANTRY_KEY, JSON.stringify(pantryItems));
    } catch {
      // ignore storage quota errors
    }
  }, [pantryItems]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_INCLUDE_PANTRY_KEY, String(includePantry));
    } catch {
      // ignore storage quota errors
    }
  }, [includePantry]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_GROCERY_KEY, JSON.stringify(groceryList));
    } catch {
      // ignore storage quota errors
    }
  }, [groceryList]);

  const allRecipes = useMemo(
    () => [...aiRecipes, ...CURATED_RECIPES],
    [aiRecipes]
  );

  const matchedRecipes = useMemo(
    () =>
      matchRecipes(fridgeItems, allRecipes, {
        timeFilter,
        dietaryFilter,
        missingFilter,
        pantryItems,
        includePantry,
      }),
    [fridgeItems, allRecipes, timeFilter, dietaryFilter, missingFilter, pantryItems, includePantry]
  );

  const handleAddIngredients = (rawInput: string): boolean => {
    const parsed = parseIngredientInput(rawInput);
    if (parsed.length === 0) return false;
    setFridgeItems((prev) => mergeFridgeItems(prev, parsed));
    return true;
  };

  const handleAddSingleIngredient = (name: string) => {
    setFridgeItems((prev) => mergeFridgeItems(prev, [name]));
  };

  const handleRemoveIngredient = (name: string) => {
    setFridgeItems((prev) => prev.filter((item) => item !== name));
  };

  const handleClearFridge = () => {
    setFridgeItems([]);
    setScanSummary(null);
  };

  const handleAddPantryItems = (rawInput: string): boolean => {
    const parsed = parseIngredientInput(rawInput);
    if (parsed.length === 0) return false;
    setPantryItems((prev) => mergeFridgeItems(prev, parsed));
    return true;
  };

  const handleAddSinglePantryItem = (name: string) => {
    setPantryItems((prev) => mergeFridgeItems(prev, [name]));
  };

  const handleRemovePantryItem = (name: string) => {
    setPantryItems((prev) => prev.filter((item) => item !== name));
  };

  const handleResetPantryDefaults = () => {
    setPantryItems(DEFAULT_PERMANENT_PANTRY);
  };

  const handleLoadPreset = (preset: FridgePreset) => {
    setFridgeItems(preset.ingredients);
    setScanError(null);
    setScanSummary(`Loaded ${preset.ingredients.length} visible items from ${preset.label}.`);
  };

  const handleScanImage = async (base64DataUrl: string, mimeType: string) => {
    setIsScanning(true);
    setScanError(null);
    setScanSummary(null);

    try {
      const response = await fetch('/api/scan-fridge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64DataUrl, mimeType }),
      });

      const data = (await response.json()) as {
        ingredients?: { name: string; note?: string }[];
        summary?: string;
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error || 'Could not scan fridge photo.');
      }

      const detected = (data.ingredients ?? []).map((i) => i.name).filter(Boolean);
      if (detected.length > 0) {
        setFridgeItems((prev) => mergeFridgeItems(prev, detected));
      }
      setScanSummary(
        data.summary || `Detected ${detected.length} ingredients and added them to your fridge.`
      );
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Unable to scan fridge photo.');
    } finally {
      setIsScanning(false);
    }
  };

  const handleGenerateAiRecipes = async () => {
    const combinedInventory = includePantry
      ? mergeFridgeItems(fridgeItems, pantryItems)
      : fridgeItems;

    if (combinedInventory.length === 0) {
      setAiError('Add at least one ingredient to your fridge or pantry first.');
      return;
    }

    setIsGeneratingAi(true);
    setAiError(null);

    try {
      const response = await fetch('/api/match-recipes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ingredients: combinedInventory,
          dietaryFilter,
          timeFilter,
        }),
      });

      const data = (await response.json()) as {
        recipes?: RecipeTemplate[];
        error?: string;
      };

      if (!response.ok) {
        throw new Error(data.error || 'Could not generate custom chef ideas.');
      }

      const incoming = Array.isArray(data.recipes) ? data.recipes : [];
      setAiRecipes(incoming);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to generate custom recipes.');
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const handleSelectRecipeForShopping = (match: RecipeMatch) => {
    setSelectedRecipeId(match.recipe.id);
    if (match.missingIngredients.length === 0) {
      setSelectionFeedback(
        `Selected "${match.recipe.title}". All required ingredients are already in your fridge or pantry.`
      );
      return;
    }

    setGroceryList((prev) => generateShoppingListForSelection(prev, match, 'append'));
    setSelectionFeedback(
      `Selected "${match.recipe.title}" and added ${match.missingIngredients.length} missing ${
        match.missingIngredients.length === 1 ? 'item' : 'items'
      } to your shopping list.`
    );
  };

  const handleToggleGroceryItem = (id: string) => {
    setGroceryList((prev) =>
      prev.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item))
    );
  };

  const handleRemoveGroceryItem = (id: string) => {
    setGroceryList((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAddManualGroceryItem = (name: string, amount: string) => {
    const cleaned = name.trim();
    if (!cleaned) return;
    setGroceryList((prev) => [
      ...prev,
      {
        id: `manual-${Date.now()}`,
        name: cleaned,
        amount,
        checked: false,
        fromRecipes: [],
      },
    ]);
  };

  const handleMoveCheckedToFridge = () => {
    const { movedIngredients, remainingList } = extractCheckedForFridge(groceryList);
    if (movedIngredients.length === 0) return;
    setFridgeItems((prev) => mergeFridgeItems(prev, movedIngredients));
    setGroceryList(remainingList);
  };

  const handleClearCheckedGrocery = () => {
    setGroceryList((prev) => prev.filter((item) => !item.checked));
  };

  const handleClearAllGrocery = () => {
    setGroceryList([]);
  };

  const resetFilters = () => {
    setTimeFilter('all');
    setDietaryFilter('all');
    setMissingFilter('all');
  };

  const unboughtGroceryCount = groceryList.filter((i) => !i.checked).length;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F7F4] text-[#1C1917]">
      <Header
        groceryCount={unboughtGroceryCount}
        onOpenGroceryDrawer={() => setIsGroceryDrawerOpen(true)}
      />

      <main className="flex-1">
        <HeroStrip
          onLoadWeeknightPreset={() => handleLoadPreset(FRIDGE_PRESETS[0])}
          hasFridgeItems={fridgeItems.length > 0}
        />

        {/* Main Kitchen Workbench */}
        <section
          aria-label="Fridge matcher workspace"
          className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10"
        >
          <div className="flex flex-col lg:flex-row gap-8 items-start">
            {/* Left Column: Fridge & Permanent Pantry */}
            <div className="w-full lg:w-[400px] xl:w-[420px] shrink-0">
              <FridgePanel
                fridgeItems={fridgeItems}
                pantryItems={pantryItems}
                includePantry={includePantry}
                onToggleIncludePantry={setIncludePantry}
                onAddIngredients={handleAddIngredients}
                onAddSingleIngredient={handleAddSingleIngredient}
                onRemoveIngredient={handleRemoveIngredient}
                onClearFridge={handleClearFridge}
                onAddPantryItems={handleAddPantryItems}
                onAddSinglePantryItem={handleAddSinglePantryItem}
                onRemovePantryItem={handleRemovePantryItem}
                onResetPantryDefaults={handleResetPantryDefaults}
                onLoadPreset={handleLoadPreset}
                onScanImage={handleScanImage}
                isScanning={isScanning}
                scanSummary={scanSummary}
                scanError={scanError}
                onDismissScanError={() => setScanError(null)}
              />
            </div>

            {/* Right Column: Matched Meals & Missing Grocery List */}
            <div id="quick-meals" className="scroll-mt-20 flex-1 min-w-0 w-full space-y-8">
              {/* Toolbar & Filters */}
              <div className="bg-white border border-stone-200 rounded-xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-stone-900">
                      Quick Meal Ideas
                    </h2>
                    <p className="text-sm text-stone-600 mt-0.5">
                      <span className="font-mono tabular-nums font-medium text-stone-900">
                        {matchedRecipes.length}
                      </span>{' '}
                      {matchedRecipes.length === 1 ? 'meal matched' : 'meals matched'} using{' '}
                      <span className="font-mono tabular-nums">{fridgeItems.length}</span> fridge{' '}
                      {includePantry && pantryItems.length > 0
                        ? `+ ${pantryItems.length} permanent pantry items`
                        : 'items'}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleGenerateAiRecipes()}
                    disabled={isGeneratingAi}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-stone-900 text-white text-sm font-medium hover:bg-stone-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {isGeneratingAi ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                        <span>Creating Ideas...</span>
                      </>
                    ) : (
                      <>
                        <ChefHat className="w-4 h-4" aria-hidden="true" />
                        <span>Generate Chef Ideas</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Filter Controls */}
                <div className="pt-3 border-t border-stone-100 flex flex-wrap items-center gap-2.5">
                  {/* Time Filter */}
                  <div
                    role="group"
                    aria-label="Cooking time filter"
                    className="inline-flex items-center gap-0.5 p-1 bg-stone-100 rounded-lg"
                  >
                    {(
                      [
                        ['all', 'Any Time'],
                        ['15', 'Under 15m'],
                        ['30', 'Under 30m'],
                      ] as const
                    ).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setTimeFilter(value)}
                        className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          timeFilter === value
                            ? 'bg-white text-stone-950 shadow-xs'
                            : 'text-stone-600 hover:text-stone-950'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {/* Dietary Filter */}
                  <div
                    role="group"
                    aria-label="Dietary preference filter"
                    className="inline-flex items-center gap-0.5 p-1 bg-stone-100 rounded-lg"
                  >
                    {(
                      [
                        ['all', 'All Diets'],
                        ['vegetarian', 'Vegetarian'],
                        ['high-protein', 'High-Protein'],
                      ] as const
                    ).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setDietaryFilter(value)}
                        className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          dietaryFilter === value
                            ? 'bg-white text-stone-950 shadow-xs'
                            : 'text-stone-600 hover:text-stone-950'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>

                  {/* Missing Count Filter */}
                  <div
                    role="group"
                    aria-label="Missing ingredients filter"
                    className="inline-flex items-center gap-0.5 p-1 bg-stone-100 rounded-lg"
                  >
                    {(
                      [
                        ['all', 'All Matches'],
                        ['0', 'Ready Now'],
                        ['2', '1–2 Missing'],
                      ] as const
                    ).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => setMissingFilter(value)}
                        className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          missingFilter === value
                            ? 'bg-white text-stone-950 shadow-xs'
                            : 'text-stone-600 hover:text-stone-950'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                {selectionFeedback && (
                  <div className="flex items-center justify-between gap-3 rounded-lg bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-950">
                    <span>{selectionFeedback}</span>
                    <div className="flex items-center gap-3 shrink-0">
                      <a
                        href="#grocery-list"
                        className="font-semibold text-emerald-800 underline underline-offset-2 hover:text-emerald-950 whitespace-nowrap"
                      >
                        View List
                      </a>
                      <button
                        type="button"
                        onClick={() => setSelectionFeedback(null)}
                        aria-label="Dismiss selection notice"
                        className="text-emerald-800 hover:text-emerald-950 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                )}

                {aiError && (
                  <div
                    role="alert"
                    className="flex items-start justify-between gap-2 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5"
                  >
                    <div className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" aria-hidden="true" />
                      <span>{aiError}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAiError(null)}
                      aria-label="Dismiss recipe generation error"
                      className="p-0.5 text-red-700 hover:text-red-950 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>

              {/* Recipe Cards Grid */}
              {isGeneratingAi ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5" aria-busy="true">
                  {[0, 1].map((n) => (
                    <div
                      key={n}
                      className="bg-white border border-stone-200 rounded-xl p-5 space-y-4 animate-pulse"
                    >
                      <div className="h-3 w-40 bg-stone-200 rounded" />
                      <div className="h-6 w-3/4 bg-stone-200 rounded" />
                      <div className="h-4 w-full bg-stone-100 rounded" />
                      <div className="h-2 w-full bg-stone-100 rounded" />
                    </div>
                  ))}
                </div>
              ) : fridgeItems.length === 0 ? (
                <div className="bg-white border border-stone-200 rounded-xl p-8 text-center space-y-4">
                  <h3 className="font-display text-xl font-semibold text-stone-900">
                    Start by adding what is sitting in your fridge
                  </h3>
                  <p className="text-sm text-stone-600 max-w-md mx-auto">
                    Type a few ingredients on the left, snap a fridge photo, or load our Weeknight Shelf sample to see instant meal matches.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleLoadPreset(FRIDGE_PRESETS[0])}
                    className="inline-flex items-center px-4 py-2 rounded-lg bg-emerald-800 text-white text-sm font-medium hover:bg-emerald-900 transition-colors cursor-pointer"
                  >
                    Load Weeknight Shelf
                  </button>
                </div>
              ) : matchedRecipes.length === 0 ? (
                <div className="bg-white border border-stone-200 rounded-xl p-8 text-center space-y-4">
                  <h3 className="font-display text-xl font-semibold text-stone-900">
                    No recipes match those exact filters
                  </h3>
                  <p className="text-sm text-stone-600 max-w-md mx-auto">
                    Try clearing a filter, adding another ingredient, or clicking Generate Chef Ideas for a custom recipe tailored to what you have.
                  </p>
                  <div className="flex flex-wrap justify-center gap-3">
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-stone-300 bg-white text-stone-900 text-sm font-medium hover:bg-stone-50 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" aria-hidden="true" />
                      <span>Reset Filters</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleGenerateAiRecipes()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-stone-900 text-white text-sm font-medium hover:bg-stone-800 transition-colors cursor-pointer"
                    >
                      <ChefHat className="w-4 h-4" aria-hidden="true" />
                      <span>Generate Chef Ideas</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  data-testid="recipe-matches-grid"
                  className="grid grid-cols-1 md:grid-cols-2 gap-5"
                >
                  {matchedRecipes.map((match) => (
                    <RecipeCard
                      key={match.recipe.id}
                      match={match}
                      isSelected={selectedRecipeId === match.recipe.id}
                      groceryList={groceryList}
                      onViewRecipe={(m) => setActiveModalMatch(m)}
                      onSelectRecipeForShopping={handleSelectRecipeForShopping}
                    />
                  ))}
                </div>
              )}

              {/* Inline Missing Grocery List Section */}
              <section
                id="grocery-list"
                aria-labelledby="grocery-section-heading"
                className="scroll-mt-20 bg-white border border-stone-200 rounded-xl p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <ShoppingBag className="w-5 h-5 text-emerald-800" aria-hidden="true" />
                    <div>
                      <h2
                        id="grocery-section-heading"
                        className="font-display text-xl font-semibold text-stone-900"
                      >
                        Missing Grocery List
                      </h2>
                      <p className="text-xs text-stone-500">
                        Automatically populated when you select a recipe. Check off items as you shop.
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs text-stone-600 tabular-nums">
                    {unboughtGroceryCount} to buy · {groceryList.length - unboughtGroceryCount} checked
                  </span>
                </div>

                <GroceryListContent
                  groceryList={groceryList}
                  onToggleItem={handleToggleGroceryItem}
                  onRemoveItem={handleRemoveGroceryItem}
                  onAddManualItem={handleAddManualGroceryItem}
                  onMoveCheckedToFridge={handleMoveCheckedToFridge}
                  onClearChecked={handleClearCheckedGrocery}
                  onClearAll={handleClearAllGrocery}
                />
              </section>
            </div>
          </div>
        </section>

        {/* How It Works Reference Strip */}
        <section
          id="how-it-works"
          className="border-t border-stone-200 bg-white py-10"
          aria-labelledby="guide-heading"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2
              id="guide-heading"
              className="font-display text-2xl font-semibold text-stone-900 mb-6"
            >
              From shelf to skillet in three steps
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="space-y-1.5">
                <p className="font-mono text-xs font-medium text-emerald-800">01. Capture</p>
                <h3 className="text-base font-semibold text-stone-900">
                  Type or snap your fridge
                </h3>
                <p className="text-sm text-stone-600 leading-relaxed">
                  Enter loose ingredients or scan a shelf photo, while keeping everyday oils, grains, and spices saved in your Permanent Pantry.
                </p>
              </div>
              <div className="space-y-1.5">
                <p className="font-mono text-xs font-medium text-emerald-800">02. Match</p>
                <h3 className="text-base font-semibold text-stone-900">
                  Filter by time and diet
                </h3>
                <p className="text-sm text-stone-600 leading-relaxed">
                  Recipes sort by fewest missing items first so ready-to-cook dinners rise straight to the top.
                </p>
              </div>
              <div className="space-y-1.5">
                <p className="font-mono text-xs font-medium text-emerald-800">03. Shop &amp; Cook</p>
                <h3 className="text-base font-semibold text-stone-900">
                  Auto-build your missing list
                </h3>
                <p className="text-sm text-stone-600 leading-relaxed">
                  Select any meal to queue its missing items, check them off in the store, and move bought groceries right back into your fridge.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-stone-200 bg-[#F8F7F4] py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-stone-500">
          <span>Pantry &amp; Skillet · Fridge-to-Recipe Matcher</span>
          <span>Fridge, permanent pantry, and shopping list saved locally in your browser</span>
        </div>
      </footer>

      <RecipeDetailModal
        match={activeModalMatch}
        isSelected={Boolean(activeModalMatch && selectedRecipeId === activeModalMatch.recipe.id)}
        groceryList={groceryList}
        onClose={() => setActiveModalMatch(null)}
        onSelectRecipeForShopping={handleSelectRecipeForShopping}
      />

      <GroceryDrawer
        isOpen={isGroceryDrawerOpen}
        onClose={() => setIsGroceryDrawerOpen(false)}
        groceryList={groceryList}
        onToggleItem={handleToggleGroceryItem}
        onRemoveItem={handleRemoveGroceryItem}
        onAddManualItem={handleAddManualGroceryItem}
        onMoveCheckedToFridge={handleMoveCheckedToFridge}
        onClearChecked={handleClearCheckedGrocery}
        onClearAll={handleClearAllGrocery}
      />
    </div>
  );
}
