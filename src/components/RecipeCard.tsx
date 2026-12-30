import React from 'react';
import { Heart } from 'lucide-react';
import { Recipe } from '../types';
import { RecipeVisual } from './RecipeVisual';

interface RecipeCardProps {
  recipe: Recipe;
  isFavorite: boolean;
  lowDataMode?: boolean;
  onOpen: (recipeId: string) => void;
  onToggleFavorite: (recipeId: string) => void;
  ratingSummary?: { avg: number; count: number };
}

export const RecipeCard: React.FC<RecipeCardProps> = ({
  recipe,
  isFavorite,
  lowDataMode = false,
  onOpen,
  onToggleFavorite,
  ratingSummary,
}) => {
  const totalMinutes = recipe.prepMinutes + recipe.cookMinutes;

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

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(recipe.id);
          }}
          aria-label={isFavorite ? `Remove ${recipe.title} from favorites` : `Save ${recipe.title}`}
          className="absolute top-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-neutral-900 backdrop-blur-sm transition-transform hover:scale-105 active:scale-95 dark:bg-neutral-950/85 dark:text-neutral-100"
        >
          <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
        </button>
      </div>

      <button
        type="button"
        onClick={() => onOpen(recipe.id)}
        className="mt-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-neutral-950 dark:focus-visible:ring-white"
      >
        <div className="flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400">
          <span>{recipe.countryName}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{totalMinutes} min</span>
          <span aria-hidden="true">·</span>
          <span>{recipe.difficulty}</span>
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
