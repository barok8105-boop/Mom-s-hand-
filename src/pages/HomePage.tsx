import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Camera, ChefHat, Compass, Search, Shuffle, Wallet } from 'lucide-react';
import { AppPage, Continent, DietaryTag, MealCategory, Recipe, RecipeReview } from '../types';
import { CONTINENTS } from '../data/countries';
import { HERO_BANNER_IMAGE } from '../data/recipes';
import { TranslationStrings } from '../i18n/languages';
import { RecipeCard } from '../components/RecipeCard';
import { RecipeVisual } from '../components/RecipeVisual';
import { countryCodeToFlag } from '../lib/flags';

const WORLD_HIGHLIGHT_CODES = [
  'ET', 'IT', 'MX', 'IN', 'CN', 'JP', 'KR', 'US', 'FR', 'TR', 'NG', 'EG', 'BR', 'TH', 'GR',
];

interface HomePageProps {
  t: TranslationStrings;
  recipes: Recipe[];
  favorites: string[];
  recentlyViewed: string[];
  reviews: RecipeReview[];
  lowDataMode: boolean;
  preferredDiet: DietaryTag[];
  onOpenRecipe: (id: string) => void;
  onToggleFavorite: (id: string) => void;
  onNavigate: (page: AppPage, param?: string) => void;
  onOpenHelper: () => void;
  onShareToast?: (msg: string) => void;
}

const MEAL_CATEGORIES: ('All' | MealCategory)[] = [
  'All',
  'Breakfast',
  'Lunch',
  'Dinner',
  'Desserts',
  'Drinks',
];

const DIETARY_FILTERS: DietaryTag[] = [
  'Vegetarian',
  'Vegan',
  'Halal',
  'Gluten-Free',
  'Dairy-Free',
  'Budget-Friendly',
  'Beginner-Friendly',
];

