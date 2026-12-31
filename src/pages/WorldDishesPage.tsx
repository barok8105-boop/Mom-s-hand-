import React, { useMemo, useState } from 'react';
import { Globe, RotateCcw, Search, Shuffle } from 'lucide-react';
import { Continent, DifficultyLevel, Recipe } from '../types';
import { CONTINENTS } from '../data/countries';
import { countryCodeToFlag } from '../lib/flags';
import { RecipeCard } from '../components/RecipeCard';

interface WorldDishesPageProps {
  recipes: Recipe[];
  favorites: string[];
  lowDataMode: boolean;
  onOpenRecipe: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onOpenCountry: (code: string) => void;
  onShareToast?: (msg: string) => void;
  ratingStats?: Record<string, { avg: number; count: number }>;
}

const FEATURED_COUNTRY_CODES = [
  'ET',
  'IT',
  'MX',
  'IN',
  'CN',
  'JP',
  'KR',
  'US',
  'FR',
  'TR',
  'NG',
  'EG',
  'BR',
  'TH',
  'GR',
];

const DIFFICULTIES: ('All' | DifficultyLevel)[] = [
  'All',
  'Beginner',
  'Intermediate',
  'Traditional Craft',
];

export const WorldDishesPage: React.FC<WorldDishesPageProps> = ({
  recipes,
  favorites,
  lowDataMode,
  onOpenRecipe,
  onToggleFavorite,
  onOpenCountry,
  onShareToast,
  ratingStats = {},
}) => {
  const [dishQuery, setDishQuery] = useState('');
  const [ingredientQuery, setIngredientQuery] = useState('');
  const [continentFilter, setContinentFilter] = useState<'All' | Continent>('All');
  const [countryFilter, setCountryFilter] = useState<string>('All');
  const [difficultyFilter, setDifficultyFilter] = useState<'All' | DifficultyLevel>('All');
  const [vegetarianOnly, setVegetarianOnly] = useState(false);

  const availableCountries = useMemo(() => {
    const map = new Map<string, { code: string; name: string; continent: Continent; count: number }>();
    for (const r of recipes) {
      const existing = map.get(r.countryCode);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(r.countryCode, {
          code: r.countryCode,
          name: r.countryName,
          continent: r.continent,
          count: 1,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [recipes]);

  const filteredRecipes = useMemo(() => {
    const dq = dishQuery.trim().toLowerCase();
    const iq = ingredientQuery.trim().toLowerCase();
    const ingTerms = iq
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    return recipes.filter((r) => {
      if (continentFilter !== 'All' && r.continent !== continentFilter) return false;
      if (countryFilter !== 'All' && r.countryCode !== countryFilter) return false;
      if (difficultyFilter !== 'All' && r.difficulty !== difficultyFilter) return false;
      if (
        vegetarianOnly &&
        !r.dietaryTags.includes('Vegetarian') &&
        !r.dietaryTags.includes('Vegan')
      ) {
        return false;
      }
      if (dq) {
        const hit =
          r.title.toLowerCase().includes(dq) ||
          (r.nativeTitle?.toLowerCase().includes(dq) ?? false) ||
          r.countryName.toLowerCase().includes(dq) ||
          r.summary.toLowerCase().includes(dq);
        if (!hit) return false;
      }
      if (ingTerms.length > 0) {
        const allIng = r.ingredients.map((i) => i.name.toLowerCase()).join(' ');
        const hasAll = ingTerms.every((term) => allIng.includes(term));
        if (!hasAll) return false;
      }
      return true;
    });
  }, [recipes, dishQuery, ingredientQuery, continentFilter, countryFilter, difficultyFilter, vegetarianOnly]);

  const handleRandomDish = () => {
    const pool = filteredRecipes.length > 0 ? filteredRecipes : recipes;
    if (pool.length === 0) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    onOpenRecipe(pick.id);
  };

  const resetFilters = () => {
    setDishQuery('');
    setIngredientQuery('');
    setContinentFilter('All');
    setCountryFilter('All');
    setDifficultyFilter('All');
    setVegetarianOnly(false);
  };

  const hasFilters =
    dishQuery.trim() !== '' ||
    ingredientQuery.trim() !== '' ||
    continentFilter !== 'All' ||
    countryFilter !== 'All' ||
    difficultyFilter !== 'All' ||
    vegetarianOnly;

  const featuredCountries = useMemo(
    () =>
      FEATURED_COUNTRY_CODES.map((code) => availableCountries.find((c) => c.code === code)).filter(
        (c): c is NonNullable<typeof c> => Boolean(c)
      ),
    [availableCountries]
  );

  return (
    <div className="space-y-10 pb-20">
      <header className="border-b border-neutral-200 pb-8 dark:border-neutral-800">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
              <Globe className="h-3.5 w-3.5" />
              {recipes.length} authentic recipes · {availableCountries.length} countries represented
            </p>
            <h1 className="mt-2 font-serif text-4xl font-medium tracking-tight sm:text-5xl">
              Explore World Dishes
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
              Authentic traditional dishes from Ethiopia, Italy, Mexico, India, China, Japan, South Korea, USA, France, Turkey, Nigeria, Egypt, Brazil, Thailand, Greece, and beyond. Every recipe includes Mom’s Voice narration, cooking video search, dietary details, and step-by-step instructions.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRandomDish}
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-neutral-950 px-5 text-sm font-medium text-white transition hover:opacity-90 dark:bg-neutral-100 dark:text-neutral-950"
          >
            <Shuffle className="h-4 w-4" />
            Random Worldwide Dish
          </button>
        </div>

        {/* Quick Country Flag Strip */}
        <div className="mt-6 flex gap-2 overflow-x-auto pb-2 no-scrollbar">
          <button
            type="button"
            onClick={() => setCountryFilter('All')}
            className={`shrink-0 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              countryFilter === 'All'
                ? 'border-neutral-950 bg-neutral-950 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-950'
                : 'border-neutral-200 text-neutral-700 hover:bg-neutral-100 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-900'
            }`}
          >
            All countries ({recipes.length})
          </button>
          {featuredCountries.map((c) => (
            <button
              key={c.code}
              type="button"
              onClick={() => setCountryFilter(c.code === countryFilter ? 'All' : c.code)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                countryFilter === c.code
                  ? 'border-neutral-950 bg-neutral-950 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-950'
                  : 'border-neutral-200 text-neutral-700 hover:bg-neutral-100 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-900'
              }`}
            >
              <span aria-hidden="true">{countryCodeToFlag(c.code)}</span>
              <span>{c.name}</span>
              <span className="opacity-65 tabular-nums">{c.count}</span>
            </button>
          ))}
        </div>

        {/* Multi-Facet Filter Bar */}
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="search"
              value={dishQuery}
              onChange={(e) => setDishQuery(e.target.value)}
              placeholder="Dish name (e.g., Ramen, Kitfo)..."
              aria-label="Filter by dish name"
              className="h-10 w-full rounded-xl border border-neutral-300 bg-white ps-9 pe-3 text-sm dark:border-neutral-700 dark:bg-neutral-900"
            />
          </div>

          <input
            type="search"
            value={ingredientQuery}
            onChange={(e) => setIngredientQuery(e.target.value)}
            placeholder="Ingredients (e.g., garlic, rice)"
            aria-label="Filter by available ingredients"
            className="h-10 w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />

          <select
            aria-label="Filter by country"
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            className="h-10 w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          >
            <option value="All">All countries</option>
            {availableCountries.map((c) => (
              <option key={c.code} value={c.code}>
                {countryCodeToFlag(c.code)} {c.name} ({c.count})
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by continent"
            value={continentFilter}
            onChange={(e) => setContinentFilter(e.target.value as 'All' | Continent)}
            className="h-10 w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          >
            <option value="All">All continents</option>
            {CONTINENTS.map((cont) => (
              <option key={cont} value={cont}>
                {cont}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by cooking difficulty"
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value as 'All' | DifficultyLevel)}
            className="h-10 w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          >
            {DIFFICULTIES.map((diff) => (
              <option key={diff} value={diff}>
                {diff === 'All' ? 'All difficulties' : diff}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-4 text-xs text-neutral-600 dark:text-neutral-400">
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={vegetarianOnly}
                onChange={(e) => setVegetarianOnly(e.target.checked)}
                className="h-4 w-4 rounded border-neutral-400 accent-neutral-950 dark:accent-neutral-100"
              />
              Vegetarian / Vegan only
            </label>
            <span className="tabular-nums">
              Showing {filteredRecipes.length} of {recipes.length} dishes
            </span>
            {countryFilter !== 'All' && (
              <button
                type="button"
                onClick={() => onOpenCountry(countryFilter)}
                className="font-medium text-neutral-950 underline underline-offset-4 hover:opacity-75 dark:text-neutral-100"
              >
                Open country heritage page
              </button>
            )}
          </div>

          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-700 hover:text-neutral-950 dark:text-neutral-300 dark:hover:text-neutral-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset filters
            </button>
          )}
        </div>
      </header>

      {filteredRecipes.length === 0 ? (
        <div className="rounded-2xl border border-neutral-200 p-10 text-center dark:border-neutral-800">
          <p className="text-sm text-neutral-600 dark:text-neutral-400">
            No dishes match these filters yet. Try clearing one ingredient or switching difficulty.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-lg border border-neutral-300 px-4 py-2 text-xs font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
          >
            Reset all filters
          </button>
        </div>
      ) : (
        <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {filteredRecipes.map((recipe) => (
            <RecipeCard
              key={recipe.id}
              recipe={recipe}
              isFavorite={favorites.includes(recipe.id)}
              lowDataMode={lowDataMode}
              onOpen={onOpenRecipe}
              onToggleFavorite={onToggleFavorite}
              onShareToast={onShareToast}
              ratingSummary={ratingStats[recipe.id]}
            />
          ))}
        </div>
      )}
    </div>
  );
};
