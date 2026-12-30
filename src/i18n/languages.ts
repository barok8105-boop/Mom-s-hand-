import { LanguageCode, LanguageConfig } from '../types';

export const LANGUAGES: LanguageConfig[] = [
  { code: 'en', name: 'English', nativeName: 'English', aiName: 'English' },
  { code: 'am', name: 'Amharic', nativeName: 'አማርኛ', aiName: 'Amharic (አማርኛ)' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', rtl: true, aiName: 'Arabic (العربية)' },
  { code: 'fr', name: 'French', nativeName: 'Français', aiName: 'French' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', aiName: 'Spanish' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', aiName: 'Portuguese' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', aiName: 'German' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', aiName: 'Italian' },
  { code: 'zh', name: 'Chinese', nativeName: '中文', aiName: 'Simplified Chinese' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', aiName: 'Japanese' },
  { code: 'ko', name: 'Korean', nativeName: '한국어', aiName: 'Korean' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', aiName: 'Hindi' },
  { code: 'sw', name: 'Swahili', nativeName: 'Kiswahili', aiName: 'Swahili' },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', aiName: 'Turkish' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', aiName: 'Russian' },
  { code: 'he', name: 'Hebrew', nativeName: 'עברית', rtl: true, aiName: 'Hebrew' },
  { code: 'fa', name: 'Persian', nativeName: 'فارسی', rtl: true, aiName: 'Persian (Farsi)' },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', aiName: 'Vietnamese' },
  { code: 'th', name: 'Thai', nativeName: 'ไทย', aiName: 'Thai' },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', aiName: 'Indonesian' },
];

export interface TranslationStrings {
  slogan: string;
  navExplore: string;
  navCountries: string;
  navKitchen: string;
  navCommunity: string;
  navPassport: string;
  helperBtn: string;
  heroTitle: string;
  heroSubtitle: string;
  searchPlaceholder: string;
  searchAction: string;
  featuredToday: string;
  trendingNow: string;
  browseByMeal: string;
  browseByContinent: string;
  budgetBeginner: string;
  allRecipes: string;
  viewRecipe: string;
  startCookingMode: string;
  ingredients: string;
  instructions: string;
  culturalStory: string;
  substitutions: string;
  tipsAndMistakes: string;
  foodSafety: string;
  servings: string;
  favorite: string;
  saved: string;
  share: string;
  print: string;
  translateRecipe: string;
  showOriginal: string;
  markCooked: string;
  backHome: string;
  offlineNote: string;
  noResults: string;
  languageNotice: string;
}

const EN: TranslationStrings = {
  slogan: 'Every recipe has a story. Every hand can cook.',
  navExplore: 'Explore',
  navCountries: 'Countries',
  navKitchen: 'Kitchen',
  navCommunity: 'Community',
  navPassport: 'Passport',
  helperBtn: "Mom's Helper",
  heroTitle: 'Every recipe has a story. Every hand can cook.',
  heroSubtitle:
    'A worldwide archive of home kitchens—from fermented Ethiopian teff injera and slow-simmered doro wat to neighborhood ramen, pasta, and family heirlooms.',
  searchPlaceholder: 'Search dish names, ingredients, or countries (e.g., doro wat, Ethiopia, ramen)...',
  searchAction: 'Explore recipes',
  featuredToday: 'Daily featured recipe',
  trendingNow: 'Trending & popular tables',
  browseByMeal: 'Browse by table',
  browseByContinent: 'Across six continents',
  budgetBeginner: 'Affordable & beginner-friendly',
  allRecipes: 'All recipes',
  viewRecipe: 'Read recipe',
  startCookingMode: 'Start Cooking Mode',
  ingredients: 'Ingredients',
  instructions: 'Step-by-step instructions',
  culturalStory: 'Cultural history & origin',
  substitutions: 'Smart substitutions',
  tipsAndMistakes: 'Helpful tips & common mistakes',
  foodSafety: 'Food safety guidance',
  servings: 'Servings',
  favorite: 'Save recipe',
  saved: 'Saved offline',
  share: 'Share',
  print: 'Print',
  translateRecipe: 'Translate recipe',
  showOriginal: 'Show original',
  markCooked: 'Mark as cooked',
  backHome: 'Back to Home',
  offlineNote: 'Offline mode — showing saved & cached recipes.',
  noResults: 'No matching recipes found. Try another dish, ingredient, or country.',
  languageNotice: 'Original recipe shown if live AI translation is unavailable.',
};

const TRANSLATIONS: Partial<Record<LanguageCode, Partial<TranslationStrings>>> = {
  am: {
    slogan: 'እያንዳንዱ የምግብ አዘገጃጀት ታሪክ አለው። እያንዳንዱ እጅ ማብሰል ይችላል።',
    navExplore: 'ያስሱ',
    navCountries: 'ሀገራት',
    navKitchen: 'ኩሽና',
    navCommunity: 'ማህበረሰብ',
    navPassport: 'ፓስፖርት',
    helperBtn: 'የእናት ረዳት',
    heroTitle: 'እያንዳንዱ የምግብ አዘገጃጀት ታሪክ አለው። እያንዳንዱ እጅ ማብሰል ይችላል።',
    heroSubtitle: 'ከኢትዮጵያ እንጀራ እና ዶሮ ወጥ እስከ የዓለም ባህላዊ የቤት ምግቦች ድረስ የሚያገናኝ ዓለም አቀፍ ማህደር።',
    searchPlaceholder: 'የምግብ ስም፣ ግብዓት ወይም ሀገር ይፈልጉ (ለምሳሌ ዶሮ ወጥ፣ ሽሮ)...',
    searchAction: 'ምግቦችን ይፈልጉ',
    featuredToday: 'የዛሬ ተመራጭ ምግብ',
    trendingNow: 'ታዋቂና ተወዳጅ ምግቦች',
    browseByMeal: 'በምግብ ዓይነት',
    browseByContinent: 'በስድስት አህጉራት',
    budgetBeginner: 'ተመጣጣኝ እና ለጀማሪዎች ቀላል',
    viewRecipe: 'አዘገጃጀቱን ይመልከቱ',
    startCookingMode: 'የማብሰያ ሁነታ ጀምር',
    ingredients: 'ግብዓቶች',
    instructions: 'ደረጃ በደረጃ መመሪያ',
    culturalStory: 'ባህላዊ ታሪክ እና መነሻ',
    substitutions: 'የግብዓት ምትኮች',
    tipsAndMistakes: 'ጠቃሚ ምክሮች እና የተለመዱ ስህተቶች',
    foodSafety: 'የምግብ ደህንነት መመሪያ',
    servings: 'ለስንት ሰው',
    favorite: 'አስቀምጥ',
    saved: 'ተቀምጧል',
    share: 'አጋራ',
    print: 'አትም',
    translateRecipe: 'አዘገጃጀቱን ተርጉም',
    showOriginal: 'ዋናውን አሳይ',
    markCooked: 'አብስዬዋለሁ',
    backHome: 'ወደ መነሻ ተመለስ',
  },
  ar: {
    slogan: 'لكل وصفة قصة. وكل يد تستطيع الطهي.',
    navExplore: 'استكشف',
    navCountries: 'الدول',
    navKitchen: 'المطبخ',
    navCommunity: 'المجتمع',
    navPassport: 'الجواز',
    helperBtn: 'مساعد الأم',
    heroTitle: 'لكل وصفة قصة. وكل يد تستطيع الطهي.',
    heroSubtitle: 'أرشيف عالمي لمطابخ البيوت، من الإنجيرا والدورو وات الإثيوبي إلى المعكرونة والرامن ووصفات العائلة الأصيلة.',
    searchPlaceholder: 'ابحث عن اسم الطبق أو المكونات أو البلد...',
    searchAction: 'اكتشف الوصفات',
    featuredToday: 'وصفة اليوم المميزة',
    trendingNow: 'أشهر الوصفات العالمية',
    browseByMeal: 'تصفح حسب الوجبة',
    browseByContinent: 'عبر القارات الست',
    budgetBeginner: 'وصفات اقتصادية وسهلة للمبتدئين',
    viewRecipe: 'عرض الوصفة',
    startCookingMode: 'ابدأ وضع الطهي',
    ingredients: 'المكونات',
    instructions: 'خطوات التحضير',
    culturalStory: 'القصة الثقافية والأصل',
    substitutions: 'بدائل ذكية للمكونات',
    tipsAndMistakes: 'نصائح مفيدة وأخطاء شائعة',
    foodSafety: 'إرشادات سلامة الغذاء',
    servings: 'عدد الحصص',
    favorite: 'حفظ الوصفة',
    saved: 'محفوظة',
    share: 'مشاركة',
    print: 'طباعة',
    translateRecipe: 'ترجمة الوصفة',
    showOriginal: 'عرض الأصل',
    markCooked: 'تم الطهي',
    backHome: 'العودة للرئيسية',
  },
  fr: {
    slogan: 'Chaque recette a une histoire. Chaque main peut cuisiner.',
    navExplore: 'Explorer',
    navCountries: 'Pays',
    navKitchen: 'Cuisine',
    navCommunity: 'Communauté',
    navPassport: 'Passeport',
    helperBtn: 'Aide de Maman',
    heroTitle: 'Chaque recette a une histoire. Chaque main peut cuisiner.',
    searchPlaceholder: 'Rechercher un plat, un ingrédient ou un pays...',
    featuredToday: 'Recette du jour',
    trendingNow: 'Tables populaires',
    browseByMeal: 'Par moment',
    browseByContinent: 'Sur six continents',
    budgetBeginner: 'Économique et facile',
    startCookingMode: 'Mode cuisine',
    ingredients: 'Ingrédients',
    instructions: 'Étapes de préparation',
    culturalStory: 'Histoire culturelle',
    substitutions: 'Substitutions',
    foodSafety: 'Sécurité alimentaire',
    favorite: 'Enregistrer',
    saved: 'Enregistrée',
    share: 'Partager',
    print: 'Imprimer',
    translateRecipe: 'Traduire la recette',
    showOriginal: 'Voir l’original',
  },
  es: {
    slogan: 'Cada receta tiene una historia. Cada mano puede cocinar.',
    navExplore: 'Explorar',
    navCountries: 'Países',
    navKitchen: 'Cocina',
    navCommunity: 'Comunidad',
    navPassport: 'Pasaporte',
    helperBtn: 'Ayudante de Mamá',
    heroTitle: 'Cada receta tiene una historia. Cada mano puede cocinar.',
    searchPlaceholder: 'Buscar platos, ingredientes o países...',
    featuredToday: 'Receta destacada del día',
    trendingNow: 'Populares ahora',
    browseByMeal: 'Explorar por comida',
    browseByContinent: 'En los seis continentes',
    budgetBeginner: 'Económicas y para principiantes',
    startCookingMode: 'Modo cocina',
    ingredients: 'Ingredientes',
    instructions: 'Instrucciones paso a paso',
    culturalStory: 'Historia cultural y origen',
    substitutions: 'Sustituciones',
    foodSafety: 'Seguridad alimentaria',
    favorite: 'Guardar',
    saved: 'Guardada',
    share: 'Compartir',
    print: 'Imprimir',
    translateRecipe: 'Traducir receta',
    showOriginal: 'Ver original',
  },
  pt: {
    navExplore: 'Explorar',
    navCountries: 'Países',
    navKitchen: 'Cozinha',
    navCommunity: 'Comunidade',
    navPassport: 'Passaporte',
    heroTitle: 'Cada receita tem uma história. Cada mão pode cozinhar.',
    startCookingMode: 'Modo Cozinha',
    ingredients: 'Ingredientes',
    instructions: 'Modo de preparo',
  },
  de: {
    navExplore: 'Entdecken',
    navCountries: 'Länder',
    navKitchen: 'Küche',
    navCommunity: 'Gemeinschaft',
    navPassport: 'Reisepass',
    heroTitle: 'Jedes Rezept hat eine Geschichte. Jede Hand kann kochen.',
    ingredients: 'Zutaten',
    instructions: 'Schritt-für-Schritt-Anleitung',
  },
  it: {
    navExplore: 'Esplora',
    navCountries: 'Paesi',
    navKitchen: 'Cucina',
    navCommunity: 'Comunità',
    navPassport: 'Passaporto',
    heroTitle: 'Ogni ricetta ha una storia. Ogni mano può cucinare.',
    ingredients: 'Ingredienti',
    instructions: 'Procedimento',
  },
  zh: {
    navExplore: '探索',
    navCountries: '国家',
    navKitchen: '厨房工具',
    navCommunity: '社区',
    navPassport: '护照',
    helperBtn: '妈妈小助手',
    heroTitle: '每道食谱都有故事，每双手都能下厨。',
    ingredients: '食材',
    instructions: '烹饪步骤',
    translateRecipe: '翻译食谱',
  },
  ja: {
    navExplore: '探す',
    navCountries: '国・地域',
    navKitchen: 'キッチン',
    navCommunity: 'コミュニティ',
    navPassport: 'パスポート',
    helperBtn: 'ママのヘルパー',
    heroTitle: 'すべてのレシピに物語がある。誰もが料理できる。',
    ingredients: '材料',
    instructions: '作り方',
    translateRecipe: 'レシピを翻訳',
  },
  ko: {
    navExplore: '둘러보기',
    navCountries: '국가',
    navKitchen: '주방',
    navCommunity: '커뮤니티',
    navPassport: '여권',
    heroTitle: '모든 레시피에는 이야기가 있습니다. 누구나 요리할 수 있습니다.',
    ingredients: '재료',
    instructions: '조리 순서',
  },
  hi: {
    navExplore: 'खोजें',
    navCountries: 'देश',
    navKitchen: 'रसोई',
    navCommunity: 'समुदाय',
    navPassport: 'पासपोर्ट',
    heroTitle: 'हर रेसिपी की एक कहानी है। हर हाथ पका सकता है।',
    ingredients: 'सामग्री',
    instructions: 'बनाने की विधि',
  },
  sw: {
    navExplore: 'Gundua',
    navCountries: 'Nchi',
    navKitchen: 'Jiko',
    navCommunity: 'Jamii',
    navPassport: 'Pasipoti',
    heroTitle: 'Kila mapishi yana hadithi. Kila mkono unaweza kupika.',
    ingredients: 'Viungo',
    instructions: 'Maelekezo ya hatua kwa hatua',
  },
  tr: {
    navExplore: 'Keşfet',
    navCountries: 'Ülkeler',
    navKitchen: 'Mutfak',
    navCommunity: 'Topluluk',
    navPassport: 'Pasaport',
    heroTitle: 'Her tarifin bir hikâyesi vardır. Her el pişirebilir.',
    ingredients: 'Malzemeler',
    instructions: 'Adım adım tarif',
  },
  ru: {
    navExplore: 'Обзор',
    navCountries: 'Страны',
    navKitchen: 'Кухня',
    navCommunity: 'Сообщество',
    navPassport: 'Паспорт',
    heroTitle: 'У каждого рецепта есть история. Каждая рука умеет готовить.',
    ingredients: 'Ингредиенты',
    instructions: 'Пошаговое приготовление',
  },
};

export function getTranslations(lang: LanguageCode): TranslationStrings {
  return { ...EN, ...(TRANSLATIONS[lang] ?? {}) };
}

export function getLanguageConfig(lang: LanguageCode): LanguageConfig {
  return LANGUAGES.find((l) => l.code === lang) ?? LANGUAGES[0];
}

export function detectBrowserLanguage(): LanguageCode {
  if (typeof navigator === 'undefined') return 'en';
  const raw = (navigator.language || 'en').toLowerCase();
  const base = raw.split('-')[0] as LanguageCode;
  return LANGUAGES.some((l) => l.code === base) ? base : 'en';
}
