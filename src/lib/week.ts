// Date and streak rules. All dates are "YYYY-MM-DD" strings in the user's local calendar.
import type { Resolution } from "./types";

const DAY = 86_400_000;
const toMs = (iso: string) => Date.parse(iso + "T00:00:00Z");
const toIso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

export function todayIso(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}
export const addDays = (iso: string, n: number) => toIso(toMs(iso) + n * DAY);
export const diffDays = (a: string, b: string) => Math.round((toMs(a) - toMs(b)) / DAY);
/** Monday of the week containing `iso`. */
export const mondayOf = (iso: string) => addDays(iso, -((new Date(toMs(iso)).getUTCDay() + 6) % 7));
export const weekOf = (iso: string) => Array.from({ length: 7 }, (_, i) => addDays(mondayOf(iso), i));
export const endDate = (r: Resolution) => addDays(r.start_date, r.duration_days - 1);

export type Phase = "upcoming" | "live" | "ended";
export function phase(r: Resolution, today: string): Phase {
  if (today < r.start_date) return "upcoming";
  return today > endDate(r) ? "ended" : "live";
}
export const dayNumber = (r: Resolution, today: string) => diffDays(today, r.start_date) + 1;
/** New members can join until 7 days after the start date. */
export const joinClosesIn = (r: Resolution, today: string) => diffDays(addDays(r.start_date, 7), today);

export function prettyDate(iso: string): string {
  return new Date(toMs(iso)).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

/** Days of a Monday-to-Sunday week that fall inside the resolution's run. */
function daysInRun(r: Resolution, monday: string): string[] {
  const end = endDate(r);
  return weekOf(monday).filter((d) => d >= r.start_date && d <= end);
}
/** Weekly target, scaled down for a partial first or last week. */
export function targetFor(r: Resolution, monday: string): number {
  const n = daysInRun(r, monday).length;
  return n === 7 ? r.target_per_week : Math.max(1, Math.round((r.target_per_week * n) / 7));
}

export type WeekStatus = "Done" | "On track" | "Behind";
export function weekStatus(r: Resolution, days: Set<string>, today: string): WeekStatus {
  const monday = mondayOf(today);
  const inRun = daysInRun(r, monday);
  const done = inRun.filter((d) => days.has(d)).length;
  const target = targetFor(r, monday);
  if (done >= target) return "Done";
  const left = inRun.filter((d) => d > today || (d === today && !days.has(d))).length;
  return done + left >= target ? "On track" : "Behind";
}

/**
 * Streaks count weeks, not days. A week is hit when check-ins reach its target.
 * One missed week per 30 days of duration is forgiven: it does not add to the streak and does not reset it.
 * The current week counts once it is hit, and is ignored until then.
 */
export function streakStats(r: Resolution, days: Set<string>, today: string) {
  const last = today > endDate(r) ? endDate(r) : today;
  let forgiven = Math.floor(r.duration_days / 30);
  let streak = 0, best = 0, weeksHit = 0, weeksTotal = 0;
  if (today < r.start_date) return { streak, best, weeksHit, weeksTotal };
  for (let m = mondayOf(r.start_date); m <= last; m = addDays(m, 7)) {
    const hit = daysInRun(r, m).filter((d) => days.has(d)).length >= targetFor(r, m);
    const current = m === mondayOf(today) && today <= endDate(r);
    if (current && !hit) continue;
    weeksTotal++;
    if (hit) { weeksHit++; streak++; best = Math.max(best, streak); }
    else if (forgiven > 0) forgiven--;
    else streak = 0;
  }
  return { streak, best, weeksHit, weeksTotal };
}
