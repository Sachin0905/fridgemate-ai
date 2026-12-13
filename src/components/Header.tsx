import { ShoppingBag } from 'lucide-react';

interface HeaderProps {
  groceryCount: number;
  onOpenGroceryDrawer: () => void;
}

export function Header({ groceryCount, onOpenGroceryDrawer }: HeaderProps) {
  return (
    <header className="border-b border-stone-200/90 bg-[#F8F7F4]/95 backdrop-blur-sm sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        <a
          href="#top"
          className="font-display text-xl font-semibold tracking-tight text-stone-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-800"
        >
          Pantry &amp; Skillet
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-600"
        >
          <a
            href="#fridge-input"
            className="hover:text-stone-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Fridge Input
          </a>
          <a
            href="#quick-meals"
            className="hover:text-stone-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Quick Meals
          </a>
          <a
            href="#grocery-list"
            className="hover:text-stone-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Grocery List
          </a>
          <a
            href="#how-it-works"
            className="hover:text-stone-950 hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
          >
            Kitchen Guide
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenGroceryDrawer}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-800 text-white text-sm font-medium hover:bg-emerald-900 active:scale-[0.99] transition-all whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-800 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span>Grocery List</span>
            <span
              data-testid="header-grocery-count"
              className="font-mono text-xs tabular-nums bg-emerald-950/50 px-1.5 py-0.5 rounded"
            >
              {groceryCount}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
