/**
 * Who tells today's story.
 *
 * The daily blog article is a traveller's own account of one tour, so a reader
 * can picture the day through somebody like them: a couple from Toronto on
 * their tenth anniversary, a Mexican family on the kids' school break, three
 * friends from Lyon celebrating a fortieth. Every run draws a different
 * traveller from the pools below and pairs them with the next tour in the
 * rotation.
 *
 * The pools are deliberately concrete (a city, a heritage, a reason to be
 * here, one real-life circumstance) because a specific person reads as a
 * person and a "tourist from the USA" does not. They are composites, never
 * presented as real guests: the article carries that disclosure on the page.
 *
 * Pure data and a seeded picker, no I/O, so the Worker and the admin panel's
 * "who is next" preview pick exactly the same traveller.
 */

export type TravelerRegionId = 'usa' | 'canada' | 'latam' | 'europe' | 'caribbean' | 'world';
export type ContentLocale = 'en' | 'es' | 'fr' | 'de';

export interface TravelerHome {
  /** "Toronto, Ontario" — how the traveller would say where they live. */
  place: string;
  country: string;
  /** The language they would write in, when the site speaks it. */
  language: ContentLocale | 'other';
  /** Backgrounds that are plausible for people living there. */
  heritages: string[];
}

export interface TravelerRegion {
  id: TravelerRegionId;
  label: { en: string; es: string };
  /** Relative share of days. Only regions the admin has switched on count. */
  weight: number;
  /** Long winters at home make a December beach day mean something else. */
  northern: boolean;
  homes: TravelerHome[];
}

