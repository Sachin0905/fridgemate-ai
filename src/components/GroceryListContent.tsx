import { useState } from 'react';
import { ArrowRightLeft, Check, Copy, Plus, Trash2, X } from 'lucide-react';
import type { GroceryItem } from '../types/recipe';

interface GroceryListContentProps {
  groceryList: GroceryItem[];
  onToggleItem: (id: string) => void;
  onRemoveItem: (id: string) => void;
  onAddManualItem: (name: string, amount: string) => void;
  onMoveCheckedToFridge: () => void;
  onClearChecked: () => void;
  onClearAll: () => void;
}

export function GroceryListContent({
  groceryList,
  onToggleItem,
  onRemoveItem,
  onAddManualItem,
  onMoveCheckedToFridge,
  onClearChecked,
  onClearAll,
}: GroceryListContentProps) {
  const [newItem, setNewItem] = useState('');
  const [copied, setCopied] = useState(false);

  const checkedCount = groceryList.filter((i) => i.checked).length;

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newItem.trim();
    if (!trimmed) return;
    onAddManualItem(trimmed, '1 item');
    setNewItem('');
  };

  const handleCopyList = async () => {
    const lines = groceryList.map(
      (item) => `${item.checked ? '[x]' : '[ ]'} ${item.name} (${item.amount})`
    );
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-4">
      <form onSubmit={handleAdd} className="flex gap-2">
        <label htmlFor="manual-grocery-input" className="sr-only">
          Add a grocery item manually
        </label>
        <input
          id="manual-grocery-input"
          type="text"
          value={newItem}
          onChange={(e) => setNewItem(e.target.value)}
          placeholder="Add extra item (e.g. olive oil, sourdough)..."
          className="flex-1 min-w-0 px-3.5 py-2 text-sm rounded-lg border border-stone-300 bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-emerald-800 focus:ring-2 focus:ring-emerald-800/15"
        />
        <button
          type="submit"
          className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Add</span>
        </button>
      </form>

      {groceryList.length === 0 ? (
        <div className="rounded-lg border border-dashed border-stone-300 bg-stone-50/70 p-6 text-center">
          <p className="text-sm font-medium text-stone-700">Your missing grocery list is empty</p>
          <p className="text-xs text-stone-500 mt-1">
            Click &ldquo;Select &amp; Build List&rdquo; on any meal idea above to queue what you need to pick up.
          </p>
        </div>
      ) : (
        <>
          <ul
            data-testid="grocery-items-list"
            className="divide-y divide-stone-200 border border-stone-200 rounded-lg bg-white"
          >
            {groceryList.map((item) => (
              <li
                key={item.id}
                className="px-4 py-3 flex items-center justify-between gap-3"
              >
                <label className="flex items-start gap-3 flex-1 min-w-0 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={item.checked}
                    onChange={() => onToggleItem(item.id)}
                    className="mt-0.5 h-4 w-4 rounded border-stone-300 text-emerald-800 focus:ring-emerald-800 cursor-pointer"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span
                        className={`text-sm font-medium capitalize ${
                          item.checked ? 'line-through text-stone-400' : 'text-stone-900'
                        }`}
                      >
                        {item.name}
                      </span>
                      <span className="font-mono text-xs text-stone-500">
                        {item.amount}
                      </span>
                    </div>
                    {item.fromRecipes.length > 0 && (
                      <p className="text-xs text-stone-500 truncate">
                        For {item.fromRecipes.join(', ')}
                      </p>
                    )}
                  </div>
                </label>
                <button
                  type="button"
                  onClick={() => onRemoveItem(item.id)}
                  aria-label={`Remove ${item.name} from grocery list`}
                  className="p-1.5 rounded text-stone-400 hover:text-red-700 hover:bg-stone-100 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onMoveCheckedToFridge}
                disabled={checkedCount === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-800 text-white text-xs font-semibold hover:bg-emerald-900 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Move Bought to Fridge ({checkedCount})</span>
              </button>

              {checkedCount > 0 && (
                <button
                  type="button"
                  onClick={onClearChecked}
                  className="px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-stone-700 text-xs font-medium hover:bg-stone-50 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Clear Checked
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void handleCopyList()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-300 bg-white text-stone-700 text-xs font-medium hover:bg-stone-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy List</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onClearAll}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-stone-500 hover:text-red-700 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear All</span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
