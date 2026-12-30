import { Continent, CountryInfo } from '../types';

const FEATURED_DETAILS: Record<
  string,
  Pick<CountryInfo, 'description' | 'staples' | 'heritageHighlight'>
> = {
  ET: {
    description:
      'One of the world’s oldest continuous culinary traditions, rooted in communal dining from a single handwoven mesob platter, slow-simmered berbere stews, and naturally fermented teff injera.',
    staples: ['Teff flour', 'Berbere spice blend', 'Niter kibbeh', 'Mitmita', 'Chickpea flour (shiro)', 'Red lentils'],
    heritageHighlight:
      'Eating from a shared injera platter—often feeding loved ones by hand (gursha)—is an enduring expression of hospitality, gratitude, and family bond.',
  },
  JP: {
    description:
      'Seasonal balance built around umami-rich dashi stocks, fermented soy and miso, delicate rice craft, and deep respect for the peak flavor of each ingredient.',
    staples: ['Short-grain rice', 'Dashi kombu', 'Shoyu (soy sauce)', 'Miso paste', 'Mirin', 'Sesame oil'],
    heritageHighlight:
      'Washoku traditions celebrate the five colors, five tastes, and five cooking techniques in every everyday meal.',
  },
  IT: {
    description:
      'Hyper-regional home cooking honoring fresh olive oil, heirloom wheat, slow-simmered sauces, aged cheeses, and humble peasant dishes elevated through patience.',
    staples: ['Extra-virgin olive oil', '00 wheat flour', 'San Marzano tomatoes', 'Garlic', 'Parmigiano-Reggiano', 'Fresh basil'],
    heritageHighlight:
      'Recipes change from village to village, carried forward by grandparents who measure pasta dough by touch rather than weight.',
  },
  MX: {
    description:
      'A UNESCO-recognized culinary heritage fusing ancient Mesoamerican nixtamalized corn, chiles, cacao, and herbs with layered roasting and grinding techniques.',
    staples: ['Masa harina', 'Dried chiles', 'Tomatillos', 'Cacao', 'Fresh cilantro', 'Lime'],
    heritageHighlight:
      'Mole sauces unite dozens of toasted seeds, spices, dried chiles, and chocolate into celebratory family heirlooms.',
  },
  IN: {
    description:
      'A vast tapestry of regional spices, slow-tempered dals, flatbreads, rice dishes, and Ayurvedic balance varying dramatically from north to south and coast to coast.',
    staples: ['Ghee', 'Turmeric', 'Cumin seeds', 'Garam masala', 'Lentils (dal)', 'Basmati rice'],
    heritageHighlight:
      'The technique of tadka—blooming whole spices in warm ghee or oil—unlocks essential aromatics that anchor daily home cooking.',
  },
  MA: {
    description:
      'Fragrant slow-cooked tagines, fluffy hand-rolled couscous, preserved lemons, and mint tea shaped by Amazigh, Arab, Andalusian, and Mediterranean kitchens.',
    staples: ['Preserved lemon', 'Ras el hanout', 'Cumin', 'Saffron', 'Semolina', 'Olive oil'],
    heritageHighlight:
      'Conical clay tagines circulate gentle steam so humble vegetables, olives, and tender meats cook together into deeply savory sauces.',
  },
  NG: {
    description:
      'Bold West African stews, smoky party jollof rice, nutty egusi soups, and comforting swallows celebrating peppers, palm oil, and joyful gathering.',
    staples: ['Long-grain parboiled rice', 'Scotch bonnet peppers', 'Roma tomatoes', 'Plum onions', 'Thyme', 'Plantains'],
    heritageHighlight:
      'No celebration feels complete without a pot of firewood-scented jollof rice shared across generations.',
  },
  FR: {
    description:
      'Regional bistros and country kitchens rooted in seasonal produce, classic stocks, slow braises, crusty sourdough bread, and disciplined sauce craft.',
    staples: ['Cultured butter', 'Olive oil', 'Shallots', 'Thyme & bay leaf', 'Dijon mustard', 'Wheat flour'],
    heritageHighlight:
      'Southern Provençal dishes like ratatouille honor patient summer vegetable cooking where each layer keeps its own voice.',
  },
  TH: {
    description:
      'Harmonious interplay of sweet, sour, salty, and bright chili heat built from fresh herbs pounded in granite mortars and quick high-heat wok cooking.',
    staples: ['Jasmine rice', 'Fish sauce', 'Tamarind paste', 'Lime', 'Garlic', 'Lemongrass'],
    heritageHighlight:
      'Freshly pounded aromatics turn pantry noodles and greens into vivid, balanced meals in minutes.',
  },
  KR: {
    description:
      'Fermentation-driven comfort rooted in kimchi, doenjang, gochujang, sizzling rice bowls, and generous spreads of seasonal banchan side dishes.',
    staples: ['Short-grain rice', 'Gochujang', 'Toasted sesame oil', 'Soy sauce', 'Garlic', 'Kimchi'],
    heritageHighlight:
      'Every bowl is supported by shared banchan plates that reflect care, seasonality, and nutritional balance.',
  },
  TR: {
    description:
      'Crossroads of Anatolia, the Mediterranean, and Central Asia featuring flaky pastries, olive-oil vegetable dishes, yogurt sauces, and aromatic spice pastes.',
    staples: ['Olive oil', 'Yogurt', 'Sumac', 'Aleppo pepper', 'Phyllo dough', 'Pistachios'],
    heritageHighlight:
      'Tea and sweet pastries anchor hospitality, from family breakfasts to evening visits.',
  },
  GR: {
    description:
      'Sun-drenched Mediterranean cooking led by extra-virgin olive oil, wild greens, lemon, oregano, tangy cheeses, and crisp phyllo pies.',
    staples: ['Extra-virgin olive oil', 'Feta cheese', 'Lemon', 'Dried oregano', 'Spinach', 'Phyllo'],
    heritageHighlight:
      'Humble garden greens and herbs become centerpiece pies shared warm or at room temperature.',
  },
  PE: {
    description:
      'Andean tubers, coastal seafood cured in bright citrus, vibrant aji peppers, and unique cultural fusions shaped by indigenous and immigrant communities.',
    staples: ['Limes', 'Aji amarillo', 'Red onion', 'Sweet potato', 'Corn (choclo)', 'Cilantro'],
    heritageHighlight:
      'Fresh coastal ceviche reflects respect for acidity, temperature, and pristine local catch.',
  },
  BR: {
    description:
      'Lively regional traditions spanning Amazonian ingredients, Afro-Brazilian stews, slow-simmered bean feasts, and beloved Sunday family tables.',
    staples: ['Black beans', 'Garlic', 'Bay leaf', 'Cassava flour (farofa)', 'Collard greens', 'Oranges'],
    heritageHighlight:
      'Feijoada gathers neighbors and relatives for long, unhurried Saturday afternoons.',
  },
  AU: {
    description:
      'Coastal multiculturalism blended with native botanicals, fresh seasonal produce, backyard grilling, and airy fruit-crowned meringue desserts.',
    staples: ['Fresh berries', 'Passionfruit', 'Free-range eggs', 'Sea salt', 'Seasonal vegetables'],
    heritageHighlight:
      'Light, crisp-shelled pavlova defines summer holiday gatherings across Australia and Oceania.',
  },
  LB: {
    description:
      'Generous Levantine mezze tables filled with silky chickpea dips, bright parsley salads, warm flatbreads, pomegranate molasses, and fragrant mint.',
    staples: ['Tahini', 'Chickpeas', 'Extra-virgin olive oil', 'Lemon juice', 'Za’atar', 'Garlic'],
    heritageHighlight:
      'A classic mezze table invites slow conversation over dozens of colorful small shared plates.',
  },
  US: {
    description:
      'Regional home cooking born from Indigenous crops, Southern hearth traditions, immigrant bakeries, coastal chowders, and practical family comfort food.',
    staples: ['Cornmeal', 'Butter', 'Buttermilk', 'Onions', 'Black pepper', 'Seasonal greens'],
    heritageHighlight:
      'Cast-iron skillet cornbread tells the story of American grain traditions passed down from table to table.',
  },
};