export const TRAVELER_REGIONS: TravelerRegion[] = [
  {
    id: 'usa',
    label: { en: 'United States', es: 'Estados Unidos' },
    weight: 4,
    northern: true,
    homes: [
      { place: 'Chicago, Illinois', country: 'USA', language: 'en', heritages: ['African American', 'Polish American', 'Mexican American', 'Irish American'] },
      { place: 'Houston, Texas', country: 'USA', language: 'en', heritages: ['Mexican American', 'Nigerian American', 'Vietnamese American', 'Texan of German descent'] },
      { place: 'Atlanta, Georgia', country: 'USA', language: 'en', heritages: ['African American', 'Korean American', 'white Southern'] },
      { place: 'the Bronx, New York', country: 'USA', language: 'en', heritages: ['Dominican American, second generation', 'Puerto Rican', 'Jamaican American'] },
      { place: 'Brooklyn, New York', country: 'USA', language: 'en', heritages: ['Jewish American', 'Haitian American', 'Italian American', 'Chinese American'] },
      { place: 'Columbus, Ohio', country: 'USA', language: 'en', heritages: ['Somali American', 'Midwestern of German descent', 'African American'] },
      { place: 'Denver, Colorado', country: 'USA', language: 'en', heritages: ['Chicano', 'white Coloradan', 'Japanese American'] },
      { place: 'Seattle, Washington', country: 'USA', language: 'en', heritages: ['Filipino American', 'Chinese American', 'Scandinavian American'] },
      { place: 'Miami, Florida', country: 'USA', language: 'en', heritages: ['Cuban American', 'Venezuelan American', 'Haitian American'] },
      { place: 'Boston, Massachusetts', country: 'USA', language: 'en', heritages: ['Irish American', 'Cape Verdean American', 'Indian American'] },
      { place: 'Minneapolis, Minnesota', country: 'USA', language: 'en', heritages: ['Hmong American', 'Norwegian American', 'Somali American'] },
      { place: 'Phoenix, Arizona', country: 'USA', language: 'en', heritages: ['Mexican American', 'Navajo', 'transplanted Midwesterners'] },
      { place: 'Charlotte, North Carolina', country: 'USA', language: 'en', heritages: ['African American', 'Indian American', 'white Southern'] },
      { place: 'Los Angeles, California', country: 'USA', language: 'en', heritages: ['Salvadoran American', 'Korean American', 'Armenian American', 'mixed Black and white'] },
      { place: 'Nashville, Tennessee', country: 'USA', language: 'en', heritages: ['white Southern', 'Kurdish American', 'African American'] },
      { place: 'Philadelphia, Pennsylvania', country: 'USA', language: 'en', heritages: ['Italian American', 'African American', 'Vietnamese American'] },
      { place: 'a small town outside Des Moines, Iowa', country: 'USA', language: 'en', heritages: ['farming family of Dutch descent', 'Mexican American'] },
      { place: 'Providence, Rhode Island', country: 'USA', language: 'en', heritages: ['Dominican American, second generation', 'Portuguese American'] },
    ],
  },
  {
    id: 'canada',
    label: { en: 'Canada', es: 'Canadá' },
    weight: 2,
    northern: true,
    homes: [
      { place: 'Toronto, Ontario', country: 'Canada', language: 'en', heritages: ['Jamaican Canadian', 'Chinese Canadian', 'Portuguese Canadian', 'Tamil Canadian'] },
      { place: 'Montréal, Québec', country: 'Canada', language: 'fr', heritages: ['Québécois', 'Haitian Québécois', 'Lebanese Québécois', 'Moroccan Québécois'] },
      { place: 'Québec City', country: 'Canada', language: 'fr', heritages: ['Québécois'] },
      { place: 'Vancouver, British Columbia', country: 'Canada', language: 'en', heritages: ['Punjabi Canadian', 'Chinese Canadian', 'Iranian Canadian'] },
      { place: 'Calgary, Alberta', country: 'Canada', language: 'en', heritages: ['Filipino Canadian', 'Ukrainian Canadian', 'Albertan ranching family'] },
      { place: 'Halifax, Nova Scotia', country: 'Canada', language: 'en', heritages: ['Acadian', 'African Nova Scotian', 'Scottish Canadian'] },
      { place: 'Winnipeg, Manitoba', country: 'Canada', language: 'en', heritages: ['Métis', 'Ukrainian Canadian', 'Filipino Canadian'] },
      { place: 'Ottawa, Ontario', country: 'Canada', language: 'en', heritages: ['Franco-Ontarian', 'Somali Canadian', 'Lebanese Canadian'] },
      { place: 'Mississauga, Ontario', country: 'Canada', language: 'en', heritages: ['Pakistani Canadian', 'Polish Canadian', 'Goan Canadian'] },
      { place: 'Sherbrooke, Québec', country: 'Canada', language: 'fr', heritages: ['Québécois', 'Colombian Québécois'] },
    ],
  },
  {
    id: 'latam',
    label: { en: 'Latin America', es: 'Latinoamérica' },
    weight: 3,
    northern: false,
    homes: [
      { place: 'Ciudad de México', country: 'Mexico', language: 'es', heritages: ['chilango', 'Mexican of Lebanese descent', 'Mexican with Zapotec roots from Oaxaca'] },
      { place: 'Guadalajara, Jalisco', country: 'Mexico', language: 'es', heritages: ['tapatío', 'Mexican'] },
      { place: 'Monterrey, Nuevo León', country: 'Mexico', language: 'es', heritages: ['regiomontano'] },
      { place: 'Bogotá', country: 'Colombia', language: 'es', heritages: ['rolo', 'Afro-Colombian from the Pacific coast'] },
      { place: 'Medellín', country: 'Colombia', language: 'es', heritages: ['paisa'] },
      { place: 'Buenos Aires', country: 'Argentina', language: 'es', heritages: ['porteño of Italian descent', 'porteño of Galician descent', 'Argentine of Armenian descent'] },
      { place: 'Córdoba', country: 'Argentina', language: 'es', heritages: ['cordobés'] },
      { place: 'Santiago', country: 'Chile', language: 'es', heritages: ['santiaguino', 'Chilean of Palestinian descent', 'Mapuche'] },
      { place: 'Lima', country: 'Peru', language: 'es', heritages: ['limeño', 'Peruvian of Japanese descent', 'Quechua family from Cusco now in Lima'] },
      { place: 'Quito', country: 'Ecuador', language: 'es', heritages: ['quiteño', 'Afro-Ecuadorian from Esmeraldas'] },
      { place: 'San José', country: 'Costa Rica', language: 'es', heritages: ['tico'] },
      { place: 'Ciudad de Panamá', country: 'Panama', language: 'es', heritages: ['panameño', 'Afro-Panamanian', 'Panamanian of Chinese descent'] },
      { place: 'Montevideo', country: 'Uruguay', language: 'es', heritages: ['montevideano'] },
      { place: 'Ciudad de Guatemala', country: 'Guatemala', language: 'es', heritages: ['guatemalteco', 'Maya K’iche’'] },
      { place: 'São Paulo', country: 'Brazil', language: 'other', heritages: ['paulistano of Japanese descent', 'paulistano of Italian descent', 'Afro-Brazilian'] },
      { place: 'Rio de Janeiro', country: 'Brazil', language: 'other', heritages: ['carioca', 'Afro-Brazilian'] },
      { place: 'Caracas', country: 'Venezuela', language: 'es', heritages: ['caraqueño'] },
    ],
  },
  {
    id: 'europe',
    label: { en: 'Europe', es: 'Europa' },
    weight: 3,
    northern: true,
    homes: [
      { place: 'Madrid', country: 'Spain', language: 'es', heritages: ['madrileño', 'Spanish-Ecuadorian'] },
      { place: 'Barcelona', country: 'Spain', language: 'es', heritages: ['Catalan', 'Spanish-Dominican'] },
      { place: 'Sevilla', country: 'Spain', language: 'es', heritages: ['andaluz'] },
      { place: 'Paris', country: 'France', language: 'fr', heritages: ['Parisian', 'French-Algerian', 'French-Senegalese', 'French-Vietnamese'] },
      { place: 'Lyon', country: 'France', language: 'fr', heritages: ['lyonnais', 'French-Moroccan'] },
      { place: 'Marseille', country: 'France', language: 'fr', heritages: ['marseillais', 'French-Comorian', 'French-Armenian'] },
      { place: 'Bordeaux', country: 'France', language: 'fr', heritages: ['bordelais'] },
      { place: 'Brussels', country: 'Belgium', language: 'fr', heritages: ['Belgian', 'Belgian-Congolese'] },
      { place: 'Berlin', country: 'Germany', language: 'de', heritages: ['Berliner', 'German-Turkish', 'German-Ghanaian'] },
      { place: 'Munich', country: 'Germany', language: 'de', heritages: ['Bavarian', 'German-Croatian'] },
      { place: 'Hamburg', country: 'Germany', language: 'de', heritages: ['Hamburger', 'German-Iranian'] },
      { place: 'Cologne', country: 'Germany', language: 'de', heritages: ['Kölner', 'German-Italian'] },
      { place: 'Vienna', country: 'Austria', language: 'de', heritages: ['Viennese', 'Austrian-Serbian'] },
      { place: 'Zurich', country: 'Switzerland', language: 'de', heritages: ['Swiss', 'Swiss-Tamil'] },
      { place: 'London', country: 'UK', language: 'en', heritages: ['British-Nigerian', 'British-Pakistani', 'Londoner', 'British-Jamaican'] },
      { place: 'Manchester', country: 'UK', language: 'en', heritages: ['Mancunian', 'British-Bangladeshi'] },
      { place: 'Glasgow', country: 'UK', language: 'en', heritages: ['Scottish'] },
      { place: 'Dublin', country: 'Ireland', language: 'en', heritages: ['Irish', 'Irish-Brazilian'] },
      { place: 'Amsterdam', country: 'Netherlands', language: 'other', heritages: ['Dutch', 'Dutch-Surinamese'] },
      { place: 'Milan', country: 'Italy', language: 'other', heritages: ['Milanese', 'Italian-Peruvian'] },
      { place: 'Lisbon', country: 'Portugal', language: 'other', heritages: ['Portuguese', 'Portuguese-Angolan'] },
      { place: 'Stockholm', country: 'Sweden', language: 'other', heritages: ['Swedish', 'Swedish-Eritrean'] },
      { place: 'Warsaw', country: 'Poland', language: 'other', heritages: ['Polish'] },
    ],
  },
  {
    id: 'caribbean',
    label: { en: 'Caribbean & Dominicans', es: 'Caribe y dominicanos' },
    weight: 1,
    northern: false,
    homes: [
      { place: 'Santiago de los Caballeros', country: 'Dominican Republic', language: 'es', heritages: ['Dominican from the Cibao'] },
      { place: 'Santo Domingo', country: 'Dominican Republic', language: 'es', heritages: ['capitaleño'] },
      { place: 'San Juan', country: 'Puerto Rico', language: 'es', heritages: ['Puerto Rican'] },
      { place: 'Kingston', country: 'Jamaica', language: 'en', heritages: ['Jamaican'] },
      { place: 'Port of Spain', country: 'Trinidad and Tobago', language: 'en', heritages: ['Trinidadian of Indian descent', 'Afro-Trinidadian'] },
    ],
  },
  {
    id: 'world',
    label: { en: 'Rest of the world', es: 'Resto del mundo' },
    weight: 1,
    northern: false,
    homes: [
      { place: 'Seoul', country: 'South Korea', language: 'other', heritages: ['Korean'] },
      { place: 'Tokyo', country: 'Japan', language: 'other', heritages: ['Japanese'] },
      { place: 'Sydney', country: 'Australia', language: 'en', heritages: ['Australian', 'Greek Australian', 'Lebanese Australian'] },
      { place: 'Tel Aviv', country: 'Israel', language: 'other', heritages: ['Israeli'] },
      { place: 'Johannesburg', country: 'South Africa', language: 'en', heritages: ['Zulu South African', 'Afrikaner', 'Indian South African'] },
      { place: 'Mumbai', country: 'India', language: 'en', heritages: ['Marathi', 'Parsi'] },
      { place: 'Lagos', country: 'Nigeria', language: 'en', heritages: ['Yoruba'] },
    ],
  },
];

