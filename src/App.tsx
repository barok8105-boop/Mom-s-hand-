import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  BookOpen,
  ChefHat,
  Compass,
  Globe,
  Home,
  Menu,
  Moon,
  Shield,
  Sun,
  User,
  WifiOff,
  X,
} from 'lucide-react';
import {
  AppPage,
  CommunityChallenge,
  FeedbackEntry,
  LanguageCode,
  LocalUserProfile,
  ModerationReport,
  MonthlyRelease,
  NotificationItem,
  NotificationPrefs,
  PassportStamp,
  PersonalRecipe,
  Recipe,
  RecipeFolder,
  RecipeReview,
  ServiceStatus,
  WeeklyMealPlan,
} from './types';
import { ALL_RECIPES } from './data/worldDishes';
import {
  INITIAL_CHALLENGES,
  INITIAL_RELEASES,
  INITIAL_ROADMAP,
} from './data/seedContent';
import {
  LANGUAGES,
  detectBrowserLanguage,
  getLanguageConfig,
  getTranslations,
} from './i18n/languages';
import { loadJson, saveJson } from './lib/storage';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { BrandMark } from './components/BrandMark';
import { HelperDrawer } from './components/HelperDrawer';
import { PWAInstallButton } from './components/PWAInstallButton';
import { HomePage } from './pages/HomePage';
import { WorldDishesPage } from './pages/WorldDishesPage';
import { CountriesPage } from './pages/CountriesPage';
import { RecipeDetailPage } from './pages/RecipeDetailPage';
import {
  BudgetCookView,
  ConverterView,
  ExploreWorldView,
  PantryMatcherView,
  SnapAndCookView,
  SubstitutionsView,
  SurpriseMeView,
} from './pages/KitchenTools';
import {
  MealPlannerView,
  SecretRecipeBookView,
} from './pages/SecretBookAndPlanner';
import {
  CommunityKitchenView,
  KitchenPassportView,
} from './pages/CommunityAndPassport';
import {
  AdminDashboardView,
  FeedbackAndRoadmapView,
  MonthlyUpdatesView,
  NotificationsView,
} from './pages/UpdatesFeedbackAdmin';
import { AccountView, ServiceStatusView } from './pages/AccountAndStatus';

const STORAGE_KEYS = {
  lang: 'mh_lang_v1',
  dark: 'mh_dark_v1',
  lowData: 'mh_low_data_v1',
  favorites: 'mh_favorites_v1',
  recent: 'mh_recent_v1',
  reviews: 'mh_reviews_v1',
  personalRecipes: 'mh_personal_recipes_v1',
  folders: 'mh_folders_v1',
  mealPlan: 'mh_meal_plan_v1',
  stamps: 'mh_stamps_v1',
  feedback: 'mh_feedback_v1',
  roadmap: 'mh_roadmap_v1',
  releases: 'mh_releases_v1',
  challenges: 'mh_challenges_v1',
  reports: 'mh_reports_v1',
  notifications: 'mh_notifications_v1',
  notifPrefs: 'mh_notif_prefs_v1',
  users: 'mh_users_v1',
  currentUserId: 'mh_current_user_v1',
};

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'n-1',
    category: 'monthly',
    title: 'Fresh From Mom’s Kitchen — December Edition',
    body: 'Explore Doro Wat, Shiro Wat, Teff Injera, Buna coffee, Tokyo Shoyu Ramen, and Mole Poblano.',
    createdAt: '2026-12-01',
    read: false,
  },
  {
    id: 'n-2',
    category: 'country',
    title: '196-Country Directory Ready',
    body: 'Browse all six continents and request missing traditional recipes from any nation.',
    createdAt: '2026-12-10',
    read: false,
  },
];

const INITIAL_PREFS: NotificationPrefs = {
  newRecipes: true,
  monthlyUpdates: true,
  newCountries: true,
  newLanguages: true,
  browserPushRequested: false,
};

const KITCHEN_SUBNAV: { page: AppPage; label: string }[] = [
  { page: 'world-dishes', label: 'World Dishes' },
  { page: 'pantry', label: "What's in My Kitchen?" },
  { page: 'snap', label: 'Snap & Cook' },
  { page: 'secret-book', label: 'Secret Recipe Book' },
  { page: 'planner', label: 'Meal Planner' },
  { page: 'budget', label: 'Cook on a Budget' },
  { page: 'substitutions', label: 'Substitutions' },
  { page: 'surprise', label: 'Surprise Me' },
  { page: 'converter', label: 'Converter' },
];

