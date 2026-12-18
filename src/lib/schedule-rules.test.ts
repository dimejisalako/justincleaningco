import { describe, expect, it } from "vitest";
import {
  START_TIMES,
  estimatedFinish,
  findFreeCleaners,
  formatStartTime,
  startAllowed,
} from "./schedule-rules";

const DANA = { id: "dana", name: "Dana L." };
const EVETTE = { id: "evette", name: "Evette B." };

describe("start times", () => {
  it("offers every hour from 8am to 3pm", () => {
    expect(START_TIMES[0]).toBe("08:00");
    expect(START_TIMES[START_TIMES.length - 1]).toBe("15:00");
    expect(START_TIMES).toHaveLength(8);
  });

  it("allows a standard visit at 3pm but not 4pm", () => {
    expect(startAllowed("15:00", false)).toBe(true);
    expect(startAllowed("16:00", false)).toBe(false);
    expect(startAllowed("07:00", false)).toBe(false);
  });

  it("only allows deep cleans to start by 12pm", () => {
    expect(startAllowed("12:00", true)).toBe(true);
    expect(startAllowed("13:00", true)).toBe(false);
    expect(startAllowed("08:00", true)).toBe(true);
  });

  it("formats times for display", () => {
    expect(formatStartTime("08:00")).toBe("8:00 AM");
    expect(formatStartTime("12:00")).toBe("12:00 PM");
    expect(formatStartTime("15:00")).toBe("3:00 PM");
  });

  it("shows when a visit should finish", () => {
    expect(estimatedFinish("15:00", false)).toBe("5:00 PM");
    expect(estimatedFinish("12:00", true)).toBe("5:00 PM");
  });
});

describe("findFreeCleaners", () => {
  it("assigns the first two cleaners when nothing is booked", () => {
    const result = findFreeCleaners({ pool: [DANA, EVETTE], busy: [], startTime: "09:00", deepClean: false });
    expect(result?.map((c) => c.name)).toEqual(["Dana L.", "Evette B."]);
  });

  it("does not assign a cleaner who is already on an overlapping visit", () => {
    const result = findFreeCleaners({
      pool: [DANA, EVETTE],
      busy: [{ startMin: 9 * 60, endMin: 11 * 60, cleanerIds: ["dana", "evette"] }],
      startTime: "10:00",
      deepClean: false,
    });
    expect(result).toBeNull();
  });

  it("allows back-to-back visits that touch but do not overlap", () => {
    const result = findFreeCleaners({
      pool: [DANA, EVETTE],
      busy: [{ startMin: 9 * 60, endMin: 11 * 60, cleanerIds: ["dana", "evette"] }],
      startTime: "11:00",
      deepClean: false,
    });
    expect(result).toHaveLength(2);
  });

  it("returns null when only one cleaner is free", () => {
    const result = findFreeCleaners({
      pool: [DANA, EVETTE],
      busy: [{ startMin: 9 * 60, endMin: 11 * 60, cleanerIds: ["dana"] }],
      startTime: "10:00",
      deepClean: false,
    });
    expect(result).toBeNull();
  });

  it("treats a deep clean as a longer visit when checking for conflicts", () => {
    const busy = [{ startMin: 14 * 60, endMin: 16 * 60, cleanerIds: ["dana", "evette"] }];
    // A 9am deep clean runs until 2pm, which just touches the 2pm visit, so it is allowed.
    expect(findFreeCleaners({ pool: [DANA, EVETTE], busy, startTime: "09:00", deepClean: true })).toHaveLength(2);
    // A 10am deep clean runs past 2pm, so it overlaps.
    expect(findFreeCleaners({ pool: [DANA, EVETTE], busy, startTime: "10:00", deepClean: true })).toBeNull();
  });
});