export const DEFAULT_TRAVELER_REGIONS: TravelerRegionId[] = ['usa', 'canada', 'latam', 'europe'];

interface PartyType {
  id: string;
  /** How the prompt describes who is travelling. `{a}` is an age. */
  describe: string[];
  /** Who narrates, in first person. */
  narrators: string[];
  hasChildren: boolean;
}

export const PARTY_TYPES: PartyType[] = [
  {
    id: 'solo',
    describe: ['a woman travelling alone, {a}', 'a man travelling alone, {a}'],
    narrators: ['the traveller herself or himself'],
    hasChildren: false,
  },
  {
    id: 'couple',
    describe: ['a couple in their {d}', 'two women, a couple in their {d}', 'two men, a couple in their {d}'],
    narrators: ['one of the two partners'],
    hasChildren: false,
  },
  {
    id: 'honeymoon',
    describe: ['newlyweds in their late twenties', 'newlyweds in their thirties', 'a couple marrying for the second time, in their fifties'],
    narrators: ['one of the newlyweds'],
    hasChildren: false,
  },
  {
    id: 'retired-couple',
    describe: ['a retired couple in their late sixties', 'a recently retired couple, early sixties', 'a couple in their seventies'],
    narrators: ['one of the two'],
    hasChildren: false,
  },
  {
    id: 'young-family',
    describe: ['two parents in their thirties with children aged 5 and 8', 'two parents with a 7-year-old', 'two parents with three kids between 4 and 10'],
    narrators: ['the mother', 'the father'],
    hasChildren: true,
  },
  {
    id: 'teen-family',
    describe: ['parents in their forties with two teenagers, 14 and 17', 'a family with a 15-year-old who did not want to come', 'parents with teenage twins'],
    narrators: ['the mother', 'the father', 'the oldest teenager, writing it up afterwards'],
    hasChildren: true,
  },
  {
    id: 'multigenerational',
    describe: ['grandparents in their seventies, their adult children and three grandchildren', 'a grandmother, her daughter and two grandkids', 'three generations, eight people in all'],
    narrators: ['the middle generation who organised it all', 'the grandmother', 'the grandfather'],
    hasChildren: true,
  },
  {
    id: 'single-parent',
    describe: ['a single mother in her forties with her 12-year-old son', 'a single father with his 10-year-old daughter', 'a divorced mother with her two teenage daughters'],
    narrators: ['the parent'],
    hasChildren: true,
  },
  {
    id: 'friends',
    describe: ['four friends from university, now around 30', 'five friends in their mid-twenties', 'three friends in their late thirties'],
    narrators: ['the friend who organised the trip', 'the friend who almost cancelled'],
    hasChildren: false,
  },
  {
    id: 'girls-trip',
    describe: ['four women friends in their forties', 'three women who have been friends since high school, now in their fifties', 'a group of six women friends in their thirties'],
    narrators: ['one of the friends'],
    hasChildren: false,
  },
  {
    id: 'guys-trip',
    describe: ['four men friends in their thirties', 'three old friends in their fifties', 'a group of five men friends in their late twenties'],
    narrators: ['one of the friends'],
    hasChildren: false,
  },
  {
    id: 'siblings',
    describe: ['three adult siblings in their forties, together without partners for the first time in years', 'two sisters in their thirties', 'a brother and sister in their fifties'],
    narrators: ['the youngest sibling', 'the eldest sibling'],
    hasChildren: false,
  },
  {
    id: 'colleagues',
    describe: ['a small team of four colleagues on a reward trip from work', 'two colleagues tacking two days onto a conference'],
    narrators: ['one of the colleagues'],
    hasChildren: false,
  },
];

