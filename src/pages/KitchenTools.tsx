import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Camera,
  CheckCircle2,
  Shuffle,
  Upload,
  X,
} from 'lucide-react';
import {
  Continent,
  DietaryTag,
  DifficultyLevel,
  LanguageConfig,
  Recipe,
  ServiceStatus,
} from '../types';
import { CONTINENTS } from '../data/countries';
import { CONVERTER_UNITS, SUBSTITUTION_GUIDE } from '../data/seedContent';
import { RecipeCard } from '../components/RecipeCard';

/* 1. What's in My Kitchen? */
export const PantryMatcherView: React.FC<{
  recipes: Recipe[];
  favorites: string[];
  lowDataMode: boolean;
  onOpenRecipe: (id: string) => void;
  onToggleFavorite: (id: string) => void;
}> = ({ recipes, favorites, lowDataMode, onOpenRecipe, onToggleFavorite }) => {
  const [input, setInput] = useState('');
  const [pantry, setPantry] = useState<string[]>(['onion', 'garlic', 'oil', 'chickpea', 'tomato']);

  const quickStaples = [
    'onion',
    'garlic',
    'tomato',
    'chickpea',
    'lentil',
    'rice',
    'chicken',
    'egg',
    'ginger',
    'berbere',
    'teff',
    'olive oil',
    'pasta',
    'spinach',
    'black beans',
    'peanut',
  ];

  const addItem = (raw: string) => {
    const clean = raw.trim().toLowerCase();
    if (!clean || pantry.includes(clean)) return;
    setPantry((prev) => [...prev, clean]);
    setInput('');
  };

  const matches = useMemo(() => {
    if (pantry.length === 0) return [];
    return recipes
      .map((recipe) => {
        const matched: string[] = [];
        const missing: string[] = [];
        for (const ing of recipe.ingredients) {
          const lower = ing.name.toLowerCase();
          if (pantry.some((p) => lower.includes(p))) {
            matched.push(ing.name);
          } else {
            missing.push(ing.name);
          }
        }
        const pct = Math.round((matched.length / Math.max(1, recipe.ingredients.length)) * 100);
        return { recipe, matched, missing, pct };
      })
      .filter((m) => m.matched.length > 0)
      .sort((a, b) => b.pct - a.pct || a.missing.length - b.missing.length);
  }, [recipes, pantry]);

  return (
    <div className="space-y-10 pb-20">
      <header className="border-b border-neutral-200 pb-6 dark:border-neutral-800">
        <p className="text-xs text-neutral-500">Zero food waste · Prioritizes available ingredients</p>
        <h1 className="mt-1 font-serif text-4xl font-medium">What’s in My Kitchen?</h1>
        <p className="mt-2 max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">
          Enter ingredients already in your pantry or refrigerator to see which traditional meals you can make right now and what is still missing.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            addItem(input);
          }}
          className="mt-6 flex max-w-lg gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type an ingredient (e.g., lentils, eggs, berbere)..."
            className="h-11 flex-1 rounded-xl border border-neutral-300 bg-white px-4 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />
          <button
            type="submit"
            className="h-11 rounded-xl bg-neutral-950 px-5 text-sm font-medium text-white dark:bg-neutral-100 dark:text-neutral-950"
          >
            Add
          </button>
        </form>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {quickStaples.map((st) => {
            const active = pantry.includes(st);
            return (
              <button
                key={st}
                type="button"
                onClick={() =>
                  active ? setPantry((p) => p.filter((x) => x !== st)) : addItem(st)
                }
                className={`rounded-lg px-3 py-1.5 text-xs transition ${
                  active
                    ? 'bg-neutral-950 text-white dark:bg-neutral-100 dark:text-neutral-950'
                    : 'border border-neutral-200 text-neutral-700 hover:bg-neutral-100 dark:border-neutral-800 dark:text-neutral-300 dark:hover:bg-neutral-900'
                }`}
              >
                {st}
              </button>
            );
          })}
        </div>

        {pantry.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-neutral-500">Your kitchen:</span>
            {pantry.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setPantry((p) => p.filter((x) => x !== item))}
                className="inline-flex items-center gap-1 rounded-md border border-neutral-300 px-2 py-1 hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
              >
                {item}
                <X className="h-3 w-3" />
              </button>
            ))}
            <button
              type="button"
              onClick={() => setPantry([])}
              className="ms-2 underline underline-offset-4 text-neutral-500"
            >
              Clear all
            </button>
          </div>
        )}
      </header>

      <div className="space-y-8">
        {matches.length === 0 ? (
          <p className="text-sm text-neutral-500">
            Add at least one ingredient above to see matching dishes.
          </p>
        ) : (
          matches.map(({ recipe, matched, missing, pct }) => (
            <div
              key={recipe.id}
              className="grid gap-6 rounded-2xl border border-neutral-200 p-5 md:grid-cols-12 dark:border-neutral-800"
            >
              <div className="md:col-span-4">
                <RecipeCard
                  recipe={recipe}
                  isFavorite={favorites.includes(recipe.id)}
                  lowDataMode={lowDataMode}
                  onOpen={onOpenRecipe}
                  onToggleFavorite={onToggleFavorite}
                />
              </div>
              <div className="flex flex-col justify-between md:col-span-8">
                <div>
                  <p className="font-mono text-xs text-neutral-500 tabular-nums">
                    {pct}% match · {matched.length} available · {missing.length} missing
                  </p>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    <div>
                      <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                        Ingredients you have
                      </h3>
                      <ul className="mt-2 space-y-1 text-xs text-neutral-700 dark:text-neutral-300">
                        {matched.map((m, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                            <span>{m}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h3 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
                        Missing ingredients
                      </h3>
                      <ul className="mt-2 space-y-1 text-xs text-neutral-500 dark:text-neutral-400">
                        {missing.length === 0 ? (
                          <li>Nothing missing — ready to cook!</li>
                        ) : (
                          missing.map((m, i) => <li key={i}>— {m}</li>)
                        )}
                      </ul>
                    </div>
                  </div>
                </div>
                <div className="mt-5">
                  <button
                    type="button"
                    onClick={() => onOpenRecipe(recipe.id)}
                    className="inline-flex h-10 items-center gap-2 rounded-lg bg-neutral-950 px-4 text-xs font-medium text-white dark:bg-neutral-100 dark:text-neutral-950"
                  >
                    Open recipe
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

/* 2. Snap & Cook */
interface SnapResult {
  photoType: string;
  possibleDishes: { name: string; origin: string; likelihood: string; description: string }[];
  detectedIngredients: string[];
  suggestedMeals: { title: string; whyItFits: string; prepTime: string }[];
  uncertaintyNote: string;
}

export const SnapAndCookView: React.FC<{
  language: LanguageConfig;
  serviceStatus: ServiceStatus | null;
  onOpenStatus: () => void;
}> = ({ language, serviceStatus, onOpenStatus }) => {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState('image/jpeg');
  const [result, setResult] = useState<SnapResult | null>(null);
  const [correction, setCorrection] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = (file?: File) => {
    if (!file) return;
    setMimeType(file.type || 'image/jpeg');
    setResult(null);
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      setImagePreview(String(reader.result));
    };
    reader.readAsDataURL(file);
  };

  const analyze = async (correctionNote?: string) => {
    if (!imagePreview) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/snap-cook', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: imagePreview,
          mimeType,
          language: language.aiName,
          userCorrection: correctionNote || '',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Image recognition is currently unavailable.');
        return;
      }
      setResult(data.result);
    } catch {
      setError('Network error analyzing photo. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-8 pb-20">
      <header className="border-b border-neutral-200 pb-6 dark:border-neutral-800">
        <p className="text-xs text-neutral-500">Multimodal vision recognition · User-correctable</p>
        <h1 className="mt-1 font-serif text-4xl font-medium">Snap & Cook</h1>
        <p className="mt-2 max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">
          Photograph raw ingredients or a finished dish to identify what is on your counter and explore matching meals. Correct any mistake below to refine the result.
        </p>
      </header>

      {!serviceStatus?.snapCookConfigured && (
        <div className="flex items-start gap-3 rounded-2xl border border-neutral-300 bg-neutral-50 p-4 text-sm dark:border-neutral-700 dark:bg-neutral-900">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-medium">Image recognition AI requires server setup</p>
            <p className="mt-0.5 text-xs text-neutral-600 dark:text-neutral-400">
              GEMINI_API_KEY is not configured. You can upload and preview photos here, and once the key is added, live recognition will run automatically.
            </p>
            <button type="button" onClick={onOpenStatus} className="mt-1 text-xs underline underline-offset-4">
              View external configuration status
            </button>
          </div>
        </div>
      )}

      <div className="grid gap-8 md:grid-cols-2">
        <div className="space-y-4">
          <label className="flex min-h-[260px] cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-neutral-400 bg-neutral-50 p-6 text-center transition hover:bg-neutral-100 dark:border-neutral-700 dark:bg-neutral-900/50 dark:hover:bg-neutral-900">
            {imagePreview ? (
              <img
                src={imagePreview}
                alt="Uploaded food preview"
                className="max-h-72 w-full rounded-xl object-contain"
              />
            ) : (
              <>
                <Camera className="h-8 w-8 text-neutral-500" />
                <p className="mt-3 text-sm font-medium">Take a photo or upload an image</p>
                <p className="mt-1 text-xs text-neutral-500">JPEG, PNG, or WebP up to 6 MB</p>
              </>
            )}
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => handleFile(e.target.files?.[0])}
              className="hidden"
            />
          </label>

          <div className="flex gap-2">
            <label className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border border-neutral-300 text-xs font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900">
              <Upload className="h-4 w-4" />
              Choose photo
              <input
                type="file"
                accept="image/*"
                onChange={(e) => handleFile(e.target.files?.[0])}
                className="hidden"
              />
            </label>
            <button
              type="button"
              disabled={!imagePreview || loading}
              onClick={() => analyze()}
              className="h-11 flex-1 rounded-xl bg-neutral-950 text-xs font-medium text-white disabled:opacity-40 dark:bg-neutral-100 dark:text-neutral-950"
            >
              {loading ? 'Analyzing...' : 'Identify with AI'}
            </button>
          </div>
          {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
        </div>

        <div className="space-y-5">
          {!result ? (
            <div className="rounded-2xl border border-neutral-200 p-6 text-sm text-neutral-500 dark:border-neutral-800">
              Analysis results will appear here once you submit a clear photo of ingredients or a prepared dish.
            </div>
          ) : (
            <div className="space-y-5">
              <div>
                <p className="text-xs text-neutral-500">Detected type: {result.photoType}</p>
                <p className="mt-1 text-xs italic text-neutral-500">{result.uncertaintyNote}</p>
              </div>

              <div>
                <h2 className="font-serif text-xl font-medium">Possible dishes</h2>
                <div className="mt-2 divide-y divide-neutral-200 dark:divide-neutral-800">
                  {result.possibleDishes.map((d, i) => (
                    <div key={i} className="py-3 text-sm">
                      <p className="font-medium">
                        {d.name} · <span className="font-normal text-neutral-500">{d.origin} ({d.likelihood})</span>
                      </p>
                      <p className="mt-0.5 text-xs text-neutral-600 dark:text-neutral-400">{d.description}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold">Detected ingredients</h3>
                <p className="mt-1 text-sm text-neutral-700 dark:text-neutral-300">
                  {result.detectedIngredients.join(' · ')}
                </p>
              </div>

              <div>
                <h3 className="font-serif text-lg font-medium">Suggested recipes</h3>
                <div className="mt-2 space-y-2">
                  {result.suggestedMeals.map((m, i) => (
                    <div key={i} className="rounded-xl border border-neutral-200 p-3 text-xs dark:border-neutral-800">
                      <p className="font-medium text-neutral-950 dark:text-neutral-50">
                        {m.title} · {m.prepTime}
                      </p>
                      <p className="mt-0.5 text-neutral-600 dark:text-neutral-400">{m.whyItFits}</p>
                    </div>
                  ))}
                </div>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!correction.trim()) return;
                  analyze(correction.trim());
                }}
                className="space-y-2 border-t border-neutral-200 pt-4 dark:border-neutral-800"
              >
                <label className="text-xs font-medium">Spotted an error? Correct identification:</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={correction}
                    onChange={(e) => setCorrection(e.target.value)}
                    placeholder="e.g., This is teff injera and shiro, not crepes..."
                    className="h-10 flex-1 rounded-lg border border-neutral-300 bg-white px-3 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="h-10 rounded-lg border border-neutral-300 px-3 text-xs font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
                  >
                    Re-analyze
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* 3. Explore the World */
export const ExploreWorldView: React.FC<{
  recipes: Recipe[];
  onOpenCountry: (code: string) => void;
  onOpenRecipe: (id: string) => void;
}> = ({ recipes, onOpenCountry, onOpenRecipe }) => {
  const [selectedCont, setSelectedCont] = useState<Continent>('Africa');
  const regionDishes = recipes.filter((r) => r.continent === selectedCont);

  const stories: Record<Continent, { headline: string; note: string }> = {
    Africa: {
      headline: 'Communal platters, fermented grains & aromatic spice blends',
      note: 'From Ethiopia’s shared mesob table of injera, doro wat, and shiro to North African clay tagines and smoky West African party jollof rice.',
    },
    Asia: {
      headline: 'Balance of umami broths, tempered spices & fresh herbs',
      note: 'From slow-simmered Indian dal tadka and clear Tokyo shoyu ramen to vibrant Korean bibimbap and Levantine sesame tahini tables.',
    },
    Europe: {
      headline: 'Olive oil, orchard herbs & regional patient simmers',
      note: 'Village pasta traditions from Italy, crisp herb-packed spinach pies in Greece, and summer Provençal vegetable gardens in France.',
    },
    'North America': {
      headline: 'Heirloom corn, dried chiles & layered hearth traditions',
      note: 'Celebratory Mexican mole poblano and spiced cinnamon rice horchata alongside regional family comfort dishes.',
    },
    'South America': {
      headline: 'Slow-cooked beans, citrus brightness & Sunday gatherings',
      note: 'Hearty Brazilian feijoada brightened with fresh orange slices and vibrant Andean market traditions.',
    },
    Oceania: {
      headline: 'Fresh coastal harvests & sunlit celebrations',
      note: 'Airy berry-crowned pavlova and seasonal multicultural tables across the Pacific.',
    },
  };

  return (
    <div className="space-y-10 pb-20">
      <header className="border-b border-neutral-200 pb-6 dark:border-neutral-800">
        <p className="text-xs text-neutral-500">Interactive cultural food discovery</p>
        <h1 className="mt-1 font-serif text-4xl font-medium">Explore the World</h1>
        <p className="mt-2 max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">
          Choose a continent to step inside its home cooking traditions, staple ingredients, and stories.
        </p>

        <div className="mt-6 flex flex-wrap gap-2">
          {CONTINENTS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setSelectedCont(c)}
              className={`rounded-lg px-4 py-2 text-xs font-medium transition ${
                selectedCont === c
                  ? 'bg-neutral-950 text-white dark:bg-neutral-100 dark:text-neutral-950'
                  : 'border border-neutral-300 hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </header>

      <section className="rounded-3xl border border-neutral-200 bg-neutral-50 p-8 sm:p-10 dark:border-neutral-800 dark:bg-neutral-900/60">
        <p className="font-mono text-xs tracking-widest uppercase text-neutral-500">{selectedCont}</p>
        <h2 className="mt-2 font-serif text-3xl font-medium">{stories[selectedCont].headline}</h2>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
          {stories[selectedCont].note}
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {regionDishes.map((dish) => (
            <div
              key={dish.id}
              className="flex flex-col justify-between rounded-2xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-950"
            >
              <div>
                <button
                  type="button"
                  onClick={() => onOpenCountry(dish.countryCode)}
                  className="text-xs text-neutral-500 underline-offset-4 hover:underline"
                >
                  {dish.countryName}
                </button>
                <h3 className="mt-1 font-serif text-xl font-medium">{dish.title}</h3>
                <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                  {dish.culturalHistory}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenRecipe(dish.id)}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium underline underline-offset-4"
              >
                Explore dish
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

/* 4. Cook on a Budget */
export const BudgetCookView: React.FC<{
  recipes: Recipe[];
  language: LanguageConfig;
  serviceStatus: ServiceStatus | null;
  onOpenRecipe: (id: string) => void;
}> = ({ recipes, language, serviceStatus, onOpenRecipe }) => {
  const [budget, setBudget] = useState(12);
  const [currency, setCurrency] = useState('USD');
  const [region, setRegion] = useState('');
  const [pantryNote, setPantryNote] = useState('');
  const [customPrices, setCustomPrices] = useState<Record<string, string>>({});
  const [aiResult, setAiResult] = useState<{
    disclaimer: string;
    suggestions: { title: string; origin: string; estimatedRange: string; affordableSwaps: string; whyBudgetFriendly: string }[];
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const affordableRecipes = useMemo(
    () => recipes.filter((r) => r.estimatedBudgetTier === 'Low'),
    [recipes]
  );

  const getCustomTotal = (recipe: Recipe) => {
    let sum = 0;
    let entered = 0;
    for (const ing of recipe.ingredients) {
      const key = `${recipe.id}:${ing.name}`;
      const val = parseFloat(customPrices[key] ?? '');
      if (!Number.isNaN(val) && val >= 0) {
        sum += val;
        entered += 1;
      }
    }
    return { sum, entered };
  };

  const askAiBudget = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/budget', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          budget,
          currency,
          region: region || 'General',
          ingredients: pantryNote,
          language: language.aiName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Budget AI is unavailable.');
        return;
      }
      setAiResult(data.result);
    } catch {
      setError('Could not connect to budget advisor.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-10 pb-20">
      <header className="border-b border-neutral-200 pb-6 dark:border-neutral-800">
        <p className="text-xs text-neutral-500">Enter your own local ingredient prices · No guaranteed price claims</p>
        <h1 className="mt-1 font-serif text-4xl font-medium">Cook on a Budget</h1>
        <p className="mt-2 max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">
          Grocery costs differ greatly by city, market, and season. We never present estimated prices as guaranteed local prices—enter the prices you actually pay to calculate your real meal cost.
        </p>

        <div className="mt-6 grid max-w-3xl gap-3 sm:grid-cols-4">
          <input
            type="number"
            min={1}
            value={budget}
            onChange={(e) => setBudget(Number(e.target.value) || 0)}
            placeholder="Budget"
            className="h-11 rounded-xl border border-neutral-300 bg-white px-3 text-sm tabular-nums dark:border-neutral-700 dark:bg-neutral-900"
          />
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="h-11 rounded-xl border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          >
            {['USD', 'ETB', 'EUR', 'GBP', 'KES', 'NGN', 'INR', 'BRL', 'MXN', 'JPY'].map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <input
            type="text"
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            placeholder="Your city or country"
            className="h-11 rounded-xl border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />
          <button
            type="button"
            disabled={loading}
            onClick={askAiBudget}
            className="h-11 rounded-xl bg-neutral-950 px-4 text-xs font-medium text-white disabled:opacity-40 dark:bg-neutral-100 dark:text-neutral-950"
          >
            {loading ? 'Finding...' : serviceStatus?.aiConfigured ? 'Suggest with AI' : 'AI setup needed'}
          </button>
        </div>

        <input
          type="text"
          value={pantryNote}
          onChange={(e) => setPantryNote(e.target.value)}
          placeholder="Optional: ingredients you already have at home (rice, oil, onions)..."
          className="mt-3 h-10 w-full max-w-3xl rounded-xl border border-neutral-300 bg-white px-3 text-xs dark:border-neutral-700 dark:bg-neutral-900"
        />
        {error && <p className="mt-2 text-xs text-neutral-600 dark:text-neutral-400">{error}</p>}
      </header>

      {aiResult && (
        <section className="rounded-2xl border border-neutral-200 bg-neutral-50 p-6 dark:border-neutral-800 dark:bg-neutral-900/50">
          <p className="text-xs italic text-neutral-500">{aiResult.disclaimer}</p>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            {aiResult.suggestions.map((s, i) => (
              <div key={i} className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950">
                <p className="text-xs text-neutral-500">{s.origin} · {s.estimatedRange}</p>
                <h3 className="mt-1 font-serif text-lg font-medium">{s.title}</h3>
                <p className="mt-2 text-xs text-neutral-600 dark:text-neutral-400">{s.whyBudgetFriendly}</p>
                <p className="mt-2 text-xs"><strong>Affordable swaps:</strong> {s.affordableSwaps}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-6">
        <h2 className="font-serif text-2xl font-medium">
          Affordable pantry recipes ({affordableRecipes.length})
        </h2>
        <div className="grid gap-6 lg:grid-cols-2">
          {affordableRecipes.map((r) => {
            const { sum, entered } = getCustomTotal(r);
            return (
              <div key={r.id} className="rounded-2xl border border-neutral-200 p-5 dark:border-neutral-800">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-neutral-500">{r.countryName} · {r.servings} servings</p>
                    <h3 className="mt-0.5 font-serif text-xl font-medium">{r.title}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenRecipe(r.id)}
                    className="shrink-0 text-xs underline underline-offset-4"
                  >
                    Open recipe
                  </button>
                </div>

                <div className="mt-4 space-y-2">
                  <p className="text-xs font-medium text-neutral-500">
                    Enter your local prices ({currency})
                  </p>
                  {r.ingredients.slice(0, 4).map((ing) => {
                    const key = `${r.id}:${ing.name}`;
                    return (
                      <div key={key} className="flex items-center justify-between gap-3 text-xs">
                        <span className="truncate text-neutral-700 dark:text-neutral-300">{ing.name}</span>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={customPrices[key] ?? ''}
                          onChange={(e) =>
                            setCustomPrices((prev) => ({ ...prev, [key]: e.target.value }))
                          }
                          placeholder="0.00"
                          className="h-8 w-24 shrink-0 rounded-md border border-neutral-300 bg-white px-2 text-right font-mono tabular-nums dark:border-neutral-700 dark:bg-neutral-950"
                        />
                      </div>
                    );
                  })}
                </div>
                <p className="mt-4 border-t border-neutral-200 pt-3 font-mono text-xs tabular-nums dark:border-neutral-800">
                  {entered > 0
                    ? `Your entered subtotal (${entered} items): ${sum.toFixed(2)} ${currency} (${(sum / r.servings).toFixed(2)} ${currency}/serving)`
                    : 'Enter prices above to calculate your local cost.'}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

/* 5. Smart Ingredient Substitution */
export const SubstitutionsView: React.FC<{
  language: LanguageConfig;
  serviceStatus: ServiceStatus | null;
}> = ({ language, serviceStatus }) => {
  const [cat, setCat] = useState('All');
  const [query, setQuery] = useState('');
  const [dishContext, setDishContext] = useState('');
  const [aiSub, setAiSub] = useState<{
    original: string;
    substitutes: { name: string; ratio: string; flavorImpact: string; textureImpact: string; preparationTip: string }[];
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cats = ['All', 'Oils', 'Flours', 'Spices', 'Dairy', 'Binders & Acids'];
  const filtered = SUBSTITUTION_GUIDE.filter(
    (item) =>
      (cat === 'All' || item.category === cat) &&
      (!query.trim() ||
        item.original.toLowerCase().includes(query.toLowerCase()) ||
        item.substitute.toLowerCase().includes(query.toLowerCase()))
  );

  const handleAiLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/substitute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ingredient: query.trim(),
          dishContext: dishContext.trim(),
          language: language.aiName,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'AI substitution advisor unavailable.');
        return;
      }
      setAiSub(data.result);
    } catch {
      setError('Could not reach substitution advisor.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-10 pb-20">
      <header className="border-b border-neutral-200 pb-6 dark:border-neutral-800">
        <p className="text-xs text-neutral-500">Oils · Flours · Spices · Dairy · Flavor & texture impacts</p>
        <h1 className="mt-1 font-serif text-4xl font-medium">Smart Ingredient Substitutions</h1>

        <form onSubmit={handleAiLookup} className="mt-6 flex max-w-2xl flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ingredient to replace (e.g., berbere, teff, buttermilk)..."
            className="h-11 flex-1 rounded-xl border border-neutral-300 bg-white px-4 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />
          <input
            type="text"
            value={dishContext}
            onChange={(e) => setDishContext(e.target.value)}
            placeholder="Optional dish name"
            className="h-11 rounded-xl border border-neutral-300 bg-white px-4 text-sm sm:w-44 dark:border-neutral-700 dark:bg-neutral-900"
          />
          <button
            type="submit"
            disabled={loading || !query.trim()}
            className="h-11 shrink-0 rounded-xl bg-neutral-950 px-5 text-xs font-medium text-white disabled:opacity-40 dark:bg-neutral-100 dark:text-neutral-950"
          >
            {loading ? 'Checking...' : serviceStatus?.aiConfigured ? 'Ask AI' : 'Filter list'}
          </button>
        </form>
        {error && <p className="mt-2 text-xs text-neutral-500">{error}</p>}
      </header>

      {aiSub && (
        <section className="rounded-2xl border border-neutral-200 bg-neutral-50 p-6 dark:border-neutral-800 dark:bg-neutral-900/60">
          <h2 className="font-serif text-xl font-medium">AI alternatives for {aiSub.original}</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {aiSub.substitutes.map((s, i) => (
              <div key={i} className="rounded-xl border border-neutral-200 bg-white p-4 text-xs dark:border-neutral-800 dark:bg-neutral-950">
                <p className="text-sm font-medium">{s.name} · <span className="font-mono text-neutral-500">{s.ratio}</span></p>
                <p className="mt-1.5 text-neutral-600 dark:text-neutral-400"><strong>Flavor:</strong> {s.flavorImpact}</p>
                <p className="mt-0.5 text-neutral-600 dark:text-neutral-400"><strong>Texture:</strong> {s.textureImpact}</p>
                <p className="mt-0.5 text-neutral-600 dark:text-neutral-400"><strong>Prep:</strong> {s.preparationTip}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <div className="flex flex-wrap gap-1.5">
        {cats.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCat(c)}
            className={`rounded-lg px-3.5 py-2 text-xs font-medium transition ${
              cat === c
                ? 'bg-neutral-950 text-white dark:bg-neutral-100 dark:text-neutral-950'
                : 'border border-neutral-200 dark:border-neutral-800'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
        {filtered.map((item) => (
          <div key={item.id} className="grid gap-3 py-5 md:grid-cols-12">
            <div className="md:col-span-4">
              <p className="text-xs text-neutral-500">{item.category} · Ratio {item.ratio}</p>
              <h3 className="mt-1 font-serif text-lg font-medium">{item.original}</h3>
            </div>
            <div className="md:col-span-8 space-y-1 text-sm">
              <p className="font-medium">Use instead: {item.substitute}</p>
              <p className="text-xs text-neutral-600 dark:text-neutral-400">Flavor: {item.flavorImpact}</p>
              <p className="text-xs text-neutral-600 dark:text-neutral-400">Texture: {item.textureImpact}</p>
              <p className="text-xs text-neutral-500">Best for: {item.bestFor}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* 6. Surprise Me */
export const SurpriseMeView: React.FC<{
  recipes: Recipe[];
  favorites: string[];
  lowDataMode: boolean;
  onOpenRecipe: (id: string) => void;
  onToggleFavorite: (id: string) => void;
}> = ({ recipes, favorites, lowDataMode, onOpenRecipe, onToggleFavorite }) => {
  const [continent, setContinent] = useState<'Any' | Continent>('Any');
  const [difficulty, setDifficulty] = useState<'Any' | DifficultyLevel>('Any');
  const [diet, setDiet] = useState<'Any' | DietaryTag>('Any');
  const [picked, setPicked] = useState<Recipe | null>(recipes[0] ?? null);

  const spin = () => {
    const pool = recipes.filter(
      (r) =>
        (continent === 'Any' || r.continent === continent) &&
        (difficulty === 'Any' || r.difficulty === difficulty) &&
        (diet === 'Any' || r.dietaryTags.includes(diet))
    );
    if (pool.length === 0) {
      setPicked(null);
      return;
    }
    const next = pool[Math.floor(Math.random() * pool.length)];
    setPicked(next);
  };

  return (
    <div className="max-w-3xl space-y-8 pb-20">
      <header className="border-b border-neutral-200 pb-6 dark:border-neutral-800">
        <p className="text-xs text-neutral-500">Discover something unexpected tonight</p>
        <h1 className="mt-1 font-serif text-4xl font-medium">Surprise Me</h1>
      </header>

      <div className="grid gap-3 sm:grid-cols-4">
        <select
          value={continent}
          onChange={(e) => setContinent(e.target.value as 'Any' | Continent)}
          className="h-11 rounded-xl border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-900"
        >
          <option value="Any">Any continent</option>
          {CONTINENTS.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          value={difficulty}
          onChange={(e) => setDifficulty(e.target.value as 'Any' | DifficultyLevel)}
          className="h-11 rounded-xl border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-900"
        >
          <option value="Any">Any difficulty</option>
          <option value="Beginner">Beginner</option>
          <option value="Intermediate">Intermediate</option>
          <option value="Traditional Craft">Traditional Craft</option>
        </select>
        <select
          value={diet}
          onChange={(e) => setDiet(e.target.value as 'Any' | DietaryTag)}
          className="h-11 rounded-xl border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-900"
        >
          <option value="Any">Any diet</option>
          <option value="Vegetarian">Vegetarian</option>
          <option value="Vegan">Vegan</option>
          <option value="Halal">Halal</option>
          <option value="Gluten-Free">Gluten-Free</option>
          <option value="Budget-Friendly">Budget-Friendly</option>
        </select>
        <button
          type="button"
          onClick={spin}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-neutral-950 text-sm font-medium text-white dark:bg-neutral-100 dark:text-neutral-950"
        >
          <Shuffle className="h-4 w-4" />
          Pick a dish
        </button>
      </div>

      {picked ? (
        <div className="max-w-md">
          <RecipeCard
            recipe={picked}
            isFavorite={favorites.includes(picked.id)}
            lowDataMode={lowDataMode}
            onOpen={onOpenRecipe}
            onToggleFavorite={onToggleFavorite}
          />
        </div>
      ) : (
        <p className="text-sm text-neutral-500">
          No recipe matched all three filters together. Broaden one selection and spin again.
        </p>
      )}
    </div>
  );
};

/* 7. Measurement Converter */
export const ConverterView: React.FC = () => {
  const [amount, setAmount] = useState('1');
  const [fromKey, setFromKey] = useState('cup');
  const [toKey, setToKey] = useState('g');
  const [density, setDensity] = useState('water');

  const densities: Record<string, { label: string; gPerMl: number }> = {
    water: { label: 'Water / Broth / Milk (1.0 g/ml)', gPerMl: 1 },
    flour: { label: 'All-Purpose Flour (0.53 g/ml)', gPerMl: 0.53 },
    teff: { label: 'Whole Teff Flour (0.65 g/ml)', gPerMl: 0.65 },
    sugar: { label: 'Granulated Sugar (0.85 g/ml)', gPerMl: 0.85 },
    oil: { label: 'Cooking Oil (0.92 g/ml)', gPerMl: 0.92 },
    butter: { label: 'Butter / Ghee (0.95 g/ml)', gPerMl: 0.95 },
    berbere: { label: 'Ground Spices / Berbere (0.55 g/ml)', gPerMl: 0.55 },
  };

  const result = useMemo(() => {
    const val = parseFloat(amount);
    if (Number.isNaN(val)) return '—';
    const from = CONVERTER_UNITS.find((u) => u.key === fromKey)!;
    const to = CONVERTER_UNITS.find((u) => u.key === toKey)!;
    const gPerMl = densities[density].gPerMl;

    let inGrams: number;
    if (from.kind === 'weight') {
      inGrams = val * from.toMlOrG;
    } else {
      inGrams = val * from.toMlOrG * gPerMl;
    }

    const out =
      to.kind === 'weight'
        ? inGrams / to.toMlOrG
        : inGrams / gPerMl / to.toMlOrG;

    return out >= 100 ? out.toFixed(1) : out.toFixed(2);
  }, [amount, fromKey, toKey, density]);

  return (
    <div className="max-w-2xl space-y-8 pb-20">
      <header className="border-b border-neutral-200 pb-6 dark:border-neutral-800">
        <p className="text-xs text-neutral-500">Grams · Kilograms · Cups · Tablespoons · Teaspoons</p>
        <h1 className="mt-1 font-serif text-4xl font-medium">Measurement Converter</h1>
      </header>

      <div className="space-y-4 rounded-2xl border border-neutral-200 bg-neutral-50 p-6 dark:border-neutral-800 dark:bg-neutral-900/50">
        <div>
          <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
            Ingredient density (for weight ↔ volume accuracy)
          </label>
          <select
            value={density}
            onChange={(e) => setDensity(e.target.value)}
            className="mt-1.5 h-11 w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
          >
            {Object.entries(densities).map(([k, v]) => (
              <option key={k} value={k}>{v.label}</option>
            ))}
          </select>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label className="text-xs text-neutral-500">Amount</label>
            <input
              type="number"
              step="any"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-neutral-300 bg-white px-3 font-mono text-sm tabular-nums dark:border-neutral-700 dark:bg-neutral-950"
            />
          </div>
          <div>
            <label className="text-xs text-neutral-500">From</label>
            <select
              value={fromKey}
              onChange={(e) => setFromKey(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
            >
              {CONVERTER_UNITS.map((u) => (
                <option key={u.key} value={u.key}>{u.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-neutral-500">To</label>
            <select
              value={toKey}
              onChange={(e) => setToKey(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
            >
              {CONVERTER_UNITS.map((u) => (
                <option key={u.key} value={u.key}>{u.label}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="border-t border-neutral-200 pt-5 dark:border-neutral-800">
          <p className="text-xs text-neutral-500">Converted measurement</p>
          <p className="mt-1 font-mono text-4xl font-medium tabular-nums">
            {result} {toKey}
          </p>
        </div>
      </div>
    </div>
  );
};
