// Allergens (the 14 that EU law requires to be declared) and diets, with labels per language. Members store the codes;
// a household can add its own entries (settings customAllergens / customDiets), stored as plain names.
// Keywords: compared without accents nor plurals, from the start of a word (« raviol » finds « ravioles ») ; « ! » at the
// end: the whole word only (« bar! » does not find « barquette »). « except »: harmless names holding a keyword.
// Common products that usually contain the allergen are listed too (brioche: gluten, milk, eggs): an alert too many is
// better than a silence.
import { key } from "../common/text";

type Labels = Record<string, { en: string; fr: string; keywords?: string[]; except?: string[] }>;

export const ALLERGENS: Labels = {
  gluten: { en: "gluten", fr: "gluten", keywords: ["gluten", "ble", "froment", "wheat", "farine", "flour", "pate", "pasta", "pain", "bread", "semoule", "semolina", "couscous", "boulgour", "bulgur", "epeautre", "spelt", "kamut", "triticale", "orge", "barley", "seigle", "rye", "avoine", "oat!", "oatmeal", "malt", "biere", "beer!", "chapelure", "breadcrumb", "panure", "panko", "pane", "crouton", "biscotte", "toast", "baguette", "brioche", "croissant", "bun!", "pita", "naan", "wrap", "tortilla", "blini", "bretzel", "pretzel", "gnocchi", "raviol", "crozet", "lasagn", "spaghet", "macaroni", "tagliatel", "penne!", "fusilli", "farfalle", "coquillette", "vermicelle", "cannelloni", "linguin", "fettuccin", "tortellini", "tortelloni", "rigatoni", "conchigli", "orecchiette", "fregola", "spaetzle", "knepfle", "nouille", "noodle", "ramen", "udon", "wonton", "biscuit", "cookie", "cracker", "gateau", "cake", "tarte", "quiche", "pizza", "crepe", "pancake", "gaufre", "waffle", "galette", "beignet", "madeleine", "speculoo", "muesli", "granola", "feuillete", "filo", "phyllo", "seitan", "quenelle", "nugget", "cordon bleu", "hamburger", "burger", "sauce soja", "soy sauce"], except: ["blette"] },
  crustaceans: { en: "crustaceans", fr: "crustacés", keywords: ["crustace", "crevette", "shrimp", "prawn", "gamba", "scampi", "crab", "tourteau", "araignee de mer", "homard", "lobster", "langoust", "ecrevisse", "crayfish", "crawfish", "surimi", "krill", "bisque", "fruit de mer", "seafood", "paella"] },
  eggs: { en: "eggs", fr: "œufs", keywords: ["oeuf", "egg", "mayo", "aioli", "omelet", "frittata", "meringue", "macaron!", "quiche", "carbonara", "hollandaise", "bearnaise", "sauce tartare", "remoulade", "brioche", "crepe", "pancake", "gaufre", "waffle", "flan", "clafoutis", "custard", "creme anglaise", "creme brulee", "ile flottante", "madeleine", "genoise", "gateau", "cake!", "tiramisu", "quenelle", "surimi"], except: ["eggplant"] },
  fish: { en: "fish", fr: "poisson", keywords: ["poisson", "fish", "saumon", "salmon", "thon", "tuna", "cabillaud", "cod!", "codfish", "colin!", "colinot", "lieu!", "limande", "sardine", "truite", "trout", "merlu", "merlan", "whiting", "anchoi", "anchov", "dorade", "daurade", "bar!", "loup de mer", "sea bas", "maquereau", "mackerel", "hareng", "herring", "sole!", "sandre", "perche!", "brochet", "carpe!", "eglefin", "haddock", "morue", "brandade", "fletan", "halibut", "turbot", "lotte", "raie!", "rouget", "mulet!", "merou", "panga", "tilapia", "espadon", "swordfish", "eperlan", "sprat", "silure", "saint pierre", "congre", "bonite", "grenadier", "plie!", "carrelet", "omble", "hoki", "roussette", "vivaneau", "snapper", "filet de julienne", "caviar", "tarama", "lump!", "surimi", "nuoc mam", "worcester", "dashi", "bouillabaisse", "ceviche", "sushi", "sashimi", "maki!", "paella", "fruit de mer", "seafood"], except: ["au lieu"] },
  peanuts: { en: "peanuts", fr: "arachides", keywords: ["arachide", "cacahuete", "cacahouete", "peanut", "groundnut", "satay"] },
  soy: { en: "soy", fr: "soja", keywords: ["soja", "soy", "tofu", "edamame", "tempeh", "miso", "tamari", "shoyu", "teriyaki", "hoisin", "natto", "okara"] },
  milk: { en: "milk", fr: "lait", keywords: ["lait", "milk", "lactose", "lactoserum", "whey", "casein", "beurre", "butter", "babeurre", "ghee", "creme", "cream", "chantilly", "bechamel", "mornay", "yaourt", "yogurt", "yoghurt", "skyr", "kefir", "lassi", "petit suisse", "faisselle", "fromage", "cheese", "emmental", "mozza", "burrata", "stracciatella", "mascarpone", "ricotta", "parmesan", "parmigiano", "grana padano", "pecorino", "provolone", "scamorza", "gorgonzola", "roquefort", "stilton", "fourme", "bleu d auvergne", "bleu de bresse", "cheddar", "gouda", "edam!", "mimolette", "comte", "cantal", "beaufort", "morbier", "munster", "maroille", "camembert", "brie!", "coulommier", "saint nectaire", "saint marcellin", "saint felicien", "saint moret", "chevre!", "feta", "halloumi", "raclette", "reblochon", "gruyere", "abondance", "tomme", "ossau", "brocciu", "vacherin", "mont d or", "cancoillotte", "manchego", "paneer", "labneh", "boursin", "kiri!", "philadelphia", "vache qui rit", "tzatziki", "raita", "gratin", "quiche", "pizza", "lasagn", "tartiflette", "fondue savoyarde", "croque monsieur", "carbonara", "pesto", "tiramisu", "panna cotta", "flan", "clafoutis", "crepe", "pancake", "gaufre", "waffle", "gateau", "cake!", "brioche", "croissant", "dulce de leche", "nutella"], except: ["laitue", "butternut", "lait de coco", "lait d amande", "lait d avoine", "lait de riz", "lait de soja", "lait de noisette", "coconut milk", "almond milk", "oat milk", "soy milk", "rice milk", "creme de coco", "coconut cream", "creme de marron", "creme de cassis", "creme de tartre", "beurre de cacao", "cocoa butter"] },
  nuts: { en: "tree nuts", fr: "fruits à coque", keywords: ["noix", "nut!", "walnut", "hazelnut", "nutella", "noisette", "amande", "almond", "cajou", "cashew", "pistache", "pistachio", "pecan", "pignon", "macadamia", "fruit a coque", "fruit sec", "pralin", "gianduja", "frangipane", "massepain", "marzipan", "nougat", "amaretti", "amaretto", "calisson", "financier", "macaron!", "pesto", "dukkah", "baklava", "turron", "galette des roi", "mortadel", "muesli", "granola"], except: ["noix de muscade", "noix de coco", "noix de veau", "noix de boeuf", "noix de porc", "noix de jambon", "noix de beurre", "noix de saint jacque", "noix de petoncle", "pomme noisette", "beurre noisette", "amande de mer"] },
  celery: { en: "celery", fr: "céleri", keywords: ["celer", "mirepoix", "remoulade", "bouillon", "stock cube"] },
  mustard: { en: "mustard", fr: "moutarde", keywords: ["moutarde", "mustard", "mayo", "vinaigrette", "remoulade", "savora", "piccalilli"] },
  sesame: { en: "sesame", fr: "sésame", keywords: ["sesame", "tahin", "houmou", "hummu", "halva", "gomasio", "zaatar", "furikake", "dukkah", "falafel"] },
  sulphites: { en: "sulphites", fr: "sulfites", keywords: ["vin", "wine", "vinegar", "sulfite", "sulphite", "cidre", "cider", "champagne", "porto!", "madere", "marsala", "moutarde", "cornichon", "fruit sec", "raisin sec", "abricot sec", "dried fruit"] },
  lupin: { en: "lupin", fr: "lupin", keywords: ["lupin"] },
  molluscs: { en: "molluscs", fr: "mollusques", keywords: ["mollusque", "mollusc", "moule!", "mussel", "huitre", "oyster", "calamar", "calmar", "encornet", "chipiron", "supion", "squid", "seiche", "cuttlefish", "poulpe", "pieuvre", "octopus", "saint jacque", "scallop", "petoncle", "palourde", "clam!", "coque!", "praire", "telline", "vongole", "amande de mer", "couteau de mer", "bulot", "whelk", "bigorneau", "ormeau", "abalone", "escargot", "snail", "fruit de mer", "seafood", "paella"], except: ["fruit a coque", "a la coque", "pain moule"] },
};