interface Reason {
  text: string;
  /** Party types it fits; empty means any. */
  parties?: string[];
  /** Only for people coming from a cold winter. */
  northernWinterOnly?: boolean;
  /** Only for travellers whose heritage includes one of these words. */
  heritageIncludes?: string[];
  /** A birthday that sets the age of whoever is celebrating. */
  age?: number;
}

export const TRAVEL_REASONS: Reason[] = [
  { text: 'escaping a long, grey winter at home', northernWinterOnly: true },
  { text: 'a milestone birthday — one of them turns 30', age: 30, parties: ['solo', 'couple', 'friends', 'girls-trip', 'guys-trip', 'siblings'] },
  { text: 'a milestone birthday — one of them turns 40', age: 40, parties: ['solo', 'couple', 'girls-trip', 'guys-trip', 'siblings', 'teen-family', 'young-family'] },
  { text: 'a milestone birthday — one of them turns 50', age: 50, parties: ['couple', 'girls-trip', 'guys-trip', 'siblings', 'teen-family'] },
  { text: 'celebrating grandma’s 70th birthday, the reason the whole family came', parties: ['multigenerational'] },
  { text: 'one of them turning 70', age: 70, parties: ['retired-couple'] },
  { text: 'a wedding anniversary — their tenth', parties: ['couple', 'young-family'] },
  { text: 'a wedding anniversary — their twenty-fifth', parties: ['couple', 'retired-couple', 'teen-family'] },
  { text: 'their honeymoon', parties: ['honeymoon'] },
  { text: 'celebrating retirement after more than thirty years in the same job', parties: ['retired-couple', 'solo', 'colleagues'] },
  { text: 'a graduation present', parties: ['teen-family', 'friends', 'single-parent'] },
  { text: 'the kids’ school break, planned around the cheapest week to fly', parties: ['young-family', 'teen-family', 'single-parent', 'multigenerational'] },
  { text: 'taking a breath after a hard year — a layoff, then a new job', parties: ['solo', 'couple', 'friends', 'siblings'] },
  { text: 'celebrating the end of a parent’s cancer treatment', parties: ['siblings', 'multigenerational', 'teen-family'] },
  { text: 'a fresh start after a divorce', parties: ['solo', 'girls-trip', 'guys-trip', 'single-parent'] },
  { text: 'the first trip abroad they have ever taken', parties: ['couple', 'young-family', 'friends', 'solo', 'single-parent'] },
  { text: 'a trip promised for years and finally paid for, a little every month', parties: ['couple', 'young-family', 'multigenerational', 'single-parent'] },
  { text: 'a bachelorette weekend', parties: ['girls-trip', 'friends'] },
  { text: 'a bachelor weekend', parties: ['guys-trip', 'friends'] },
  { text: 'a family reunion — cousins flying in from three cities', parties: ['multigenerational', 'siblings'] },
  { text: 'a reward trip from work after a record year', parties: ['colleagues'] },
  { text: 'a few days off tacked onto a conference in Punta Cana', parties: ['colleagues', 'solo'] },
  { text: 'a surprise trip one partner booked without telling the other', parties: ['couple', 'honeymoon', 'retired-couple'] },
  { text: 'a week fully offline for someone who has worked remotely for three years straight', parties: ['solo', 'couple'] },
  { text: 'reconnecting with the island their parents left decades ago', heritageIncludes: ['Dominican'] },
  { text: 'showing the grandchildren where the family comes from', parties: ['multigenerational'], heritageIncludes: ['Dominican'] },
  { text: 'a long weekend away from the capital, finally seeing the east coast as tourists', heritageIncludes: ['capitaleño', 'Cibao'] },
];

