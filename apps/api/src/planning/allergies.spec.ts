import { checkAllergies } from "./allergies";
import type { Meal } from "./types";

const people = [{ name: "Ana", allergies: ["milk"] }, { name: "Bob", allergies: [] }];
const meal = (m: Partial<Meal>): Meal => ({ date: "2026-11-09", meal: "dinner", for: ["Ana", "Bob"], dish: "Riz", ingredients: [{ name: "Riz" }], ...m });
const check = (...meals: Meal[]) => { checkAllergies(meals, people, "fr"); return meals; };

describe("allergy check of a menu", () => {
  it("warns the people who eat the meal, once per allergen", () => {
    const [m] = check(meal({ ingredients: [{ name: "Beurre" }, { name: "Crème" }] }));
    expect(m.warnings).toEqual([{ member: "Ana", allergen: "lait", ingredient: "Beurre" }]);
    expect(m.unchecked).toEqual([]);
    expect(check(meal({ for: ["Bob"], ingredients: [{ name: "Beurre" }] }))[0].warnings).toEqual([]);
  });
  it("reads the name of the dish too", () => expect(check(meal({ dish: "Gratin de courge" }))[0].warnings).toHaveLength(1));
  it("checks everyone, and says so, for a name that is not a member", () => {
    const [m] = check(meal({ for: ["Toute la famille"], ingredients: [{ name: "Beurre" }] }));
    expect(m.warnings).toHaveLength(1);
    expect(m.unchecked).toEqual([{ reason: "eater", detail: "Toute la famille" }]);
  });
  it("checks leftovers against the meal they come from, through several meals", () => {
    const meals = check(meal({ for: ["Bob"], dish: "Curry", ingredients: [{ name: "Crème" }] }),
      meal({ date: "2026-11-10", for: ["Bob"], dish: "Restes de curry", ingredients: [], leftovers_from: "2026-11-09 dinner" }),
      meal({ date: "2026-11-11", for: ["Ana"], dish: "Restes de curry", ingredients: [], leftovers_from: "2026-11-10 dinner" }));
    expect(meals.map((m) => m.warnings!.length)).toEqual([0, 0, 1]);
    expect(meals.map((m) => m.unchecked)).toEqual([[], [], []]);
  });
  it("checks the variant of a person: own ingredients, or leftovers", () => {
    expect(check(meal({ adjustments: [{ member: "Ana", text: "purée", ingredients: [{ name: "Lait" }] }] }))[0].warnings).toHaveLength(1);
    const meals = check(meal({ for: ["Bob"], dish: "Curry", ingredients: [{ name: "Crème" }] }),
      meal({ date: "2026-11-10", adjustments: [{ member: "Ana", text: "restes", replaces: true, leftovers_from: "2026-11-09 dinner" }] }));
    expect(meals[1].warnings).toEqual([{ member: "Ana", allergen: "lait", ingredient: "Crème" }]);
  });
  it("says what could not be checked, only when someone at the table is allergic", () => {
    const unread = { recipeSlug: "curry", dish: "Curry" };
    expect(check(meal(unread))[0].unchecked).toEqual([{ reason: "recipe", detail: "Curry" }]);
    expect(check(meal({ dish: "Curry", ingredients: [] }))[0].unchecked).toEqual([{ reason: "recipe", detail: "Curry" }]);
    expect(check(meal({ dish: "Restes du dimanche", leftovers_from: "2026-11-08 dinner" }))[0].unchecked).toEqual([{ reason: "leftovers", detail: "Restes du dimanche" }]);
    expect(check(meal({ ...unread, for: ["Bob"] }))[0].unchecked).toEqual([]);
  });
});
