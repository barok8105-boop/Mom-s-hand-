export type SpotifyEmbedType = 'playlist' | 'album' | 'track';

export type SpotifyCategory =
  | 'Ethiopian Cooking Music'
  | 'Relaxing Cooking Music'
  | 'African Cooking Vibes'
  | 'International Cooking Music'
  | 'Morning Coffee Music';

export const SPOTIFY_CATEGORIES: SpotifyCategory[] = [
  'Ethiopian Cooking Music',
  'Relaxing Cooking Music',
  'African Cooking Vibes',
  'International Cooking Music',
  'Morning Coffee Music',
];

export interface SpotifyEmbedItem {
  id: string;
  spotifyType: SpotifyEmbedType;
  spotifyId: string;
  title: string;
  subtitle: string;
  category: SpotifyCategory;
  description: string;
  thumbnailUrl?: string;
  isCustom?: boolean;
}

export function getSpotifyEmbedUrl(type: SpotifyEmbedType, spotifyId: string): string {
  return `https://open.spotify.com/embed/${type}/${encodeURIComponent(spotifyId)}?utm_source=generator&theme=0`;
}

export function getSpotifyOpenUrl(type: SpotifyEmbedType, spotifyId: string): string {
  return `https://open.spotify.com/${type}/${encodeURIComponent(spotifyId)}`;
}

export function formatSpotifyKind(type: SpotifyEmbedType): string {
  if (type === 'playlist') return 'Playlist';
  if (type === 'album') return 'Album';
  return 'Song';
}

export interface ParsedSpotifyLink {
  spotifyType: SpotifyEmbedType;
  spotifyId: string;
  embedUrl: string;
  openUrl: string;
}

export function parseSpotifyInput(raw: string): ParsedSpotifyLink | null {
  const input = raw.trim();
  if (!input) return null;

  const uriMatch = input.match(/^spotify:(playlist|album|track):([A-Za-z0-9]{22})$/);
  if (uriMatch) {
    const spotifyType = uriMatch[1] as SpotifyEmbedType;
    const spotifyId = uriMatch[2];
    return {
      spotifyType,
      spotifyId,
      embedUrl: getSpotifyEmbedUrl(spotifyType, spotifyId),
      openUrl: getSpotifyOpenUrl(spotifyType, spotifyId),
    };
  }

  let candidate = input;
  if (!/^https?:\/\//i.test(candidate) && candidate.startsWith('open.spotify.com/')) {
    candidate = `https://${candidate}`;
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.hostname !== 'open.spotify.com') return null;
    const pathMatch = parsed.pathname.match(
      /^\/(?:intl-[a-z]{2}(?:-[a-z]{2})?\/)?(?:embed\/)?(playlist|album|track)\/([A-Za-z0-9]{22})\/?$/i
    );
    if (!pathMatch) return null;
    const spotifyType = pathMatch[1].toLowerCase() as SpotifyEmbedType;
    const spotifyId = pathMatch[2];
    return {
      spotifyType,
      spotifyId,
      embedUrl: getSpotifyEmbedUrl(spotifyType, spotifyId),
      openUrl: getSpotifyOpenUrl(spotifyType, spotifyId),
    };
  } catch {
    return null;
  }
}

/**
 * Every playlist, album, and track ID below was verified directly against
 * Spotify's official oEmbed API (https://open.spotify.com/oembed).
 */
