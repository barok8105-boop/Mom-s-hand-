import React, { useMemo } from 'react';
import {
  ChevronDown,
  ExternalLink,
  ListMusic,
  Maximize2,
  Minimize2,
  Music2,
} from 'lucide-react';
import {
  SpotifyEmbedItem,
  formatSpotifyKind,
  getSpotifyEmbedUrl,
  getSpotifyOpenUrl,
} from '../data/spotifyCurated';

interface FloatingSpotifyPanelProps {
  activeItem: SpotifyEmbedItem;
  isOpen: boolean;
  isExpanded: boolean;
  onToggleOpen: () => void;
  onToggleExpanded: () => void;
  onOpenMusicPage: () => void;
}

const SpotifyBadgeIcon: React.FC<{ className?: string }> = ({ className = 'h-4 w-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    aria-hidden="true"
  >
    <path d="M12 0C5.373 0 0 5.373 0 12s5.373 12 12 12 12-5.373 12-12S18.627 0 12 0zm5.503 17.308a.748.748 0 0 1-1.03.248c-2.821-1.724-6.373-2.114-10.556-1.158a.75.75 0 0 1-.334-1.462c4.578-1.046 8.504-.596 11.672 1.342a.75.75 0 0 1 .248 1.03zm1.469-3.268a.937.937 0 0 1-1.289.309c-3.229-1.985-8.151-2.56-11.97-1.4a.938.938 0 0 1-.545-1.795c4.362-1.324 9.784-.683 13.495 1.597a.938.938 0 0 1 .309 1.289zm.126-3.404C15.226 8.338 8.84 8.126 5.145 9.247a1.124 1.124 0 1 1-.653-2.152c4.242-1.287 11.294-1.038 15.751 1.608a1.125 1.125 0 0 1-1.145 1.933z" />
  </svg>
);

/**
 * Persistent floating Spotify Embed Player.
 * Keeps a single official Spotify <iframe> mounted across all route changes
 * and panel minimize/expand toggles so playback is never reloaded unnecessarily.
 */
export const FloatingSpotifyPanel: React.FC<FloatingSpotifyPanelProps> = ({
  activeItem,
  isOpen,
  isExpanded,
  onToggleOpen,
  onToggleExpanded,
  onOpenMusicPage,
}) => {
  const embedUrl = useMemo(
    () => getSpotifyEmbedUrl(activeItem.spotifyType, activeItem.spotifyId),
    [activeItem.spotifyType, activeItem.spotifyId]
  );

  const openUrl = useMemo(
    () => getSpotifyOpenUrl(activeItem.spotifyType, activeItem.spotifyId),
    [activeItem.spotifyType, activeItem.spotifyId]
  );

  const frameHeight = isExpanded ? 352 : 152;

  return (
    <aside
      aria-label="Spotify kitchen music player"
      className="no-print fixed start-3 bottom-[4.25rem] z-40 sm:start-5 md:bottom-5"
    >
      {/* Collapsed Floating Trigger */}
      {!isOpen && (
        <button
          type="button"
          onClick={onToggleOpen}
          className="inline-flex h-11 items-center gap-2.5 rounded-full border border-neutral-800 bg-neutral-950 px-4 text-xs font-medium text-white shadow-xl transition hover:opacity-95 active:scale-[0.98] dark:border-neutral-200 dark:bg-neutral-100 dark:text-neutral-950"
          aria-expanded={false}
          aria-controls="moms-hand-spotify-embed-container"
        >
          <SpotifyBadgeIcon className="h-4 w-4 shrink-0 text-[#1DB954]" />
          <span className="max-w-[140px] truncate sm:max-w-[200px]">{activeItem.title}</span>
          <Music2 className="h-3.5 w-3.5 shrink-0 opacity-70" />
        </button>
      )}

      {/* Single Persistent Panel Container — iframe stays mounted even when minimized */}
      <div
        id="moms-hand-spotify-embed-container"
        className={
          isOpen
            ? 'w-[calc(100vw-1.5rem)] max-w-[380px] overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-950 text-white shadow-2xl transition-all duration-200 dark:border-neutral-700'
            : 'pointer-events-none h-0 w-0 overflow-hidden opacity-0'
        }
        aria-hidden={!isOpen}
      >
        {/* Minimal Chrome Bar */}
        <div className="flex items-center justify-between gap-2 border-b border-neutral-800 px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <SpotifyBadgeIcon className="h-4 w-4 shrink-0 text-[#1DB954]" />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-white">{activeItem.title}</p>
              <p className="truncate text-[10px] text-neutral-400">
                {formatSpotifyKind(activeItem.spotifyType)} · {activeItem.category}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={onOpenMusicPage}
              title="Browse kitchen playlists"
              aria-label="Browse kitchen playlists"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-300 transition hover:bg-neutral-800 hover:text-white"
            >
              <ListMusic className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggleExpanded}
              title={isExpanded ? 'Compact Spotify player' : 'Expand Spotify player'}
              aria-label={isExpanded ? 'Compact Spotify player' : 'Expand Spotify player'}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-300 transition hover:bg-neutral-800 hover:text-white"
            >
              {isExpanded ? (
                <Minimize2 className="h-3.5 w-3.5" />
              ) : (
                <Maximize2 className="h-3.5 w-3.5" />
              )}
            </button>
            <a
              href={openUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Open in Spotify"
              aria-label="Open in Spotify"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-300 transition hover:bg-neutral-800 hover:text-white"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={onToggleOpen}
              title="Minimize player (keeps playing)"
              aria-label="Minimize player"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-neutral-300 transition hover:bg-neutral-800 hover:text-white"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Official Spotify Embed iframe — src only changes when activeItem changes */}
        <div className="bg-black">
          <iframe
            key={`${activeItem.spotifyType}-${activeItem.spotifyId}`}
            title={`Spotify player: ${activeItem.title}`}
            src={embedUrl}
            width="100%"
            height={frameHeight}
            frameBorder="0"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="eager"
            referrerPolicy="strict-origin-when-cross-origin"
            className="block w-full transition-[height] duration-200"
          />
        </div>
      </div>
    </aside>
  );
};
