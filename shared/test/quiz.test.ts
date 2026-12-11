import { describe, expect, it } from "vitest";
import { findBird, goldEarned, judge, openRecap, practiceRound, recapRound, starFor, suggest, type QuizBird } from "../src/quiz";
import { mulberry32 } from "./helpers";

const birds: QuizBird[] = [
  { id: "wood-thrush", name: "Wood Thrush", family: "Thrushes" },
  { id: "hermit-thrush", name: "Hermit Thrush", family: "Thrushes" },
  { id: "american-robin", name: "American Robin", family: "Thrushes" },
  { id: "stellers-jay", name: "Steller's Jay", family: "Crows and jays" },
  { id: "house-wren", name: "House Wren", family: "Wrens" },
  { id: "house-finch", name: "House Finch", family: "Finches" },
];
const [wood] = birds;

describe("judge", () => {
  it("takes the name however it's capitalised or punctuated", () => {
    expect(judge("wood thrush", wood!, birds)).toBe("right");
    expect(judge("STELLERS JAY", birds[3]!, birds)).toBe("right");
  });

  it("forgives small spelling mistakes", () => {
    expect(judge("wood thursh", wood!, birds)).toBe("right");
    expect(judge("amercan robbin", birds[2]!, birds)).toBe("right");
  });

  it("gives another go for the right family", () => {
    expect(judge("Hermit Thrush", wood!, birds)).toBe("family");
  });

  it("marks anything else wrong", () => {
    expect(judge("House Finch", wood!, birds)).toBe("wrong");
    expect(judge("House Wren", birds[5]!, birds)).toBe("wrong");
    expect(judge("penguin", wood!, birds)).toBe("wrong");
    expect(judge("", wood!, birds)).toBe("wrong");
  });
});

describe("findBird and suggest", () => {
  it("won't guess between two equally close names", () => {
    expect(findBird("house", birds)).toBeUndefined();
  });

  it("suggests from two letters, matching the start of a word first", () => {
    expect(suggest("t", birds)).toEqual([]);
    expect(suggest("th", birds).map((b) => b.id)).toEqual(["hermit-thrush", "wood-thrush"]);
    expect(suggest("ro", birds)[0]!.id).toBe("american-robin");
  });
});

describe("rounds", () => {
  const met = Array.from({ length: 25 }, (_, i) => `b${i}`);

  it("practises ten different birds you've met", () => {
    const round = practiceRound(met, mulberry32(1));
    expect(round).toHaveLength(10);
    expect(new Set(round).size).toBe(10);
    expect(practiceRound(["b1", "b2"], mulberry32(1)).sort()).toEqual(["b1", "b2"]);
  });

  it("asks about this week's birds", () => {
    const mornings = ["07", "08", "09", "10", "11"].map((d, i) => ({ date: `2026-12-${d}`, birdId: `b${i}` }));
    const old = { date: "2026-11-01", birdId: "b20" };
    expect(recapRound([old, ...mornings], met, "2026-12-13", mulberry32(1)).sort()).toEqual(["b0", "b1", "b2", "b3", "b4"]);
  });

  it("fills a quiet week up to three with birds met before", () => {
    const round = recapRound([{ date: "2026-12-12", birdId: "b0" }], met, "2026-12-13", mulberry32(1));
    expect(round).toHaveLength(3);
    expect(round).toContain("b0");
  });
});

describe("openRecap", () => {
  it("opens Sunday evening and stays through Monday", () => {
    expect(openRecap(new Date(2026, 11, 13, 16, 59))).toBeUndefined();
    expect(openRecap(new Date(2026, 11, 13, 17, 0))).toBe("2026-12-13");
    expect(openRecap(new Date(2026, 11, 14, 23, 0))).toBe("2026-12-13");
    expect(openRecap(new Date(2026, 11, 15, 8, 0))).toBeUndefined();
  });
});

describe("goldEarned", () => {
  const mornings = [{ date: "2026-12-01", birdId: "wren" }, { date: "2026-12-11", birdId: "wren" }, { date: "2026-12-11", birdId: "jay" }];
  it("needs the bird to have woken you on an earlier day", () => {
    expect(goldEarned(mornings, "wren", "2026-12-11")).toBe(true);
    expect(goldEarned(mornings, "jay", "2026-12-11")).toBe(false);
  });
});

describe("starFor", () => {
  it("goes from nothing to bronze to silver to gold", () => {
    expect(starFor(undefined)).toBeUndefined();
    expect(starFor({ right: 0 })).toBeUndefined();
    expect(starFor({ right: 1 })).toBe("bronze");
    expect(starFor({ right: 3 })).toBe("silver");
    expect(starFor({ right: 0, gold: true })).toBe("gold");
  });
});
