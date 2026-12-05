import test from "node:test";
import assert from "node:assert/strict";
import { dayNumber, joinClosesIn, mondayOf, phase, streakStats, targetFor, weekStatus } from "./week.ts";
import type { Resolution } from "./types.ts";

// 1 Dec 2026 is a Tuesday.
const r: Resolution = { id: "r", title: "Run", category: "Fitness", target_per_week: 3, duration_days: 30, start_date: "2026-12-01", created_by: "u" };
const set = (...d: string[]) => new Set(d.map((x) => `2026-12-${x}`));

test("phase, day number and join window", () => {
  assert.equal(phase(r, "2026-11-30"), "upcoming");
  assert.equal(phase(r, "2026-12-30"), "live");
  assert.equal(phase(r, "2026-12-31"), "ended");
  assert.equal(dayNumber(r, "2026-12-04"), 4);
  assert.equal(joinClosesIn(r, "2026-12-04"), 4);
  assert.equal(joinClosesIn(r, "2026-12-09"), -1);
});

test("weeks run Monday to Sunday; a short week gets a scaled target", () => {
  assert.equal(mondayOf("2026-12-01"), "2026-11-30");
  assert.equal(targetFor(r, "2026-11-30"), 3); // 6 of 7 days in the run
  assert.equal(targetFor(r, "2026-12-28"), 1); // 3 of 7 days in the run
});

test("week status", () => {
  assert.equal(weekStatus(r, set("01"), "2026-12-04"), "On track");
  assert.equal(weekStatus(r, set("01"), "2026-12-06"), "Behind");
  assert.equal(weekStatus(r, set("01", "02", "04"), "2026-12-04"), "Done");
});

test("one missed week per 30 days is forgiven; the unfinished current week is ignored", () => {
  const days = set("01", "02", "04", "14", "15", "16");
  assert.deepEqual(streakStats(r, days, "2026-12-21"), { streak: 2, best: 2, weeksHit: 2, weeksTotal: 3 });
});

test("a second missed week resets the streak", () => {
  const days = set("01", "02", "04");
  assert.deepEqual(streakStats(r, days, "2026-12-21"), { streak: 0, best: 1, weeksHit: 1, weeksTotal: 3 });
});

test("nothing counts before the start date", () => {
  assert.deepEqual(streakStats(r, new Set(), "2026-11-20"), { streak: 0, best: 0, weeksHit: 0, weeksTotal: 0 });
});
