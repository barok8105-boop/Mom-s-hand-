import { CommunityChallenge, MonthlyRelease, RoadmapItem } from '../types';

export interface SubstitutionGuideItem {
  id: string;
  category: 'Oils' | 'Flours' | 'Spices' | 'Dairy' | 'Binders & Acids';
  original: string;
  substitute: string;
  ratio: string;
  flavorImpact: string;
  textureImpact: string;
  bestFor: string;
}

export const SUBSTITUTION_GUIDE: SubstitutionGuideItem[] = [
  {
    id: 'sub-kibbeh',
    category: 'Oils',
    original: 'Niter Kibbeh (Ethiopian spiced butter)',
    substitute: 'Pure ghee + pinch cardamom, fenugreek & turmeric',
    ratio: '1 : 1',
    flavorImpact: 'Slightly gentler herbal warmth than traditional multi-spice infusion.',
    textureImpact: 'Identical glossy sheen in slow-simmered wats.',
    bestFor: 'Doro Wat, Misir Wat, Tibs',
  },
  {
    id: 'sub-ev-olive',
    category: 'Oils',
    original: 'Extra-virgin olive oil',
    substitute: 'Cold-pressed avocado or sunflower oil',
    ratio: '1 : 1',
    flavorImpact: 'Cleaner and less peppery—add a squeeze of lemon at finish if desired.',
    textureImpact: 'Same sautéing body with higher smoke point for stir-fries.',
    bestFor: 'Roasted vegetables, stews, salads',
  },
  {
    id: 'sub-teff',
    category: 'Flours',
    original: '100% Teff flour',
    substitute: '50% teff + 50% sorghum flour (gluten-free)',
    ratio: '1 : 1 by weight',
    flavorImpact: 'Lighter, slightly less earthy fermentation tang.',
    textureImpact: 'Soft pliable flatbread; holds shape well when rolling.',
    bestFor: 'Injera, flatbreads, hearty pancakes',
  },
  {
    id: 'sub-00-flour',
    category: 'Flours',
    original: 'Italian 00 wheat flour',
    substitute: 'Unbleached all-purpose flour',
    ratio: '1 : 1 by weight',
    flavorImpact: 'Virtually identical neutral wheat sweetness.',
    textureImpact: 'Slightly firmer chew in fresh pasta or pizza dough.',
    bestFor: 'Fresh tagliatelle, flatbreads',
  },
  {
    id: 'sub-berbere',
    category: 'Spices',
    original: 'Ethiopian berbere blend',
    substitute: 'Paprika + cayenne + cumin + coriander + ginger + cardamom + clove',
    ratio: '2 tbsp paprika : 1 tsp each warm spices',
    flavorImpact: 'Balanced warmth and color without rare korarima aromatics.',
    textureImpact: 'Same rich paste base when bloomed in oil.',
    bestFor: 'Doro Wat, Shiro, Lentil stews',
  },
  {
    id: 'sub-tamarind',
    category: 'Binders & Acids',
    original: 'Tamarind paste',
    substitute: 'Fresh lime juice + light brown sugar',
    ratio: '1 tbsp lime + 1 tsp brown sugar per tbsp paste',
    flavorImpact: 'Brighter citrus acidity with less dried-fruit depth.',
    textureImpact: 'Slightly thinner glaze; simmer 30 seconds longer.',
    bestFor: 'Pad Thai, tangy curries',
  },
  {
    id: 'sub-ghee',
    category: 'Dairy',
    original: 'Ghee or butter',
    substitute: 'Neutral sunflower oil or refined coconut oil',
    ratio: '3/4 tbsp oil per 1 tbsp butter',
    flavorImpact: 'Removes nutty toasted milk aroma (dairy-free friendly).',
    textureImpact: 'Silky finish in sauces and dals.',
    bestFor: 'Shiro, Dal Tadka, baking',
  },
  {
    id: 'sub-feta',
    category: 'Dairy',
    original: 'Greek feta cheese',
    substitute: 'Pressed firm tofu + lemon juice + sea salt + olive oil',
    ratio: '1 : 1 crumbled',
    flavorImpact: 'Mild tangy brightness (fully vegan).',
    textureImpact: 'Crumbles similarly inside savory pies and salads.',
    bestFor: 'Spanakopita, Mediterranean bowls',
  },
  {
    id: 'sub-cream',
    category: 'Dairy',
    original: 'Heavy whipping cream',
    substitute: 'Chilled full-fat coconut cream (solid top layer)',
    ratio: '1 : 1 chilled',
    flavorImpact: 'Light natural sweetness with subtle coconut hint.',
    textureImpact: 'Holds soft peaks well for chilled desserts.',
    bestFor: 'Pavlova, berry toppings, creamy curries',
  },
];

