import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Music2,
  Play,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  SPOTIFY_CATEGORIES,
  SpotifyCategory,
  SpotifyEmbedItem,
  SpotifyEmbedType,
  formatSpotifyKind,
  getSpotifyOpenUrl,
  parseSpotifyInput,
} from '../data/spotifyCurated';

interface MusicPageProps {
  items: SpotifyEmbedItem[];
  activeItem: SpotifyEmbedItem;
  isPanelOpen: boolean;
  onSelectItem: (item: SpotifyEmbedItem) => void;
  onOpenPanel: () => void;
  onAddCustomItem: (item: SpotifyEmbedItem) => void;
  onRemoveCustomItem: (id: string) => void;
}

const SpotifyMark: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.503 17.308a.748.748 0 0 1-1.03.248c-2.821-1.724-6.373-2.114-10.556-1.158a.75.75 0 0 1-.334-1.462c4.578-1.046 8.504-.596 11.672 1.342a.75.75 0 0 1 .248 1.03zm1.469-3.268a.937.937 0 0 1-1.289.309c-3.229-1.985-8.151-2.56-11.97-1.4a.938.938 0 0 1-.545-1.795c4.362-1.324 9.784-.683 13.495 1.597a.938.938 0 0 1 .309 1.289zm.126-3.404C15.226 8.338 8.84 8.126 5.145 9.247a1.124 1.124 0 1 1-.653-2.152c4.242-1.287 11.294-1.038 15.751 1.608a1.125 1.125 0 0 1-1.145 1.933z" />
  </svg>
);

