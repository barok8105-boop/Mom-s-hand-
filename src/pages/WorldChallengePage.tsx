import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Compass,
  Globe,
  Loader2,
  Shuffle,
  Sparkles,
  Utensils,
} from 'lucide-react';
import {
  Continent,
  CountryInfo,
  LanguageConfig,
  PassportStamp,
  Recipe,
  ServiceStatus,
} from '../types';
import { CONTINENTS, COUNTRIES } from '../data/countries';
import { getTraditionalDishesForCountry } from '../data/worldTraditionalDishes';
import { countryCodeToFlag } from '../lib/flags';
import { EarthPassportGlobe } from '../components/EarthPassportGlobe';
import { RecipeVisual } from '../components/RecipeVisual';

interface WorldChallengePageProps {
  recipes: Recipe[];
  stamps: PassportStamp[];
  lowDataMode: boolean;
  language: LanguageConfig;
  serviceStatus: ServiceStatus | null;
  onStartCompanion: (recipe: Recipe, isChallenge: boolean) => void;
  onOpenRecipe: (id: string) => void;
  onOpenCountry: (code: string) => void;
}

export const WorldChallengePage: React.FC<WorldChallengePageProps> = ({
  recipes,
  stamps,
  lowDataMode,
  language,
  serviceStatus,
  onStartCompanion,
  onOpenRecipe,
  onOpenCountry,
}) => {
  const [scope, setScope] = useState<'curated' | 'all'>('curated');
  const [continentFilter, setContinentFilter] = useState<'All' | Continent>('All');
  const [spinning, setSpinning] = useState(false);

  const curatedCodes = useMemo(() => new Set(recipes.map((r) => r.countryCode)), [recipes]);
  const completedCountryCodes = useMemo(() => new Set(stamps.map((s) => s.countryCode)), [stamps]);

  const initialCountry = useMemo(
    () => COUNTRIES.find((c) => c.code === 'ET') ?? COUNTRIES[0],
    []
  );

  const [selectedCountry, setSelectedCountry] = useState<CountryInfo>(initialCountry);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(
    () => recipes.find((r) => r.countryCode === initialCountry.code) ?? null
  );
  const [generatingDish, setGeneratingDish] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  const countryDishes = useMemo(
    () => recipes.filter((r) => r.countryCode === selectedCountry.code),
    [recipes, selectedCountry.code]
  );

  const selectCountryAndDish = (country: CountryInfo, triggerSpin = false) => {
    setGenError(null);
    setSelectedCountry(country);
    const dishes = recipes.filter((r) => r.countryCode === country.code);
    if (dishes.length > 0) {
      const randomDish = dishes[Math.floor(Math.random() * dishes.length)];
      setSelectedRecipe(randomDish);
    } else {
      setSelectedRecipe(null);
    }
    if (triggerSpin) {
      setSpinning(true);
      window.setTimeout(() => setSpinning(false), 1200);
    }
  };

  const handleSurpriseMe = () => {
    const pool = COUNTRIES.filter((c) => {
      if (continentFilter !== 'All' && c.continent !== continentFilter) return false;
      if (scope === 'curated' && !curatedCodes.has(c.code)) return false;
      return true;
    });
    if (pool.length === 0) return;

    const candidates = pool.length > 1 ? pool.filter((c) => c.code !== selectedCountry.code) : pool;
    const pick = candidates[Math.floor(Math.random() * candidates.length)];
    selectCountryAndDish(pick, true);
  };

  const handleGenerateCountryDish = async () => {
    setGeneratingDish(true);
    setGenError(null);
    try {
      const res = await fetch('/api/ai/country-dish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          countryName: selectedCountry.name,
          countryCode: selectedCountry.code,
          continent: selectedCountry.continent,
          language: language.aiName,
        }),
      });
      const data = (await res.json()) as { recipe?: Recipe; message?: string };
      if (!res.ok || !data.recipe) {
        setGenError(
          data.message ||
            'Generating a custom recipe guide requires GEMINI_API_KEY configured on the server.'
        );
        return;
      }
      setSelectedRecipe(data.recipe);
    } catch {
      setGenError('Could not reach the server to generate a dish guide. Please try again.');
    } finally {
      setGeneratingDish(false);
    }
  };

  const isCountryCompleted = completedCountryCodes.has(selectedCountry.code);

  return (
    <div className="space-y-12 pb-20">
      {/* Header */}
      <header className="border-b border-neutral-200 pb-8 dark:border-neutral-800">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
              <Compass className="h-3.5 w-3.5" />
              Around the World Cooking Challenge · {completedCountryCodes.size} countries stamped
            </p>
            <h1 className="mt-2 font-serif text-4xl font-medium tracking-tight sm:text-5xl">
              Around the World Challenge
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
              Spin the interactive globe, press <strong>Surprise Me</strong> to land on a country across any of the six continents, and launch <strong>Start Cooking Challenge</strong> so the AI Cooking Companion guides you step by step in your preferred language.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSurpriseMe}
            className="inline-flex h-12 shrink-0 items-center gap-2 rounded-xl bg-neutral-950 px-6 text-sm font-medium text-white transition hover:opacity-90 active:scale-[0.98] dark:bg-neutral-100 dark:text-neutral-950"
          >
            <Shuffle className={`h-4 w-4 ${spinning ? 'animate-spin' : ''}`} />
            {spinning ? 'Spinning globe...' : 'Surprise Me'}
          </button>
        </div>

        {/* Official Virtual Challenge & Reward Conditions */}
        <div className="mt-5 rounded-2xl border border-neutral-300 bg-neutral-50 p-4 text-xs leading-relaxed text-neutral-700 dark:border-neutral-700 dark:bg-neutral-900/50 dark:text-neutral-300">
          <strong>Virtual Challenge &amp; Official One-Time Reward Rule:</strong> Complete challenges virtually from anywhere in the world by preparing a traditional dish and submitting an original photo of your finished dish in your Digital World Food Passport. Only administrator-approved unique countries count. <strong>One single reward of 500 ETB</strong> is offered per eligible account after completing <strong>more than 100 approved unique countries (101+)</strong> — it is not paid per country and not repeated every 100 countries. No automatic transfers occur; payouts require verification and administrator approval.
        </div>

        {/* Mode & Continent Controls */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-xl border border-neutral-200 p-1 text-xs dark:border-neutral-800">
            <button
              type="button"
              onClick={() => setScope('curated')}
              className={`rounded-lg px-3 py-1.5 font-medium transition ${
                scope === 'curated'
                  ? 'bg-neutral-950 text-white dark:bg-neutral-100 dark:text-neutral-950'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              Curated Dish Countries ({curatedCodes.size})
            </button>
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`rounded-lg px-3 py-1.5 font-medium transition ${
                scope === 'all'
                  ? 'bg-neutral-950 text-white dark:bg-neutral-100 dark:text-neutral-950'
                  : 'text-neutral-600 dark:text-neutral-400'
              }`}
            >
              All World Countries ({COUNTRIES.length})
            </button>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['All', ...CONTINENTS] as const).map((cont) => (
              <button
                key={cont}
                type="button"
                onClick={() => setContinentFilter(cont)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  continentFilter === cont
                    ? 'bg-neutral-200 text-neutral-950 dark:bg-neutral-800 dark:text-neutral-50'
                    : 'text-neutral-600 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-900'
                }`}
              >
                {cont}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Main Challenge Split: Globe + Selected Country & Traditional Dish */}
      <section className="grid items-start gap-10 lg:grid-cols-12">
        {/* Left: Interactive 3D Earth Globe */}
        <div className="rounded-3xl border border-neutral-200 bg-neutral-50 p-4 sm:p-6 lg:col-span-5 dark:border-neutral-800 dark:bg-neutral-900/50">
          <EarthPassportGlobe
            countries={COUNTRIES}
            curatedCodes={curatedCodes}
            completedCodes={completedCountryCodes}
            selectedCountry={selectedCountry}
            spinning={spinning}
            darkTheme={
              typeof document !== 'undefined' &&
              document.documentElement.classList.contains('dark')
            }
            heightClass="h-[360px] sm:h-[400px]"
            onSelectCountry={(c) => selectCountryAndDish(c, false)}
          />

          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={handleSurpriseMe}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-neutral-950 px-5 text-xs font-medium text-white dark:bg-neutral-100 dark:text-neutral-950"
            >
              <Shuffle className="h-3.5 w-3.5" />
              Try Another Random Country
            </button>
            <button
              type="button"
              onClick={() => onOpenCountry(selectedCountry.code)}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-4 text-xs font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-950 dark:hover:bg-neutral-900"
            >
              <Globe className="h-3.5 w-3.5" />
              Explore {selectedCountry.name}
            </button>
          </div>

          {/* Quick Continent Exploration */}
          <div className="mt-6 border-t border-neutral-200 pt-4 dark:border-neutral-800">
            <p className="mb-2 text-[11px] font-medium uppercase tracking-wider text-neutral-500">
              Jump to a continent
            </p>
            <div className="grid grid-cols-3 gap-1.5 text-xs">
              {CONTINENTS.map((cont) => {
                const match =
                  COUNTRIES.find((c) => c.continent === cont && curatedCodes.has(c.code)) ??
                  COUNTRIES.find((c) => c.continent === cont);
                return (
                  <button
                    key={cont}
                    type="button"
                    onClick={() => match && selectCountryAndDish(match, true)}
                    className="rounded-lg border border-neutral-200 bg-white px-2 py-1.5 text-center font-medium transition hover:border-neutral-950 dark:border-neutral-800 dark:bg-neutral-950 dark:hover:border-neutral-200"
                  >
                    {cont.replace(' America', ' Am.')}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Country Spotlight & Featured Dish Card */}
        <div className="space-y-6 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-neutral-200 pb-5 dark:border-neutral-800">
            <div>
              <p className="font-mono text-xs tracking-widest uppercase text-neutral-500">
                {selectedCountry.code} · {selectedCountry.continent} · {selectedCountry.region}
              </p>
              <h2 className="mt-1.5 flex items-center gap-3 font-serif text-4xl font-medium">
                <span aria-hidden="true">{countryCodeToFlag(selectedCountry.code)}</span>
                <span>{selectedCountry.name}</span>
              </h2>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
                {selectedCountry.description}
              </p>
            </div>
            {isCountryCompleted && (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/35 dark:text-emerald-200">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Stamped
              </span>
            )}
          </div>

          {selectedRecipe ? (
            <div className="space-y-6">
              <div className="overflow-hidden rounded-3xl border border-neutral-200 dark:border-neutral-800">
                <div className="grid sm:grid-cols-12">
                  <div className="sm:col-span-5">
                    <RecipeVisual
                      recipe={selectedRecipe}
                      lowDataMode={lowDataMode}
                      aspectClass="aspect-[4/3] sm:h-full sm:aspect-auto min-h-[220px]"
                    />
                  </div>
                  <div className="flex flex-col justify-between p-6 sm:col-span-7">
                    <div>
                      <p className="text-xs text-neutral-500">
                        {selectedRecipe.sourceLabel?.includes('AI-Generated')
                          ? 'AI Cultural Dish Guide'
                          : 'Traditional Featured Dish'}{' '}
                        · {selectedRecipe.category}
                      </p>
                      <h3 className="mt-1 font-serif text-2xl font-medium sm:text-3xl">
                        {selectedRecipe.title}
                        {selectedRecipe.nativeTitle && (
                          <span className="ms-2 font-sans text-sm font-normal text-neutral-500">
                            {selectedRecipe.nativeTitle}
                          </span>
                        )}
                      </h3>
                      <p className="mt-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                        {selectedRecipe.culturalHistory}
                      </p>

                      <div className="mt-4 flex flex-wrap gap-4 text-xs text-neutral-600 dark:text-neutral-400">
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <Clock className="h-3.5 w-3.5" />
                          {selectedRecipe.prepMinutes}m prep · {selectedRecipe.cookMinutes}m cook
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Utensils className="h-3.5 w-3.5" />
                          {selectedRecipe.difficulty}
                        </span>
                      </div>
                    </div>

                    <div className="mt-6 flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => onStartCompanion(selectedRecipe, true)}
                        className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-neutral-950 px-5 text-sm font-medium text-white transition hover:opacity-90 dark:bg-neutral-100 dark:text-neutral-950"
                      >
                        <Sparkles className="h-4 w-4" />
                        Start Cooking Challenge
                      </button>
                      {!selectedRecipe.id.startsWith('ai-') && (
                        <button
                          type="button"
                          onClick={() => onOpenRecipe(selectedRecipe.id)}
                          className="inline-flex h-11 items-center justify-center rounded-xl border border-neutral-300 px-4 text-xs font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
                        >
                          Full recipe
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Other dishes from the same country */}
              {countryDishes.length > 1 && (
                <div>
                  <p className="mb-2 text-xs font-medium text-neutral-500">
                    More traditional dishes from {selectedCountry.name}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {countryDishes.map((dish) => (
                      <button
                        key={dish.id}
                        type="button"
                        onClick={() => setSelectedRecipe(dish)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                          selectedRecipe.id === dish.id
                            ? 'border-neutral-950 bg-neutral-950 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-950'
                            : 'border-neutral-200 hover:border-neutral-500 dark:border-neutral-800'
                        }`}
                      >
                        {dish.title}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Ingredients & Preparation Preview */}
              <div className="grid gap-6 border-t border-neutral-200 pt-6 sm:grid-cols-2 dark:border-neutral-800">
                <div>
                  <h4 className="font-serif text-lg font-medium">
                    Ingredients ({selectedRecipe.servings} servings)
                  </h4>
                  <ul className="mt-3 space-y-1.5 text-xs">
                    {selectedRecipe.ingredients.map((item, i) => (
                      <li
                        key={i}
                        className="flex justify-between gap-2 border-b border-neutral-100 pb-1.5 dark:border-neutral-900"
                      >
                        <span className="text-neutral-700 dark:text-neutral-300">{item.name}</span>
                        <span className="shrink-0 font-mono tabular-nums text-neutral-500">
                          {item.amount} {item.unit}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="font-serif text-lg font-medium">
                    Preparation steps ({selectedRecipe.instructions.length})
                  </h4>
                  <ol className="mt-3 space-y-2 text-xs text-neutral-700 dark:text-neutral-300">
                    {selectedRecipe.instructions.map((st, i) => (
                      <li key={i} className="flex gap-2.5">
                        <span className="font-mono text-neutral-400">
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        <span className="leading-relaxed">{st.instruction}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4 rounded-3xl border border-neutral-200 p-7 dark:border-neutral-800">
              <p className="text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
                {selectedCountry.name} is included with <strong>5 authentic traditional dishes</strong> below and pantry staples including{' '}
                <strong>{selectedCountry.staples.join(', ')}</strong>.
              </p>

              <div className="grid gap-2.5 sm:grid-cols-2">
                {getTraditionalDishesForCountry(selectedCountry.code).map((dish) => (
                  <div
                    key={dish.name}
                    className="rounded-xl border border-neutral-200 bg-neutral-50 p-3 text-xs dark:border-neutral-800 dark:bg-neutral-900/50"
                  >
                    <p className="font-medium text-neutral-950 dark:text-neutral-50">{dish.name}</p>
                    <p className="text-[10px] text-neutral-500">{dish.category} · {dish.difficulty}</p>
                    <p className="mt-1 text-[11px] leading-relaxed text-neutral-600 dark:text-neutral-400">
                      {dish.note}
                    </p>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  disabled={generatingDish}
                  onClick={handleGenerateCountryDish}
                  className="inline-flex h-11 items-center gap-2 rounded-xl bg-neutral-950 px-5 text-xs font-medium text-white disabled:opacity-50 dark:bg-neutral-100 dark:text-neutral-950"
                >
                  {generatingDish ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  {generatingDish
                    ? `Finding traditional ${selectedCountry.name} dish...`
                    : `Generate Cultural Recipe with AI (${selectedCountry.name})`}
                </button>
                <button
                  type="button"
                  onClick={handleSurpriseMe}
                  className="inline-flex h-11 items-center gap-2 rounded-xl border border-neutral-300 px-4 text-xs font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                  Try another country
                </button>
              </div>

              {!serviceStatus?.aiConfigured && !genError && (
                <p className="flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  Generating custom dishes for countries outside our 50-recipe archive requires GEMINI_API_KEY on the server. Switch to “Curated Dish Countries” above for instant recipes.
                </p>
              )}

              {genError && (
                <p className="flex items-start gap-2 rounded-xl border border-red-300 bg-red-50 p-3 text-xs text-red-950 dark:border-red-900 dark:bg-red-950/35 dark:text-red-200">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{genError}</span>
                </p>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