export const INITIAL_RELEASES: MonthlyRelease[] = [
  {
    id: 'rel-2026-12',
    month: 'December 2026',
    title: 'Horn of Africa & Global Comfort Edition',
    summary:
      'Featuring heirloom Ethiopian kitchen staples alongside slow-simmered dishes from Japan, Italy, and Mexico.',
    newRecipes: ['Doro Wat', 'Shiro Wat', 'Teff Injera', 'Buna Ceremony Coffee', 'Tokyo Shoyu Ramen', 'Mole Poblano'],
    newCountries: ['Ethiopia (Featured Hub)', 'Japan', 'Italy', 'Mexico'],
    challengeTitle: 'Share Your Slow-Simmered Family Stew',
    status: 'published',
    publishDate: '2026-12-01',
  },
  {
    id: 'rel-2027-01',
    month: 'January 2027',
    title: 'Warming Soups & Affordable Pantry Traditions',
    summary:
      'Scheduled expansion featuring everyday lentil, bean, and flatbread traditions submitted by the global community.',
    newRecipes: ['Senegalese Yassa', 'Turkish Red Lentil Soup', 'Korean Kimchi Jjigae'],
    newCountries: ['Senegal', 'Ghana', 'Vietnam'],
    challengeTitle: 'Under $10 Family Table Challenge',
    status: 'scheduled',
    publishDate: '2027-01-01',
  },
];

export const INITIAL_CHALLENGES: CommunityChallenge[] = [
  {
    id: 'ch-slow-stew',
    title: 'Slow-Simmered Family Stew',
    countryFocus: 'Worldwide',
    deadline: 'January 15, 2027',
    description:
      'Cook any comforting stew from your own family tradition or a new country in our directory. Share the story behind why it matters in your home.',
    participantsCount: 14,
    entries: [
      {
        id: 'ent-1',
        author: 'Selam T.',
        dishName: 'Sunday Shiro & Gomen',
        note: 'Added fresh minced garlic right at the end just like my grandmother in Gondar.',
        createdAt: '2026-12-22',
      },
      {
        id: 'ent-2',
        author: 'Kenji M.',
        dishName: 'Clear Kombu Shoyu Ramen',
        note: 'First time timing 6.5-minute eggs—came out silky golden.',
        createdAt: '2026-12-26',
      },
    ],
  },
  {
    id: 'ch-pantry-rescue',
    title: 'Zero-Waste Pantry Meal',
    countryFocus: 'Open Kitchen',
    deadline: 'January 31, 2027',
    description:
      'Use What’s in My Kitchen? to cook a nourishing dinner using mostly ingredients already inside your cupboard.',
    participantsCount: 9,
    entries: [],
  },
];

export const INITIAL_ROADMAP: RoadmapItem[] = [
  {
    id: 'rm-1',
    title: 'Expand Ethiopian regional stews & fasting dishes',
    category: 'Countries & Recipes',
    stage: 'Cooking Now',
    description: 'Adding Misir Wat, Gomen, Azifa, and Beyaynetu platter guides with exact spice blends.',
    votes: 48,
  },
  {
    id: 'rm-2',
    title: 'Voice-activated hands-free timer controls',
    category: 'Cooking Mode',
    stage: 'Planned',
    description: 'Start, pause, and jump between cooking steps without touching your screen.',
    votes: 36,
  },
  {
    id: 'rm-3',
    title: 'Oromo, Tigrinya & Yoruba UI translations',
    category: 'Languages',
    stage: 'Community Request',
    description: 'Expanding African language coverage alongside Amharic and Swahili.',
    votes: 62,
  },
  {
    id: 'rm-4',
    title: 'Printable family recipe book PDF export',
    category: 'Secret Recipe Book',
    stage: 'Planned',
    description: 'Turn your saved family stories and photos into a clean heirloom booklet layout.',
    votes: 29,
  },
  {
    id: 'rm-5',
    title: 'Offline saved recipe cards & shopping lists',
    category: 'PWA & Accessibility',
    stage: 'Shipped',
    description: 'Save any recipe to read offline, convert units, and print cleanly with zero clutter.',
    votes: 54,
  },
];

export const ACHIEVEMENT_BADGES = [
  { id: 'first-dish', title: 'First Dish Cooked', requirement: 1, description: 'Complete your first recipe in Mom’s Hand.' },
  { id: 'three-countries', title: 'Three-Nation Table', requirement: 3, description: 'Collect Kitchen Passport stamps from 3 distinct countries.' },
  { id: 'five-stamps', title: 'Global Home Cook', requirement: 5, description: 'Cook traditional dishes from 5 different countries.' },
  { id: 'horn-of-africa', title: 'Ethiopian Table Explorer', requirement: 1, description: 'Prepare any traditional Ethiopian dish (Doro Wat, Shiro, Injera, or Buna).' },
  { id: 'recipe-keeper', title: 'Family Story Keeper', requirement: 1, description: 'Preserve a personal recipe in Mom’s Secret Recipe Book.' },
];

export const CONVERTER_UNITS = [
  { key: 'g', label: 'Grams (g)', toMlOrG: 1, kind: 'weight' as const },
  { key: 'kg', label: 'Kilograms (kg)', toMlOrG: 1000, kind: 'weight' as const },
  { key: 'oz', label: 'Ounces (oz)', toMlOrG: 28.3495, kind: 'weight' as const },
  { key: 'lb', label: 'Pounds (lb)', toMlOrG: 453.592, kind: 'weight' as const },
  { key: 'tsp', label: 'Teaspoons (tsp)', toMlOrG: 5, kind: 'volume' as const },
  { key: 'tbsp', label: 'Tablespoons (tbsp)', toMlOrG: 15, kind: 'volume' as const },
  { key: 'cup', label: 'US Cups (cup)', toMlOrG: 240, kind: 'volume' as const },
  { key: 'ml', label: 'Milliliters (ml)', toMlOrG: 1, kind: 'volume' as const },
  { key: 'l', label: 'Liters (L)', toMlOrG: 1000, kind: 'volume' as const },
];