type RawCountry = [code: string, name: string, continent: Continent, region: string];

const RAW_COUNTRIES: RawCountry[] = [
  // Africa (54)
  ['DZ', 'Algeria', 'Africa', 'North Africa'],
  ['AO', 'Angola', 'Africa', 'Southern Africa'],
  ['BJ', 'Benin', 'Africa', 'West Africa'],
  ['BW', 'Botswana', 'Africa', 'Southern Africa'],
  ['BF', 'Burkina Faso', 'Africa', 'West Africa'],
  ['BI', 'Burundi', 'Africa', 'East Africa'],
  ['CV', 'Cabo Verde', 'Africa', 'West Africa'],
  ['CM', 'Cameroon', 'Africa', 'Central Africa'],
  ['CF', 'Central African Republic', 'Africa', 'Central Africa'],
  ['TD', 'Chad', 'Africa', 'Central Africa'],
  ['KM', 'Comoros', 'Africa', 'East Africa'],
  ['CG', 'Congo', 'Africa', 'Central Africa'],
  ['CD', 'Democratic Republic of the Congo', 'Africa', 'Central Africa'],
  ['CI', 'Côte d’Ivoire', 'Africa', 'West Africa'],
  ['DJ', 'Djibouti', 'Africa', 'East Africa'],
  ['EG', 'Egypt', 'Africa', 'North Africa'],
  ['GQ', 'Equatorial Guinea', 'Africa', 'Central Africa'],
  ['ER', 'Eritrea', 'Africa', 'East Africa'],
  ['SZ', 'Eswatini', 'Africa', 'Southern Africa'],
  ['ET', 'Ethiopia', 'Africa', 'East Africa'],
  ['GA', 'Gabon', 'Africa', 'Central Africa'],
  ['GM', 'Gambia', 'Africa', 'West Africa'],
  ['GH', 'Ghana', 'Africa', 'West Africa'],
  ['GN', 'Guinea', 'Africa', 'West Africa'],
  ['GW', 'Guinea-Bissau', 'Africa', 'West Africa'],
  ['KE', 'Kenya', 'Africa', 'East Africa'],
  ['LS', 'Lesotho', 'Africa', 'Southern Africa'],
  ['LR', 'Liberia', 'Africa', 'West Africa'],
  ['LY', 'Libya', 'Africa', 'North Africa'],
  ['MG', 'Madagascar', 'Africa', 'East Africa'],
  ['MW', 'Malawi', 'Africa', 'Southern Africa'],
  ['ML', 'Mali', 'Africa', 'West Africa'],
  ['MR', 'Mauritania', 'Africa', 'West Africa'],
  ['MU', 'Mauritius', 'Africa', 'East Africa'],
  ['MA', 'Morocco', 'Africa', 'North Africa'],
  ['MZ', 'Mozambique', 'Africa', 'Southern Africa'],
  ['NA', 'Namibia', 'Africa', 'Southern Africa'],
  ['NE', 'Niger', 'Africa', 'West Africa'],
  ['NG', 'Nigeria', 'Africa', 'West Africa'],
  ['RW', 'Rwanda', 'Africa', 'East Africa'],
  ['ST', 'São Tomé and Príncipe', 'Africa', 'Central Africa'],
  ['SN', 'Senegal', 'Africa', 'West Africa'],
  ['SC', 'Seychelles', 'Africa', 'East Africa'],
  ['SL', 'Sierra Leone', 'Africa', 'West Africa'],
  ['SO', 'Somalia', 'Africa', 'East Africa'],
  ['ZA', 'South Africa', 'Africa', 'Southern Africa'],
  ['SS', 'South Sudan', 'Africa', 'East Africa'],
  ['SD', 'Sudan', 'Africa', 'North Africa'],
  ['TZ', 'Tanzania', 'Africa', 'East Africa'],
  ['TG', 'Togo', 'Africa', 'West Africa'],
  ['TN', 'Tunisia', 'Africa', 'North Africa'],
  ['UG', 'Uganda', 'Africa', 'East Africa'],
  ['ZM', 'Zambia', 'Africa', 'Southern Africa'],
  ['ZW', 'Zimbabwe', 'Africa', 'Southern Africa'],

  // Asia (49)
  ['AF', 'Afghanistan', 'Asia', 'South Asia'],
  ['AM', 'Armenia', 'Asia', 'Western Asia'],
  ['AZ', 'Azerbaijan', 'Asia', 'Western Asia'],
  ['BH', 'Bahrain', 'Asia', 'Western Asia'],
  ['BD', 'Bangladesh', 'Asia', 'South Asia'],
  ['BT', 'Bhutan', 'Asia', 'South Asia'],
  ['BN', 'Brunei', 'Asia', 'Southeast Asia'],
  ['KH', 'Cambodia', 'Asia', 'Southeast Asia'],
  ['CN', 'China', 'Asia', 'East Asia'],
  ['CY', 'Cyprus', 'Asia', 'Western Asia'],
  ['GE', 'Georgia', 'Asia', 'Western Asia'],
  ['IN', 'India', 'Asia', 'South Asia'],
  ['ID', 'Indonesia', 'Asia', 'Southeast Asia'],
  ['IR', 'Iran', 'Asia', 'Western Asia'],
  ['IQ', 'Iraq', 'Asia', 'Western Asia'],
  ['IL', 'Israel', 'Asia', 'Western Asia'],
  ['JP', 'Japan', 'Asia', 'East Asia'],
  ['JO', 'Jordan', 'Asia', 'Western Asia'],
  ['KZ', 'Kazakhstan', 'Asia', 'Central Asia'],
  ['KW', 'Kuwait', 'Asia', 'Western Asia'],
  ['KG', 'Kyrgyzstan', 'Asia', 'Central Asia'],
  ['LA', 'Laos', 'Asia', 'Southeast Asia'],
  ['LB', 'Lebanon', 'Asia', 'Western Asia'],
  ['MY', 'Malaysia', 'Asia', 'Southeast Asia'],
  ['MV', 'Maldives', 'Asia', 'South Asia'],
  ['MN', 'Mongolia', 'Asia', 'East Asia'],
  ['MM', 'Myanmar', 'Asia', 'Southeast Asia'],
  ['NP', 'Nepal', 'Asia', 'South Asia'],
  ['KP', 'North Korea', 'Asia', 'East Asia'],
  ['OM', 'Oman', 'Asia', 'Western Asia'],
  ['PK', 'Pakistan', 'Asia', 'South Asia'],
  ['PS', 'Palestine', 'Asia', 'Western Asia'],
  ['PH', 'Philippines', 'Asia', 'Southeast Asia'],
  ['QA', 'Qatar', 'Asia', 'Western Asia'],
  ['SA', 'Saudi Arabia', 'Asia', 'Western Asia'],
  ['SG', 'Singapore', 'Asia', 'Southeast Asia'],
  ['KR', 'South Korea', 'Asia', 'East Asia'],
  ['LK', 'Sri Lanka', 'Asia', 'South Asia'],
  ['SY', 'Syria', 'Asia', 'Western Asia'],
  ['TW', 'Taiwan', 'Asia', 'East Asia'],
  ['TJ', 'Tajikistan', 'Asia', 'Central Asia'],
  ['TH', 'Thailand', 'Asia', 'Southeast Asia'],
  ['TL', 'Timor-Leste', 'Asia', 'Southeast Asia'],
  ['TR', 'Turkey', 'Asia', 'Western Asia'],
  ['TM', 'Turkmenistan', 'Asia', 'Central Asia'],
  ['AE', 'United Arab Emirates', 'Asia', 'Western Asia'],
  ['UZ', 'Uzbekistan', 'Asia', 'Central Asia'],
  ['VN', 'Vietnam', 'Asia', 'Southeast Asia'],
  ['YE', 'Yemen', 'Asia', 'Western Asia'],

  // Europe (44)
  ['AL', 'Albania', 'Europe', 'Southern Europe'],
  ['AD', 'Andorra', 'Europe', 'Southern Europe'],
  ['AT', 'Austria', 'Europe', 'Central Europe'],
  ['BY', 'Belarus', 'Europe', 'Eastern Europe'],
  ['BE', 'Belgium', 'Europe', 'Western Europe'],
  ['BA', 'Bosnia and Herzegovina', 'Europe', 'Southern Europe'],
  ['BG', 'Bulgaria', 'Europe', 'Eastern Europe'],
  ['HR', 'Croatia', 'Europe', 'Southern Europe'],
  ['CZ', 'Czechia', 'Europe', 'Central Europe'],
  ['DK', 'Denmark', 'Europe', 'Northern Europe'],
  ['EE', 'Estonia', 'Europe', 'Northern Europe'],
  ['FI', 'Finland', 'Europe', 'Northern Europe'],
  ['FR', 'France', 'Europe', 'Western Europe'],
  ['DE', 'Germany', 'Europe', 'Central Europe'],
  ['GR', 'Greece', 'Europe', 'Southern Europe'],
  ['HU', 'Hungary', 'Europe', 'Central Europe'],
  ['IS', 'Iceland', 'Europe', 'Northern Europe'],
  ['IE', 'Ireland', 'Europe', 'Northern Europe'],
  ['IT', 'Italy', 'Europe', 'Southern Europe'],
  ['XK', 'Kosovo', 'Europe', 'Southern Europe'],
  ['LV', 'Latvia', 'Europe', 'Northern Europe'],
  ['LI', 'Liechtenstein', 'Europe', 'Central Europe'],
  ['LT', 'Lithuania', 'Europe', 'Northern Europe'],
  ['LU', 'Luxembourg', 'Europe', 'Western Europe'],
  ['MT', 'Malta', 'Europe', 'Southern Europe'],
  ['MD', 'Moldova', 'Europe', 'Eastern Europe'],
  ['MC', 'Monaco', 'Europe', 'Western Europe'],
  ['ME', 'Montenegro', 'Europe', 'Southern Europe'],
  ['NL', 'Netherlands', 'Europe', 'Western Europe'],
  ['MK', 'North Macedonia', 'Europe', 'Southern Europe'],
  ['NO', 'Norway', 'Europe', 'Northern Europe'],
  ['PL', 'Poland', 'Europe', 'Central Europe'],
  ['PT', 'Portugal', 'Europe', 'Southern Europe'],
  ['RO', 'Romania', 'Europe', 'Eastern Europe'],
  ['RU', 'Russia', 'Europe', 'Eastern Europe'],
  ['SM', 'San Marino', 'Europe', 'Southern Europe'],
  ['RS', 'Serbia', 'Europe', 'Southern Europe'],
  ['SK', 'Slovakia', 'Europe', 'Central Europe'],
  ['SI', 'Slovenia', 'Europe', 'Southern Europe'],
  ['ES', 'Spain', 'Europe', 'Southern Europe'],
  ['SE', 'Sweden', 'Europe', 'Northern Europe'],
  ['CH', 'Switzerland', 'Europe', 'Central Europe'],
  ['UA', 'Ukraine', 'Europe', 'Eastern Europe'],
  ['GB', 'United Kingdom', 'Europe', 'Northern Europe'],
  ['VA', 'Vatican City', 'Europe', 'Southern Europe'],

  // North America (23)
  ['AG', 'Antigua and Barbuda', 'North America', 'Caribbean'],
  ['BS', 'Bahamas', 'North America', 'Caribbean'],
  ['BB', 'Barbados', 'North America', 'Caribbean'],
  ['BZ', 'Belize', 'North America', 'Central America'],
  ['CA', 'Canada', 'North America', 'Northern America'],
  ['CR', 'Costa Rica', 'North America', 'Central America'],
  ['CU', 'Cuba', 'North America', 'Caribbean'],
  ['DM', 'Dominica', 'North America', 'Caribbean'],
  ['DO', 'Dominican Republic', 'North America', 'Caribbean'],
  ['SV', 'El Salvador', 'North America', 'Central America'],
  ['GD', 'Grenada', 'North America', 'Caribbean'],
  ['GT', 'Guatemala', 'North America', 'Central America'],
  ['HT', 'Haiti', 'North America', 'Caribbean'],
  ['HN', 'Honduras', 'North America', 'Central America'],
  ['JM', 'Jamaica', 'North America', 'Caribbean'],
  ['MX', 'Mexico', 'North America', 'Central & North'],
  ['NI', 'Nicaragua', 'North America', 'Central America'],
  ['PA', 'Panama', 'North America', 'Central America'],
  ['KN', 'Saint Kitts and Nevis', 'North America', 'Caribbean'],
  ['LC', 'Saint Lucia', 'North America', 'Caribbean'],
  ['VC', 'Saint Vincent and the Grenadines', 'North America', 'Caribbean'],
  ['TT', 'Trinidad and Tobago', 'North America', 'Caribbean'],
  ['US', 'United States', 'North America', 'Northern America'],

  // South America (12)
  ['AR', 'Argentina', 'South America', 'Southern Cone'],
  ['BO', 'Bolivia', 'South America', 'Andean'],
  ['BR', 'Brazil', 'South America', 'South America'],
  ['CL', 'Chile', 'South America', 'Southern Cone'],
  ['CO', 'Colombia', 'South America', 'Andean'],
  ['EC', 'Ecuador', 'South America', 'Andean'],
  ['GY', 'Guyana', 'South America', 'Caribbean South'],
  ['PY', 'Paraguay', 'South America', 'Southern Cone'],
  ['PE', 'Peru', 'South America', 'Andean'],
  ['SR', 'Suriname', 'South America', 'Caribbean South'],
  ['UY', 'Uruguay', 'South America', 'Southern Cone'],
  ['VE', 'Venezuela', 'South America', 'Caribbean South'],

  // Oceania (14)
  ['AU', 'Australia', 'Oceania', 'Australasia'],
  ['FJ', 'Fiji', 'Oceania', 'Melanesia'],
  ['KI', 'Kiribati', 'Oceania', 'Micronesia'],
  ['MH', 'Marshall Islands', 'Oceania', 'Micronesia'],
  ['FM', 'Micronesia', 'Oceania', 'Micronesia'],
  ['NR', 'Nauru', 'Oceania', 'Micronesia'],
  ['NZ', 'New Zealand', 'Oceania', 'Australasia'],
  ['PW', 'Palau', 'Oceania', 'Micronesia'],
  ['PG', 'Papua New Guinea', 'Oceania', 'Melanesia'],
  ['WS', 'Samoa', 'Oceania', 'Polynesia'],
  ['SB', 'Solomon Islands', 'Oceania', 'Melanesia'],
  ['TO', 'Tonga', 'Oceania', 'Polynesia'],
  ['TV', 'Tuvalu', 'Oceania', 'Polynesia'],
  ['VU', 'Vanuatu', 'Oceania', 'Melanesia'],
];

export const COUNTRIES: CountryInfo[] = RAW_COUNTRIES.map(
  ([code, name, continent, region]) => {
    const featured = FEATURED_DETAILS[code];
    return {
      code,
      name,
      continent,
      region,
      description:
        featured?.description ??
        `Traditional home recipes and family cooking stories from ${name} (${region}) are growing steadily in our open culinary archive. Request a cherished dish from ${name} to help expand this collection.`,
      staples:
        featured?.staples ?? ['Local seasonal grains', 'Regional herbs & spices', 'Traditional cooking oils'],
      heritageHighlight: featured?.heritageHighlight,
    };
  }
);

export const CONTINENTS: Continent[] = [
  'Africa',
  'Asia',
  'Europe',
  'North America',
  'South America',
  'Oceania',
];

export function getCountryByCode(code: string): CountryInfo | undefined {
  return COUNTRIES.find((c) => c.code.toUpperCase() === code.toUpperCase());
}
