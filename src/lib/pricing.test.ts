import { describe, expect, it } from "vitest";
import { FIRST_VISIT_OFFER_DISCOUNT, LABOR_COST_CEILING_CENTS, SQFT_TIERS } from "../../config/pricing";
import { applyFirstVisitOffer, calculatePrice } from "./pricing";

describe("applyFirstVisitOffer", () => {
  it("takes half off the visit total", () => {
    expect(applyFirstVisitOffer(27200)).toEqual({ discountCents: 13600, totalCents: 13600 });
  });

  it("rounds the half to the nearest cent", () => {
    expect(applyFirstVisitOffer(30501)).toEqual({ discountCents: 15251, totalCents: 15250 });
  });
});

describe("calculatePrice", () => {
  it("prices a one-time clean at the tier base price", () => {
    const r = calculatePrice({ tier: "under_1500", frequency: "one_time" });
    expect(r).toMatchObject({ kind: "priced", totalCents: 24000, discountCents: 0 });
  });

  it("applies the 15% weekly discount", () => {
    // 1,500–2,500 sq ft: $320 base, weekly 15% off => $272
    const r = calculatePrice({ tier: "1500_2500", frequency: "weekly" });
    expect(r).toMatchObject({ kind: "priced", totalCents: 27200, discountCents: 4800 });
  });

  it("applies the 10% every-two-weeks discount", () => {
    // 2,500–3,500 sq ft: $420 base, every two weeks 10% off => $378
    const r = calculatePrice({ tier: "2500_3500", frequency: "every_two_weeks" });
    expect(r).toMatchObject({ kind: "priced", totalCents: 37800 });
  });

  it("gives no discount for monthly", () => {
    const r = calculatePrice({ tier: "2500_3500", frequency: "monthly" });
    expect(r).toMatchObject({ kind: "priced", totalCents: 42000 });
  });

  it("charges 1.5x the one-time price for a deep clean, before the frequency discount", () => {
    const oneTime = calculatePrice({ tier: "under_1500", frequency: "one_time", deepClean: true });
    expect(oneTime).toMatchObject({ kind: "priced", cleanCents: 36000, totalCents: 36000 });

    // Deep clean $480, then 15% weekly discount ($72) => $408
    const weekly = calculatePrice({ tier: "1500_2500", frequency: "weekly", deepClean: true });
    expect(weekly).toMatchObject({ kind: "priced", cleanCents: 48000, discountCents: 7200, totalCents: 40800 });
  });

  it("adds fixed add-on prices without discounting them", () => {
    // $240 base + inside fridge $30 + inside oven $35
    const r = calculatePrice({
      tier: "under_1500",
      frequency: "one_time",
      addons: ["inside_fridge", "inside_oven"],
    });
    expect(r).toMatchObject({ kind: "priced", addonsCents: 6500, totalCents: 30500 });

    // Weekly discount applies to the clean only: $320 - 15% = $272, plus $60 windows
    const weekly = calculatePrice({ tier: "1500_2500", frequency: "weekly", addons: ["interior_windows"] });
    expect(weekly).toMatchObject({ kind: "priced", totalCents: 27200 + 6000 });
  });

  it("includes every add-on in a deep clean at no extra charge", () => {
    // $240 base x 1.5 = $360; add-ons are included, so no add-on charge is added
    const r = calculatePrice({
      tier: "under_1500",
      frequency: "one_time",
      deepClean: true,
      addons: ["inside_fridge"],
    });
    expect(r).toMatchObject({ kind: "priced", deepClean: true, addonsCents: 0, totalCents: 36000 });
  });

  it("returns a custom quote for homes over 3,500 sq ft instead of a price", () => {
    expect(calculatePrice({ tier: "over_3500", frequency: "weekly" })).toEqual({ kind: "custom_quote" });
  });
});

describe("first-visit offer covers labor", () => {
  it("half of every auto-priced tier's base is at least the labor cost ceiling", () => {
    for (const tier of SQFT_TIERS) {
      if (tier.basePriceCents === null) continue;
      expect(tier.basePriceCents * (1 - FIRST_VISIT_OFFER_DISCOUNT)).toBeGreaterThanOrEqual(LABOR_COST_CEILING_CENTS);
    }
  });
});
