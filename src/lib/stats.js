import { addDays, daysBetween } from './dates.js';

export const REST_EVERY_DAYS = 7;

/**
 * Work out a member's statistics.
 *   days:  { "YYYY-MM-DD": minutes }  – days with a study report
 *   rests: { "YYYY-MM-DD": true }     – missed days the member chose to restore
 *
 * Streak rules (calendar days in Africa/Lagos, never rolling 24-hour periods):
 * - Each day with a report adds 1.
 * - The current streak is the run ending today, or ending yesterday if today's
 *   report isn't in yet (it is still alive until midnight).
 * - A missed day breaks the streak, unless the member restored it with their
 *   weekly rest day. A rest day keeps the streak alive but doesn't add to it.
 */
export function computeStats(days = {}, today, rests = {}) {
  const dates = Object.keys(days).filter((d) => days[d] > 0).sort();
  const studied = new Set(dates);
  const rested = new Set(Object.keys(rests).filter((d) => rests[d] && !studied.has(d)));
  const totalMinutes = dates.reduce((sum, d) => sum + days[d], 0);

  // Longest streak: walk day by day from the first report, bridging rest days.
  let longestStreak = 0;
  if (dates.length) {
    let run = 0;
    const span = daysBetween(dates[0], dates[dates.length - 1]);
    for (let i = 0; i <= span; i += 1) {
      const d = addDays(dates[0], i);
      if (studied.has(d)) run += 1;
      else if (!rested.has(d)) run = 0;
      longestStreak = Math.max(longestStreak, run);
    }
  }

  let currentStreak = 0;
  let cursor = studied.has(today) ? today : addDays(today, -1);
  while (studied.has(cursor) || rested.has(cursor)) {
    if (studied.has(cursor)) currentStreak += 1;
    cursor = addDays(cursor, -1);
  }

  const yesterday = addDays(today, -1);
  const dayBefore = addDays(today, -2);
  const restUsedRecently = [...rested].some((d) => {
    const gap = daysBetween(d, yesterday);
    return gap > 0 && gap < REST_EVERY_DAYS;
  });

  // The streak that would come back if yesterday were restored.
  let streakToRestore = 0;
  let c = dayBefore;
  while (studied.has(c) || rested.has(c)) {
    if (studied.has(c)) streakToRestore += 1;
    c = addDays(c, -1);
  }

  return {
    currentStreak,
    longestStreak,
    totalStudyDays: dates.length,
    totalReports: dates.length,
    totalMinutes,
    checkedInToday: studied.has(today),
    restDays: rested.size,
    // Offer "Restore my streak" only when: yesterday was missed, the day before was
    // studied, and no rest day has been used in the 6 days before yesterday.
    canRestore:
      !studied.has(yesterday) &&
      !rested.has(yesterday) &&
      studied.has(dayBefore) &&
      !restUsedRecently,
    streakToRestore,
    restUsedRecently,
  };
}

/** Rank members by study days, then streak, then minutes. Ties share a rank. */
export function rankMembers(rows) {
  const sorted = [...rows].sort(
    (a, b) =>
      b.stats.totalStudyDays - a.stats.totalStudyDays ||
      b.stats.currentStreak - a.stats.currentStreak ||
      b.stats.totalMinutes - a.stats.totalMinutes ||
      a.name.localeCompare(b.name)
  );
  let rank = 0;
  let prev = null;
  return sorted.map((row, i) => {
    if (row.stats.totalStudyDays !== prev) rank = i + 1;
    prev = row.stats.totalStudyDays;
    return { ...row, rank };
  });
}
