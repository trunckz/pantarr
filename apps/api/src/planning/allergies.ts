// Allergy check of a menu, after the LLM: what each person eats at each meal (main dish, own variant, leftovers of another
// meal) against their allergies. What cannot be checked is said (« unchecked »), never passed over in silence.
import { ALLERGENS, allergensIn, label } from "../households/catalogue";
import { key } from "../common/text";
import { LEFTOVERS, leftoverEdges, mainEaters, slotOf } from "./leftovers";
import type { Meal } from "./types";

export interface Person { name: string; allergies: string[] }

const ownNames = (m: Meal) => [...(m.ingredients ?? []).map((i) => i.name ?? ""), ...(m.recipeIngredients ?? []), m.dish ?? ""].filter(Boolean);

/** Sets « warnings » and « unchecked » on every meal. */
export function checkAllergies(meals: Meal[], members: Person[], locale: string): void {
  const edges = leftoverEdges(meals);
  const same = (a: string, b: string) => key(a) === key(b);
  /** The meals cooked for this one: itself, then those whose leftovers it is made of (leftovers of leftovers too). */
  const sources = (i: number, seen: number[] = []): number[] => seen.includes(i) ? seen
    : edges.filter((e) => e.to === i && e.whole).reduce((all, e) => sources(e.from, all), [...seen, i]);
  /** The recipe could not be read, or nothing is known of what is in the dish. */
  const unknownContent = (i: number) => {
    const m = meals[i];
    if (edges.some((e) => e.to === i && e.whole)) return false;   // its content is that of the meal it comes from
    if (m.recipeSlug && !m.recipeIngredients) return true;
    return !(m.ingredients?.length || m.recipeIngredients?.length) && (!m.for?.length || mainEaters(m).length > 0);
  };

  meals.forEach((m, i) => {
    const strangers = (m.for ?? []).filter((f) => !members.some((x) => same(x.name, f)));
    // a name that is not a member (« toute la famille », a guest): everyone is checked
    const eaters = members.filter((x) => !m.for?.length || strangers.length || m.for.some((f) => same(f, x.name)));
    const warnings: NonNullable<Meal["warnings"]> = [], unchecked: NonNullable<Meal["unchecked"]> = [];
    const doubt = (reason: "recipe" | "eater" | "leftovers", detail: string) => {
      if (!unchecked.some((u) => u.reason === reason && u.detail === detail)) unchecked.push({ reason, detail });
    };
    if (strangers.length && members.some((x) => x.allergies.length)) doubt("eater", strangers.join(", "));
    for (const x of eaters.filter((e) => e.allergies.length)) {
      const variants = (m.adjustments ?? []).filter((a) => same(a.member ?? "", x.name));
      const eaten = [...sources(i), ...edges.filter((e) => e.to === i && !e.whole && e.members.some((p) => same(p, x.name))).flatMap((e) => sources(e.from))];
      const names = [...eaten.flatMap((k) => ownNames(meals[k])),
        ...variants.flatMap((a) => (a.ingredients?.length ? a.ingredients.map((g) => g.name ?? "") : a.replaces ? [a.text ?? ""] : []))];
      for (const n of names) for (const a of allergensIn(n, x.allergies)) {
        const allergen = label(ALLERGENS, a, locale);
        if (!warnings.some((w) => w.member === x.name && w.allergen === allergen)) warnings.push({ member: x.name, allergen, ingredient: n });   // once per person and allergen
      }
      for (const k of eaten) {
        if (unknownContent(k)) doubt("recipe", meals[k].dish);
        // leftovers of a meal that is not in this menu
        const c = meals[k];
        if ((slotOf(c.leftovers_from) || LEFTOVERS.test(c.dish ?? "")) && !edges.some((e) => e.to === k && e.whole)) doubt("leftovers", c.dish);
      }
      for (const a of variants) if ((slotOf(a.leftovers_from) || LEFTOVERS.test(a.text ?? "")) && !edges.some((e) => e.to === i && !e.whole && e.members.some((p) => same(p, x.name)))) doubt("leftovers", a.text);
    }
    m.warnings = warnings;
    m.unchecked = unchecked;
  });
}
