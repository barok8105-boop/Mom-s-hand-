import React, { useEffect, useState } from 'react';
import { ExternalLink, PlayCircle, Search } from 'lucide-react';
import { Recipe, ServiceStatus } from '../types';

interface VideoItem {
  videoId: string;
  title: string;
  channelTitle: string;
  publishedAt: string;
  thumbnailUrl: string;
  watchUrl: string;
}

function extractYouTubeId(input: string): string | null {
  const clean = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(clean)) return clean;
  try {
    const u = new URL(clean);
    if (u.hostname.includes('youtu.be')) {
      const id = u.pathname.replace('/', '').slice(0, 11);
      return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
    }
    if (u.hostname.includes('youtube.com')) {
      const v = u.searchParams.get('v');
      if (v && /^[A-Za-z0-9_-]{11}$/.test(v)) return v;
      const parts = u.pathname.split('/');
      const embedIdx = parts.findIndex((p) => p === 'embed' || p === 'shorts');
      if (embedIdx >= 0 && parts[embedIdx + 1]) {
        const id = parts[embedIdx + 1].slice(0, 11);
        return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

export const CookingVideosSection: React.FC<{
  recipe: Recipe;
  serviceStatus: ServiceStatus | null;
}> = ({ recipe, serviceStatus }) => {
  const defaultQuery = `${recipe.title} ${recipe.countryName} authentic cooking recipe`;
  const [query, setQuery] = useState(defaultQuery);
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [searchUrl, setSearchUrl] = useState(
    `https://www.youtube.com/results?search_query=${encodeURIComponent(defaultQuery)}`
  );
  const [loading, setLoading] = useState(false);
  const [apiMessage, setApiMessage] = useState<string | null>(null);
  const [manualUrl, setManualUrl] = useState('');
  const [manualError, setManualError] = useState<string | null>(null);

  const runSearch = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    const ytFallback = `https://www.youtube.com/results?search_query=${encodeURIComponent(trimmed)}`;
    setSearchUrl(ytFallback);
    setLoading(true);
    setApiMessage(null);
    try {
      const res = await fetch(`/api/youtube/search?q=${encodeURIComponent(trimmed)}`);
      const data = (await res.json()) as {
        configured: boolean;
        videos: VideoItem[];
        searchUrl?: string;
        message?: string;
      };
      if (data.searchUrl) setSearchUrl(data.searchUrl);
      setVideos(data.videos ?? []);
      if (data.videos?.length) {
        setActiveVideoId(data.videos[0].videoId);
      } else {
        setApiMessage(
          data.message || 'No embeddable tutorial videos returned. Try Watch on YouTube below.'
        );
      }
    } catch {
      setApiMessage('Could not check YouTube search right now. Use Watch on YouTube directly below.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setQuery(defaultQuery);
    setActiveVideoId(null);
    setVideos([]);
    if (serviceStatus?.youtubeConfigured) {
      runSearch(defaultQuery);
    } else {
      setSearchUrl(
        `https://www.youtube.com/results?search_query=${encodeURIComponent(defaultQuery)}`
      );
      setApiMessage(
        'No video links are invented. Add YOUTUBE_API_KEY on the server to load live embeddable tutorial results automatically, watch on YouTube directly, or paste a real YouTube tutorial URL to watch inside this page.'
      );
    }
  }, [recipe.id, serviceStatus?.youtubeConfigured]);

  const handleEmbedManual = (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractYouTubeId(manualUrl);
    if (!id) {
      setManualError('Paste a valid YouTube video URL (e.g., youtube.com/watch?v=... or youtu.be/...).');
      return;
    }
    setManualError(null);
    setActiveVideoId(id);
    setManualUrl('');
  };

  return (
    <section className="no-print border-t border-neutral-200 pt-10 dark:border-neutral-800">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs text-neutral-500">Cooking tutorials · Zero invented links</p>
          <h2 className="mt-1 font-serif text-2xl font-medium">Cooking Videos</h2>
        </div>

        <a
          href={searchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-neutral-300 px-4 text-xs font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Watch on YouTube
        </a>
      </div>

      {/* Search more tutorials */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          runSearch(query);
        }}
        className="mt-5 flex max-w-2xl flex-col gap-2 sm:flex-row"
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 start-3.5 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search cooking tutorials (e.g., authentic Doro Wat step by step)..."
            className="h-10 w-full rounded-lg border border-neutral-300 bg-white ps-10 pe-3 text-sm dark:border-neutral-700 dark:bg-neutral-900"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="h-10 shrink-0 rounded-lg bg-neutral-950 px-4 text-xs font-medium text-white disabled:opacity-40 dark:bg-neutral-100 dark:text-neutral-950"
        >
          {loading ? 'Searching...' : 'Search tutorials'}
        </button>
      </form>

      {/* Embedded Player (only renders real verified ID) */}
      {activeVideoId && (
        <div className="mt-6 overflow-hidden rounded-2xl border border-neutral-200 bg-black dark:border-neutral-800">
          <div className="aspect-video w-full">
            <iframe
              title={`${recipe.title} cooking tutorial video`}
              src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(activeVideoId)}`}
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
          <div className="flex items-center justify-between bg-neutral-950 px-4 py-2.5 text-xs text-neutral-300">
            <span>Embedded YouTube player</span>
            <a
              href={`https://www.youtube.com/watch?v=${encodeURIComponent(activeVideoId)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-white"
            >
              Open on YouTube <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      )}

      {/* Search Results Grid */}
      {videos.length > 0 && (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {videos.map((v) => (
            <button
              key={v.videoId}
              type="button"
              onClick={() => setActiveVideoId(v.videoId)}
              className={`group flex flex-col overflow-hidden rounded-xl border text-left transition ${
                activeVideoId === v.videoId
                  ? 'border-neutral-950 dark:border-neutral-100'
                  : 'border-neutral-200 hover:border-neutral-400 dark:border-neutral-800'
              }`}
            >
              <div className="relative aspect-video w-full overflow-hidden bg-neutral-100 dark:bg-neutral-900">
                {v.thumbnailUrl && (
                  <img
                    src={v.thumbnailUrl}
                    alt={v.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                )}
                <span className="absolute inset-0 flex items-center justify-center bg-black/25 text-white opacity-90">
                  <PlayCircle className="h-8 w-8" />
                </span>
              </div>
              <div className="p-3">
                <p className="line-clamp-2 text-xs font-medium text-neutral-900 dark:text-neutral-100">
                  {v.title}
                </p>
                <p className="mt-1 text-[11px] text-neutral-500">
                  {v.channelTitle} · {v.publishedAt}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {apiMessage && (
        <p className="mt-4 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
          {apiMessage}
        </p>
      )}

      {/* Manual Real URL Embed Option */}
      <form onSubmit={handleEmbedManual} className="mt-5 flex max-w-2xl flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={manualUrl}
          onChange={(e) => {
            setManualUrl(e.target.value);
            setManualError(null);
          }}
          placeholder="Have a favorite YouTube tutorial link? Paste it here to watch inline..."
          className="h-9 flex-1 rounded-lg border border-neutral-300 bg-white px-3 text-xs dark:border-neutral-700 dark:bg-neutral-900"
        />
        <button
          type="submit"
          className="h-9 shrink-0 rounded-lg border border-neutral-300 px-3 text-xs font-medium hover:bg-neutral-100 dark:border-neutral-700 dark:hover:bg-neutral-900"
        >
          Play inline
        </button>
      </form>
      {manualError && <p className="mt-1.5 text-xs text-red-600 dark:text-red-400">{manualError}</p>}
    </section>
  );
};
