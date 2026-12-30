import React, { useMemo, useState } from 'react';
import { Award, Flag, Globe, Lock, ShieldCheck, Upload } from 'lucide-react';
import {
  CommunityChallenge,
  Continent,
  PassportStamp,
  PersonalRecipe,
  Recipe,
} from '../types';
import { ACHIEVEMENT_BADGES } from '../data/seedContent';
import { COUNTRIES } from '../data/countries';

/* Community Kitchen */
export const CommunityKitchenView: React.FC<{
  challenges: CommunityChallenge[];
  publicRecipes: PersonalRecipe[];
  defaultAuthor: string;
  onAddChallengeEntry: (challengeId: string, author: string, dishName: string, note: string, photoDataUrl?: string) => void;
  onReportItem: (targetType: 'community_recipe' | 'challenge_entry', targetId: string, label: string) => void;
  onNavigateSecretBook: () => void;
}> = ({
  challenges,
  publicRecipes,
  defaultAuthor,
  onAddChallengeEntry,
  onReportItem,
  onNavigateSecretBook,
}) => {
  const [selectedChallengeId, setSelectedChallengeId] = useState(challenges[0]?.id ?? '');
  const [author, setAuthor] = useState(defaultAuthor || '');
  const [dishName, setDishName] = useState('');
  const [note, setNote] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>();

  const approvedPublic = publicRecipes.filter((r) => r.visibility === 'public' && r.status === 'published');

  const handlePhoto = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhotoDataUrl(String(reader.result));
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-12 pb-20">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 pb-6 dark:border-neutral-800">
        <div>
          <p className="text-xs text-neutral-500">Shared meals · Weekly challenges · Moderated space</p>
          <h1 className="mt-1 font-serif text-4xl font-medium">Community Kitchen</h1>
          <p className="mt-2 max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">
            Celebrate dishes cooked in homes everywhere. Email addresses and private profile details are never displayed publicly.
          </p>
        </div>
        <button
          type="button"
          onClick={onNavigateSecretBook}
          className="h-11 rounded-xl bg-neutral-950 px-5 text-xs font-medium text-white dark:bg-neutral-100 dark:text-neutral-950"
        >
          Publish a recipe
        </button>
      </header>

      {/* Guidelines */}
      <div className="flex items-start gap-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-4 text-xs text-neutral-700 dark:border-neutral-800 dark:bg-neutral-900/50 dark:text-neutral-300">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" />
        <p>
          <strong>Community Guidelines & Safety:</strong> Respect every culinary tradition and origin story. Never post private addresses, phone numbers, or personal data of minors. Flag harmful, spam, or unsafe cooking advice using the Report button—our Admin dashboard tracks flagged entries for review.
        </p>
      </div>

      {/* Weekly Cooking Challenges */}
      <section className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <h2 className="font-serif text-2xl font-medium">Weekly Cooking Challenges</h2>
          {challenges.map((ch) => (
            <div key={ch.id} className="rounded-2xl border border-neutral-200 p-5 dark:border-neutral-800">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-neutral-500">
                    {ch.countryFocus} · Deadline {ch.deadline} · {ch.participantsCount + ch.entries.length} cooked entries
                  </p>
                  <h3 className="mt-1 font-serif text-xl font-medium">{ch.title}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedChallengeId(ch.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                    selectedChallengeId === ch.id
                      ? 'bg-neutral-950 text-white dark:bg-neutral-100 dark:text-neutral-950'
                      : 'border border-neutral-300 dark:border-neutral-700'
                  }`}
                >
                  {selectedChallengeId === ch.id ? 'Selected' : 'Join'}
                </button>
              </div>
              <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">{ch.description}</p>

              {ch.entries.length > 0 && (
                <div className="mt-4 divide-y divide-neutral-200 border-t border-neutral-200 pt-2 dark:divide-neutral-800 dark:border-neutral-800">
                  {ch.entries.map((ent) => (
                    <div key={ent.id} className="flex items-start justify-between gap-3 py-3 text-xs">
                      <div className="space-y-1">
                        <p className="font-medium text-neutral-900 dark:text-neutral-100">
                          {ent.dishName} <span className="font-normal text-neutral-500">by {ent.author} · {ent.createdAt}</span>
                        </p>
                        <p className="text-neutral-600 dark:text-neutral-400">{ent.note}</p>
                        {ent.photoDataUrl && (
                          <img src={ent.photoDataUrl} alt={ent.dishName} className="mt-2 h-28 w-40 rounded-lg object-cover" />
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onReportItem('challenge_entry', ent.id, `${ent.dishName} by ${ent.author}`)}
                        className="shrink-0 text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100"
                        aria-label="Report entry"
                      >
                        <Flag className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!dishName.trim() || !selectedChallengeId) return;
            onAddChallengeEntry(
              selectedChallengeId,
              author.trim() || 'Home Cook',
              dishName.trim(),
              note.trim(),
              photoDataUrl
            );
            setDishName('');
            setNote('');
            setPhotoDataUrl(undefined);
          }}
          className="h-fit space-y-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-5 lg:col-span-5 dark:border-neutral-800 dark:bg-neutral-900/50"
        >
          <h3 className="font-serif text-xl font-medium">Share completed meal</h3>
          <input
            type="text"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="First name or kitchen nickname (public)"
            className="h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
          />
          <input
            required
            type="text"
            value={dishName}
            onChange={(e) => setDishName(e.target.value)}
            placeholder="Dish you cooked"
            className="h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
          />
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            placeholder="Share a quick tip or family story..."
            className="w-full rounded-lg border border-neutral-300 bg-white p-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
          />
          <label className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-neutral-300 bg-white text-xs font-medium dark:border-neutral-700 dark:bg-neutral-950">
            <Upload className="h-3.5 w-3.5" />
            {photoDataUrl ? 'Meal photo attached' : 'Upload completed meal photo'}
            <input type="file" accept="image/*" onChange={(e) => handlePhoto(e.target.files?.[0])} className="hidden" />
          </label>
          <button
            type="submit"
            className="h-11 w-full rounded-xl bg-neutral-950 text-sm font-medium text-white dark:bg-neutral-100 dark:text-neutral-950"
          >
            Submit entry
          </button>
        </form>
      </section>

      {/* Approved Public User Recipes */}
      <section className="border-t border-neutral-200 pt-8 dark:border-neutral-800">
        <h2 className="font-serif text-2xl font-medium">
          Published community recipes ({approvedPublic.length})
        </h2>
        {approvedPublic.length === 0 ? (
          <p className="mt-2 text-sm text-neutral-500">
            Public submissions stay queued in the Admin Dashboard for moderation before appearing here.
          </p>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {approvedPublic.map((r) => (
              <div key={r.id} className="rounded-2xl border border-neutral-200 p-4 dark:border-neutral-800">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs text-neutral-500">
                    {r.countryName} · By {r.authorName}
                  </p>
                  <button
                    type="button"
                    onClick={() => onReportItem('community_recipe', r.id, r.title)}
                    className="text-neutral-400 hover:text-neutral-900"
                    aria-label="Report recipe"
                  >
                    <Flag className="h-3.5 w-3.5" />
                  </button>
                </div>
                <h3 className="mt-1 font-serif text-lg font-medium">{r.title}</h3>
                {r.story && <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">{r.story}</p>}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

/* Mom's Kitchen Passport */
export const KitchenPassportView: React.FC<{
  recipes: Recipe[];
  stamps: PassportStamp[];
  personalRecipeCount: number;
  passportPublic: boolean;
  onTogglePrivacy: () => void;
  onAddStamp: (recipe: Recipe, note?: string, photoDataUrl?: string) => void;
  onOpenRecipe: (id: string) => void;
}> = ({
  recipes,
  stamps,
  personalRecipeCount,
  passportPublic,
  onTogglePrivacy,
  onAddStamp,
  onOpenRecipe,
}) => {
  const [selectedRecipeId, setSelectedRecipeId] = useState(recipes[0]?.id ?? '');
  const [note, setNote] = useState('');
  const [photo, setPhoto] = useState<string | undefined>();

  const unlockedCodes = useMemo(() => new Set(stamps.map((s) => s.countryCode)), [stamps]);
  const unlockedContinents = useMemo(() => {
    const set = new Set<Continent>();
    for (const s of stamps) {
      const c = COUNTRIES.find((x) => x.code === s.countryCode);
      if (c) set.add(c.continent);
    }
    return set;
  }, [stamps]);

  const handlePhoto = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhoto(String(reader.result));
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-12 pb-20">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 pb-6 dark:border-neutral-800">
        <div>
          <p className="text-xs text-neutral-500">
            {unlockedCodes.size} countries stamped · {stamps.length} dishes completed
          </p>
          <h1 className="mt-1 font-serif text-4xl font-medium">Mom’s Kitchen Passport</h1>
          <p className="mt-2 max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">
            Collect virtual country stamps as you cook traditional recipes, attach finished dish photos, and celebrate cultural milestones.
          </p>
        </div>

        <button
          type="button"
          onClick={onTogglePrivacy}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-neutral-300 px-3.5 text-xs font-medium dark:border-neutral-700"
        >
          {passportPublic ? <Globe className="h-3.5 w-3.5" /> : <Lock className="h-3.5 w-3.5" />}
          {passportPublic ? 'Passport visible to share' : 'Passport is Private'}
        </button>
      </header>

      {/* Stylized World Continent Achievement Map */}
      <section className="rounded-3xl border border-neutral-200 bg-neutral-50 p-6 sm:p-8 dark:border-neutral-800 dark:bg-neutral-900/50">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-serif text-2xl font-medium">World Culinary Map</h2>
          <p className="text-xs text-neutral-500">
            {unlockedContinents.size} of 6 continents unlocked
          </p>
        </div>
        <svg viewBox="0 0 900 380" className="mt-5 w-full h-auto" role="img" aria-label="World continent achievement map">
          {/* North America */}
          <path
            d="M80 75 L230 55 L265 110 L215 170 L170 190 L130 165 L75 125 Z"
            className={
              unlockedContinents.has('North America')
                ? 'fill-neutral-950 dark:fill-neutral-100'
                : 'fill-neutral-200 dark:fill-neutral-800'
            }
          />
          <text x="155" y="130" textAnchor="middle" className={`text-[11px] font-medium ${unlockedContinents.has('North America') ? 'fill-white dark:fill-neutral-950' : 'fill-neutral-600 dark:fill-neutral-400'}`}>N. America</text>

          {/* South America */}
          <path
            d="M210 205 L280 215 L305 270 L265 345 L220 330 L205 260 Z"
            className={
              unlockedContinents.has('South America')
                ? 'fill-neutral-950 dark:fill-neutral-100'
                : 'fill-neutral-200 dark:fill-neutral-800'
            }
          />
          <text x="252" y="275" textAnchor="middle" className={`text-[11px] font-medium ${unlockedContinents.has('South America') ? 'fill-white dark:fill-neutral-950' : 'fill-neutral-600 dark:fill-neutral-400'}`}>S. America</text>

          {/* Europe */}
          <path
            d="M390 65 L520 60 L545 125 L450 140 L385 115 Z"
            className={
              unlockedContinents.has('Europe')
                ? 'fill-neutral-950 dark:fill-neutral-100'
                : 'fill-neutral-200 dark:fill-neutral-800'
            }
          />
          <text x="465" y="102" textAnchor="middle" className={`text-[11px] font-medium ${unlockedContinents.has('Europe') ? 'fill-white dark:fill-neutral-950' : 'fill-neutral-600 dark:fill-neutral-400'}`}>Europe</text>

          {/* Africa */}
          <path
            d="M405 155 L525 155 L555 215 L515 320 L445 315 L405 225 Z"
            className={
              unlockedContinents.has('Africa')
                ? 'fill-neutral-950 dark:fill-neutral-100'
                : 'fill-neutral-200 dark:fill-neutral-800'
            }
          />
          <text x="478" y="232" textAnchor="middle" className={`text-[11px] font-medium ${unlockedContinents.has('Africa') ? 'fill-white dark:fill-neutral-950' : 'fill-neutral-600 dark:fill-neutral-400'}`}>Africa</text>

          {/* Asia */}
          <path
            d="M545 60 L785 70 L810 175 L735 230 L615 215 L545 150 Z"
            className={
              unlockedContinents.has('Asia')
                ? 'fill-neutral-950 dark:fill-neutral-100'
                : 'fill-neutral-200 dark:fill-neutral-800'
            }
          />
          <text x="680" y="145" textAnchor="middle" className={`text-[11px] font-medium ${unlockedContinents.has('Asia') ? 'fill-white dark:fill-neutral-950' : 'fill-neutral-600 dark:fill-neutral-400'}`}>Asia</text>

          {/* Oceania */}
          <path
            d="M715 255 L825 260 L840 315 L770 335 L715 305 Z"
            className={
              unlockedContinents.has('Oceania')
                ? 'fill-neutral-950 dark:fill-neutral-100'
                : 'fill-neutral-200 dark:fill-neutral-800'
            }
          />
          <text x="775" y="298" textAnchor="middle" className={`text-[11px] font-medium ${unlockedContinents.has('Oceania') ? 'fill-white dark:fill-neutral-950' : 'fill-neutral-600 dark:fill-neutral-400'}`}>Oceania</text>
        </svg>
      </section>

      {/* Log Completed Dish Form + Stamps */}
      <div className="grid gap-10 lg:grid-cols-12">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const rec = recipes.find((r) => r.id === selectedRecipeId);
            if (!rec) return;
            onAddStamp(rec, note.trim(), photo);
            setNote('');
            setPhoto(undefined);
          }}
          className="h-fit space-y-3 rounded-2xl border border-neutral-200 bg-neutral-50 p-5 lg:col-span-5 dark:border-neutral-800 dark:bg-neutral-900/50"
        >
          <h2 className="font-serif text-xl font-medium">Stamp a completed dish</h2>
          <select
            value={selectedRecipeId}
            onChange={(e) => setSelectedRecipeId(e.target.value)}
            className="h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
          >
            {recipes.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title} ({r.countryName})
              </option>
            ))}
          </select>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            placeholder="What did you learn or love about cooking this dish?"
            className="w-full rounded-lg border border-neutral-300 bg-white p-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
          />
          <label className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-neutral-300 bg-white text-xs font-medium dark:border-neutral-700 dark:bg-neutral-950">
            <Upload className="h-3.5 w-3.5" />
            {photo ? 'Finished photo attached' : 'Upload finished dish photo'}
            <input type="file" accept="image/*" onChange={(e) => handlePhoto(e.target.files?.[0])} className="hidden" />
          </label>
          <button
            type="submit"
            className="h-11 w-full rounded-xl bg-neutral-950 text-sm font-medium text-white dark:bg-neutral-100 dark:text-neutral-950"
          >
            Collect country stamp
          </button>
        </form>

        <div className="space-y-8 lg:col-span-7">
          <section>
            <h2 className="font-serif text-2xl font-medium">
              Your passport stamps ({stamps.length})
            </h2>
            {stamps.length === 0 ? (
              <p className="mt-2 text-sm text-neutral-500">
                No stamps collected yet. Finish a recipe in Cooking Mode or log your first dish to begin your passport.
              </p>
            ) : (
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {stamps.map((s, idx) => (
                  <div key={`${s.recipeId}-${idx}`} className="rounded-2xl border border-neutral-200 p-4 dark:border-neutral-800">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-mono text-xs tracking-widest uppercase text-neutral-500">
                          {s.countryCode} · {s.completedAt}
                        </p>
                        <button
                          type="button"
                          onClick={() => onOpenRecipe(s.recipeId)}
                          className="mt-1 font-serif text-lg font-medium hover:underline"
                        >
                          {s.recipeTitle}
                        </button>
                        <p className="text-xs text-neutral-500">{s.countryName}</p>
                      </div>
                      <span className="flex h-10 w-10 items-center justify-center rounded-full border border-neutral-900 font-mono text-xs font-medium dark:border-neutral-200">
                        {s.countryCode}
                      </span>
                    </div>
                    {s.photoDataUrl && (
                      <img src={s.photoDataUrl} alt={s.recipeTitle} className="mt-3 h-36 w-full rounded-xl object-cover" />
                    )}
                    {s.note && <p className="mt-2 text-xs text-neutral-600 dark:text-neutral-400">{s.note}</p>}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="border-t border-neutral-200 pt-8 dark:border-neutral-800">
            <h2 className="flex items-center gap-2 font-serif text-2xl font-medium">
              <Award className="h-5 w-5" />
              Milestones & optional badges
            </h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {ACHIEVEMENT_BADGES.map((b) => {
                const earned =
                  (b.id === 'first-dish' && stamps.length >= 1) ||
                  (b.id === 'three-countries' && unlockedCodes.size >= 3) ||
                  (b.id === 'five-stamps' && unlockedCodes.size >= 5) ||
                  (b.id === 'horn-of-africa' && unlockedCodes.has('ET')) ||
                  (b.id === 'recipe-keeper' && personalRecipeCount >= 1);
                return (
                  <div
                    key={b.id}
                    className={`rounded-xl border p-4 text-xs ${
                      earned
                        ? 'border-neutral-950 bg-neutral-950 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-950'
                        : 'border-neutral-200 text-neutral-600 dark:border-neutral-800 dark:text-neutral-400'
                    }`}
                  >
                    <p className="font-medium text-sm">{b.title}</p>
                    <p className="mt-1 opacity-80">{b.description}</p>
                    <p className="mt-2 font-mono uppercase tracking-wider text-[10px]">
                      {earned ? 'Unlocked' : 'In progress'}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