export const HomePage: React.FC<HomePageProps> = ({
  t,
  recipes,
  favorites,
  recentlyViewed,
  reviews,
  lowDataMode,
  preferredDiet,
  onOpenRecipe,
  onToggleFavorite,
  onNavigate,
  onOpenHelper,
  onShareToast,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [mealFilter, setMealFilter] = useState<'All' | MealCategory>('All');
  const [dietFilter, setDietFilter] = useState<DietaryTag | 'All'>('All');

  const reviewStats = useMemo(() => {
    const map: Record<string, { sum: number; count: number }> = {};
    for (const r of reviews) {
      if (!map[r.recipeId]) map[r.recipeId] = { sum: 0, count: 0 };
      map[r.recipeId].sum += r.rating;
      map[r.recipeId].count += 1;
    }
    const out: Record<string, { avg: number; count: number }> = {};
    for (const [id, v] of Object.entries(map)) {
      out[id] = { avg: v.sum / v.count, count: v.count };
    }
    return out;
  }, [reviews]);

  const dailyFeatured = useMemo(
    () => recipes.find((r) => r.dailyFeatured) ?? recipes[0],
    [recipes]
  );

  const filteredRecipes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return recipes.filter((r) => {
      if (mealFilter !== 'All' && r.category !== mealFilter) return false;
      if (dietFilter !== 'All' && !r.dietaryTags.includes(dietFilter)) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.countryName.toLowerCase().includes(q) ||
        r.continent.toLowerCase().includes(q) ||
        r.summary.toLowerCase().includes(q) ||
        r.ingredients.some((i) => i.name.toLowerCase().includes(q))
      );
    });
  }, [recipes, searchQuery, mealFilter, dietFilter]);

  const trendingRecipes = useMemo(
    () => recipes.filter((r) => r.trending || r.popular).slice(0, 6),
    [recipes]
  );

  const budgetBeginner = useMemo(
    () =>
      recipes
        .filter(
          (r) =>
            r.dietaryTags.includes('Budget-Friendly') ||
            r.dietaryTags.includes('Beginner-Friendly')
        )
        .slice(0, 3),
    [recipes]
  );

  const seasonalRecipes = useMemo(
    () => recipes.filter((r) => r.season === 'Winter' || r.season === 'Autumn').slice(0, 3),
    [recipes]
  );

  const personalizedRecipes = useMemo(() => {
    if (preferredDiet.length > 0) {
      const matched = recipes.filter((r) =>
        preferredDiet.some((d) => r.dietaryTags.includes(d))
      );
      if (matched.length > 0) return matched.slice(0, 3);
    }
    return recipes.filter((r) => r.newlyAdded).slice(0, 3);
  }, [recipes, preferredDiet]);

  const recentItems = useMemo(
    () =>
      recentlyViewed
        .map((id) => recipes.find((r) => r.id === id))
        .filter((r): r is Recipe => Boolean(r))
        .slice(0, 3),
    [recentlyViewed, recipes]
  );

  const isFiltering = searchQuery.trim().length > 0 || mealFilter !== 'All' || dietFilter !== 'All';

  const worldShowcaseRecipes = useMemo(() => {
    const picks: Recipe[] = [];
    for (const code of WORLD_HIGHLIGHT_CODES) {
      const hit = recipes.find((r) => r.countryCode === code && r.imageUrl) ?? recipes.find((r) => r.countryCode === code);
      if (hit) picks.push(hit);
      if (picks.length >= 6) break;
    }
    return picks;
  }, [recipes]);

  const handleRandomDish = () => {
    if (recipes.length === 0) return;
    const pick = recipes[Math.floor(Math.random() * recipes.length)];
    onOpenRecipe(pick.id);
  };

  const quickTools: { page: AppPage; label: string; desc: string; icon: React.ReactNode }[] = [
    { page: 'world-dishes', label: 'World Dishes', desc: `${recipes.length} authentic global recipes`, icon: <Compass className="h-5 w-5" /> },
    { page: 'pantry', label: "What's in My Kitchen?", desc: 'Cook with ingredients you have', icon: <ChefHat className="h-5 w-5" /> },
    { page: 'snap', label: 'Snap & Cook', desc: 'Identify dishes & ingredients', icon: <Camera className="h-5 w-5" /> },
    { page: 'secret-book', label: 'Secret Recipe Book', desc: 'Save family stories & heirlooms', icon: <BookOpen className="h-5 w-5" /> },
    { page: 'budget', label: 'Cook on a Budget', desc: 'Affordable meals & swaps', icon: <Wallet className="h-5 w-5" /> },
    { page: 'surprise', label: 'Surprise Me', desc: 'Spin a dish by mood or region', icon: <Shuffle className="h-5 w-5" /> },
  ];

  return (
    <div className="space-y-16 pb-20 sm:space-y-24">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-neutral-200 bg-neutral-950 dark:border-neutral-800">
        {!lowDataMode && (
          <img
            src={HERO_BANNER_IMAGE}
            alt="Traditional Ethiopian feast served on a handwoven mesob platter with injera, doro wat, shiro, greens, and cheese"
            referrerPolicy="no-referrer"
            className="absolute inset-0 h-full w-full object-cover object-center opacity-85"
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(10,10,10,0.45) 0%, rgba(10,10,10,0.72) 55%, rgba(10,10,10,0.90) 100%)',
          }}
        />

        <div className="relative z-10 flex min-h-[440px] flex-col justify-end px-6 py-12 sm:min-h-[520px] sm:px-12 sm:py-16">
          <div className="max-w-3xl">
            <h1 className="font-serif text-4xl leading-[1.08] font-medium tracking-tight text-white sm:text-5xl lg:text-6xl">
              {t.heroTitle}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-neutral-200 sm:text-lg">
              {t.heroSubtitle}
            </p>

            {/* Primary Search Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const el = document.getElementById('recipe-catalog');
                el?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="mt-7 flex flex-col gap-2.5 sm:flex-row"
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 start-4 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  aria-label="Search recipes, ingredients, or countries"
                  className="h-12 w-full rounded-xl border border-white/25 bg-white/95 ps-11 pe-4 text-sm text-neutral-950 placeholder:text-neutral-500 focus-visible:border-white focus-visible:outline-none"
                />
              </div>
              <button
                type="submit"
                className="h-12 shrink-0 whitespace-nowrap rounded-xl bg-white px-6 text-sm font-medium text-neutral-950 transition hover:bg-neutral-100"
              >
                {t.searchAction}
              </button>
              <button
                type="button"
                onClick={onOpenHelper}
                className="h-12 shrink-0 whitespace-nowrap rounded-xl border border-white/40 bg-black/35 px-5 text-sm font-medium text-white backdrop-blur-sm transition hover:bg-black/55"
              >
                {t.helperBtn}
              </button>
            </form>
          </div>
        </div>
      </section>

      {/* Quick Kitchen Tools Strip */}
      <section>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {quickTools.map((tool) => (
            <button
              key={tool.page}
              type="button"
              onClick={() => onNavigate(tool.page)}
              className="group flex flex-col justify-between rounded-2xl border border-neutral-200 p-4 text-left transition hover:border-neutral-950 dark:border-neutral-800 dark:hover:border-neutral-200"
            >
              <span className="text-neutral-900 dark:text-neutral-100">{tool.icon}</span>
              <div className="mt-5">
                <p className="text-sm font-medium text-neutral-950 dark:text-neutral-50">
                  {tool.label}
                </p>
                <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                  {tool.desc}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Filter Results (when searching/filtering) */}
      <section id="recipe-catalog" className="scroll-mt-24">
        <div className="flex flex-col gap-5 border-b border-neutral-200 pb-6 dark:border-neutral-800 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {t.browseByMeal} · {filteredRecipes.length} dishes shown
            </p>
            <h2 className="mt-1 font-serif text-3xl font-medium tracking-tight text-neutral-950 dark:text-neutral-50">
              {isFiltering ? 'Matching Recipes' : t.trendingNow}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {MEAL_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setMealFilter(cat)}
                className={`whitespace-nowrap rounded-lg px-3.5 py-2 text-xs font-medium transition ${
                  mealFilter === cat
                    ? 'bg-neutral-950 text-white dark:bg-neutral-100 dark:text-neutral-950'
                    : 'border border-neutral-200 text-neutral-700 hover:bg-neutral-100 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Dietary filter bar */}
        <div className="mt-4 flex gap-2 overflow-x-auto pb-2 no-scrollbar">
          <button
            type="button"
            onClick={() => setDietFilter('All')}
            className={`shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition ${
              dietFilter === 'All'
                ? 'bg-neutral-200 text-neutral-950 dark:bg-neutral-800 dark:text-neutral-50'
                : 'text-neutral-600 hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-neutral-100'
            }`}
          >
            All diets
          </button>
          {DIETARY_FILTERS.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setDietFilter(tag)}
              className={`shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition ${
                dietFilter === tag
                  ? 'bg-neutral-200 text-neutral-950 dark:bg-neutral-800 dark:text-neutral-50'
                  : 'text-neutral-600 hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-neutral-100'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>

        {filteredRecipes.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-neutral-200 p-10 text-center dark:border-neutral-800">
            <p className="text-sm text-neutral-600 dark:text-neutral-400">{t.noResults}</p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setMealFilter('All');
                setDietFilter('All');
              }}
              className="mt-4 rounded-lg border border-neutral-300 px-4 py-2 text-xs font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
            {(isFiltering ? filteredRecipes : trendingRecipes).map((recipe) => (
              <RecipeCard
                key={recipe.id}
                recipe={recipe}
                isFavorite={favorites.includes(recipe.id)}
                lowDataMode={lowDataMode}
                onOpen={onOpenRecipe}
                onToggleFavorite={onToggleFavorite}
                onShareToast={onShareToast}
                ratingSummary={reviewStats[recipe.id]}
              />
            ))}
          </div>
        )}
      </section>

      {/* Explore World Dishes Showcase */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 pb-4 dark:border-neutral-800">
          <div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {recipes.length} authentic traditional dishes across 15+ spotlight cuisines
            </p>
            <h2 className="mt-1 font-serif text-3xl font-medium tracking-tight text-neutral-950 dark:text-neutral-50">
              Explore World Dishes
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleRandomDish}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-neutral-300 px-4 text-xs font-medium transition hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
            >
              <Shuffle className="h-3.5 w-3.5" />
              Random dish
            </button>
            <button
              type="button"
              onClick={() => onNavigate('world-dishes')}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-neutral-950 px-4 text-xs font-medium text-white transition hover:opacity-90 dark:bg-neutral-100 dark:text-neutral-950"
            >
              View all {recipes.length} dishes
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        <div className="mt-4 flex gap-2 overflow-x-auto pb-2 no-scrollbar">
          {WORLD_HIGHLIGHT_CODES.map((code) => {
            const sample = recipes.find((r) => r.countryCode === code);
            if (!sample) return null;
            return (
              <button
                key={code}
                type="button"
                onClick={() => onNavigate('country', code)}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-medium text-neutral-800 transition hover:border-neutral-950 dark:border-neutral-800 dark:text-neutral-200 dark:hover:border-neutral-200"
              >
                <span aria-hidden="true">{countryCodeToFlag(code)}</span>
                <span>{sample.countryName}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-7 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {worldShowcaseRecipes.map((recipe) => (
            <RecipeCard
              key={recipe.id}
              recipe={recipe}
              isFavorite={favorites.includes(recipe.id)}
              lowDataMode={lowDataMode}
              onOpen={onOpenRecipe}
              onToggleFavorite={onToggleFavorite}
              onShareToast={onShareToast}
              ratingSummary={reviewStats[recipe.id]}
            />
          ))}
        </div>
      </section>

      {/* Around the World Cooking Challenge Banner */}
      <section className="rounded-3xl border border-neutral-950 bg-neutral-950 px-6 py-10 text-white sm:px-12 sm:py-12 dark:border-neutral-700 dark:bg-neutral-900">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <p className="font-mono text-xs tracking-widest uppercase text-neutral-400">
              Interactive Globe · AI Cooking Companion
            </p>
            <h2 className="mt-2 font-serif text-3xl font-medium tracking-tight sm:text-4xl">
              Around the World Cooking Challenge
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-neutral-300">
              Press Surprise Me to spin the globe to a random country, discover its traditional dish, and let our multilingual AI Cooking Companion guide you step by step with natural voice instructions.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <button
              type="button"
              onClick={() => onNavigate('challenge')}
              className="inline-flex h-12 items-center gap-2 rounded-xl bg-white px-6 text-sm font-medium text-neutral-950 transition hover:bg-neutral-200"
            >
              <Shuffle className="h-4 w-4" />
              Open World Challenge
            </button>
          </div>
        </div>
      </section>

      {/* Daily Featured Recipe Split */}
      {dailyFeatured && (
        <section className="grid items-stretch overflow-hidden rounded-3xl border border-neutral-200 bg-neutral-50 lg:grid-cols-2 dark:border-neutral-800 dark:bg-neutral-900/60">
          <div className="min-h-[300px]">
            <RecipeVisual
              recipe={dailyFeatured}
              lowDataMode={lowDataMode}
              aspectClass="h-full w-full min-h-[300px]"
            />
          </div>
          <div className="flex flex-col justify-center p-8 sm:p-12">
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              {t.featuredToday} · {countryCodeToFlag(dailyFeatured.countryCode)} {dailyFeatured.countryName} ·{' '}
              <span className="tabular-nums">
                {dailyFeatured.prepMinutes + dailyFeatured.cookMinutes} min
              </span>
            </p>
            <h2 className="mt-2 font-serif text-3xl font-medium tracking-tight text-neutral-950 sm:text-4xl dark:text-neutral-50">
              {dailyFeatured.title}
              {dailyFeatured.nativeTitle && (
                <span className="ms-3 font-sans text-lg font-normal text-neutral-500 dark:text-neutral-400">
                  {dailyFeatured.nativeTitle}
                </span>
              )}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
              {dailyFeatured.culturalHistory}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onOpenRecipe(dailyFeatured.id)}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-neutral-950 px-5 text-sm font-medium text-white transition hover:opacity-90 dark:bg-neutral-100 dark:text-neutral-950"
              >
                {t.viewRecipe}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('country', dailyFeatured.countryCode)}
                className="inline-flex h-11 items-center rounded-xl border border-neutral-300 px-5 text-sm font-medium text-neutral-900 transition hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-100 dark:hover:bg-neutral-800"
              >
                More from {dailyFeatured.countryName}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Across Six Continents */}
      <section>
        <div className="flex items-end justify-between border-b border-neutral-200 pb-4 dark:border-neutral-800">
          <div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              196 countries in searchable directory
            </p>
            <h2 className="mt-1 font-serif text-3xl font-medium tracking-tight text-neutral-950 dark:text-neutral-50">
              {t.browseByContinent}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('countries')}
            className="text-sm font-medium text-neutral-900 underline underline-offset-4 hover:opacity-70 dark:text-neutral-100"
          >
            All countries
          </button>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {CONTINENTS.map((cont: Continent) => {
            const count = recipes.filter((r) => r.continent === cont).length;
            return (
              <button
                key={cont}
                type="button"
                onClick={() => onNavigate('countries', cont)}
                className="flex flex-col justify-between rounded-2xl border border-neutral-200 p-5 text-left transition hover:border-neutral-950 dark:border-neutral-800 dark:hover:border-neutral-200"
              >
                <span className="font-serif text-lg font-medium text-neutral-950 dark:text-neutral-50">
                  {cont}
                </span>
                <span className="mt-4 text-xs text-neutral-500 tabular-nums dark:text-neutral-400">
                  {count} starter {count === 1 ? 'dish' : 'dishes'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Budget & Beginner Friendly */}
      <section>
        <div className="flex items-end justify-between border-b border-neutral-200 pb-4 dark:border-neutral-800">
          <div>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Simple pantry staples · Low-stress steps
            </p>
            <h2 className="mt-1 font-serif text-3xl font-medium tracking-tight text-neutral-950 dark:text-neutral-50">
              {t.budgetBeginner}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('budget')}
            className="text-sm font-medium text-neutral-900 underline underline-offset-4 hover:opacity-70 dark:text-neutral-100"
          >
            Budget planner
          </button>
        </div>
        <div className="mt-8 grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {budgetBeginner.map((recipe) => (
            <RecipeCard
              key={recipe.id}
              recipe={recipe}
              isFavorite={favorites.includes(recipe.id)}
              lowDataMode={lowDataMode}
              onOpen={onOpenRecipe}
              onToggleFavorite={onToggleFavorite}
              onShareToast={onShareToast}
              ratingSummary={reviewStats[recipe.id]}
            />
          ))}
        </div>
      </section>

      {/* Personalized & Seasonal Picks */}
      <section className="grid gap-12 lg:grid-cols-2">
        <div>
          <h2 className="border-b border-neutral-200 pb-3 font-serif text-2xl font-medium dark:border-neutral-800">
            {preferredDiet.length > 0 ? 'Recommended for your diet' : 'Newly added dishes'}
          </h2>
          <div className="mt-5 divide-y divide-neutral-200 dark:divide-neutral-800">
            {personalizedRecipes.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onOpenRecipe(r.id)}
                className="flex w-full items-center justify-between gap-4 py-4 text-left transition hover:opacity-75"
              >
                <div>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    {r.countryName} · {r.category} · <span className="tabular-nums">{r.prepMinutes + r.cookMinutes} min</span>
                  </p>
                  <p className="mt-0.5 font-serif text-lg font-medium">{r.title}</p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-neutral-400" />
              </button>
            ))}
          </div>
        </div>

        <div>
          <h2 className="border-b border-neutral-200 pb-3 font-serif text-2xl font-medium dark:border-neutral-800">
            Seasonal table picks
          </h2>
          <div className="mt-5 divide-y divide-neutral-200 dark:divide-neutral-800">
            {seasonalRecipes.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onOpenRecipe(r.id)}
                className="flex w-full items-center justify-between gap-4 py-4 text-left transition hover:opacity-75"
              >
                <div>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">
                    {r.season} · {r.countryName} · {r.difficulty}
                  </p>
                  <p className="mt-0.5 font-serif text-lg font-medium">{r.title}</p>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-neutral-400" />
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Recently Viewed */}
      {recentItems.length > 0 && (
        <section>
          <h2 className="border-b border-neutral-200 pb-3 font-serif text-2xl font-medium dark:border-neutral-800">
            Recently viewed
          </h2>
          <div className="mt-6 grid gap-6 sm:grid-cols-3">
            {recentItems.map((recipe) => (
              <RecipeCard
                key={recipe.id}
                recipe={recipe}
                isFavorite={favorites.includes(recipe.id)}
                lowDataMode={lowDataMode}
                onOpen={onOpenRecipe}
                onToggleFavorite={onToggleFavorite}
                onShareToast={onShareToast}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
