import { useState } from 'react';
import { Utensils } from 'lucide-react';

interface HeroStripProps {
  onLoadWeeknightPreset: () => void;
  hasFridgeItems: boolean;
}

export function HeroStrip({ onLoadWeeknightPreset, hasFridgeItems }: HeroStripProps) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section
      id="top"
      className="border-b border-stone-200 bg-white"
      aria-labelledby="hero-heading"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="text-xs font-medium tracking-wide text-emerald-800 mb-2">
              Fridge-to-Recipe Matcher · Instant Prep &amp; Shopping List
            </p>
            <h1
              id="hero-heading"
              className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-stone-900 text-balance leading-[1.15]"
            >
              Snap or type what is in your fridge. Cook tonight with less guesswork.
            </h1>
            <p className="mt-3 text-base text-stone-600 max-w-2xl leading-relaxed">
              Add ingredients manually or scan a shelf photo to surface quick weeknight meals ranked by what you already have, alongside a single tap list for missing groceries.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <a
                href="#fridge-input"
                className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-stone-900 text-white text-sm font-medium hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0"
              >
                Add Fridge Items
              </a>
              <button
                type="button"
                onClick={onLoadWeeknightPreset}
                className="inline-flex items-center justify-center px-4 py-2 rounded-lg border border-stone-300 bg-white text-stone-800 text-sm font-medium hover:bg-stone-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {hasFridgeItems ? 'Reset to Sample Shelf' : 'Try Sample Fridge Shelf'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="h-44 sm:h-52 lg:h-full min-h-[190px] w-full rounded-xl overflow-hidden border border-stone-200 bg-stone-100">
              {!imgFailed ? (
                <img
                  src="/src/assets/images/kitchen_prep_counter_1797142852755.jpg"
                  alt="Cast-iron skillet, fresh herbs, cherry tomatoes, and eggs arranged on a sunlit limestone kitchen counter"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-stone-100 to-stone-200 text-stone-500 p-6">
                  <Utensils className="w-7 h-7" aria-hidden="true" />
                  <span className="text-sm font-medium">Pantry &amp; Skillet Prep Bench</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
