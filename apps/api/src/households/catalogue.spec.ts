import { allergensIn, label, ALLERGENS } from "./catalogue";

describe("allergens", () => {
  it("lists the 14 EU allergens", () => expect(Object.keys(ALLERGENS)).toHaveLength(14));
  it("finds allergens in ingredient names, plural and accents included", () => {
    expect(allergensIn("Pâtes complètes", ["gluten", "peanuts"])).toEqual(["gluten"]);
    expect(allergensIn("Beurre de cacahuètes", ["peanuts", "milk"])).toEqual(["peanuts", "milk"]);
    expect(allergensIn("Courgettes", ["gluten", "milk"])).toEqual([]);
  });
  it("matches custom allergens by their name", () => {
    expect(allergensIn("Kiwis jaunes", ["kiwi"])).toEqual(["kiwi"]);
  });
  it("knows the common products that hold an allergen", () => {
    const cases: Record<string, string[]> = {
      crustaceans: ["Gambas", "Surimi", "Queues de langouste"], fish: ["Dorade", "Lieu noir", "Filets de bar", "Surimi"],
      milk: ["Mascarpone", "Ricotta", "Brioche", "Chèvre frais"], gluten: ["Lasagnes", "Spaghetti", "Brioche", "Pâte brisée"],
      nuts: ["Pralin", "Cerneaux de noix"], eggs: ["Œufs", "2 oeufs", "Mayonnaise"], molluscs: ["Noix de Saint-Jacques", "Coques", "Moules"],
      sulphites: ["Vinaigre"], peanuts: ["Cacahouètes"],
    };
    for (const [a, names] of Object.entries(cases)) for (const n of names) expect([n, allergensIn(n, [a])]).toEqual([n, [a]]);
  });
  it("does not take a word for another", () => {
    const cases: Record<string, string[]> = {
      eggs: ["Bœuf haché", "Eggplant", "Galette sans œufs"], milk: ["Laitue", "Lait de coco", "Butternut", "Chevreuil", "Edamame"], gluten: ["Blettes", "Pâtes sans gluten"],
      fish: ["Barquette de fraises", "Graines de tournesol"], nuts: ["Noix de muscade", "Noix de beurre"], molluscs: ["Fruits à coque"],
    };
    for (const [a, names] of Object.entries(cases)) for (const n of names) expect([n, allergensIn(n, [a])]).toEqual([n, []]);
    expect(allergensIn("Lait de coco ou lait entier", ["milk"])).toEqual(["milk"]);
    expect(allergensIn("Farine ou farine sans gluten", ["gluten"])).toEqual(["gluten"]);
    expect(allergensIn("Yaourt sans lactose", ["milk"])).toEqual(["milk"]);
  });
  it("reads the allergens typed by hand in the plural, or under a usual name", () => {
    expect(allergensIn("Kiwi", ["kiwis"])).toEqual(["kiwis"]);
    expect(allergensIn("Crevettes roses", ["Fruits de mer"])).toEqual(["Fruits de mer"]);
    expect(allergensIn("Beurre", ["lactose"])).toEqual(["lactose"]);
    expect(allergensIn("Omelette", ["Œufs"])).toEqual(["Œufs"]);
  });
  it("translates built-in codes and keeps custom names", () => {
    expect(label(ALLERGENS, "nuts", "fr")).toBe("fruits à coque");
    expect(label(ALLERGENS, "kiwi", "fr")).toBe("kiwi");
  });
});
