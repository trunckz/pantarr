import { mealieConnector } from "../connectors/mealie/mealie.connector";
import { MARK, PlanningService } from "./planning.service";

type Entry = { id: number; text: string };
/** A Mealie holding a former menu of Pantarr (1, 2) and an entry of the household (3) ; writing fails after « room » entries. */
function setup(room: number, counted?: string) {
  let plan: Entry[] = [{ id: 1, text: MARK }, { id: 2, text: MARK }, { id: 3, text: "à la main" }], next = 10;
  jest.spyOn(mealieConnector, "mealPlanEntries").mockImplementation(async () => plan as never);
  jest.spyOn(mealieConnector, "deleteMealPlan").mockImplementation(async (_c, id) => { plan = plan.filter((x) => x.id !== id); });
  jest.spyOn(mealieConnector, "writeMealPlan").mockImplementation(async (_c, entries) => {
    for (const [i, e] of entries.entries()) { if (i >= room) throw new Error("Mealie down"); plan = [...plan, { id: next++, text: e.note ?? "" }]; }
  });
  const meals = ["lunch", "dinner"].map((meal) => ({ date: "2026-11-09", meal, dish: "Riz", for: ["Ana"] }));
  const update = jest.fn(), createMany = jest.fn(), deleteMany = jest.fn();
  const prisma = { mealPlanDraft: { findUnique: async () => ({ id: "d", days: 1, answer: { meals, counted } }), update },
    household: { findUniqueOrThrow: async () => ({ locale: "fr" }) }, mealFeedback: { createMany, deleteMany }, $transaction: async (x: unknown[]) => x };
  const service = new PlanningService(prisma as never, { require: async () => ({}) } as never, {} as never, {} as never, {} as never, {} as never);
  return { service, update, createMany, deleteMany, ids: () => plan.map((x) => x.id) };
}

describe("validating a menu", () => {
  afterEach(() => jest.restoreAllMocks());
  it("replaces the former menu, not the entries of the household", async () => {
    const s = setup(9);
    await s.service.validate("h", "2026-11-09");
    expect(s.ids()).toEqual([3, 10, 11]);
    expect(s.update).toHaveBeenCalled();
  });
  it("counts a dish once per period, and replaces the count of a former validation", async () => {
    const first = setup(9);
    await first.service.validate("h", "2026-11-09");
    expect(first.createMany.mock.calls[0][0].data).toHaveLength(1);
    expect(first.deleteMany).not.toHaveBeenCalled();
    const { counted } = first.update.mock.calls[0][0].data.answer;
    expect(first.createMany.mock.calls[0][0].data[0].at.toISOString()).toBe(counted);
    const again = setup(9, counted);
    await again.service.validate("h", "2026-11-09");
    expect(again.deleteMany.mock.calls[0][0].where).toEqual({ householdId: "h", kind: "validated", at: new Date(counted) });
  });
  it("keeps the former menu when the new one cannot be written", async () => {
    const s = setup(1);
    await expect(s.service.validate("h", "2026-11-09")).rejects.toThrow("Mealie down");
    expect(s.ids()).toEqual([1, 2, 3]);
    expect(s.update).not.toHaveBeenCalled();
  });
});