/**
 * One real-life detail, sometimes two. Details in the same `group` contradict
 * each other (first visit / third visit), so a story never gets both.
 */
export const CIRCUMSTANCES: Array<{ text: string; parties?: string[]; notForSpanishSpeakers?: boolean; group?: string }> = [
  { text: 'it is their first time in the Caribbean', group: 'visits' },
  { text: 'they have been to Punta Cana twice before and swore they would try something new this time', group: 'visits' },
  { text: 'they are travelling on a careful budget and compared prices for weeks', group: 'money' },
  { text: 'this is the one splurge of the year and they decided not to look at the bill', group: 'money' },
  { text: 'one of them speaks fluent Spanish and ends up translating for everyone', notForSpanishSpeakers: true, group: 'spanish' },
  { text: 'nobody in the group speaks Spanish beyond “gracias”', notForSpanishSpeakers: true, group: 'spanish' },
  { text: 'they speak Spanish but keep tripping over Dominican slang', group: 'spanish' },
  { text: 'one of them is nervous in open water and almost stayed at the hotel' },
  { text: 'one of them is afraid of heights' },
  { text: 'one of them is a keen amateur photographer who slows everyone down' },
  { text: 'one of them is vegetarian and worried about the food' },
  { text: 'their flight was delayed and they arrived exhausted the night before' },
  { text: 'it rained hard in the morning and they nearly gave up on the day' },
  { text: 'they are staying at an all-inclusive in Bávaro and had barely left it', group: 'stay' },
  { text: 'they rented an apartment in Los Corales and do their own shopping', group: 'stay' },
  { text: 'the kids had to be dragged out of bed at dawn', parties: ['teen-family', 'single-parent'] },
  { text: 'the youngest child gets carsick on winding roads', parties: ['young-family', 'multigenerational'] },
  { text: 'grandpa insisted on paying for everybody', parties: ['multigenerational'] },
  { text: 'one friend booked everything and is quietly anxious that everyone enjoys it', parties: ['friends', 'girls-trip', 'guys-trip', 'siblings'] },
  { text: 'they had a small argument the evening before and the day became the reconciliation', parties: ['couple', 'honeymoon', 'retired-couple', 'siblings'] },
  { text: 'one of them works night shifts as a nurse and has not had a real holiday in two years' },
  { text: 'they are recovering from a stressful house move back home' },
];