export const CURATED_SPOTIFY_ITEMS: SpotifyEmbedItem[] = [
  // Ethiopian Cooking Music
  {
    id: 'sp-et-ethiopiques-all',
    spotifyType: 'playlist',
    spotifyId: '7gkMJUiZc7hglZNsTrdTvt',
    title: 'ETHIOPIQUES vol 1 - 30',
    subtitle: 'Ethiopian Golden Era & Ethio-Jazz',
    category: 'Ethiopian Cooking Music',
    description:
      'Timeless Addis Ababa classics from the celebrated Éthiopiques collection — warm horns, mesenko grooves, and soul for slow-simmering doro wat.',
    thumbnailUrl:
      'https://mosaic.scdn.co/300/ab67616d00001e020dfd989e7a5a3262b5c95574ab67616d00001e023d2ff02d83be9464cb4666f1ab67616d00001e024d71a02efd576a235ec79f38ab67616d00001e028af3cdce96d5f93799fe0e2b',
  },
  {
    id: 'sp-et-beauty',
    spotifyType: 'playlist',
    spotifyId: '7LxNNHpEiC6KUH6iB742ux',
    title: 'Beauty of ETHIOPIA',
    subtitle: 'Contemporary & Traditional Ethiopian Mix',
    category: 'Ethiopian Cooking Music',
    description:
      'Uplifting Ethiopian rhythms and beloved melodies curated for lively family dinners, injera evenings, and weekend feasts.',
    thumbnailUrl:
      'https://image-cdn-ak.spotifycdn.com/image/ab67706c0000da84532cdc197acfe6e5c86ab5b6',
  },
  {
    id: 'sp-et-90s',
    spotifyType: 'playlist',
    spotifyId: '5uAqA11GCqx76BMCILBlze',
    title: 'Best 90s Ethiopian Music',
    subtitle: 'Classic 90s Nostalgia',
    category: 'Ethiopian Cooking Music',
    description:
      'Beloved 1990s Ethiopian favorites that bring the warmth of home kitchens and holiday gatherings straight to your counter.',
    thumbnailUrl:
      'https://image-cdn-ak.spotifycdn.com/image/ab67706c0000da844c33091bbbe888dce34a7ff8',
  },
  {
    id: 'sp-et-album-vol4',
    spotifyType: 'album',
    spotifyId: '5VKvVk4gaPAJyXjof8NnzX',
    title: 'Éthiopiques, Vol. 4: Ethio Jazz 1969–1974',
    subtitle: 'Mulatu Astatke',
    category: 'Ethiopian Cooking Music',
    description:
      'The iconic album by the father of Ethio-jazz — vibraphone, deep brass, and pentatonic Ethiopian scales ideal for cooking from scratch.',
    thumbnailUrl:
      'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e023d2ff02d83be9464cb4666f1',
  },
  {
    id: 'sp-et-track-yekermo',
    spotifyType: 'track',
    spotifyId: '6eNOgE9gdpOx8Tztf4tbCF',
    title: 'Yèkèrmo Sèw',
    subtitle: 'Mulatu Astatke · Single Track',
    category: 'Ethiopian Cooking Music',
    description:
      'A Man of Experience and Wisdom — hypnotic Ethiopian brass and percussion that turns chopping onions into pure ceremony.',
    thumbnailUrl:
      'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e023d2ff02d83be9464cb4666f1',
  },
  {
    id: 'sp-et-track-tezeta',
    spotifyType: 'track',
    spotifyId: '7JPNvoMjoIXkTDAMx9Aajj',
    title: 'Tezeta',
    subtitle: 'Mulatu Astatke · Single Track',
    category: 'Ethiopian Cooking Music',
    description:
      'Nostalgia and longing in classic Ethio-jazz form — a soulful companion for evening tea or roasting buna beans.',
    thumbnailUrl:
      'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e0205ae534a661e44f25951e41b',
  },

  // Relaxing Cooking Music
  {
    id: 'sp-rel-dinner-party',
    spotifyType: 'playlist',
    spotifyId: '3WJ7o4u2cSa9wreIzx2KLP',
    title: 'COOKING MUSIC · Dinner Party',
    subtitle: 'Smooth Kitchen Groove',
    category: 'Relaxing Cooking Music',
    description:
      'Easy-going dinner party soundtrack designed to keep your pace steady and relaxed from prep board to candlelit table.',
    thumbnailUrl:
      'https://image-cdn-ak.spotifycdn.com/image/ab67706c0000d72cbbd46a6a8f90af89be8e58b1',
  },
  {
    id: 'sp-rel-jazz-bg',
    spotifyType: 'playlist',
    spotifyId: '37i9dQZF1DWV7EzJMK2FUI',
    title: 'Jazz in the Background',
    subtitle: 'Official Spotify Editorial',
    category: 'Relaxing Cooking Music',
    description:
      'Warm, mellow instrumental jazz that lingers effortlessly behind the sizzle of garlic and butter.',
    thumbnailUrl:
      'https://i.scdn.co/image/ab67706f00000002472120b92edea982b5feb264',
  },
  {
    id: 'sp-rel-afternoon-acoustic',
    spotifyType: 'playlist',
    spotifyId: '37i9dQZF1DX4E3UdUs7fUx',
    title: 'Afternoon Acoustic',
    subtitle: 'Official Spotify Editorial',
    category: 'Relaxing Cooking Music',
    description:
      'Gentle unplugged guitar and cozy vocals made for calm Sunday baking and unhurried afternoon soups.',
    thumbnailUrl:
      'https://i.scdn.co/image/ab67706f00000002b1edb7e4a9aed5d7cb8a5b66',
  },
  {
    id: 'sp-rel-unwind',
    spotifyType: 'playlist',
    spotifyId: '37i9dQZF1DWU0ScTcjJBdj',
    title: 'Relax & Unwind',
    subtitle: 'Official Spotify Editorial',
    category: 'Relaxing Cooking Music',
    description:
      'Soft, comforting songs to ease out of a busy day while preparing a nourishing weeknight dinner.',
    thumbnailUrl:
      'https://i.scdn.co/image/ab67706f00000002fc7482f52fd07ec413b38e1a',
  },

  // African Cooking Vibes
  {
    id: 'sp-af-rostra',
    spotifyType: 'playlist',
    spotifyId: '0uFx8t2XVlY7SGG1rZLwK0',
    title: 'Rostra Afrobeats',
    subtitle: 'Contemporary Afrobeats Mix',
    category: 'African Cooking Vibes',
    description:
      'Sun-drenched Afrobeats rhythms full of joy and energy — built for stirring jollof rice, grilling suya, and cooking with friends.',
    thumbnailUrl:
      'https://image-cdn-fa.spotifycdn.com/image/ab67706c0000da8493cf07dceff8252ef990bc63',
  },
  {
    id: 'sp-af-banga',
    spotifyType: 'playlist',
    spotifyId: '46KiutgNdHl7ojpTR3ACD9',
    title: 'ANOTHA BANGA',
    subtitle: 'Chill Afro & Tropical Vibes',
    category: 'African Cooking Vibes',
    description:
      'Laid-back African and warm tropical cuts that bring an effortless coastal breeze straight into your kitchen.',
    thumbnailUrl:
      'https://image-cdn-ak.spotifycdn.com/image/ab67706c0000da842fbf820ce2cac437964a8fac',
  },
  {
    id: 'sp-af-jamaican',
    spotifyType: 'playlist',
    spotifyId: '2Hig1N0ofbXWV8VzTXNLyl',
    title: 'Jamaican Ting',
    subtitle: 'Afro-Caribbean Kitchen Energy',
    category: 'African Cooking Vibes',
    description:
      'Warm island grooves celebrating the African diaspora — lively percussion for jerk cooking, plantains, and spicy stews.',
    thumbnailUrl:
      'https://image-cdn-fa.spotifycdn.com/image/ab67706c0000da8436bf6fde76a7cb0061b8bd43',
  },

  // International Cooking Music
  {
    id: 'sp-int-world-update',
    spotifyType: 'playlist',
    spotifyId: '4kwJysdxxOZC0yw8kRTU97',
    title: '4A+E World Music Update',
    subtitle: 'Global Curated Selections',
    category: 'International Cooking Music',
    description:
      'Fresh traditional and contemporary music from across Asia, Africa, Europe, and the Americas — pair with your World Food Passport.',
    thumbnailUrl:
      'https://image-cdn-ak.spotifycdn.com/image/ab67706c0000da84cf147c8ec52a7dea02045838',
  },
  {
    id: 'sp-int-dolce-vita',
    spotifyType: 'playlist',
    spotifyId: '5b7PsT0ngB7gTjKCLrk75z',
    title: 'La Dolce Vita Classics',
    subtitle: 'Italian Trattoria Kitchen',
    category: 'International Cooking Music',
    description:
      'Timeless Italian melodies evoking sunlit piazzas while kneading fresh pasta dough or simmering Sunday marinara.',
    thumbnailUrl:
      'https://mosaic.scdn.co/300/ab67616d00001e020b574b8457903edc17106cbdab67616d00001e0243f31270130c3a66bf94d2efab67616d00001e025f393dd4da5da79ec3326a38ab67616d00001e02b93ffcffe8041c3265b34c35',
  },
  {
    id: 'sp-int-med',
    spotifyType: 'playlist',
    spotifyId: '7L2uD5RURryn0sY3q7AGd0',
    title: 'summer in the med',
    subtitle: 'Mediterranean Coastal Vibes',
    category: 'International Cooking Music',
    description:
      'Unhurried Mediterranean warmth perfect for olive oil, lemon, fresh herbs, flatbreads, and long table conversations.',
    thumbnailUrl:
      'https://image-cdn-fa.spotifycdn.com/image/ab67706c0000da841648ef0df38c97be004b0830',
  },
  {
    id: 'sp-int-viva-latino',
    spotifyType: 'playlist',
    spotifyId: '37i9dQZF1DX10zKzsJ2jva',
    title: 'Viva Latino',
    subtitle: 'Official Spotify Editorial',
    category: 'International Cooking Music',
    description:
      'Vibrant Latin rhythms across continents for tacos, enchiladas, feijoada, and lively weekend feasts.',
    thumbnailUrl:
      'https://i.scdn.co/image/ab67706f00000002808194cee8888d8bb490b721',
  },
  {
    id: 'sp-int-old-world',
    spotifyType: 'playlist',
    spotifyId: '3Trn5ZptFnDJGSXrKI8I7b',
    title: 'Old Weird World',
    subtitle: 'Global Archival Sounds',
    category: 'International Cooking Music',
    description:
      'A rich global archive of folk, traditional, and vintage recordings spanning dozens of cultures around the globe.',
    thumbnailUrl:
      'https://i.scdn.co/image/ab67616d00001e026b141f5256340a026101b996',
  },
  {
    id: 'sp-int-album-buena',
    spotifyType: 'album',
    spotifyId: '6DPdEaZ0KDBCCgXyy4q8bi',
    title: 'Buena Vista Social Club',
    subtitle: 'Buena Vista Social Club · Classic Album',
    category: 'International Cooking Music',
    description:
      'One of the greatest kitchen albums ever recorded — warm Cuban son, acoustic guitar, and effortless storytelling.',
    thumbnailUrl:
      'https://image-cdn-ak.spotifycdn.com/image/ab67616d00001e025c307d8cca81e76a0ee5c682',
  },
  {
    id: 'sp-int-album-getz',
    spotifyType: 'album',
    spotifyId: '5p7LZlOPMvScCXw5M77xyV',
    title: 'Getz/Gilberto',
    subtitle: 'Stan Getz & João Gilberto · Classic Album',
    category: 'International Cooking Music',
    description:
      'Breezy Brazilian bossa nova mastery — silk-smooth saxophone and acoustic guitar for evening cooking and dining.',
    thumbnailUrl:
      'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e028d9a274c2883fa8520a0d432',
  },

  // Morning Coffee Music
  {
    id: 'sp-cof-table-jazz',
    spotifyType: 'playlist',
    spotifyId: '37i9dQZF1DWVqfgj8NZEp1',
    title: 'Coffee Table Jazz',
    subtitle: 'Official Spotify Editorial',
    category: 'Morning Coffee Music',
    description:
      'Smooth morning jazz crafted for freshly brewed coffee, Ethiopian buna ceremonies, and calm breakfast prep.',
    thumbnailUrl:
      'https://i.scdn.co/image/ab67706f000000021552736d6a00ef0a51532d0c',
  },
  {
    id: 'sp-cof-coffeehouse',
    spotifyType: 'playlist',
    spotifyId: '37i9dQZF1DX6ziVCJnEm59',
    title: 'Your Favorite Coffeehouse',
    subtitle: 'Official Spotify Editorial',
    category: 'Morning Coffee Music',
    description:
      'Acoustic café favorites with gentle warmth for warm pastries, pour-overs, and slow weekend mornings.',
    thumbnailUrl:
      'https://i.scdn.co/image/ab67706f00000002162cd5179565725e7a1b5ac2',
  },
  {
    id: 'sp-cof-peaceful-piano',
    spotifyType: 'playlist',
    spotifyId: '37i9dQZF1DX4sWSpwq3LiO',
    title: 'Peaceful Piano',
    subtitle: 'Official Spotify Editorial',
    category: 'Morning Coffee Music',
    description:
      'Quiet solo piano notes for early risers brewing tea or setting out morning fruit and bread.',
    thumbnailUrl:
      'https://i.scdn.co/image/ab67706f0000000270e1fb7db7b45809d6a80377',
  },
  {
    id: 'sp-cof-lofi',
    spotifyType: 'playlist',
    spotifyId: '37i9dQZF1DWWQRwui0ExPn',
    title: 'lofi beats',
    subtitle: 'Official Spotify Editorial',
    category: 'Morning Coffee Music',
    description:
      'Chill, mellow beats to ease into breakfast, meal-prepping, and quiet kitchen focus.',
    thumbnailUrl:
      'https://i.scdn.co/image/ab67706f00000002266beb50b0032b0f140a749e',
  },
];
