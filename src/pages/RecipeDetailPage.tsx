import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarPlus,
  Check,
  ChefHat,
  Flag,
  Globe,
  Heart,
  Printer,
  Share2,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { LanguageConfig, Recipe, RecipeReview, ServiceStatus } from '../types';
import { TranslationStrings } from '../i18n/languages';
import { RecipeVisual } from '../components/RecipeVisual';
import { CookingModeModal } from '../components/CookingModeModal';
import { MomsVoicePanel } from '../components/MomsVoicePanel';
import { CookingVideosSection } from '../components/CookingVideosSection';
import { countryCodeToFlag } from '../lib/flags';

interface TranslatedRecipePayload {
  title: string;
  summary: string;
  culturalHistory: string;
  ingredients: { name: string; unit: string; notes: string }[];
  instructions: string[];
  tips: string[];
  commonMistakes: string[];
  foodSafety: string;
}

interface RecipeDetailPageProps {
  recipe: Recipe;
  t: TranslationStrings;
  language: LanguageConfig;
  isFavorite: boolean;
  isCooked: boolean;
  lowDataMode: boolean;
  reviews: RecipeReview[];
  serviceStatus: ServiceStatus | null;
  authorDefaultName: string;
  onBack: () => void;
  onOpenCountry: (code: string) => void;
  onToggleFavorite: (id: string) => void;
  onAddReview: (recipeId: string, authorName: string, rating: number, comment: string) => void;
  onReportReview: (reviewId: string, label: string) => void;
  onMarkCooked: (recipe: Recipe) => void;
  onAddToMealPlan: (recipeId: string) => void;
  onOpenHelperWithRecipe: (recipe: Recipe) => void;
  onStartCompanion?: (recipe: Recipe) => void;
}