const CoverThumb: React.FC<{ item: SpotifyEmbedItem; className?: string }> = ({
  item,
  className = 'aspect-square w-full',
}) => {
  const [failed, setFailed] = useState(false);

  if (!item.thumbnailUrl || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-neutral-900 text-neutral-400 ${className}`}
      >
        <SpotifyMark className="h-9 w-9 text-[#1DB954]" />
        <span className="mt-2 px-3 text-center text-[10px] font-medium uppercase tracking-widest text-neutral-400">
          {formatSpotifyKind(item.spotifyType)}
        </span>
      </div>
    );
  }

  return (
    <img
      src={item.thumbnailUrl}
      alt={`${item.title} cover artwork on Spotify`}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`object-cover ${className}`}
    />
  );
};

export const MusicPage: React.FC<MusicPageProps> = ({
  items,
  activeItem,
  isPanelOpen,
  onSelectItem,
  onOpenPanel,
  onAddCustomItem,
  onRemoveCustomItem,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<'All' | SpotifyCategory>('All');
  const [typeFilter, setTypeFilter] = useState<'All' | SpotifyEmbedType>('All');
  const [query, setQuery] = useState('');

  const [showAddForm, setShowAddForm] = useState(false);
  const [customUrl, setCustomUrl] = useState('');
  const [customTitle, setCustomTitle] = useState('');
  const [customCategory, setCustomCategory] = useState<SpotifyCategory>('Relaxing Cooking Music');
  const [formError, setFormError] = useState<string | null>(null);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (typeFilter !== 'All' && item.spotifyType !== typeFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [items, categoryFilter, typeFilter, query]);

  const activeIndex = items.findIndex((i) => i.id === activeItem.id);

  const handleStep = (delta: number) => {
    if (items.length === 0) return;
    const base = activeIndex >= 0 ? activeIndex : 0;
    const nextIdx = (base + delta + items.length) % items.length;
    onSelectItem(items[nextIdx]);
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const parsed = parseSpotifyInput(customUrl);
    if (!parsed) {
      setFormError(
        'Enter a valid Spotify playlist, album, or track link (for example: https://open.spotify.com/playlist/...).'
      );
      return;
    }

    const exists = items.find(
      (i) => i.spotifyType === parsed.spotifyType && i.spotifyId === parsed.spotifyId
    );
    if (exists) {
      onSelectItem(exists);
      setCustomUrl('');
      setCustomTitle('');
      setShowAddForm(false);
      return;
    }

    const newItem: SpotifyEmbedItem = {
      id: `sp-custom-${parsed.spotifyType}-${parsed.spotifyId}`,
      spotifyType: parsed.spotifyType,
      spotifyId: parsed.spotifyId,
      title: customTitle.trim() || `Saved Spotify ${formatSpotifyKind(parsed.spotifyType)}`,
      subtitle: 'Added by you · Official Spotify Embed',
      category: customCategory,
      description: 'Opened directly through Spotify’s official embed player and saved in your browser.',
      isCustom: true,
    };

    onAddCustomItem(newItem);
    onSelectItem(newItem);
    setCustomUrl('');
    setCustomTitle('');
    setShowAddForm(false);
  };

  const groupedCategories =
    categoryFilter === 'All'
      ? SPOTIFY_CATEGORIES.filter((cat) => filteredItems.some((item) => item.category === cat))
      : [categoryFilter];

  const playlistCount = items.filter((i) => i.spotifyType === 'playlist').length;
  const albumCount = items.filter((i) => i.spotifyType === 'album').length;
  const trackCount = items.filter((i) => i.spotifyType === 'track').length;

  return (
    <div className="space-y-12 pb-28">
      {/* Header */}
      <header className="border-b border-neutral-200 pb-8 dark:border-neutral-800">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-medium text-neutral-600 dark:text-neutral-400">
              <SpotifyMark className="h-4 w-4 text-[#1DB954]" />
              Official Spotify Embed Player · {playlistCount} playlists · {albumCount} albums ·{' '}
              {trackCount} songs
            </p>
            <h1 className="mt-2 font-serif text-4xl font-medium tracking-tight sm:text-5xl">
              Kitchen Music
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
              Listen to real Spotify playlists, albums, and songs while you cook. Every selection loads inside Spotify’s official embed player in the persistent corner panel, so your music stays open while you browse recipes, countries, and your Digital World Food Passport.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-neutral-300 px-4 text-xs font-medium transition hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
            >
              <Plus className="h-4 w-4" />
              Add Spotify Link
            </button>
            <a
              href="https://open.spotify.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-neutral-950 px-4 text-xs font-medium text-white transition hover:opacity-90 dark:bg-neutral-100 dark:text-neutral-950"
            >
              <SpotifyMark className="h-3.5 w-3.5 text-[#1DB954]" />
              Open Spotify
              <ExternalLink className="h-3.5 w-3.5 opacity-75" />
            </a>
          </div>
        </div>

        {/* Add Custom Spotify Embed Form */}
        {showAddForm && (
          <form
            onSubmit={handleAddCustom}
            className="mt-6 rounded-2xl border border-neutral-200 bg-neutral-50 p-5 dark:border-neutral-800 dark:bg-neutral-900/60"
          >
            <div className="grid gap-3 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                  Spotify playlist, album, or track URL
                </label>
                <input
                  type="text"
                  required
                  value={customUrl}
                  onChange={(e) => setCustomUrl(e.target.value)}
                  placeholder="https://open.spotify.com/playlist/..."
                  className="mt-1 h-10 w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-neutral-200"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                  Label (optional)
                </label>
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="Sunday Injera Mix"
                  className="mt-1 h-10 w-full rounded-xl border border-neutral-300 bg-white px-3 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-neutral-200"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="text-xs font-medium text-neutral-600 dark:text-neutral-400">
                  Section
                </label>
                <select
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value as SpotifyCategory)}
                  className="mt-1 h-10 w-full rounded-xl border border-neutral-300 bg-white px-2.5 text-xs outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950"
                >
                  {SPOTIFY_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex items-end sm:col-span-2">
                <button
                  type="submit"
                  className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-neutral-950 px-4 text-xs font-medium text-white hover:opacity-90 dark:bg-neutral-100 dark:text-neutral-950"
                >
                  Load Embed
                </button>
              </div>
            </div>
            {formError && (
              <p className="mt-2.5 text-xs text-red-700 dark:text-red-400">{formError}</p>
            )}
          </form>
        )}
      </header>

      {/* Currently Loaded Spotlight */}
      <section className="overflow-hidden rounded-3xl border border-neutral-200 bg-neutral-950 text-white dark:border-neutral-800">
        <div className="grid items-center gap-6 p-6 sm:p-8 lg:grid-cols-12">
          <div className="mx-auto w-full max-w-[220px] lg:col-span-3 lg:mx-0">
            <CoverThumb
              item={activeItem}
              className="aspect-square w-full rounded-2xl shadow-2xl"
            />
          </div>

          <div className="space-y-4 lg:col-span-9">
            <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-400">
              <SpotifyMark className="h-3.5 w-3.5 text-[#1DB954]" />
              <span>Loaded in Official Spotify Player</span>
              <span>·</span>
              <span>{formatSpotifyKind(activeItem.spotifyType)}</span>
              <span>·</span>
              <span>{activeItem.category}</span>
            </div>

            <div>
              <h2 className="font-serif text-3xl font-medium tracking-tight sm:text-4xl">
                {activeItem.title}
              </h2>
              <p className="mt-1 text-sm text-neutral-300">{activeItem.subtitle}</p>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-neutral-400">
                {activeItem.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={onOpenPanel}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-white px-5 text-xs font-semibold text-neutral-950 transition hover:bg-neutral-200"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                {isPanelOpen ? 'Player Open in Corner' : 'Show Spotify Player'}
              </button>

              <a
                href={getSpotifyOpenUrl(activeItem.spotifyType, activeItem.spotifyId)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-neutral-700 px-4 text-xs font-medium text-white transition hover:border-white"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open in Spotify
              </a>

              <div className="flex items-center gap-1.5 sm:ms-auto">
                <button
                  type="button"
                  onClick={() => handleStep(-1)}
                  aria-label="Previous Spotify collection"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-neutral-700 text-neutral-200 transition hover:border-white hover:text-white"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleStep(1)}
                  aria-label="Next Spotify collection"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-neutral-700 text-neutral-200 transition hover:border-white hover:text-white"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <p className="text-[11px] leading-relaxed text-neutral-500">
              Playback is powered directly by Spotify’s official embed controls. Sign in to Spotify in your browser for full tracks, or listen to official previews when signed out.
            </p>
          </div>
        </div>
      </section>

      {/* Search & Filters */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full max-w-md">
            <Search className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Ethiopian, coffee, jazz, albums, or songs..."
              className="h-10 w-full rounded-xl border border-neutral-300 bg-white ps-10 pe-4 text-sm outline-none focus:border-neutral-950 dark:border-neutral-700 dark:bg-neutral-950 dark:focus:border-neutral-200"
            />
          </div>

          <div className="inline-flex shrink-0 rounded-xl border border-neutral-200 p-1 text-xs dark:border-neutral-800">
            {(
              [
                ['All', 'All'],
                ['playlist', 'Playlists'],
                ['album', 'Albums'],
                ['track', 'Songs'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setTypeFilter(val)}
                className={`rounded-lg px-3 py-1.5 font-medium transition ${
                  typeFilter === val
                    ? 'bg-neutral-950 text-white dark:bg-neutral-100 dark:text-neutral-950'
                    : 'text-neutral-600 hover:text-neutral-950 dark:text-neutral-400 dark:hover:text-neutral-50'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {(['All', ...SPOTIFY_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`shrink-0 whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-medium transition ${
                categoryFilter === cat
                  ? 'border-neutral-950 bg-neutral-950 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-950'
                  : 'border-neutral-200 text-neutral-700 hover:border-neutral-400 dark:border-neutral-800 dark:text-neutral-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* Curated Category Shelves */}
      {filteredItems.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-neutral-300 p-12 text-center dark:border-neutral-700">
          <Music2 className="mx-auto h-8 w-8 text-neutral-400" />
          <p className="mt-3 text-sm font-medium">No Spotify collections match your filter.</p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategoryFilter('All');
              setTypeFilter('All');
            }}
            className="mt-4 rounded-xl border border-neutral-300 px-4 py-2 text-xs font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="space-y-12">
          {groupedCategories.map((cat) => {
            const catItems = filteredItems.filter((item) => item.category === cat);
            if (catItems.length === 0) return null;

            return (
              <section key={cat} className="space-y-5">
                <div className="flex items-end justify-between border-b border-neutral-200 pb-3 dark:border-neutral-800">
                  <div>
                    <h2 className="font-serif text-2xl font-medium sm:text-3xl">{cat}</h2>
                    <p className="mt-0.5 text-xs text-neutral-500">
                      {catItems.length} verified Spotify {catItems.length === 1 ? 'selection' : 'selections'}
                    </p>
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {catItems.map((item) => {
                    const isActive = item.id === activeItem.id;
                    return (
                      <article
                        key={item.id}
                        className={`flex flex-col overflow-hidden rounded-2xl border transition ${
                          isActive
                            ? 'border-neutral-950 bg-neutral-50 shadow-md dark:border-neutral-100 dark:bg-neutral-900'
                            : 'border-neutral-200 bg-white hover:border-neutral-400 dark:border-neutral-800 dark:bg-neutral-950 dark:hover:border-neutral-600'
                        }`}
                      >
                        <div className="relative overflow-hidden">
                          <CoverThumb item={item} className="aspect-square w-full" />
                        </div>

                        <div className="flex flex-1 flex-col p-4">
                          <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-neutral-500">
                            <span className="inline-flex items-center gap-1.5">
                              <SpotifyMark className="h-3 w-3 text-[#1DB954]" />
                              {formatSpotifyKind(item.spotifyType)}
                            </span>
                            {isActive && (
                              <span className="font-semibold text-neutral-950 dark:text-neutral-50">
                                Loaded
                              </span>
                            )}
                          </div>

                          <h3 className="mt-1.5 line-clamp-2 font-serif text-lg font-medium leading-snug">
                            {item.title}
                          </h3>
                          <p className="mt-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                            {item.subtitle}
                          </p>
                          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                            {item.description}
                          </p>

                          <div className="mt-auto flex items-center gap-2 pt-4">
                            <button
                              type="button"
                              onClick={() => onSelectItem(item)}
                              className={`inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-medium transition ${
                                isActive
                                  ? 'bg-neutral-950 text-white dark:bg-neutral-100 dark:text-neutral-950'
                                  : 'bg-neutral-950 text-white hover:opacity-85 dark:bg-neutral-100 dark:text-neutral-950'
                              }`}
                            >
                              <Play className="h-3.5 w-3.5 fill-current" />
                              {isActive ? 'Open Player' : 'Play'}
                            </button>
                            <a
                              href={getSpotifyOpenUrl(item.spotifyType, item.spotifyId)}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Open in Spotify"
                              aria-label={`Open ${item.title} in Spotify`}
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-neutral-300 text-neutral-700 transition hover:border-neutral-950 hover:text-neutral-950 dark:border-neutral-700 dark:text-neutral-300 dark:hover:border-neutral-200 dark:hover:text-white"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                            {item.isCustom && (
                              <button
                                type="button"
                                onClick={() => onRemoveCustomItem(item.id)}
                                title="Remove saved link"
                                aria-label={`Remove ${item.title}`}
                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-neutral-300 text-neutral-600 transition hover:border-red-500 hover:text-red-600 dark:border-neutral-700 dark:text-neutral-400"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
};
