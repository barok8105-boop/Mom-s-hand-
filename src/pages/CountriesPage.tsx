import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, Search } from 'lucide-react';
import { CONTINENTS, COUNTRIES, getCountryByCode } from '../data/countries';
import { Continent, Recipe } from '../types';
import { RecipeCard } from '../components/RecipeCard';
import { countryCodeToFlag } from '../lib/flags';

interface CountriesPageProps {
  recipes: Recipe[];
  favorites: string[];
  lowDataMode: boolean;
  initialContinent?: string;
  selectedCountryCode?: string | null;
  onSelectCountry: (code: string | null) => void;
  onOpenRecipe: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onRequestRecipe: (countryName: string, dishName: string) => void;
}

export const CountriesPage: React.FC<CountriesPageProps> = ({
  recipes,
  favorites,
  lowDataMode,
  initialContinent,
  selectedCountryCode,
  onSelectCountry,
  onOpenRecipe,
  onToggleFavorite,
  onRequestRecipe,
}) => {
  const [query, setQuery] = useState('');
  const [continentFilter, setContinentFilter] = useState<'All' | Continent>(
    initialContinent && CONTINENTS.includes(initialContinent as Continent)
      ? (initialContinent as Continent)
      : 'All'
  );
  const [onlyWithRecipes, setOnlyWithRecipes] = useState(false);
  const [dishRequest, setDishRequest] = useState('');
  const [requestSaved, setRequestSaved] = useState(false);

  const selectedCountry = selectedCountryCode ? getCountryByCode(selectedCountryCode) : undefined;

  const recipeCountByCountry = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const r of recipes) {
      counts[r.countryCode] = (counts[r.countryCode] ?? 0) + 1;
    }
    return counts;
  }, [recipes]);

  const filteredCountries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return COUNTRIES.filter((c) => {
      if (continentFilter !== 'All' && c.continent !== continentFilter) return false;
      if (onlyWithRecipes && !recipeCountByCountry[c.code]) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.continent.toLowerCase().includes(q) ||
        c.region.toLowerCase().includes(q) ||
        c.staples.some((s) => s.toLowerCase().includes(q))
      );
    }).sort((a, b) => {
      const diff = (recipeCountByCountry[b.code] ?? 0) - (recipeCountByCountry[a.code] ?? 0);
      return diff !== 0 ? diff : a.name.localeCompare(b.name);
    });
  }, [query, continentFilter, onlyWithRecipes, recipeCountByCountry]);

  if (selectedCountry) {
    const countryRecipes = recipes.filter((r) => r.countryCode === selectedCountry.code);

    return (
      <div className="space-y-12 pb-20">
        <button
          type="button"
          onClick={() => {
            onSelectCountry(null);
            setRequestSaved(false);
          }}
          className="inline-flex items-center gap-2 text-sm text-neutral-600 transition hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-neutral-100"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to all countries
        </button>

        <section className="border-b border-neutral-200 pb-10 dark:border-neutral-800">
          <p className="font-mono text-xs tracking-widest uppercase text-neutral-500 dark:text-neutral-400">
            {countryCodeToFlag(selectedCountry.code)} {selectedCountry.code} · {selectedCountry.continent} · {selectedCountry.region}
          </p>
          <h1 className="mt-2 font-serif text-4xl font-medium tracking-tight sm:text-5xl">
            <span className="me-3" aria-hidden="true">
              {countryCodeToFlag(selectedCountry.code)}
            </span>
            {selectedCountry.name}
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-neutral-600 dark:text-neutral-300">
            {selectedCountry.description}
          </p>

          {selectedCountry.heritageHighlight && (
            <p className="mt-5 max-w-3xl border-t border-neutral-200 pt-5 font-serif text-lg italic text-neutral-800 dark:border-neutral-800 dark:text-neutral-200">
              “{selectedCountry.heritageHighlight}”
            </p>
          )}

          <div className="mt-6">
            <p className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              Pantry & traditional staples
            </p>
            <p className="mt-1 text-sm text-neutral-800 dark:text-neutral-200">
              {selectedCountry.staples.join(' · ')}
            </p>
          </div>
        </section>

        <section>
          <h2 className="font-serif text-2xl font-medium">
            Published recipes from {selectedCountry.name} ({countryRecipes.length})
          </h2>

          {countryRecipes.length > 0 ? (
            <div className="mt-6 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {countryRecipes.map((r) => (
                <RecipeCard
                  key={r.id}
                  recipe={r}
                  isFavorite={favorites.includes(r.id)}
                  lowDataMode={lowDataMode}
                  onOpen={onOpenRecipe}
                  onToggleFavorite={onToggleFavorite}
                />
              ))}
            </div>
          ) : (
            <div className="mt-6 rounded-2xl border border-neutral-200 p-8 dark:border-neutral-800">
              <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
                We have not published starter recipes from {selectedCountry.name} yet—our archive is growing steadily and never pretends every dish in the world is already loaded. Help shape our next monthly release by requesting a traditional dish below.
              </p>
            </div>
          )}
        </section>

        <section className="max-w-xl rounded-2xl border border-neutral-200 bg-neutral-50 p-6 dark:border-neutral-800 dark:bg-neutral-900/60">
          <h3 className="font-serif text-xl font-medium">
            Request a dish from {selectedCountry.name}
          </h3>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            Requests save to your local feedback tracker and appear in the Feedback & Requests hub.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!dishRequest.trim()) return;
              onRequestRecipe(selectedCountry.name, dishRequest.trim());
              setDishRequest('');
              setRequestSaved(true);
            }}
            className="mt-4 flex flex-col gap-2 sm:flex-row"
          >
            <input
              type="text"
              value={dishRequest}
              onChange={(e) => {
                setDishRequest(e.target.value);
                setRequestSaved(false);
              }}
              placeholder={`Traditional dish from ${selectedCountry.name}...`}
              className="h-11 flex-1 rounded-lg border border-neutral-300 bg-white px-3.5 text-sm dark:border-neutral-700 dark:bg-neutral-950"
            />
            <button
              type="submit"
              className="h-11 rounded-lg bg-neutral-950 px-5 text-sm font-medium text-white dark:bg-neutral-100 dark:text-neutral-950"
            >
              Submit request
            </button>
          </form>
          {requestSaved && (
            <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-neutral-700 dark:text-neutral-300">
              <CheckCircle2 className="h-4 w-4" />
              Request recorded. View it anytime on the Feedback page.
            </p>
          )}
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-10 pb-20">
      <header className="border-b border-neutral-200 pb-8 dark:border-neutral-800">
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          Expandable world archive · {COUNTRIES.length} countries across 6 continents
        </p>
        <h1 className="mt-2 font-serif text-4xl font-medium tracking-tight sm:text-5xl">
          Countries & Worldwide Foods
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
          Every country has a dedicated home page ready for traditional dishes, cultural history, and community requests. Filter by continent, search staples, or request missing recipes.
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search any country, region, or staple..."
              className="h-11 w-full rounded-xl border border-neutral-300 bg-white ps-10 pe-4 text-sm dark:border-neutral-700 dark:bg-neutral-900"
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-neutral-700 dark:text-neutral-300">
            <input
              type="checkbox"
              checked={onlyWithRecipes}
              onChange={(e) => setOnlyWithRecipes(e.target.checked)}
              className="h-4 w-4 rounded border-neutral-400 accent-neutral-950 dark:accent-neutral-100"
            />
            Show only countries with starter recipes
          </label>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {(['All', ...CONTINENTS] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setContinentFilter(c)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                continentFilter === c
                  ? 'bg-neutral-950 text-white dark:bg-neutral-100 dark:text-neutral-950'
                  : 'border border-neutral-200 text-neutral-700 hover:bg-neutral-100 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-900'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filteredCountries.map((country) => {
          const count = recipeCountByCountry[country.code] ?? 0;
          return (
            <button
              key={country.code}
              type="button"
              onClick={() => onSelectCountry(country.code)}
              className="group flex flex-col justify-between rounded-2xl border border-neutral-200 p-4 text-left transition hover:border-neutral-950 dark:border-neutral-800 dark:hover:border-neutral-200"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-[11px] tracking-wider text-neutral-400">
                    {countryCodeToFlag(country.code)} {country.code} · {country.continent}
                  </p>
                  <h2 className="mt-1 font-serif text-lg font-medium text-neutral-950 dark:text-neutral-50">
                    {country.name}
                  </h2>
                </div>
                <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-neutral-400 transition-transform group-hover:translate-x-0.5" />
              </div>
              <p className="mt-3 text-xs text-neutral-500 tabular-nums dark:text-neutral-400">
                {count > 0
                  ? `${count} published ${count === 1 ? 'recipe' : 'recipes'}`
                  : 'Open for requests'}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
};
