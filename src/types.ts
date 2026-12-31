export type Continent =
  | 'Africa'
  | 'Asia'
  | 'Europe'
  | 'North America'
  | 'South America'
  | 'Oceania';

export type MealCategory =
  | 'Breakfast'
  | 'Lunch'
  | 'Dinner'
  | 'Desserts'
  | 'Drinks';

export type DifficultyLevel = 'Beginner' | 'Intermediate' | 'Traditional Craft';

export type DietaryTag =
  | 'Vegetarian'
  | 'Vegan'
  | 'Halal'
  | 'Gluten-Free'
  | 'Dairy-Free'
  | 'Beginner-Friendly'
  | 'Budget-Friendly';

export type AllergenType =
  | 'Gluten'
  | 'Dairy'
  | 'Eggs'
  | 'Peanuts'
  | 'Tree Nuts'
  | 'Soy'
  | 'Fish'
  | 'Shellfish'
  | 'Sesame';

export type LanguageCode =
  | 'en'
  | 'am'
  | 'ar'
  | 'fr'
  | 'es'
  | 'pt'
  | 'de'
  | 'it'
  | 'zh'
  | 'ja'
  | 'ko'
  | 'hi'
  | 'sw'
  | 'tr'
  | 'ru'
  | 'he'
  | 'fa'
  | 'vi'
  | 'th'
  | 'id';

export interface LanguageConfig {
  code: LanguageCode;
  name: string;
  nativeName: string;
  rtl?: boolean;
  aiName: string;
}

export interface IngredientItem {
  name: string;
  amount: number;
  unit: string;
  notes?: string;
  category?: 'oil' | 'flour' | 'spice' | 'produce' | 'protein' | 'dairy' | 'pantry' | 'liquid';
  approxUsd?: number;
}

export interface RecipeStep {
  instruction: string;
  timerMinutes?: number;
  safetyNote?: string;
}

export interface SubstitutionNote {
  ingredient: string;
  alternative: string;
  flavorEffect: string;
  textureEffect: string;
  prepAdjustment: string;
}

export interface PlateTheme {
  bgFrom: string;
  bgTo: string;
  accent: string;
  monogram: string;
  motif: 'pot' | 'bowl' | 'bread' | 'cup' | 'spice' | 'plate';
}

export interface Recipe {
  id: string;
  slug: string;
  title: string;
  nativeTitle?: string;
  countryCode: string;
  countryName: string;
  continent: Continent;
  category: MealCategory;
  difficulty: DifficultyLevel;
  prepMinutes: number;
  cookMinutes: number;
  servings: number;
  summary: string;
  culturalHistory: string;
  season: 'All Year' | 'Spring' | 'Summer' | 'Autumn' | 'Winter';
  imageUrl?: string;
  plateTheme: PlateTheme;
  dietaryTags: DietaryTag[];
  allergens: AllergenType[];
  estimatedBudgetTier: 'Low' | 'Moderate' | 'Special Occasion';
  trending?: boolean;
  popular?: boolean;
  newlyAdded?: boolean;
  dailyFeatured?: boolean;
  ingredients: IngredientItem[];
  instructions: RecipeStep[];
  substitutions: SubstitutionNote[];
  tips: string[];
  commonMistakes: string[];
  foodSafety: string;
  sourceLabel?: string;
  status?: 'published' | 'pending' | 'draft';
  publishedMonth?: string;
}

export interface CountryInfo {
  code: string;
  name: string;
  continent: Continent;
  region: string;
  description: string;
  staples: string[];
  heritageHighlight?: string;
}

export interface RecipeReview {
  id: string;
  recipeId: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
  reported?: boolean;
}

export interface PersonalRecipe {
  id: string;
  title: string;
  familyOrigin: string;
  countryName: string;
  story: string;
  ingredients: string;
  instructions: string;
  visibility: 'private' | 'public';
  folderId?: string;
  photoDataUrl?: string;
  createdAt: string;
  authorName: string;
  status?: 'published' | 'pending';
}

