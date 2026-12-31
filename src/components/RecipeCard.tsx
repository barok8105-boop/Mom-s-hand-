import React, { useState } from 'react';
import { Heart, Share2, Volume2, VolumeX } from 'lucide-react';
import { Recipe } from '../types';
import { countryCodeToFlag } from '../lib/flags';
import { RecipeVisual } from './RecipeVisual';

interface RecipeCardProps {
  recipe: Recipe;
  isFavorite: boolean;
  lowDataMode?: boolean;
  onOpen: (recipeId: string) => void;
  onToggleFavorite: (recipeId: string) => void;
  onShareToast?: (msg: string) => void;
  ratingSummary?: { avg: number; count: number };
}

export const RecipeCard: React.FC<RecipeCardProps> = ({
  recipe,
  isFavorite,
  lowDataMode = false,
  onOpen,
  onToggleFavorite,
  onShareToast,
  ratingSummary,
}) => {
  const totalMinutes = recipe.prepMinutes + recipe.cookMinutes;
  const [speaking, setSpeaking] = useState(false);
  const flag = countryCodeToFlag(recipe.countryCode);
  const dietLabel = recipe.dietaryTags.includes('Vegan')
    ? 'Vegan'
    : recipe.dietaryTags.includes('Vegetarian')
    ? 'Vegetarian'
    : null;

  const handleQuickSpeak = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      onShareToast?.('Text-to-speech is not supported on this browser.');
      return;
    }
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(
      `${recipe.title}, from ${recipe.countryName}. ${recipe.summary} Ready in about ${totalMinutes} minutes. ${recipe.ingredients.length} ingredients.`
    );
    utter.rate = 0.95;
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const text = `${flag} ${recipe.title} (${recipe.countryName}) — ${recipe.summary}`;
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title: `${recipe.title} — Mom’s Hand`, text, url });
      } else {
        await navigator.clipboard.writeText(`${text} ${url}`);
        onShareToast?.(`Copied "${recipe.title}" share link`);
      }
    } catch {
      // Ignore canceled share
    }
  };

  return (
    <article className="group flex flex-col">
      <div className="relative overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800">
        <button
          type="button"
          onClick={() => onOpen(recipe.id)}
          className="block w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 dark:focus-visible:ring-white"
        >
          <RecipeVisual recipe={recipe} lowDataMode={lowDataMode} aspectClass="aspect-[4/3]" />
        </button>

        <div className="absolute top-3 right-3 flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleQuickSpeak}
            aria-label={speaking ? `Stop reading ${recipe.title}` : `Listen to ${recipe.title} with Mom's Voice`}
            title={speaking ? 'Stop voice' : "Mom's Voice preview"}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-neutral-900 backdrop-blur-sm transition-transform hover:scale-105 active:scale-95 dark:bg-neutral-950/85 dark:text-neutral-100"
          >
            {speaking ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={handleShare}
            aria-label={`Share ${recipe.title}`}
            title="Share recipe"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-neutral-900 backdrop-blur-sm transition-transform hover:scale-105 active:scale-95 dark:bg-neutral-950/85 dark:text-neutral-100"
          >
            <Share2 className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavorite(recipe.id);
            }}
            aria-label={isFavorite ? `Remove ${recipe.title} from favorites` : `Save ${recipe.title}`}
            title={isFavorite ? 'Saved in favorites' : 'Save to favorites'}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-neutral-900 backdrop-blur-sm transition-transform hover:scale-105 active:scale-95 dark:bg-neutral-950/85 dark:text-neutral-100"
          >
            <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
        </div>
      </div>

      <button
        type="button"
        onClick={() => onOpen(recipe.id)}
        className="mt-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 dark:focus-visible:ring-white"
      >
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-neutral-500 dark:text-neutral-400">
          <span className="inline-flex items-center gap-1">
            <span aria-hidden="true">{flag}</span>
            <span>{recipe.countryName}</span>
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{totalMinutes} min</span>
          <span aria-hidden="true">·</span>
          <span>{recipe.difficulty}</span>
          {dietLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span>{dietLabel}</span>
            </>
          )}
          {ratingSummary && ratingSummary.count > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                {ratingSummary.avg.toFixed(1)} ({ratingSummary.count})
              </span>
            </>
          )}
        </div>
        <h3 className="mt-1 font-serif text-xl font-medium tracking-tight text-neutral-950 transition-opacity group-hover:opacity-75 dark:text-neutral-50">
          {recipe.title}
          {recipe.nativeTitle && (
            <span className="ms-2 font-sans text-sm font-normal text-neutral-500 dark:text-neutral-400">
              {recipe.nativeTitle}
            </span>
          )}
        </h3>
        <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
          {recipe.summary}
        </p>
      </button>
    </article>
  );
};