export const RecipeDetailPage: React.FC<RecipeDetailPageProps> = ({
  recipe,
  t,
  language,
  isFavorite,
  isCooked,
  lowDataMode,
  reviews,
  serviceStatus,
  authorDefaultName,
  onBack,
  onOpenCountry,
  onToggleFavorite,
  onAddReview,
  onReportReview,
  onMarkCooked,
  onAddToMealPlan,
  onOpenHelperWithRecipe,
  onStartCompanion,
}) => {
  const [servings, setServings] = useState(recipe.servings);
  const [cookingOpen, setCookingOpen] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState<string | null>(null);
  const [translated, setTranslated] = useState<TranslatedRecipePayload | null>(null);
  const [translating, setTranslating] = useState(false);
  const [translateError, setTranslateError] = useState<string | null>(null);

  const [reviewAuthor, setReviewAuthor] = useState(authorDefaultName || '');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const scale = servings / recipe.servings;
  const recipeReviews = useMemo(
    () => reviews.filter((r) => r.recipeId === recipe.id),
    [reviews, recipe.id]
  );
  const avgRating = useMemo(() => {
    if (recipeReviews.length === 0) return 0;
    return recipeReviews.reduce((s, r) => s + r.rating, 0) / recipeReviews.length;
  }, [recipeReviews]);

  const handleShare = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${recipe.title} — Mom’s Hand`,
          text: recipe.summary,
          url,
        });
      } else {
        await navigator.clipboard.writeText(`${recipe.title} (${recipe.countryName}) — ${url}`);
        setCopiedNotice('Recipe link copied');
        window.setTimeout(() => setCopiedNotice(null), 2500);
      }
    } catch {
      setCopiedNotice('Share canceled');
      window.setTimeout(() => setCopiedNotice(null), 1800);
    }
  };

  const handleTranslate = async () => {
    if (language.code === 'en' && !translated) {
      setTranslateError('Select another language in the menu first to translate this recipe.');
      return;
    }
    setTranslateError(null);
    setTranslating(true);
    try {
      const res = await fetch('/api/ai/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetLanguage: language.aiName,
          recipe: {
            title: recipe.title,
            summary: recipe.summary,
            culturalHistory: recipe.culturalHistory,
            ingredients: recipe.ingredients.map((i) => ({
              name: i.name,
              unit: i.unit,
              notes: i.notes ?? '',
            })),
            instructions: recipe.instructions.map((s) => s.instruction),
            tips: recipe.tips,
            commonMistakes: recipe.commonMistakes,
            foodSafety: recipe.foodSafety,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTranslateError(
          data.message || 'Live translation unavailable. Showing original recipe.'
        );
        return;
      }
      setTranslated(data.translated);
    } catch {
      setTranslateError('Could not reach translation service. Showing original recipe.');
    } finally {
      setTranslating(false);
    }
  };

  const displayTitle = translated?.title ?? recipe.title;
  const displaySummary = translated?.summary ?? recipe.summary;
  const displayHistory = translated?.culturalHistory ?? recipe.culturalHistory;
  const displayTips = translated?.tips ?? recipe.tips;
  const displayMistakes = translated?.commonMistakes ?? recipe.commonMistakes;
  const displaySafety = translated?.foodSafety ?? recipe.foodSafety;

  return (
    <article className="space-y-12 pb-24">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm text-neutral-600 hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-neutral-100"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleFavorite(recipe.id)}
            className={`inline-flex h-10 items-center gap-2 rounded-lg border px-3.5 text-xs font-medium transition ${
              isFavorite
                ? 'border-neutral-950 bg-neutral-950 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-950'
                : 'border-neutral-300 hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${isFavorite ? 'fill-current' : ''}`} />
            {isFavorite ? t.saved : t.favorite}
          </button>

          <button
            type="button"
            onClick={() => onAddToMealPlan(recipe.id)}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-neutral-300 px-3.5 text-xs font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
          >
            <CalendarPlus className="h-3.5 w-3.5" />
            Plan meal
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-neutral-300 px-3.5 text-xs font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
          >
            <Share2 className="h-3.5 w-3.5" />
            {copiedNotice ?? t.share}
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-neutral-300 px-3.5 text-xs font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
          >
            <Printer className="h-3.5 w-3.5" />
            {t.print}
          </button>
        </div>
      </div>

      {/* Hero Header */}
      <section className="grid items-stretch gap-8 lg:grid-cols-12">
        <div className="overflow-hidden rounded-3xl border border-neutral-200 lg:col-span-7 dark:border-neutral-800">
          <RecipeVisual recipe={recipe} lowDataMode={lowDataMode} aspectClass="aspect-[4/3] lg:h-full lg:aspect-auto min-h-[280px]" />
        </div>

        <div className="flex flex-col justify-between lg:col-span-5">
          <div>
            <button
              type="button"
              onClick={() => onOpenCountry(recipe.countryCode)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-neutral-500 underline-offset-4 hover:text-neutral-950 hover:underline dark:text-neutral-400 dark:hover:text-neutral-100"
            >
              <span aria-hidden="true">{countryCodeToFlag(recipe.countryCode)}</span>
              <span>
                {recipe.countryName} · {recipe.continent}
              </span>
            </button>
            <h1 className="mt-2 font-serif text-4xl font-medium tracking-tight sm:text-5xl">
              {displayTitle}
            </h1>
            {recipe.nativeTitle && (
              <p className="mt-1 text-lg text-neutral-500 dark:text-neutral-400">
                {recipe.nativeTitle}
              </p>
            )}
            <p className="mt-4 text-sm leading-relaxed text-neutral-600 dark:text-neutral-300">
              {displaySummary}
            </p>

            {/* Unboxed Metadata Grid */}
            <dl className="mt-6 grid grid-cols-2 gap-y-4 border-y border-neutral-200 py-5 text-sm dark:border-neutral-800">
              <div>
                <dt className="text-xs text-neutral-500 dark:text-neutral-400">Prep / Cook</dt>
                <dd className="mt-0.5 font-mono tabular-nums">
                  {recipe.prepMinutes}m / {recipe.cookMinutes}m
                </dd>
              </div>
              <div>
                <dt className="text-xs text-neutral-500 dark:text-neutral-400">Difficulty</dt>
                <dd className="mt-0.5">{recipe.difficulty}</dd>
              </div>
              <div>
                <dt className="text-xs text-neutral-500 dark:text-neutral-400">Category / Season</dt>
                <dd className="mt-0.5">
                  {recipe.category} · {recipe.season}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-neutral-500 dark:text-neutral-400">Community rating</dt>
                <dd className="mt-0.5 font-mono tabular-nums">
                  {recipeReviews.length > 0
                    ? `${avgRating.toFixed(1)} / 5 (${recipeReviews.length})`
                    : 'Be first to rate'}
                </dd>
              </div>
            </dl>

            <p className="mt-4 text-xs text-neutral-500 dark:text-neutral-400">
              {recipe.dietaryTags.join(' · ')}
            </p>
          </div>

          <div className="no-print mt-6 space-y-2.5">
            <button
              type="button"
              onClick={() => setCookingOpen(true)}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-neutral-950 text-sm font-medium text-white transition hover:opacity-90 dark:bg-neutral-100 dark:text-neutral-950"
            >
              <ChefHat className="h-4 w-4" />
              {t.startCookingMode}
            </button>

            {onStartCompanion && (
              <button
                type="button"
                onClick={() => onStartCompanion(recipe)}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-neutral-950 text-xs font-medium text-neutral-950 transition hover:bg-neutral-100 dark:border-neutral-200 dark:text-neutral-50 dark:hover:bg-neutral-900"
              >
                <Sparkles className="h-4 w-4" />
                Start AI Cooking Companion (Voice & Q&A)
              </button>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => onMarkCooked(recipe)}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-neutral-300 px-3 text-xs font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
              >
                <Check className="h-4 w-4" />
                {isCooked ? 'Stamped in Passport' : t.markCooked}
              </button>

              {translated ? (
                <button
                  type="button"
                  onClick={() => setTranslated(null)}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-neutral-300 px-3 text-xs font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
                >
                  <Globe className="h-4 w-4" />
                  {t.showOriginal}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleTranslate}
                  disabled={translating}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-neutral-300 px-3 text-xs font-medium hover:bg-neutral-100 disabled:opacity-50 dark:border-neutral-700 dark:hover:bg-neutral-900"
                >
                  <Globe className="h-4 w-4" />
                  {translating ? 'Translating...' : `${t.translateRecipe} (${language.nativeName})`}
                </button>
              )}
            </div>

            {translateError && (
              <p className="text-xs text-neutral-600 dark:text-neutral-400">
                {translateError}
              </p>
            )}
            {!serviceStatus?.aiConfigured && language.code !== 'en' && !translateError && (
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {t.languageNotice}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Allergy Warnings */}
      {recipe.allergens.length > 0 && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/35 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-medium">Allergen notice</p>
            <p className="mt-0.5 text-xs leading-relaxed">
              Contains or traditionally includes: <strong>{recipe.allergens.join(', ')}</strong>. Check exact ingredient labels and consider safe substitutions listed below.
            </p>
          </div>
        </div>
      )}

      {/* Mom's Voice AI Cooking Assistant */}
      <section className="no-print">
        <MomsVoicePanel
          recipe={recipe}
          language={language}
          translatedIngredients={translated?.ingredients?.map((i) => i.name)}
          translatedInstructions={translated?.instructions}
        />
      </section>

      {/* Cultural Story */}
      <section className="max-w-3xl border-b border-neutral-200 pb-10 dark:border-neutral-800">
        <h2 className="font-serif text-2xl font-medium">{t.culturalStory}</h2>
        <p className="mt-3 text-base leading-relaxed text-neutral-700 dark:text-neutral-300">
          {displayHistory}
        </p>
        <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
          Origin record: {recipe.sourceLabel ?? 'Editorial World Kitchen Collection'}
        </p>
      </section>

      {/* Ingredients + Instructions Split */}
      <section className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-3 dark:border-neutral-800">
            <h2 className="font-serif text-2xl font-medium">{t.ingredients}</h2>
            <div className="flex items-center gap-2 text-xs">
              <span className="text-neutral-500">{t.servings}</span>
              <button
                type="button"
                onClick={() => setServings((s) => Math.max(1, s - 1))}
                className="h-8 w-8 rounded-md border border-neutral-300 hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
              >
                -
              </button>
              <span className="w-6 text-center font-mono tabular-nums">{servings}</span>
              <button
                type="button"
                onClick={() => setServings((s) => Math.min(24, s + 1))}
                className="h-8 w-8 rounded-md border border-neutral-300 hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
              >
                +
              </button>
            </div>
          </div>

          <ul className="mt-4 divide-y divide-neutral-200 dark:divide-neutral-800">
            {recipe.ingredients.map((item, idx) => {
              const tItem = translated?.ingredients?.[idx];
              const scaled = Math.round(item.amount * scale * 100) / 100;
              return (
                <li key={idx} className="flex items-start justify-between gap-4 py-3 text-sm">
                  <div>
                    <p className="text-neutral-900 dark:text-neutral-100">
                      {tItem?.name || item.name}
                    </p>
                    {(tItem?.notes || item.notes) && (
                      <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                        {tItem?.notes || item.notes}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 font-mono text-xs tabular-nums text-neutral-600 dark:text-neutral-300">
                    {scaled} {tItem?.unit || item.unit}
                  </span>
                </li>
              );
            })}
          </ul>

          <p className="mt-4 text-xs text-neutral-500 dark:text-neutral-400">
            Budget tier: {recipe.estimatedBudgetTier}. Ingredient prices vary significantly by location and season—never rely on estimates as guaranteed local store prices.
          </p>

          <button
            type="button"
            onClick={() => onOpenHelperWithRecipe(recipe)}
            className="no-print mt-5 w-full rounded-xl border border-neutral-300 py-2.5 text-xs font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
          >
            Ask Mom’s Helper about this recipe
          </button>
        </div>

        <div className="lg:col-span-7">
          <h2 className="border-b border-neutral-200 pb-3 font-serif text-2xl font-medium dark:border-neutral-800">
            {t.instructions}
          </h2>
          <ol className="mt-5 space-y-6">
            {recipe.instructions.map((step, idx) => (
              <li key={idx} className="flex gap-4">
                <span className="font-mono text-xs font-medium tabular-nums text-neutral-400 pt-1">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <div className="flex-1">
                  <p className="text-base leading-relaxed text-neutral-800 dark:text-neutral-200">
                    {translated?.instructions?.[idx] || step.instruction}
                  </p>
                  {step.timerMinutes && (
                    <p className="mt-1 font-mono text-xs text-neutral-500">
                      Timer suggestion: {step.timerMinutes} min
                    </p>
                  )}
                  {step.safetyNote && (
                    <p className="mt-2 text-xs text-neutral-600 dark:text-neutral-400">
                      Safety: {step.safetyNote}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-8 flex items-start gap-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-5 text-sm dark:border-neutral-800 dark:bg-neutral-900/60">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <h3 className="font-medium">{t.foodSafety}</h3>
              <p className="mt-1 text-xs leading-relaxed text-neutral-600 dark:text-neutral-300">
                {displaySafety}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Substitutions + Tips */}
      <section className="grid gap-10 border-t border-neutral-200 pt-10 lg:grid-cols-2 dark:border-neutral-800">
        <div>
          <h2 className="font-serif text-2xl font-medium">{t.substitutions}</h2>
          <div className="mt-4 divide-y divide-neutral-200 dark:divide-neutral-800">
            {recipe.substitutions.map((sub, i) => (
              <div key={i} className="py-4 text-sm">
                <p className="font-medium">
                  {sub.ingredient} → {sub.alternative}
                </p>
                <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">
                  Flavor: {sub.flavorEffect}
                </p>
                <p className="mt-0.5 text-xs text-neutral-600 dark:text-neutral-400">
                  Texture: {sub.textureEffect} · Tip: {sub.prepAdjustment}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <div>
            <h2 className="font-serif text-2xl font-medium">{t.tipsAndMistakes}</h2>
            <ul className="mt-3 space-y-2 text-sm text-neutral-700 dark:text-neutral-300">
              {displayTips.map((tip, i) => (
                <li key={i}>— {tip}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-semibold">Common mistakes to avoid</h3>
            <ul className="mt-2 space-y-2 text-sm text-neutral-600 dark:text-neutral-400">
              {displayMistakes.map((m, i) => (
                <li key={i}>— {m}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Cooking Tutorial Videos */}
      <CookingVideosSection recipe={recipe} serviceStatus={serviceStatus} />

      {/* Ratings, Reviews & Comments */}
      <section className="no-print border-t border-neutral-200 pt-10 dark:border-neutral-800">
        <h2 className="font-serif text-2xl font-medium">
          Reviews & community notes ({recipeReviews.length})
        </h2>
        <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
          Reviews are saved locally in this browser because a cloud database is not connected. No fake reviews are preloaded.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!reviewComment.trim()) return;
            onAddReview(
              recipe.id,
              reviewAuthor.trim() || 'Home Cook',
              reviewRating,
              reviewComment.trim()
            );
            setReviewComment('');
          }}
          className="mt-6 max-w-2xl space-y-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-5 dark:border-neutral-800 dark:bg-neutral-900/50"
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={reviewAuthor}
              onChange={(e) => setReviewAuthor(e.target.value)}
              placeholder="Your name"
              className="h-10 rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
            />
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setReviewRating(n)}
                  aria-label={`Rate ${n} stars`}
                  className="p-1"
                >
                  <Star
                    className={`h-5 w-5 ${
                      n <= reviewRating
                        ? 'fill-neutral-950 text-neutral-950 dark:fill-neutral-100 dark:text-neutral-100'
                        : 'text-neutral-400'
                    }`}
                  />
                </button>
              ))}
              <span className="ms-2 text-xs text-neutral-500">{reviewRating}/5</span>
            </div>
          </div>
          <textarea
            value={reviewComment}
            onChange={(e) => setReviewComment(e.target.value)}
            rows={3}
            placeholder="Share how this dish turned out, adjustments you made, or family memories..."
            className="w-full rounded-lg border border-neutral-300 bg-white p-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
          />
          <button
            type="submit"
            className="h-10 rounded-lg bg-neutral-950 px-5 text-xs font-medium text-white dark:bg-neutral-100 dark:text-neutral-950"
          >
            Post review
          </button>
        </form>

        <div className="mt-6 max-w-2xl divide-y divide-neutral-200 dark:divide-neutral-800">
          {recipeReviews.map((rev) => (
            <div key={rev.id} className="py-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-neutral-500">
                  <span className="font-medium text-neutral-950 dark:text-neutral-100">
                    {rev.authorName}
                  </span>
                  <span>·</span>
                  <span className="tabular-nums">{rev.rating}/5</span>
                  <span>·</span>
                  <span>{rev.createdAt}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onReportReview(rev.id, `${rev.authorName}: ${rev.comment.slice(0, 40)}`)}
                  className="inline-flex items-center gap-1 text-xs text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100"
                >
                  <Flag className="h-3 w-3" />
                  Report
                </button>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-neutral-700 dark:text-neutral-300">
                {rev.comment}
              </p>
            </div>
          ))}
        </div>
      </section>

      {cookingOpen && (
        <CookingModeModal
          recipe={recipe}
          initialServings={servings}
          initialLanguage={language.code}
          translatedSteps={translated?.instructions}
          translatedIngredients={translated?.ingredients?.map((i) => i.name)}
          onClose={() => setCookingOpen(false)}
          onComplete={() => onMarkCooked(recipe)}
        />
      )}
    </article>
  );
};
