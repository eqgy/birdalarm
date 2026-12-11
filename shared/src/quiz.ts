/**
 * The quizzes: marking a typed bird name, choosing which birds to ask about, and the stars you
 * earn. All pure functions, so they work offline and can be tested.
 */
import type { Rng } from "./rotation";

export interface QuizBird {
  id: string;
  name: string;
  family?: string;
}

/** A morning a bird woke you. */
export interface Morning {
  /** Local date, "YYYY-MM-DD". */
  date: string;
  birdId: string;
}

/** What you've shown you know about one bird. */
export interface Score {
  /** Right answers in practice and recaps. */
  right: number;
  /** A right first guess on a morning it woke you (needs guess mode). */
  gold?: boolean;
}

export type Star = "bronze" | "silver" | "gold";

/** Stars only go up: bronze for one right answer, silver for three, gold from a morning guess. */
export function starFor(score: Score | undefined): Star | undefined {
  if (score?.gold) return "gold";
  if (!score || score.right < 1) return undefined;
  return score.right >= 3 ? "silver" : "bronze";
}

/** A name with case, spaces and punctuation taken out: "Steller's Jay" is "stellersjay". */
export const fold = (name: string) => name.toLowerCase().replace(/[^a-z]/g, "");

/** How many letters would have to be added, dropped, changed or swapped to turn one into the other. */
export function typos(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0]![j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let best = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, d[i - 2]![j - 2]! + 1);
      d[i]![j] = best;
    }
  }
  return d[a.length]![b.length]!;
}

/** Longer names are allowed more slips. */
const allowed = (name: string) => (name.length >= 12 ? 2 : name.length >= 5 ? 1 : 0);

/** The bird someone meant by what they typed, forgiving small spelling mistakes. */
export function findBird<T extends QuizBird>(typed: string, birds: readonly T[]): T | undefined {
  const guess = fold(typed);
  if (!guess) return undefined;
  const exact = birds.find((b) => fold(b.name) === guess);
  if (exact) return exact;
  const close = birds
    .map((bird) => ({ bird, off: typos(guess, fold(bird.name)) }))
    .filter((c) => c.off <= allowed(fold(c.bird.name)))
    .sort((a, b) => a.off - b.off);
  // Two birds equally close means we can't tell which they meant.
  if (!close.length || close[1]?.off === close[0]!.off) return undefined;
  return close[0]!.bird;
}

export type Verdict = "right" | "family" | "wrong";

/** "family" means a different bird from the same family, which earns a hint and another go. */
export function judge(typed: string, answer: QuizBird, birds: readonly QuizBird[]): Verdict {
  // The answer wins a tie, so a typo in its name is never counted against you.
  const guess = fold(typed);
  const meant = findBird(typed, birds);
  if (meant?.id === answer.id || (!meant && typos(guess, fold(answer.name)) <= allowed(fold(answer.name)))) return "right";
  return meant && answer.family && meant.family === answer.family ? "family" : "wrong";
}

/** Names to offer once two letters are typed: ones starting that way first. */
export function suggest<T extends QuizBird>(typed: string, birds: readonly T[], limit = 5): T[] {
  const part = fold(typed);
  if (part.length < 2) return [];
  const starts = (b: T) => b.name.toLowerCase().split(/[\s-]+/).some((word) => fold(word).startsWith(part)) || fold(b.name).startsWith(part);
  return birds
    .filter((b) => fold(b.name).includes(part))
    .sort((a, b) => Number(starts(b)) - Number(starts(a)) || a.name.localeCompare(b.name))
    .slice(0, limit);
}

function shuffle<T>(list: readonly T[], rng: Rng): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

export const PRACTICE_SIZE = 10;
export const RECAP_MINIMUM = 3;

/** Up to ten of the birds you've met, in a fresh order. */
export const practiceRound = (met: readonly string[], rng: Rng): string[] => shuffle(met, rng).slice(0, PRACTICE_SIZE);

/** A morning guess can earn gold only for a bird that had already woken you on an earlier day. */
export const goldEarned = (mornings: readonly Morning[], birdId: string, today: string) =>
  mornings.some((m) => m.birdId === birdId && m.date < today);

const DAY = 86_400_000;
const dayOf = (date: string) => Date.parse(`${date}T00:00:00Z`) / DAY;

/**
 * The birds that woke you in the week up to `today`. If that's fewer than three, birds you met
 * earlier fill it in.
 */
export function recapRound(mornings: readonly Morning[], met: readonly string[], today: string, rng: Rng): string[] {
  const end = dayOf(today);
  const week = [...new Set(mornings.filter((m) => dayOf(m.date) > end - 7 && dayOf(m.date) <= end).map((m) => m.birdId))];
  const earlier = shuffle(met.filter((id) => !week.includes(id)), rng);
  return shuffle([...week, ...earlier.slice(0, Math.max(0, RECAP_MINIMUM - week.length))], rng);
}

/**
 * The recap opens at 5 pm on Sunday and stays open through Monday. Returns that Sunday's date
 * while it's open, which is also how a finished recap is remembered.
 */
export function openRecap(now: Date): string | undefined {
  const day = now.getDay();
  const open = (day === 0 && now.getHours() >= 17) || day === 1;
  if (!open) return undefined;
  const sunday = new Date(now);
  sunday.setDate(now.getDate() - day);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${sunday.getFullYear()}-${pad(sunday.getMonth() + 1)}-${pad(sunday.getDate())}`;
}
