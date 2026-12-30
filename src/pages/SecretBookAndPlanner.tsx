import React, { useMemo, useState } from 'react';
import { BookOpen, FolderPlus, Plus, Printer, Trash2, Upload } from 'lucide-react';
import { PersonalRecipe, Recipe, RecipeFolder, WeeklyMealPlan } from '../types';

/* Mom's Secret Recipe Book */
export const SecretRecipeBookView: React.FC<{
  recipes: Recipe[];
  favorites: string[];
  personalRecipes: PersonalRecipe[];
  folders: RecipeFolder[];
  defaultAuthor: string;
  onAddPersonalRecipe: (r: Omit<PersonalRecipe, 'id' | 'createdAt'>) => void;
  onDeletePersonalRecipe: (id: string) => void;
  onCreateFolder: (name: string, description: string) => void;
  onToggleFavoriteInFolder: (folderId: string, recipeId: string) => void;
  onOpenRecipe: (id: string) => void;
}> = ({
  recipes,
  favorites,
  personalRecipes,
  folders,
  defaultAuthor,
  onAddPersonalRecipe,
  onDeletePersonalRecipe,
  onCreateFolder,
  onToggleFavoriteInFolder,
  onOpenRecipe,
}) => {
  const [title, setTitle] = useState('');
  const [familyOrigin, setFamilyOrigin] = useState('');
  const [countryName, setCountryName] = useState('Ethiopia');
  const [story, setStory] = useState('');
  const [ingredients, setIngredients] = useState('');
  const [instructions, setInstructions] = useState('');
  const [visibility, setVisibility] = useState<'private' | 'public'>('private');
  const [folderId, setFolderId] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string | undefined>();

  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderDesc, setNewFolderDesc] = useState('');

  const handlePhoto = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhotoDataUrl(String(reader.result));
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !ingredients.trim() || !instructions.trim()) return;
    onAddPersonalRecipe({
      title: title.trim(),
      familyOrigin: familyOrigin.trim() || 'Family Kitchen',
      countryName: countryName.trim() || 'Worldwide',
      story: story.trim(),
      ingredients: ingredients.trim(),
      instructions: instructions.trim(),
      visibility,
      folderId: folderId || undefined,
      photoDataUrl,
      authorName: defaultAuthor || 'Home Cook',
      status: visibility === 'public' ? 'pending' : 'published',
    });
    setTitle('');
    setFamilyOrigin('');
    setStory('');
    setIngredients('');
    setInstructions('');
    setPhotoDataUrl(undefined);
  };

  const favoriteRecipes = recipes.filter((r) => favorites.includes(r.id));

  return (
    <div className="space-y-12 pb-20">
      <header className="border-b border-neutral-200 pb-6 dark:border-neutral-800">
        <p className="text-xs text-neutral-500">Private or public family heirloom collections · Stored locally in browser</p>
        <h1 className="mt-1 font-serif text-4xl font-medium">Mom’s Secret Recipe Book</h1>
        <p className="mt-2 max-w-2xl text-sm text-neutral-600 dark:text-neutral-400">
          Preserve family cooking stories, handwritten notes, photos, and treasured favorites inside organized folders.
        </p>
      </header>

      <div className="grid gap-10 lg:grid-cols-12">
        {/* Upload family recipe form */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-neutral-200 bg-neutral-50 p-6 lg:col-span-5 dark:border-neutral-800 dark:bg-neutral-900/50"
        >
          <h2 className="flex items-center gap-2 font-serif text-xl font-medium">
            <BookOpen className="h-5 w-5" />
            Add a family recipe
          </h2>
          <input
            required
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Recipe title"
            className="h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={familyOrigin}
              onChange={(e) => setFamilyOrigin(e.target.value)}
              placeholder="Who taught this? (e.g., Grandma)"
              className="h-10 rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
            />
            <input
              type="text"
              value={countryName}
              onChange={(e) => setCountryName(e.target.value)}
              placeholder="Country / region"
              className="h-10 rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
            />
          </div>
          <textarea
            value={story}
            onChange={(e) => setStory(e.target.value)}
            rows={2}
            placeholder="The family memory or story behind this dish..."
            className="w-full rounded-lg border border-neutral-300 bg-white p-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
          />
          <textarea
            required
            value={ingredients}
            onChange={(e) => setIngredients(e.target.value)}
            rows={3}
            placeholder="Ingredients & exact measurements (one per line)..."
            className="w-full rounded-lg border border-neutral-300 bg-white p-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
          />
          <textarea
            required
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            rows={3}
            placeholder="Step-by-step instructions..."
            className="w-full rounded-lg border border-neutral-300 bg-white p-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
          />

          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-neutral-300 bg-white px-3 text-xs font-medium dark:border-neutral-700 dark:bg-neutral-950">
              <Upload className="h-3.5 w-3.5" />
              {photoDataUrl ? 'Change photo' : 'Upload photo'}
              <input type="file" accept="image/*" onChange={(e) => handlePhoto(e.target.files?.[0])} className="hidden" />
            </label>
            <select
              value={visibility}
              onChange={(e) => setVisibility(e.target.value as 'private' | 'public')}
              className="h-10 rounded-lg border border-neutral-300 bg-white px-3 text-xs dark:border-neutral-700 dark:bg-neutral-950"
            >
              <option value="private">Private collection</option>
              <option value="public">Public (queued for review)</option>
            </select>
            {folders.length > 0 && (
              <select
                value={folderId}
                onChange={(e) => setFolderId(e.target.value)}
                className="h-10 rounded-lg border border-neutral-300 bg-white px-3 text-xs dark:border-neutral-700 dark:bg-neutral-950"
              >
                <option value="">No folder</option>
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
            )}
          </div>

          <button
            type="submit"
            className="h-11 w-full rounded-xl bg-neutral-950 text-sm font-medium text-white dark:bg-neutral-100 dark:text-neutral-950"
          >
            Save to Secret Recipe Book
          </button>
        </form>

        {/* Saved family recipes + folders */}
        <div className="space-y-8 lg:col-span-7">
          <section>
            <h2 className="font-serif text-2xl font-medium">
              Your heirloom recipes ({personalRecipes.length})
            </h2>
            {personalRecipes.length === 0 ? (
              <p className="mt-2 text-sm text-neutral-500">
                No family recipes added yet. Preserve your first story using the form.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {personalRecipes.map((r) => (
                  <div key={r.id} className="rounded-2xl border border-neutral-200 p-5 dark:border-neutral-800">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-xs text-neutral-500">
                          {r.countryName} · {r.familyOrigin} · {r.visibility === 'private' ? 'Private' : `Public (${r.status ?? 'pending'})`}
                        </p>
                        <h3 className="mt-1 font-serif text-xl font-medium">{r.title}</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeletePersonalRecipe(r.id)}
                        aria-label={`Delete ${r.title}`}
                        className="rounded-lg p-2 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-900 dark:hover:bg-neutral-900"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    {r.photoDataUrl && (
                      <img src={r.photoDataUrl} alt={r.title} className="mt-3 max-h-52 w-full rounded-xl object-cover" />
                    )}
                    {r.story && <p className="mt-3 text-sm italic text-neutral-600 dark:text-neutral-400">“{r.story}”</p>}
                    <div className="mt-3 grid gap-3 border-t border-neutral-200 pt-3 text-xs sm:grid-cols-2 dark:border-neutral-800">
                      <pre className="whitespace-pre-wrap font-sans text-neutral-700 dark:text-neutral-300">{r.ingredients}</pre>
                      <pre className="whitespace-pre-wrap font-sans text-neutral-700 dark:text-neutral-300">{r.instructions}</pre>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="border-t border-neutral-200 pt-8 dark:border-neutral-800">
            <h2 className="flex items-center gap-2 font-serif text-2xl font-medium">
              <FolderPlus className="h-5 w-5" />
              Favorite folders
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newFolderName.trim()) return;
                onCreateFolder(newFolderName.trim(), newFolderDesc.trim());
                setNewFolderName('');
                setNewFolderDesc('');
              }}
              className="mt-4 flex flex-col gap-2 sm:flex-row"
            >
              <input
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Folder name (e.g., Holiday Feasts)"
                className="h-10 flex-1 rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
              />
              <input
                type="text"
                value={newFolderDesc}
                onChange={(e) => setNewFolderDesc(e.target.value)}
                placeholder="Short note"
                className="h-10 flex-1 rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-950"
              />
              <button type="submit" className="inline-flex h-10 items-center justify-center gap-1 rounded-lg bg-neutral-950 px-4 text-xs font-medium text-white dark:bg-neutral-100 dark:text-neutral-950">
                <Plus className="h-3.5 w-3.5" />
                Create
              </button>
            </form>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {folders.map((folder) => (
                <div key={folder.id} className="rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
                  <h3 className="font-medium">{folder.name}</h3>
                  {folder.description && <p className="text-xs text-neutral-500">{folder.description}</p>}
                  <div className="mt-3 space-y-1.5 text-xs">
                    {favoriteRecipes.length === 0 ? (
                      <p className="text-neutral-400">Save recipes first to organize them here.</p>
                    ) : (
                      favoriteRecipes.map((rec) => {
                        const included = folder.recipeIds.includes(rec.id);
                        return (
                          <label key={rec.id} className="flex cursor-pointer items-center justify-between gap-2">
                            <span className="truncate">{rec.title}</span>
                            <input
                              type="checkbox"
                              checked={included}
                              onChange={() => onToggleFavoriteInFolder(folder.id, rec.id)}
                              className="h-4 w-4 accent-neutral-950 dark:accent-neutral-100"
                            />
                          </label>
                        );
                      })
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {favoriteRecipes.length > 0 && (
            <section className="border-t border-neutral-200 pt-8 dark:border-neutral-800">
              <h2 className="font-serif text-xl font-medium">
                Saved offline favorites ({favoriteRecipes.length})
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {favoriteRecipes.map((rec) => (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() => onOpenRecipe(rec.id)}
                    className="rounded-lg border border-neutral-300 px-3 py-1.5 text-xs hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
                  >
                    {rec.title} ({rec.countryName})
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};

/* Weekly Meal Planner */
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MEALS = ['breakfast', 'lunch', 'dinner'] as const;

export const MealPlannerView: React.FC<{
  recipes: Recipe[];
  mealPlan: WeeklyMealPlan;
  onUpdateSlot: (day: string, meal: 'breakfast' | 'lunch' | 'dinner', recipeId: string) => void;
  onOpenRecipe: (id: string) => void;
}> = ({ recipes, mealPlan, onUpdateSlot, onOpenRecipe }) => {
  const [haveItems, setHaveItems] = useState('');

  const shoppingList = useMemo(() => {
    const owned = haveItems
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    const map = new Map<string, { name: string; amount: number; unit: string; haveIt: boolean }>();

    for (const day of DAYS) {
      const slot = mealPlan.slots[day];
      if (!slot) continue;
      for (const meal of MEALS) {
        const rid = slot[meal];
        const rec = recipes.find((r) => r.id === rid);
        if (!rec) continue;
        for (const ing of rec.ingredients) {
          const key = `${ing.name.toLowerCase()}__${ing.unit.toLowerCase()}`;
          const prev = map.get(key);
          const haveIt = owned.some((o) => ing.name.toLowerCase().includes(o));
          if (prev) {
            prev.amount += ing.amount;
          } else {
            map.set(key, { name: ing.name, amount: ing.amount, unit: ing.unit, haveIt });
          }
        }
      }
    }
    return Array.from(map.values()).sort((a, b) => Number(a.haveIt) - Number(b.haveIt));
  }, [mealPlan, recipes, haveItems]);

  return (
    <div className="space-y-10 pb-20">
      <header className="no-print flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 pb-6 dark:border-neutral-800">
        <div>
          <p className="text-xs text-neutral-500">Auto-saved weekly schedule · Combined printable shopping list</p>
          <h1 className="mt-1 font-serif text-4xl font-medium">Weekly Meal Planner</h1>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-neutral-300 px-4 text-xs font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
        >
          <Printer className="h-4 w-4" />
          Print shopping list
        </button>
      </header>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[700px] border-collapse text-sm">
          <thead>
            <tr className="border-b border-neutral-200 text-left text-xs text-neutral-500 dark:border-neutral-800">
              <th className="py-3 pe-4 font-medium">Day</th>
              <th className="py-3 px-2 font-medium">Breakfast</th>
              <th className="py-3 px-2 font-medium">Lunch</th>
              <th className="py-3 px-2 font-medium">Dinner</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
            {DAYS.map((day) => (
              <tr key={day}>
                <td className="py-3 pe-4 font-medium">{day}</td>
                {MEALS.map((meal) => {
                  const selectedId = mealPlan.slots[day]?.[meal] ?? '';
                  return (
                    <td key={meal} className="py-3 px-2">
                      <select
                        value={selectedId}
                        onChange={(e) => onUpdateSlot(day, meal, e.target.value)}
                        className="h-10 w-full rounded-lg border border-neutral-300 bg-white px-2 text-xs dark:border-neutral-700 dark:bg-neutral-900"
                      >
                        <option value="">— Empty —</option>
                        {recipes.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.title} ({r.countryName})
                          </option>
                        ))}
                      </select>
                      {selectedId && (
                        <button
                          type="button"
                          onClick={() => onOpenRecipe(selectedId)}
                          className="no-print mt-1 text-[11px] text-neutral-500 underline underline-offset-2"
                        >
                          View recipe
                        </button>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="rounded-2xl border border-neutral-200 bg-neutral-50 p-6 dark:border-neutral-800 dark:bg-neutral-900/50">
        <h2 className="font-serif text-2xl font-medium">Combined Shopping List ({shoppingList.length} items)</h2>
        <div className="no-print mt-3">
          <input
            type="text"
            value={haveItems}
            onChange={(e) => setHaveItems(e.target.value)}
            placeholder="Already have at home (comma separated, e.g., salt, water, onion)..."
            className="h-10 w-full max-w-lg rounded-lg border border-neutral-300 bg-white px-3 text-xs dark:border-neutral-700 dark:bg-neutral-950"
          />
        </div>

        {shoppingList.length === 0 ? (
          <p className="mt-4 text-sm text-neutral-500">
            Select recipes in your weekly plan above to generate your shopping list automatically.
          </p>
        ) : (
          <ul className="mt-5 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
            {shoppingList.map((item, idx) => (
              <li
                key={idx}
                className={`flex items-baseline justify-between gap-3 border-b border-neutral-200 py-1.5 dark:border-neutral-800 ${
                  item.haveIt ? 'line-through opacity-50' : ''
                }`}
              >
                <span>{item.name}</span>
                <span className="shrink-0 font-mono text-xs tabular-nums text-neutral-500">
                  {Math.round(item.amount * 100) / 100} {item.unit}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};