export default function App() {
  const isOnline = useOnlineStatus();

  const [page, setPage] = useState<AppPage>('home');
  const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(null);
  const [selectedCountryCode, setSelectedCountryCode] = useState<string | null>(null);
  const [countryContinentParam, setCountryContinentParam] = useState<string | undefined>(undefined);

  const [menuOpen, setMenuOpen] = useState(false);
  const [helperOpen, setHelperOpen] = useState(false);
  const [helperRecipe, setHelperRecipe] = useState<Recipe | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [serviceStatus, setServiceStatus] = useState<ServiceStatus | null>(null);

  const [lang, setLang] = useState<LanguageCode>(() =>
    loadJson<LanguageCode>(STORAGE_KEYS.lang, detectBrowserLanguage())
  );
  const [darkMode, setDarkMode] = useState<boolean>(() =>
    loadJson<boolean>(STORAGE_KEYS.dark, false)
  );
  const [lowDataMode, setLowDataMode] = useState<boolean>(() =>
    loadJson<boolean>(STORAGE_KEYS.lowData, false)
  );

  const [favorites, setFavorites] = useState<string[]>(() =>
    loadJson<string[]>(STORAGE_KEYS.favorites, [])
  );
  const [recentlyViewed, setRecentlyViewed] = useState<string[]>(() =>
    loadJson<string[]>(STORAGE_KEYS.recent, [])
  );
  const [reviews, setReviews] = useState<RecipeReview[]>(() =>
    loadJson<RecipeReview[]>(STORAGE_KEYS.reviews, [])
  );
  const [personalRecipes, setPersonalRecipes] = useState<PersonalRecipe[]>(() =>
    loadJson<PersonalRecipe[]>(STORAGE_KEYS.personalRecipes, [])
  );
  const [folders, setFolders] = useState<RecipeFolder[]>(() =>
    loadJson<RecipeFolder[]>(STORAGE_KEYS.folders, [
      { id: 'fld-family', name: 'Family Favorites', description: 'Everyday staples loved at our table', recipeIds: [] },
    ])
  );
  const [mealPlan, setMealPlan] = useState<WeeklyMealPlan>(() =>
    loadJson<WeeklyMealPlan>(STORAGE_KEYS.mealPlan, {
      id: 'wk-current',
      weekLabel: 'This Week',
      slots: {},
      updatedAt: new Date().toISOString().slice(0, 10),
    })
  );
  const [stamps, setStamps] = useState<PassportStamp[]>(() =>
    loadJson<PassportStamp[]>(STORAGE_KEYS.stamps, [])
  );
  const [feedbackList, setFeedbackList] = useState<FeedbackEntry[]>(() =>
    loadJson<FeedbackEntry[]>(STORAGE_KEYS.feedback, [])
  );
  const [roadmap, setRoadmap] = useState(() =>
    loadJson(STORAGE_KEYS.roadmap, INITIAL_ROADMAP)
  );
  const [releases, setReleases] = useState<MonthlyRelease[]>(() =>
    loadJson<MonthlyRelease[]>(STORAGE_KEYS.releases, INITIAL_RELEASES)
  );
  const [challenges, setChallenges] = useState<CommunityChallenge[]>(() =>
    loadJson<CommunityChallenge[]>(STORAGE_KEYS.challenges, INITIAL_CHALLENGES)
  );
  const [reports, setReports] = useState<ModerationReport[]>(() =>
    loadJson<ModerationReport[]>(STORAGE_KEYS.reports, [])
  );
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    loadJson<NotificationItem[]>(STORAGE_KEYS.notifications, INITIAL_NOTIFICATIONS)
  );
  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefs>(() =>
    loadJson<NotificationPrefs>(STORAGE_KEYS.notifPrefs, INITIAL_PREFS)
  );
  const [users, setUsers] = useState<LocalUserProfile[]>(() =>
    loadJson<LocalUserProfile[]>(STORAGE_KEYS.users, [])
  );
  const [currentUserId, setCurrentUserId] = useState<string | null>(() =>
    loadJson<string | null>(STORAGE_KEYS.currentUserId, null)
  );

  const currentUser = useMemo(
    () => users.find((u) => u.id === currentUserId) ?? null,
    [users, currentUserId]
  );

  const languageConfig = getLanguageConfig(lang);
  const t = getTranslations(lang);
  const unreadNotifs = notifications.filter((n) => !n.read).length;

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    saveJson(STORAGE_KEYS.dark, darkMode);
  }, [darkMode]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = languageConfig.rtl ? 'rtl' : 'ltr';
    saveJson(STORAGE_KEYS.lang, lang);
  }, [lang, languageConfig.rtl]);

  useEffect(() => saveJson(STORAGE_KEYS.lowData, lowDataMode), [lowDataMode]);
  useEffect(() => saveJson(STORAGE_KEYS.favorites, favorites), [favorites]);
  useEffect(() => saveJson(STORAGE_KEYS.recent, recentlyViewed), [recentlyViewed]);
  useEffect(() => saveJson(STORAGE_KEYS.reviews, reviews), [reviews]);
  useEffect(() => saveJson(STORAGE_KEYS.personalRecipes, personalRecipes), [personalRecipes]);
  useEffect(() => saveJson(STORAGE_KEYS.folders, folders), [folders]);
  useEffect(() => saveJson(STORAGE_KEYS.mealPlan, mealPlan), [mealPlan]);
  useEffect(() => saveJson(STORAGE_KEYS.stamps, stamps), [stamps]);
  useEffect(() => saveJson(STORAGE_KEYS.feedback, feedbackList), [feedbackList]);
  useEffect(() => saveJson(STORAGE_KEYS.roadmap, roadmap), [roadmap]);
  useEffect(() => saveJson(STORAGE_KEYS.releases, releases), [releases]);
  useEffect(() => saveJson(STORAGE_KEYS.challenges, challenges), [challenges]);
  useEffect(() => saveJson(STORAGE_KEYS.reports, reports), [reports]);
  useEffect(() => saveJson(STORAGE_KEYS.notifications, notifications), [notifications]);
  useEffect(() => saveJson(STORAGE_KEYS.notifPrefs, notifPrefs), [notifPrefs]);
  useEffect(() => saveJson(STORAGE_KEYS.users, users), [users]);
  useEffect(() => saveJson(STORAGE_KEYS.currentUserId, currentUserId), [currentUserId]);

  useEffect(() => {
    fetch('/api/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setServiceStatus(data);
      })
      .catch(() => {
        setServiceStatus(null);
      });
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2800);
  };

  const navigate = (nextPage: AppPage, param?: string) => {
    if (nextPage === 'country' && param) {
      setSelectedCountryCode(param);
      setPage('countries');
    } else if (nextPage === 'countries') {
      setSelectedCountryCode(null);
      setCountryContinentParam(param);
      setPage('countries');
    } else {
      setPage(nextPage);
    }
    setMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openRecipe = (id: string) => {
    setSelectedRecipeId(id);
    setRecentlyViewed((prev) => [id, ...prev.filter((x) => x !== id)].slice(0, 8));
    setPage('recipe');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => {
      const exists = prev.includes(id);
      showToast(exists ? 'Removed from saved recipes' : 'Saved offline in your recipe book');
      return exists ? prev.filter((x) => x !== id) : [...prev, id];
    });
  };

  const reviewStats = useMemo(() => {
    const map: Record<string, { sum: number; count: number }> = {};
    for (const r of reviews) {
      if (!map[r.recipeId]) map[r.recipeId] = { sum: 0, count: 0 };
      map[r.recipeId].sum += r.rating;
      map[r.recipeId].count += 1;
    }
    const out: Record<string, { avg: number; count: number }> = {};
    for (const [id, v] of Object.entries(map)) {
      out[id] = { avg: v.sum / v.count, count: v.count };
    }
    return out;
  }, [reviews]);

  const activeRecipe = selectedRecipeId
    ? ALL_RECIPES.find((r) => r.id === selectedRecipeId) ?? null
    : null;

  const isKitchenSubPage = KITCHEN_SUBNAV.some((k) => k.page === page);

  const handleMarkCooked = (recipe: Recipe, note?: string, photoDataUrl?: string) => {
    const stamp: PassportStamp = {
      recipeId: recipe.id,
      countryCode: recipe.countryCode,
      countryName: recipe.countryName,
      recipeTitle: recipe.title,
      completedAt: new Date().toISOString().slice(0, 10),
      note,
      photoDataUrl,
      shared: currentUser?.privacyPassportPublic ?? false,
    };
    setStamps((prev) => [stamp, ...prev]);
    showToast(`Stamped ${recipe.countryName} in your Kitchen Passport`);
  };

  const handleAddToMealPlan = (recipeId: string) => {
    const rec = ALL_RECIPES.find((r) => r.id === recipeId);
    const defaultDay = 'Monday';
    const slotKey =
      rec?.category === 'Breakfast'
        ? 'breakfast'
        : rec?.category === 'Lunch'
        ? 'lunch'
        : 'dinner';
    setMealPlan((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString().slice(0, 10),
      slots: {
        ...prev.slots,
        [defaultDay]: {
          ...prev.slots[defaultDay],
          [slotKey]: recipeId,
        },
      },
    }));
    showToast(`Added to ${defaultDay} ${slotKey} in Meal Planner`);
  };

  return (
    <div className="min-h-screen bg-white text-neutral-950 transition-colors dark:bg-neutral-950 dark:text-neutral-50">
      {/* Clean 3-Zone Editorial Top Bar */}
      <header className="no-print sticky top-0 z-30 border-b border-neutral-200 bg-white/95 backdrop-blur-md dark:border-neutral-800 dark:bg-neutral-950/95">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="flex shrink-0 items-center gap-2.5 whitespace-nowrap focus-visible:outline-none"
          >
            <BrandMark className="h-6 w-6 text-neutral-950 dark:text-neutral-50" />
            <span className="font-serif text-lg font-semibold tracking-tight">Mom’s Hand</span>
          </button>

          {/* Zone 2: Concise single-line desktop nav */}
          <nav className="hidden items-center gap-6 text-sm font-medium text-neutral-600 md:flex dark:text-neutral-400">
            <button
              type="button"
              onClick={() => navigate('explore')}
              className={`whitespace-nowrap shrink-0 transition hover:text-neutral-950 dark:hover:text-neutral-50 ${
                page === 'explore' ? 'text-neutral-950 dark:text-neutral-50' : ''
              }`}
            >
              {t.navExplore}
            </button>
            <button
              type="button"
              onClick={() => navigate('countries')}
              className={`whitespace-nowrap shrink-0 transition hover:text-neutral-950 dark:hover:text-neutral-50 ${
                page === 'countries' ? 'text-neutral-950 dark:text-neutral-50' : ''
              }`}
            >
              {t.navCountries}
            </button>
            <button
              type="button"
              onClick={() => navigate('pantry')}
              className={`whitespace-nowrap shrink-0 transition hover:text-neutral-950 dark:hover:text-neutral-50 ${
                isKitchenSubPage ? 'text-neutral-950 dark:text-neutral-50' : ''
              }`}
            >
              {t.navKitchen}
            </button>
            <button
              type="button"
              onClick={() => navigate('community')}
              className={`whitespace-nowrap shrink-0 transition hover:text-neutral-950 dark:hover:text-neutral-50 ${
                page === 'community' ? 'text-neutral-950 dark:text-neutral-50' : ''
              }`}
            >
              {t.navCommunity}
            </button>
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              className="whitespace-nowrap shrink-0 transition hover:text-neutral-950 dark:hover:text-neutral-50"
            >
              More
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <button
            type="button"
            onClick={() => {
              setHelperRecipe(activeRecipe);
              setHelperOpen(true);
            }}
            className="shrink-0 whitespace-nowrap rounded-lg bg-neutral-950 px-4 py-2 text-xs font-medium text-white transition hover:opacity-85 dark:bg-neutral-100 dark:text-neutral-950"
          >
            {t.helperBtn}
          </button>
        </div>
      </header>

      {/* Kitchen Tools Sub-Navigation Bar */}
      {isKitchenSubPage && (
        <div className="no-print border-b border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900/60">
          <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 py-2 no-scrollbar sm:px-6 lg:px-8">
            {KITCHEN_SUBNAV.map((item) => (
              <button
                key={item.page}
                type="button"
                onClick={() => navigate(item.page)}
                className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  page === item.page
                    ? 'bg-neutral-950 text-white dark:bg-neutral-100 dark:text-neutral-950'
                    : 'text-neutral-600 hover:bg-neutral-200/70 dark:text-neutral-400 dark:hover:bg-neutral-800'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Main Content Container */}
      <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-8 lg:px-8 pb-20 md:pb-12">
        {page === 'home' && (
          <HomePage
            t={t}
            recipes={ALL_RECIPES}
            favorites={favorites}
            recentlyViewed={recentlyViewed}
            reviews={reviews}
            lowDataMode={lowDataMode}
            preferredDiet={currentUser?.dietaryPreferences ?? []}
            onOpenRecipe={openRecipe}
            onToggleFavorite={toggleFavorite}
            onNavigate={navigate}
            onShareToast={showToast}
            onOpenHelper={() => {
              setHelperRecipe(null);
              setHelperOpen(true);
            }}
          />
        )}

        {page === 'world-dishes' && (
          <WorldDishesPage
            recipes={ALL_RECIPES}
            favorites={favorites}
            lowDataMode={lowDataMode}
            onOpenRecipe={openRecipe}
            onToggleFavorite={toggleFavorite}
            onOpenCountry={(code) => navigate('country', code)}
            onShareToast={showToast}
            ratingStats={reviewStats}
          />
        )}

        {page === 'countries' && (
          <CountriesPage
            recipes={ALL_RECIPES}
            favorites={favorites}
            lowDataMode={lowDataMode}
            initialContinent={countryContinentParam}
            selectedCountryCode={selectedCountryCode}
            onSelectCountry={(code) => setSelectedCountryCode(code)}
            onOpenRecipe={openRecipe}
            onToggleFavorite={toggleFavorite}
            onRequestRecipe={(countryName, dishName) => {
              setFeedbackList((prev) => [
                {
                  id: `fb-${Date.now()}`,
                  type: 'recipe',
                  subject: `${dishName} (${countryName})`,
                  details: `Requested from the ${countryName} directory page.`,
                  createdAt: new Date().toISOString().slice(0, 10),
                  status: 'Submitted',
                },
                ...prev,
              ]);
            }}
          />
        )}

        {page === 'recipe' && activeRecipe && (
          <RecipeDetailPage
            recipe={activeRecipe}
            t={t}
            language={languageConfig}
            isFavorite={favorites.includes(activeRecipe.id)}
            isCooked={stamps.some((s) => s.recipeId === activeRecipe.id)}
            lowDataMode={lowDataMode}
            reviews={reviews}
            serviceStatus={serviceStatus}
            authorDefaultName={currentUser?.name ?? ''}
            onBack={() => navigate('home')}
            onOpenCountry={(code) => navigate('country', code)}
            onToggleFavorite={toggleFavorite}
            onAddReview={(recipeId, authorName, rating, comment) => {
              setReviews((prev) => [
                {
                  id: `rev-${Date.now()}`,
                  recipeId,
                  authorName,
                  rating,
                  comment,
                  createdAt: new Date().toISOString().slice(0, 10),
                },
                ...prev,
              ]);
              showToast('Review saved locally');
            }}
            onReportReview={(reviewId, label) => {
              setReports((prev) => [
                {
                  id: `rep-${Date.now()}`,
                  targetType: 'review',
                  targetId: reviewId,
                  targetLabel: label,
                  reason: 'Flagged for community review',
                  createdAt: new Date().toISOString().slice(0, 10),
                  resolved: false,
                },
                ...prev,
              ]);
              showToast('Report sent to Admin moderation queue');
            }}
            onMarkCooked={(r) => handleMarkCooked(r)}
            onAddToMealPlan={handleAddToMealPlan}
            onOpenHelperWithRecipe={(r) => {
              setHelperRecipe(r);
              setHelperOpen(true);
            }}
          />
        )}

        {page === 'explore' && (
          <ExploreWorldView
            recipes={ALL_RECIPES}
            onOpenCountry={(code) => navigate('country', code)}
            onOpenRecipe={openRecipe}
          />
        )}

        {page === 'pantry' && (
          <PantryMatcherView
            recipes={ALL_RECIPES}
            favorites={favorites}
            lowDataMode={lowDataMode}
            onOpenRecipe={openRecipe}
            onToggleFavorite={toggleFavorite}
          />
        )}

        {page === 'snap' && (
          <SnapAndCookView
            language={languageConfig}
            serviceStatus={serviceStatus}
            onOpenStatus={() => navigate('service-status')}
          />
        )}

        {page === 'secret-book' && (
          <SecretRecipeBookView
            recipes={ALL_RECIPES}
            favorites={favorites}
            personalRecipes={personalRecipes}
            folders={folders}
            defaultAuthor={currentUser?.name ?? ''}
            onAddPersonalRecipe={(entry) => {
              const item: PersonalRecipe = {
                ...entry,
                id: `pr-${Date.now()}`,
                createdAt: new Date().toISOString().slice(0, 10),
              };
              setPersonalRecipes((prev) => [item, ...prev]);
              showToast(
                entry.visibility === 'public'
                  ? 'Saved & queued for Admin moderation'
                  : 'Saved privately to Secret Recipe Book'
              );
            }}
            onDeletePersonalRecipe={(id) => {
              setPersonalRecipes((prev) => prev.filter((r) => r.id !== id));
              showToast('Recipe removed');
            }}
            onCreateFolder={(name, description) => {
              setFolders((prev) => [
                ...prev,
                { id: `fld-${Date.now()}`, name, description, recipeIds: [] },
              ]);
              showToast(`Folder "${name}" created`);
            }}
            onToggleFavoriteInFolder={(folderId, recipeId) => {
              setFolders((prev) =>
                prev.map((f) =>
                  f.id !== folderId
                    ? f
                    : {
                        ...f,
                        recipeIds: f.recipeIds.includes(recipeId)
                          ? f.recipeIds.filter((id) => id !== recipeId)
                          : [...f.recipeIds, recipeId],
                      }
                )
              );
            }}
            onOpenRecipe={openRecipe}
          />
        )}

        {page === 'planner' && (
          <MealPlannerView
            recipes={ALL_RECIPES}
            mealPlan={mealPlan}
            onUpdateSlot={(day, meal, recipeId) => {
              setMealPlan((prev) => ({
                ...prev,
                updatedAt: new Date().toISOString().slice(0, 10),
                slots: {
                  ...prev.slots,
                  [day]: {
                    ...prev.slots[day],
                    [meal]: recipeId || undefined,
                  },
                },
              }));
            }}
            onOpenRecipe={openRecipe}
          />
        )}

        {page === 'budget' && (
          <BudgetCookView
            recipes={ALL_RECIPES}
            language={languageConfig}
            serviceStatus={serviceStatus}
            onOpenRecipe={openRecipe}
          />
        )}

        {page === 'substitutions' && (
          <SubstitutionsView
            language={languageConfig}
            serviceStatus={serviceStatus}
          />
        )}

        {page === 'surprise' && (
          <SurpriseMeView
            recipes={ALL_RECIPES}
            favorites={favorites}
            lowDataMode={lowDataMode}
            onOpenRecipe={openRecipe}
            onToggleFavorite={toggleFavorite}
          />
        )}

        {page === 'converter' && <ConverterView />}

        {page === 'community' && (
          <CommunityKitchenView
            challenges={challenges}
            publicRecipes={personalRecipes}
            defaultAuthor={currentUser?.name ?? ''}
            onAddChallengeEntry={(challengeId, author, dishName, note, photoDataUrl) => {
              setChallenges((prev) =>
                prev.map((c) =>
                  c.id !== challengeId
                    ? c
                    : {
                        ...c,
                        entries: [
                          {
                            id: `ent-${Date.now()}`,
                            author,
                            dishName,
                            note,
                            photoDataUrl,
                            createdAt: new Date().toISOString().slice(0, 10),
                          },
                          ...c.entries,
                        ],
                      }
                )
              );
              showToast('Challenge entry posted');
            }}
            onReportItem={(targetType, targetId, label) => {
              setReports((prev) => [
                {
                  id: `rep-${Date.now()}`,
                  targetType,
                  targetId,
                  targetLabel: label,
                  reason: 'Flagged by community member',
                  createdAt: new Date().toISOString().slice(0, 10),
                  resolved: false,
                },
                ...prev,
              ]);
              showToast('Report sent to Admin moderation queue');
            }}
            onNavigateSecretBook={() => navigate('secret-book')}
          />
        )}

        {page === 'passport' && (
          <KitchenPassportView
            recipes={ALL_RECIPES}
            stamps={stamps}
            personalRecipeCount={personalRecipes.length}
            passportPublic={currentUser?.privacyPassportPublic ?? false}
            onTogglePrivacy={() => {
              if (!currentUser) {
                showToast('Create a local profile in Account to update privacy');
                navigate('account');
                return;
              }
              setUsers((prev) =>
                prev.map((u) =>
                  u.id === currentUser.id
                    ? { ...u, privacyPassportPublic: !u.privacyPassportPublic }
                    : u
                )
              );
            }}
            onAddStamp={handleMarkCooked}
            onOpenRecipe={openRecipe}
          />
        )}

        {page === 'updates' && <MonthlyUpdatesView releases={releases} />}

        {page === 'feedback' && (
          <FeedbackAndRoadmapView
            feedbackList={feedbackList}
            roadmap={roadmap}
            serviceStatus={serviceStatus}
            onSubmitFeedback={(entry) => {
              setFeedbackList((prev) => [
                {
                  ...entry,
                  id: `fb-${Date.now()}`,
                  createdAt: new Date().toISOString().slice(0, 10),
                  status: 'Submitted',
                },
                ...prev,
              ]);
              if (entry.deliveryStatus === 'delivered') {
                showToast('Message delivered to barok8105@gmail.com');
              } else {
                showToast('Saved locally (email delivery requires setup)');
              }
            }}
            onVoteRoadmap={(id) => {
              setRoadmap((prev) =>
                prev.map((item) => (item.id === id ? { ...item, votes: item.votes + 1 } : item))
              );
            }}
          />
        )}

        {page === 'notifications' && (
          <NotificationsView
            notifications={notifications}
            prefs={notifPrefs}
            onUpdatePrefs={setNotifPrefs}
            onMarkAllRead={() =>
              setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
            }
          />
        )}

        {page === 'admin' && (
          <AdminDashboardView
            releases={releases}
            pendingRecipes={personalRecipes}
            reports={reports}
            feedbackList={feedbackList}
            onCreateRelease={(rel) => {
              const item: MonthlyRelease = { ...rel, id: `rel-${Date.now()}` };
              setReleases((prev) => [item, ...prev]);
              if (rel.status === 'published' && notifPrefs.monthlyUpdates) {
                setNotifications((prev) => [
                  {
                    id: `n-${Date.now()}`,
                    category: 'monthly',
                    title: `Fresh From Mom’s Kitchen — ${rel.month}`,
                    body: rel.title,
                    createdAt: rel.publishDate,
                    read: false,
                  },
                  ...prev,
                ]);
              }
              showToast('Monthly release saved');
            }}
            onApproveRecipe={(id) => {
              setPersonalRecipes((prev) =>
                prev.map((r) => (r.id === id ? { ...r, status: 'published' } : r))
              );
              showToast('Community recipe approved and published');
            }}
            onResolveReport={(id) => {
              setReports((prev) =>
                prev.map((rep) => (rep.id === id ? { ...rep, resolved: true } : rep))
              );
              showToast('Report marked resolved');
            }}
          />
        )}

        {page === 'account' && (
          <AccountView
            currentUser={currentUser}
            users={users}
            serviceStatus={serviceStatus}
            onLogin={(u) => {
              setCurrentUserId(u.id);
              showToast(`Welcome back, ${u.name}`);
            }}
            onRegister={(u) => {
              setUsers((prev) => [...prev, u]);
              setCurrentUserId(u.id);
              showToast('Local profile created');
            }}
            onUpdateProfile={(u) => {
              setUsers((prev) => prev.map((x) => (x.id === u.id ? u : x)));
            }}
            onLogout={() => {
              setCurrentUserId(null);
              showToast('Signed out');
            }}
            onDeleteAccount={(id) => {
              setUsers((prev) => prev.filter((u) => u.id !== id));
              setCurrentUserId(null);
              showToast('Local account deleted');
            }}
            onOpenStatus={() => navigate('service-status')}
          />
        )}

        {page === 'service-status' && (
          <ServiceStatusView serviceStatus={serviceStatus} />
        )}
      </main>

      {/* Editorial Footer */}
      <footer className="no-print border-t border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900/40">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <BrandMark className="h-6 w-6" />
                <span className="font-serif text-lg font-semibold">Mom’s Hand</span>
              </div>
              <p className="text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                {t.slogan}
              </p>
              <div className="pt-1">
                <PWAInstallButton compact />
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <p className="font-semibold text-neutral-900 dark:text-neutral-100">Discover</p>
              <button type="button" onClick={() => navigate('world-dishes')} className="block text-neutral-600 hover:underline dark:text-neutral-400">Explore World Dishes</button>
              <button type="button" onClick={() => navigate('countries')} className="block text-neutral-600 hover:underline dark:text-neutral-400">Countries Directory</button>
              <button type="button" onClick={() => navigate('explore')} className="block text-neutral-600 hover:underline dark:text-neutral-400">Explore the World</button>
              <button type="button" onClick={() => navigate('passport')} className="block text-neutral-600 hover:underline dark:text-neutral-400">Kitchen Passport</button>
              <button type="button" onClick={() => navigate('updates')} className="block text-neutral-600 hover:underline dark:text-neutral-400">Fresh From Mom’s Kitchen</button>
            </div>

            <div className="space-y-2 text-xs">
              <p className="font-semibold text-neutral-900 dark:text-neutral-100">Kitchen Tools</p>
              <button type="button" onClick={() => navigate('pantry')} className="block text-neutral-600 hover:underline dark:text-neutral-400">What’s in My Kitchen?</button>
              <button type="button" onClick={() => navigate('snap')} className="block text-neutral-600 hover:underline dark:text-neutral-400">Snap & Cook</button>
              <button type="button" onClick={() => navigate('secret-book')} className="block text-neutral-600 hover:underline dark:text-neutral-400">Mom’s Secret Recipe Book</button>
              <button type="button" onClick={() => navigate('planner')} className="block text-neutral-600 hover:underline dark:text-neutral-400">Weekly Meal Planner</button>
              <button type="button" onClick={() => navigate('converter')} className="block text-neutral-600 hover:underline dark:text-neutral-400">Measurement Converter</button>
            </div>

            <div className="space-y-2 text-xs">
              <p className="font-semibold text-neutral-900 dark:text-neutral-100">Community & Setup</p>
              <button type="button" onClick={() => navigate('community')} className="block text-neutral-600 hover:underline dark:text-neutral-400">Community Kitchen</button>
              <button type="button" onClick={() => navigate('feedback')} className="block text-neutral-600 hover:underline dark:text-neutral-400">Feedback & Roadmap</button>
              <button type="button" onClick={() => navigate('account')} className="block text-neutral-600 hover:underline dark:text-neutral-400">Account & Privacy</button>
              <button type="button" onClick={() => navigate('admin')} className="block text-neutral-600 hover:underline dark:text-neutral-400">Admin Dashboard</button>
              <button type="button" onClick={() => navigate('service-status')} className="block text-neutral-600 hover:underline dark:text-neutral-400">Connected Services & Setup</button>
            </div>
          </div>

          <p className="mt-10 border-t border-neutral-200 pt-6 text-xs text-neutral-500 dark:border-neutral-800">
            © {new Date().getFullYear()} Mom’s Hand. Every recipe has a story. Every hand can cook.
          </p>
        </div>
      </footer>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="no-print fixed right-0 bottom-0 left-0 z-30 grid h-14 grid-cols-5 border-t border-neutral-200 bg-white/95 backdrop-blur-md md:hidden dark:border-neutral-800 dark:bg-neutral-950/95"
      >
        {(
          [
            { id: 'home', label: 'Home', icon: Home },
            { id: 'countries', label: 'Countries', icon: Globe },
            { id: 'pantry', label: 'Kitchen', icon: ChefHat },
            { id: 'passport', label: 'Passport', icon: Compass },
            { id: 'more', label: 'More', icon: Menu },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active =
            item.id === 'more'
              ? menuOpen
              : item.id === 'pantry'
              ? isKitchenSubPage
              : page === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => (item.id === 'more' ? setMenuOpen(true) : navigate(item.id))}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${
                active
                  ? 'text-neutral-950 dark:text-neutral-50'
                  : 'text-neutral-500 dark:text-neutral-400'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* More Navigation & Settings Drawer */}
      {menuOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs">
          <div
            className="flex h-full w-full max-w-sm flex-col overflow-y-auto border-s border-neutral-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-950"
            role="dialog"
            aria-modal="true"
            aria-label="Menu and settings"
          >
            <div className="flex items-center justify-between border-b border-neutral-200 pb-4 dark:border-neutral-800">
              <span className="font-serif text-xl font-medium">Menu & Settings</span>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close menu"
                className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Language Selector (20 Languages + RTL) */}
            <div className="mt-5">
              <label className="text-xs font-medium text-neutral-500">Language (auto-detects browser)</label>
              <select
                value={lang}
                onChange={(e) => {
                  setLang(e.target.value as LanguageCode);
                  showToast('Language updated');
                }}
                className="mt-1.5 h-10 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm dark:border-neutral-700 dark:bg-neutral-900"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeName} — {l.name}{l.rtl ? ' (RTL)' : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Appearance & Low-Data */}
            <div className="mt-4 space-y-2 border-b border-neutral-200 pb-5 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                className="flex h-10 w-full items-center justify-between rounded-lg border border-neutral-200 px-3 text-sm dark:border-neutral-800"
              >
                <span>Theme: {darkMode ? 'Dark' : 'Light'}</span>
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>
              <label className="flex h-10 cursor-pointer items-center justify-between rounded-lg border border-neutral-200 px-3 text-sm dark:border-neutral-800">
                <span>Low-data mode</span>
                <input
                  type="checkbox"
                  checked={lowDataMode}
                  onChange={(e) => setLowDataMode(e.target.checked)}
                  className="h-4 w-4 accent-neutral-950 dark:accent-neutral-100"
                />
              </label>
              <div className="pt-1">
                <PWAInstallButton />
              </div>
            </div>

            {/* All Sections */}
            <div className="mt-5 space-y-1 text-sm">
              {[
                { page: 'world-dishes' as AppPage, label: 'Explore World Dishes', icon: Globe },
                { page: 'passport' as AppPage, label: 'Kitchen Passport', icon: Compass },
                { page: 'secret-book' as AppPage, label: "Mom's Secret Recipe Book", icon: BookOpen },
                { page: 'planner' as AppPage, label: 'Weekly Meal Planner', icon: BookOpen },
                { page: 'snap' as AppPage, label: 'Snap & Cook', icon: ChefHat },
                { page: 'budget' as AppPage, label: 'Cook on a Budget', icon: ChefHat },
                { page: 'substitutions' as AppPage, label: 'Smart Substitutions', icon: ChefHat },
                { page: 'surprise' as AppPage, label: 'Surprise Me', icon: Compass },
                { page: 'converter' as AppPage, label: 'Measurement Converter', icon: ChefHat },
                { page: 'updates' as AppPage, label: "Fresh From Mom's Kitchen", icon: Bell },
                {
                  page: 'notifications' as AppPage,
                  label: `Notifications${unreadNotifs > 0 ? ` (${unreadNotifs})` : ''}`,
                  icon: Bell,
                },
                { page: 'feedback' as AppPage, label: 'Feedback & Public Roadmap', icon: Globe },
                {
                  page: 'account' as AppPage,
                  label: currentUser ? `Account (${currentUser.name})` : 'Sign in / Account',
                  icon: User,
                },
                { page: 'admin' as AppPage, label: 'Admin Dashboard', icon: Shield },
                { page: 'service-status' as AppPage, label: 'Connected Services & Setup', icon: Shield },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.page}
                    type="button"
                    onClick={() => navigate(item.page)}
                    className="flex h-10 w-full items-center gap-3 rounded-lg px-2 text-left hover:bg-neutral-100 dark:hover:bg-neutral-900"
                  >
                    <Icon className="h-4 w-4 text-neutral-500" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Mom's Helper AI Drawer */}
      <HelperDrawer
        open={helperOpen}
        onClose={() => setHelperOpen(false)}
        language={languageConfig}
        activeRecipe={helperRecipe}
        serviceStatus={serviceStatus}
        onOpenStatus={() => navigate('service-status')}
      />

      {/* Offline Status Banner */}
      {!isOnline && (
        <div className="no-print fixed bottom-16 start-4 z-40 inline-flex items-center gap-2 rounded-xl border border-amber-400 bg-amber-100 px-3.5 py-2 text-xs font-medium text-amber-950 md:bottom-4">
          <WifiOff className="h-4 w-4" />
          {t.offlineNote}
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="no-print fixed bottom-16 end-4 z-50 rounded-xl bg-neutral-950 px-4 py-2.5 text-xs font-medium text-white shadow-lg md:bottom-5 dark:bg-neutral-100 dark:text-neutral-950">
          {toast}
        </div>
      )}
    </div>
  );
}
