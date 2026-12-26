import { beforeEach, describe, expect, it, vi } from "vitest";
import { emptyYearRecord, loadRecords, saveRecords } from "./storage";

let store: Map<string, string>;

beforeEach(() => {
  store = new Map();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, v),
  });
});

describe("loadRecords", () => {
  it("starts with an empty 2026 when nothing is saved", () => {
    expect(loadRecords()).toEqual({
      years: { 2026: emptyYearRecord() },
      lastCurrency: "NGN",
    });
  });

  it("moves old monthly data into 2026 without carrying over the single rate", () => {
    store.set("fisco-ng:ytd-incomes", JSON.stringify({ jan: 0, feb: 1200, mar: 900 }));
    store.set("fisco-ng:ytd-expenses", JSON.stringify({ feb: 5000 }));
    store.set(
      "fisco-ng:currency-prefs",
      JSON.stringify({ incomeCurrency: "USD", exchangeRateToNgn: 1650 })
    );
    const before = new Map(store);

    const { years, lastCurrency } = loadRecords();

    expect(lastCurrency).toBe("USD");
    expect(years[2026].monthlyExpenses.feb).toBe(5000);
    expect(years[2026].payments).toEqual([
      { id: "legacy-feb", month: "feb", date: null, amount: 1200, currency: "USD", rateToNgn: null },
      { id: "legacy-mar", month: "mar", date: null, amount: 900, currency: "USD", rateToNgn: null },
    ]);
    expect(store).toEqual(before);
  });

  it("prefers saved records over old data, so the move happens once", () => {
    store.set("fisco-ng:ytd-incomes", JSON.stringify({ feb: 1200 }));
    const records = { years: { 2026: emptyYearRecord() }, lastCurrency: "GBP" as const };
    saveRecords(records);
    expect(loadRecords()).toEqual(records);
  });

  it("survives unreadable saved data", () => {
    store.set("fisco-ng:records", "{not json");
    expect(loadRecords().years[2026].payments).toEqual([]);
  });
});
