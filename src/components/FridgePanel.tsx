import { useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Loader2,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { FRIDGE_PRESETS, QUICK_STAPLE_SUGGESTIONS } from '../data/recipes';
import type { FridgePreset } from '../types/recipe';

const PANTRY_SUGGESTIONS = [
  'olive oil',
  'salt and pepper',
  'butter',
  'garlic',
  'soy sauce',
  'pasta',
  'cooked rice',
  'lemon',
];

interface FridgePanelProps {
  fridgeItems: string[];
  pantryItems: string[];
  includePantry: boolean;
  onToggleIncludePantry: (include: boolean) => void;
  onAddIngredients: (rawInput: string) => boolean;
  onAddSingleIngredient: (name: string) => void;
  onRemoveIngredient: (name: string) => void;
  onClearFridge: () => void;
  onAddPantryItems: (rawInput: string) => boolean;
  onAddSinglePantryItem: (name: string) => void;
  onRemovePantryItem: (name: string) => void;
  onResetPantryDefaults: () => void;
  onLoadPreset: (preset: FridgePreset) => void;
  onScanImage: (base64DataUrl: string, mimeType: string) => Promise<void>;
  isScanning: boolean;
  scanSummary: string | null;
  scanError: string | null;
  onDismissScanError: () => void;
}

export function FridgePanel({
  fridgeItems,
  pantryItems,
  includePantry,
  onToggleIncludePantry,
  onAddIngredients,
  onAddSingleIngredient,
  onRemoveIngredient,
  onClearFridge,
  onAddPantryItems,
  onAddSinglePantryItem,
  onRemovePantryItem,
  onResetPantryDefaults,
  onLoadPreset,
  onScanImage,
  isScanning,
  scanSummary,
  scanError,
  onDismissScanError,
}: FridgePanelProps) {
  const [activeTab, setActiveTab] = useState<'fridge' | 'pantry'>('fridge');
  const [inputValue, setInputValue] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);
  const [pantryInputValue, setPantryInputValue] = useState('');
  const [pantryInputError, setPantryInputError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewMime, setPreviewMime] = useState<string>('image/jpeg');
  const [isDragging, setIsDragging] = useState(false);
  const [failedPresets, setFailedPresets] = useState<Record<string, boolean>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim()) {
      setInputError('Enter at least one ingredient (for example: eggs, spinach, cheddar).');
      return;
    }
    const added = onAddIngredients(inputValue);
    if (!added) {
      setInputError('Enter a valid ingredient name.');
      return;
    }
    setInputError(null);
    setInputValue('');
  };

  const handlePantrySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pantryInputValue.trim()) {
      setPantryInputError('Enter at least one staple item (for example: olive oil, soy sauce).');
      return;
    }
    const added = onAddPantryItems(pantryInputValue);
    if (!added) {
      setPantryInputError('Enter a valid pantry staple name.');
      return;
    }
    setPantryInputError(null);
    setPantryInputValue('');
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (result) {
        setPreviewUrl(result);
        setPreviewMime(file.type || 'image/jpeg');
        void onScanImage(result, file.type || 'image/jpeg');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleScanSamplePhoto = async (preset: FridgePreset) => {
    setPreviewUrl(preset.imageUrl);
    setPreviewMime('image/jpeg');
    try {
      const response = await fetch(preset.imageUrl);
      const blob = await response.blob();
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        if (result) {
          void onScanImage(result, blob.type || 'image/jpeg');
        }
      };
      reader.readAsDataURL(blob);
    } catch {
      onLoadPreset(preset);
    }
  };

  const availableSuggestions = QUICK_STAPLE_SUGGESTIONS.filter(
    (s) => !fridgeItems.some((item) => item.toLowerCase() === s.toLowerCase())
  );

  const availablePantrySuggestions = PANTRY_SUGGESTIONS.filter(
    (s) => !pantryItems.some((item) => item.toLowerCase() === s.toLowerCase())
  );

  return (
    <aside
      id="fridge-input"
      aria-label="Fridge inventory, permanent pantry, and photo scanner"
      className="scroll-mt-20 bg-white border border-stone-200 rounded-xl p-5 sm:p-6 space-y-5"
    >
      {/* Inventory Mode Switcher */}
      <div
        role="tablist"
        aria-label="Kitchen inventory type"
        className="grid grid-cols-2 gap-1 p-1 bg-stone-100 rounded-lg"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'fridge'}
          onClick={() => setActiveTab('fridge')}
          className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'fridge'
              ? 'bg-white text-stone-950 shadow-xs'
              : 'text-stone-600 hover:text-stone-950'
          }`}
        >
          Fridge Today (<span className="font-mono tabular-nums">{fridgeItems.length}</span>)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'pantry'}
          onClick={() => setActiveTab('pantry')}
          className={`px-3 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
            activeTab === 'pantry'
              ? 'bg-white text-stone-950 shadow-xs'
              : 'text-stone-600 hover:text-stone-950'
          }`}
        >
          Permanent Pantry (<span className="font-mono tabular-nums">{pantryItems.length}</span>)
        </button>
      </div>

      {activeTab === 'fridge' ? (
        <>
          {/* 1. Type Fridge Ingredients */}
          <div>
            <div className="flex items-baseline justify-between gap-2 mb-1.5">
              <h2 className="font-display text-xl font-semibold text-stone-900">
                What is in your fridge
              </h2>
              <span className="font-mono text-xs text-stone-500 tabular-nums">
                {fridgeItems.length} {fridgeItems.length === 1 ? 'item' : 'items'}
              </span>
            </div>
            <p className="text-sm text-stone-600 mb-3">
              Type items separated by commas, or snap a photo of your shelves below.
            </p>

            <form onSubmit={handleSubmit} noValidate className="space-y-2">
              <label htmlFor="ingredient-input" className="sr-only">
                Type fridge ingredients
              </label>
              <div className="flex gap-2">
                <input
                  id="ingredient-input"
                  type="text"
                  value={inputValue}
                  onChange={(e) => {
                    setInputValue(e.target.value);
                    if (inputError) setInputError(null);
                  }}
                  placeholder="e.g. eggs, spinach, cheddar"
                  aria-invalid={Boolean(inputError)}
                  aria-describedby={inputError ? 'ingredient-input-error' : undefined}
                  className="flex-1 min-w-0 px-3.5 py-2.5 text-sm rounded-lg border border-stone-300 bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-emerald-800 focus:ring-2 focus:ring-emerald-800/15"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-emerald-800 text-white text-sm font-medium hover:bg-emerald-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Add</span>
                </button>
              </div>
              {inputError && (
                <p
                  id="ingredient-input-error"
                  role="alert"
                  className="text-xs text-red-700 font-medium"
                >
                  {inputError}
                </p>
              )}
            </form>

            {/* Quick-add common fridge items */}
            {availableSuggestions.length > 0 && (
              <div className="mt-4">
                <p className="text-xs font-medium text-stone-500 mb-2">Quick add items</p>
                <div className="flex flex-wrap gap-1.5">
                  {availableSuggestions.slice(0, 8).map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => onAddSingleIngredient(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-stone-200 bg-stone-50 text-xs font-medium text-stone-700 hover:bg-stone-100 hover:border-stone-300 hover:text-stone-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Plus className="w-3 h-3 text-emerald-800" aria-hidden="true" />
                      <span>{item}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 2. Active Fridge Inventory List */}
          <div className="border-t border-stone-200 pt-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-sm font-semibold text-stone-900">
                Active Fridge Inventory
              </h3>
              {fridgeItems.length > 0 && (
                <button
                  type="button"
                  onClick={onClearFridge}
                  className="inline-flex items-center gap-1 text-xs font-medium text-stone-500 hover:text-red-700 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Clear all</span>
                </button>
              )}
            </div>

            {fridgeItems.length === 0 ? (
              <div className="rounded-lg border border-dashed border-stone-300 bg-stone-50/70 p-4 text-center">
                <p className="text-sm text-stone-600">
                  Your fridge list is empty. Type ingredients above or load a sample shelf below.
                </p>
              </div>
            ) : (
              <ul
                data-testid="fridge-inventory-list"
                className="flex flex-wrap gap-2"
                aria-label="Ingredients currently in your fridge"
              >
                {fridgeItems.map((item) => (
                  <li
                    key={item}
                    className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1.5 rounded-md bg-emerald-50/70 border border-emerald-200 text-sm text-stone-900"
                  >
                    <span className="capitalize font-medium">{item}</span>
                    <button
                      type="button"
                      onClick={() => onRemoveIngredient(item)}
                      aria-label={`Remove ${item}`}
                      className="p-1 rounded hover:bg-emerald-100 text-stone-500 hover:text-stone-900 transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* 3. Snap or Upload Fridge Photo */}
          <div className="border-t border-stone-200 pt-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-stone-900">
                Snap or Upload Fridge Photo
              </h3>
              <span className="text-xs text-stone-500">Vision scan</span>
            </div>

            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              className={`rounded-lg border border-dashed p-4 transition-colors ${
                isDragging
                  ? 'border-emerald-700 bg-emerald-50/50'
                  : 'border-stone-300 bg-stone-50/60'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="sr-only"
                aria-label="Upload or take a photo of your fridge"
              />

              {previewUrl ? (
                <div className="space-y-3">
                  <div className="relative aspect-[4/3] w-full rounded-lg overflow-hidden border border-stone-200 bg-stone-100">
                    <img
                      src={previewUrl}
                      alt="Selected fridge photo for ingredient scanning"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                    {isScanning && (
                      <div className="absolute inset-0 bg-stone-950/55 flex flex-col items-center justify-center gap-2 text-white p-4">
                        <Loader2 className="w-6 h-6 animate-spin" aria-hidden="true" />
                        <span className="text-sm font-medium">Scanning fridge ingredients...</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={isScanning}
                      onClick={() => {
                        if (previewUrl.startsWith('data:')) {
                          void onScanImage(previewUrl, previewMime);
                        } else {
                          const matchingPreset = FRIDGE_PRESETS.find(
                            (p) => p.imageUrl === previewUrl
                          );
                          if (matchingPreset) {
                            void handleScanSamplePhoto(matchingPreset);
                          }
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isScanning ? 'Scanning...' : 'Re-scan Photo'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-stone-700 text-xs font-medium hover:bg-stone-50 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Choose Another</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-2 space-y-2.5">
                  <div className="mx-auto w-9 h-9 rounded-lg bg-white border border-stone-200 flex items-center justify-center text-stone-700">
                    <Camera className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <p className="text-xs text-stone-600">
                    Drop a photo of your open fridge or snap directly on mobile.
                  </p>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-stone-300 bg-white text-stone-900 text-xs font-medium hover:bg-stone-100 transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Snap or Upload Photo</span>
                  </button>
                </div>
              )}
            </div>

            {scanSummary && !scanError && (
              <p className="text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                {scanSummary}
              </p>
            )}

            {scanError && (
              <div
                role="alert"
                className="flex items-start justify-between gap-2 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5"
              >
                <div className="flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-700" aria-hidden="true" />
                  <span>{scanError}</span>
                </div>
                <button
                  type="button"
                  onClick={onDismissScanError}
                  aria-label="Dismiss scan error"
                  className="p-0.5 text-red-700 hover:text-red-950 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            {/* Sample Fridge Shelf Presets */}
            <div className="pt-1">
              <p className="text-xs font-medium text-stone-500 mb-2">
                Or test with a sample fridge shelf
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {FRIDGE_PRESETS.map((preset) => (
                  <div
                    key={preset.id}
                    className="rounded-lg border border-stone-200 bg-stone-50/70 overflow-hidden flex flex-col"
                  >
                    <div className="aspect-[4/3] w-full bg-stone-200 overflow-hidden">
                      {!failedPresets[preset.id] ? (
                        <img
                          src={preset.imageUrl}
                          alt={preset.label}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedPresets((prev) => ({ ...prev, [preset.id]: true }))
                          }
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-stone-500 text-xs px-2 text-center">
                          {preset.label}
                        </div>
                      )}
                    </div>
                    <div className="p-2.5 flex-1 flex flex-col justify-between gap-2">
                      <p className="text-xs font-semibold text-stone-900">{preset.label}</p>
                      <div className="flex flex-col gap-1">
                        <button
                          type="button"
                          onClick={() => onLoadPreset(preset)}
                          className="w-full px-2 py-1.5 rounded bg-white border border-stone-300 text-xs font-medium text-stone-800 hover:bg-stone-100 transition-colors cursor-pointer"
                        >
                          Load Items
                        </button>
                        <button
                          type="button"
                          disabled={isScanning}
                          onClick={() => void handleScanSamplePhoto(preset)}
                          className="w-full px-2 py-1 rounded text-[11px] font-medium text-emerald-800 hover:bg-emerald-50 transition-colors cursor-pointer disabled:opacity-50"
                        >
                          Scan Image
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      ) : (
        /* Permanent Pantry Staples Tab */
        <div className="space-y-5">
          <div>
            <div className="flex items-baseline justify-between gap-2 mb-1.5">
              <h2 className="font-display text-xl font-semibold text-stone-900">
                Permanent Pantry
              </h2>
              <span className="font-mono text-xs text-stone-500 tabular-nums">
                {pantryItems.length} {pantryItems.length === 1 ? 'staple' : 'staples'}
              </span>
            </div>
            <p className="text-sm text-stone-600 mb-3">
              Save staples you always keep at home. The recipe matcher counts them as on hand automatically.
            </p>

            <form onSubmit={handlePantrySubmit} noValidate className="space-y-2">
              <label htmlFor="pantry-input" className="sr-only">
                Add permanent pantry staples
              </label>
              <div className="flex gap-2">
                <input
                  id="pantry-input"
                  type="text"
                  value={pantryInputValue}
                  onChange={(e) => {
                    setPantryInputValue(e.target.value);
                    if (pantryInputError) setPantryInputError(null);
                  }}
                  placeholder="e.g. olive oil, soy sauce, pasta"
                  aria-invalid={Boolean(pantryInputError)}
                  aria-describedby={pantryInputError ? 'pantry-input-error' : undefined}
                  className="flex-1 min-w-0 px-3.5 py-2.5 text-sm rounded-lg border border-stone-300 bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-emerald-800 focus:ring-2 focus:ring-emerald-800/15"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-stone-900 text-white text-sm font-medium hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Save</span>
                </button>
              </div>
              {pantryInputError && (
                <p
                  id="pantry-input-error"
                  role="alert"
                  className="text-xs text-red-700 font-medium"
                >
                  {pantryInputError}
                </p>
              )}
            </form>

            {availablePantrySuggestions.length > 0 && (
              <div className="mt-4">
                <p className="text-xs font-medium text-stone-500 mb-2">Common home staples</p>
                <div className="flex flex-wrap gap-1.5">
                  {availablePantrySuggestions.map((item) => (
                    <button
                      key={item}
                      type="button"
                      onClick={() => onAddSinglePantryItem(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-stone-200 bg-stone-50 text-xs font-medium text-stone-700 hover:bg-stone-100 hover:border-stone-300 hover:text-stone-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Plus className="w-3 h-3 text-stone-600" aria-hidden="true" />
                      <span>{item}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-stone-200 pt-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-sm font-semibold text-stone-900">Saved Home Staples</h3>
              <button
                type="button"
                onClick={onResetPantryDefaults}
                className="inline-flex items-center gap-1 text-xs font-medium text-stone-500 hover:text-stone-900 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Restore defaults</span>
              </button>
            </div>

            {pantryItems.length === 0 ? (
              <div className="rounded-lg border border-dashed border-stone-300 bg-stone-50/70 p-4 text-center">
                <p className="text-sm text-stone-600">
                  No permanent staples saved yet. Add oil, spices, or dry goods above.
                </p>
              </div>
            ) : (
              <ul
                data-testid="pantry-inventory-list"
                className="flex flex-wrap gap-2"
                aria-label="Permanent pantry staples"
              >
                {pantryItems.map((item) => (
                  <li
                    key={item}
                    className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1.5 rounded-md bg-stone-100 border border-stone-200 text-sm text-stone-900"
                  >
                    <span className="capitalize font-medium">{item}</span>
                    <button
                      type="button"
                      onClick={() => onRemovePantryItem(item)}
                      aria-label={`Remove ${item} from permanent pantry`}
                      className="p-1 rounded hover:bg-stone-200 text-stone-500 hover:text-stone-900 transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {/* Permanent Pantry Auto-Include Toggle (Always Accessible) */}
      <div className="border-t border-stone-200 pt-4">
        <label className="flex items-start gap-2.5 text-xs text-stone-700 cursor-pointer">
          <input
            type="checkbox"
            checked={includePantry}
            onChange={(e) => onToggleIncludePantry(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-stone-300 text-emerald-800 focus:ring-emerald-800 cursor-pointer"
          />
          <span>
            <span className="font-semibold text-stone-900 block">
              Include permanent pantry staples ({pantryItems.length})
            </span>
            <span className="text-stone-500">
              Automatically count saved pantry items as available when matching recipes.
            </span>
          </span>
        </label>
      </div>
    </aside>
  );
}