export interface RecipeFolder {
  id: string;
  name: string;
  description: string;
  recipeIds: string[];
}

export interface WeeklyMealPlan {
  id: string;
  weekLabel: string;
  slots: Record<string, { breakfast?: string; lunch?: string; dinner?: string }>;
  updatedAt: string;
}

export interface PassportStamp {
  recipeId: string;
  countryCode: string;
  countryName: string;
  recipeTitle: string;
  completedAt: string;
  photoDataUrl?: string;
  note?: string;
  shared?: boolean;
}

export interface FeedbackEntry {
  id: string;
  type:
    | 'feedback'
    | 'suggestion'
    | 'complaint'
    | 'bug'
    | 'recipe'
    | 'country'
    | 'language'
    | 'feature'
    | 'support';
  name?: string;
  subject: string;
  details: string;
  contactEmail?: string;
  deliveryStatus?: 'delivered' | 'not_configured' | 'failed';
  createdAt: string;
  status: 'Submitted' | 'Under Review' | 'Planned' | 'Completed';
}

export interface RoadmapItem {
  id: string;
  title: string;
  category: string;
  stage: 'Community Request' | 'Planned' | 'In Progress' | 'Cooking Now' | 'Shipped';
  description: string;
  votes: number;
}

export interface MonthlyRelease {
  id: string;
  month: string;
  title: string;
  summary: string;
  newRecipes: string[];
  newCountries: string[];
  challengeTitle: string;
  status: 'published' | 'scheduled' | 'draft';
  publishDate: string;
}

export interface CommunityChallenge {
  id: string;
  title: string;
  countryFocus: string;
  deadline: string;
  description: string;
  participantsCount: number;
  entries: { id: string; author: string; dishName: string; note: string; photoDataUrl?: string; createdAt: string }[];
}

export interface ModerationReport {
  id: string;
  targetType: 'review' | 'community_recipe' | 'challenge_entry';
  targetId: string;
  targetLabel: string;
  reason: string;
  createdAt: string;
  resolved: boolean;
}

export interface NotificationItem {
  id: string;
  category: 'recipe' | 'monthly' | 'country' | 'language';
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
}

export interface NotificationPrefs {
  newRecipes: boolean;
  monthlyUpdates: boolean;
  newCountries: boolean;
  newLanguages: boolean;
  browserPushRequested: boolean;
}

export interface LocalUserProfile {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  salt: string;
  bio: string;
  homeCountry: string;
  dietaryPreferences: DietaryTag[];
  allergens: AllergenType[];
  privacyPassportPublic: boolean;
  privacyRecipesPublic: boolean;
  isAdmin: boolean;
  createdAt: string;
  emailVerified: false; // Local device mode only; real email verification requires external auth provider
}

export interface ServiceStatus {
  aiConfigured: boolean;
  translationConfigured: boolean;
  snapCookConfigured: boolean;
  youtubeConfigured?: boolean;
  cloudDatabaseConfigured: boolean;
  cloudAuthConfigured: boolean;
  emailServiceConfigured: boolean;
  emailProvider?: 'emailjs' | 'formsubmit' | 'none';
  feedbackRecipient?: string;
  storageMode: string;
  externalRequirements: {
    name: string;
    envVar: string;
    configured: boolean;
    note: string;
  }[];
}

export type AppPage =
  | 'home'
  | 'world-dishes'
  | 'countries'
  | 'country'
  | 'recipe'
  | 'explore'
  | 'pantry'
  | 'snap'
  | 'secret-book'
  | 'budget'
  | 'substitutions'
  | 'planner'
  | 'surprise'
  | 'community'
  | 'passport'
  | 'converter'
  | 'updates'
  | 'feedback'
  | 'account'
  | 'admin'
  | 'notifications'
  | 'service-status';
