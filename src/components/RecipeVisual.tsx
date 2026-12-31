import React, { useState } from 'react';
import { Recipe } from '../types';
import { countryCodeToFlag } from '../lib/flags';

interface RecipeVisualProps {
  recipe: Recipe;
  lowDataMode?: boolean;
  className?: string;
  aspectClass?: string;
}

const MotifSvg: React.FC<{ motif: Recipe['plateTheme']['motif']; color: string }> = ({
  motif,
  color,
}) => {
  switch (motif) {
    case 'pot':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14 opacity-80" fill="none" stroke={color} strokeWidth="2.2">
          <path d="M18 36h44v18c0 9-8 14-22 14s-22-5-22-14V36z" />
          <path d="M14 36h52M30 26c0-4 2-6 2-10M40 24c0-4 2-6 2-10M50 26c0-4 2-6 2-10" strokeLinecap="round" />
          <path d="M12 42h6M62 42h6" strokeLinecap="round" />
        </svg>
      );
    case 'bowl':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14 opacity-80" fill="none" stroke={color} strokeWidth="2.2">
          <path d="M14 36h52c-2 18-12 26-26 26S16 54 14 36z" />
          <path d="M28 62h24M24 22l32 10M30 16l28 9" strokeLinecap="round" />
        </svg>
      );
    case 'cup':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14 opacity-80" fill="none" stroke={color} strokeWidth="2.2">
          <path d="M22 30h32v18c0 10-7 16-16 16s-16-6-16-16V30z" />
          <path d="M54 34h4c5 0 8 3 8 7s-3 7-8 7h-4M32 22c0-4 2-5 2-9M44 22c0-4 2-5 2-9" strokeLinecap="round" />
        </svg>
      );
    case 'bread':
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14 opacity-80" fill="none" stroke={color} strokeWidth="2.2">
          <ellipse cx="40" cy="42" rx="28" ry="18" />
          <circle cx="30" cy="39" r="1.5" fill={color} />
          <circle cx="42" cy="35" r="1.5" fill={color} />
          <circle cx="51" cy="44" r="1.5" fill={color} />
          <circle cx="36" cy="48" r="1.5" fill={color} />
          <circle cx="44" cy="43" r="1.2" fill={color} />
          <circle cx="26" cy="46" r="1.2" fill={color} />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 80 80" className="w-14 h-14 opacity-80" fill="none" stroke={color} strokeWidth="2.2">
          <circle cx="40" cy="40" r="24" />
          <circle cx="40" cy="40" r="15" opacity="0.65" />
          <path d="M28 40c4-4 8-4 12 0s8 4 12 0" strokeLinecap="round" />
        </svg>
      );
  }
};

export const RecipeVisual: React.FC<RecipeVisualProps> = ({
  recipe,
  lowDataMode = false,
  className = '',
  aspectClass = 'aspect-[4/3]',
}) => {
  const [imgError, setImgError] = useState(false);

  if (recipe.imageUrl && !imgError && !lowDataMode) {
    return (
      <div className={`relative overflow-hidden bg-neutral-100 dark:bg-neutral-900 ${aspectClass} ${className}`}>
        <img
          src={recipe.imageUrl}
          alt={`${recipe.title} — ${recipe.countryName}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden p-5 ${aspectClass} ${className}`}
      style={{
        background: `linear-gradient(145deg, ${recipe.plateTheme.bgFrom} 0%, ${recipe.plateTheme.bgTo} 100%)`,
      }}
    >
      <div className="flex items-start justify-between">
        <span
          className="font-mono text-[11px] tracking-[0.18em] uppercase opacity-85"
          style={{ color: recipe.plateTheme.accent }}
        >
          {countryCodeToFlag(recipe.countryCode)} {recipe.countryCode} / {recipe.category}
        </span>
        {lowDataMode && recipe.imageUrl && (
          <span
            className="text-[10px] tracking-wide uppercase opacity-75"
            style={{ color: recipe.plateTheme.accent }}
          >
            Low Data
          </span>
        )}
      </div>

      <div className="my-auto flex items-center justify-center py-2">
        <MotifSvg motif={recipe.plateTheme.motif} color={recipe.plateTheme.accent} />
      </div>

      <div>
        <div
          className="font-serif text-xl leading-tight font-medium tracking-tight"
          style={{ color: recipe.plateTheme.accent }}
        >
          {recipe.nativeTitle ?? recipe.title}
        </div>
        <div
          className="mt-1 text-xs opacity-75"
          style={{ color: recipe.plateTheme.accent }}
        >
          {recipe.countryName}
        </div>
      </div>
    </div>
  );
};