export const DIETS: Labels = {
  vegan: { en: "vegan", fr: "végan" },
  vegetarian: { en: "vegetarian", fr: "végétarien" },
  pescatarian: { en: "pescatarian", fr: "pescétarien" },
  halal: { en: "halal", fr: "halal" },
  kosher: { en: "kosher", fr: "casher" },
  no_pork: { en: "no pork", fr: "sans porc" },
  gluten_free: { en: "gluten-free", fr: "sans gluten" },
  lactose_free: { en: "lactose-free", fr: "sans lactose" },
  low_salt: { en: "low salt", fr: "pauvre en sel" },
  diabetic: { en: "diabetic-friendly", fr: "adapté au diabète" },
};

export const label = (table: Labels, code: string, locale: string) => table[code]?.[locale === "fr" ? "fr" : "en"] ?? code;

/** Comparable form without plurals: « Bœufs hachés » → « boeuf hache ». */
const stem = (s: string) => key(s).split(" ").map((w) => (w.length > 3 && w !== "sans" ? w.replace(/s$|(?<=u)x$/, "") : w)).join(" ");
const matcher = (k: string) => (k.endsWith("!") ? ` ${stem(k.slice(0, -1))} ` : ` ${stem(k)}`);
const COMPILED = new Map(Object.entries(ALLERGENS).map(([code, a]) =>
  [code, { keywords: (a.keywords ?? []).map(matcher), except: (a.except ?? []).map((x) => ` ${stem(x)} `) }]));