/** Adult-only outings: no story about children going. */
const ADULT_TOUR = /coco bongo|imagine|party|nightlife|night club|nightclub|disco|bar crawl|bachelor/i;

export interface TravelerPersona {
  key: string;
  regionId: TravelerRegionId;
  partyId: string;
  home: TravelerHome;
  heritage: string;
  party: string;
  narrator: string;
  reason: string;
  circumstances: string[];
  /** The article's first edition is written in this language. */
  sourceLocale: ContentLocale;
}

/** Small deterministic PRNG, so a run (and the admin's preview) can be repeated. */
const mulberry32 = (seed: number) => () => {
  let t = (seed += 0x6d2b79f5);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const hashSeed = (value: string): number => {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
};

const pick = <T,>(random: () => number, list: T[]): T => list[Math.floor(random() * list.length) % list.length];

const decade = (random: () => number) => pick(random, ['late twenties', 'thirties', 'forties', 'fifties']);
const age = (random: () => number) => String(24 + Math.floor(random() * 44));
const DECADES: Record<number, string> = { 20: 'twenties', 30: 'thirties', 40: 'forties', 50: 'fifties', 60: 'sixties', 70: 'seventies' };
const decadeOf = (years: number) => DECADES[years] ?? 'forties';

/** Whether a group described this way can hold someone turning `years`. */
const fitsAge = (template: string, years: number) =>
  /\{a\}|\{d\}/.test(template) ||
  template.includes(decadeOf(years)) ||
  template.includes(`around ${years}`) ||
  template.includes(`late ${decadeOf(years - 10)}`);

/**
 * The tour order for one pass through the catalogue: every tour exactly once,
 * shuffled differently each pass so the blog does not march through the
 * catalogue in the same order forever.
 */
export const tourIndexForRun = (tourCount: number, runCount: number, salt = 'tours'): number => {
  if (tourCount <= 0) return 0;
  const pass = Math.floor(runCount / tourCount);
  const order = Array.from({ length: tourCount }, (_, i) => i);
  const random = mulberry32(hashSeed(`${salt}:${pass}`));
  for (let i = order.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order[runCount % tourCount];
};

export interface PersonaRequest {
  runCount: number;
  /** Month 0–11 of the publication date, for the season. */
  month: number;
  tourTitle: string;
  tourDescription: string;
  regions: TravelerRegionId[];
  /** Keys of recent travellers, newest first, to avoid repeating them. */
  recent: string[];
  locales: readonly ContentLocale[];
}

const isNorthernWinter = (month: number) => month <= 2 || month >= 10;

/**
 * Today's traveller. Weighted by region, never the same region, party type or
 * reason as the last few days, and never children on an adults-only night out.
 */
export const pickTravelerPersona = (request: PersonaRequest): TravelerPersona => {
  const enabled = TRAVELER_REGIONS.filter((region) => request.regions.includes(region.id));
  const regions = enabled.length ? enabled : TRAVELER_REGIONS.filter((r) => DEFAULT_TRAVELER_REGIONS.includes(r.id));
  const adultOnly = ADULT_TOUR.test(`${request.tourTitle} ${request.tourDescription}`);
  const recent = request.recent.slice(0, 8).map((key) => key.split('|'));
  const lastRegion = recent[0]?.[0];
  const recentParties = new Set(recent.slice(0, 3).map((parts) => parts[1]));
  const recentReasons = new Set(recent.slice(0, 6).map((parts) => parts[2]));

  let fallback: TravelerPersona | null = null;
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const random = mulberry32(hashSeed(`persona:${request.runCount}:${attempt}`));

    const totalWeight = regions.reduce((sum, region) => sum + region.weight, 0);
    let roll = random() * totalWeight;
    const region = regions.find((candidate) => (roll -= candidate.weight) < 0) ?? regions[0];
    const home = pick(random, region.homes);
    const heritage = pick(random, home.heritages);

    const parties = PARTY_TYPES.filter((party) => !(adultOnly && party.hasChildren));
    const partyType = pick(random, parties);
    const partyTemplate = pick(random, partyType.describe);

    const winter = region.northern && isNorthernWinter(request.month);
    const reasons = TRAVEL_REASONS.filter(
      (reason) =>
        (!reason.parties || reason.parties.includes(partyType.id)) &&
        (!reason.northernWinterOnly || winter) &&
        (!reason.heritageIncludes || reason.heritageIncludes.some((word) => heritage.includes(word))) &&
        (!reason.age || fitsAge(partyTemplate, reason.age))
    );
    // Roots reasons are rare and specific; when they apply, prefer them.
    const roots = reasons.filter((reason) => reason.heritageIncludes);
    const reason = roots.length && random() < 0.6 ? pick(random, roots) : pick(random, reasons.length ? reasons : TRAVEL_REASONS.slice(0, 1));
    // A 40th birthday makes someone forty: the ages in the party follow it.
    const party = partyTemplate
      .replace('{a}', reason.age ? String(reason.age) : age(random))
      .replace('{d}', reason.age ? decadeOf(reason.age) : decade(random));

    const speaksSpanish = home.language === 'es';
    const circumstancePool = CIRCUMSTANCES.filter(
      (item) =>
        (!item.parties || item.parties.includes(partyType.id)) &&
        !(speaksSpanish && item.notForSpanishSpeakers) &&
        !(!speaksSpanish && item.text.includes('Dominican slang'))
    );
    const first = pick(random, circumstancePool);
    const second = pick(random, circumstancePool.filter((item) => item !== first && (!item.group || item.group !== first.group)));
    const circumstances = random() < 0.5 ? [first.text] : [first.text, second.text];

    const sourceLocale: ContentLocale =
      home.language !== 'other' && request.locales.includes(home.language) ? home.language : 'en';

    const persona: TravelerPersona = {
      key: `${region.id}|${partyType.id}|${reason.text}`,
      regionId: region.id,
      partyId: partyType.id,
      home,
      heritage,
      party,
      narrator: pick(random, partyType.narrators),
      reason: reason.text,
      circumstances,
      sourceLocale,
    };
    fallback ??= persona;

    const repeatsRegion = regions.length > 1 && region.id === lastRegion;
    if (repeatsRegion || recentParties.has(partyType.id) || recentReasons.has(reason.text)) continue;
    return persona;
  }
  return fallback as TravelerPersona;
};

/** One line for the admin panel: who is telling the story. */
export const describePersona = (persona: TravelerPersona): string =>
  `${persona.party} · ${persona.heritage} · ${persona.home.place} (${persona.home.country}) · ${persona.reason}`;
