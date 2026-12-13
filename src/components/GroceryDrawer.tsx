import { useEffect } from 'react';
import { X } from 'lucide-react';
import type { GroceryItem } from '../types/recipe';
import { GroceryListContent } from './GroceryListContent';

interface GroceryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  groceryList: GroceryItem[];
  onToggleItem: (id: string) => void;
  onRemoveItem: (id: string) => void;
  onAddManualItem: (name: string, amount: string) => void;
  onMoveCheckedToFridge: () => void;
  onClearChecked: () => void;
  onClearAll: () => void;
}

export function GroceryDrawer({
  isOpen,
  onClose,
  ...listProps
}: GroceryDrawerProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-stone-950/40 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Missing Grocery List"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md h-full bg-[#F8F7F4] border-l border-stone-200 shadow-2xl p-6 overflow-y-auto flex flex-col gap-5"
      >
        <div className="flex items-center justify-between gap-4 border-b border-stone-200 pb-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-stone-900">
              Missing Grocery List
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Check items off as you shop, then move them into your fridge.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close grocery list drawer"
            className="p-2 rounded-lg border border-stone-200 bg-white text-stone-600 hover:bg-stone-100 hover:text-stone-950 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <GroceryListContent {...listProps} />
      </div>
    </div>
  );
}