/** Usual names typed by hand for (part of) the built-in allergens ; their labels are known as well. */
const ALIASES: Record<string, string[]> = {
  "fruit de mer": ["crustaceans", "molluscs"], seafood: ["crustaceans", "molluscs", "fish"], coquillage: ["molluscs"], shellfish: ["crustaceans", "molluscs"],
  lactose: ["milk"], "produit laitier": ["milk"], laitage: ["milk"], "lait de vache": ["milk"], dairy: ["milk"],
  ble: ["gluten"], wheat: ["gluten"], cacahuete: ["peanuts"], cacahouete: ["peanuts"], peanut: ["peanuts"],
  "fruit a coque": ["nuts"], nut: ["nuts"], oeuf: ["eggs"], egg: ["eggs"], sulfite: ["sulphites"], soya: ["soy"],
};
const codesOf = (allergy: string): string[] => {
  if (ALLERGENS[allergy]) return [allergy];
  const s = stem(allergy);
  return ALIASES[s] ?? Object.keys(ALLERGENS).filter((c) => stem(ALLERGENS[c].fr) === s || stem(ALLERGENS[c].en) === s);
};

/** Allergens of a list that an ingredient or a dish may contain (built-in keywords, or the custom name itself). */
export function allergensIn(ingredient: string, allergies: string[]): string[] {
  const whole = ` ${stem(ingredient)} `;
  // « sans œuf » is not an egg ; « sans lactose » is still milk (its proteins)
  const text = whole.replace(/ sans (?!lactose )[a-z0-9]+(?= )/g, " ");
  // « pâtes sans gluten », unless the line offers a choice (« farine ou farine sans gluten »)
  const glutenFree = /( sans gluten | gluten free )/.test(whole) && !/ (ou|or) /.test(whole) && !/[,;/+]/.test(ingredient);
  const has = (code: string) => {
    if (code === "gluten" && glutenFree) return false;
    const c = COMPILED.get(code)!;
    const left = c.except.reduce((t, x) => t.split(x).join(" | "), text);
    return c.keywords.some((k) => left.includes(k));
  };
  return allergies.filter((a) => codesOf(a).some(has) || (!ALLERGENS[a] && stem(a) !== "" && text.includes(` ${stem(a)}`)));
}
