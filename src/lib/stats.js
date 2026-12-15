import { addDays, daysBetween } from './dates.js';

/**
 * Work out a member's statistics from their day map { "YYYY-MM-DD": minutes }.
 *
 * Streak rules (calendar days in Africa/Lagos, never rolling 24-hour periods):
 * - Each day with a report counts once.
 * - The current streak is the run of consecutive days ending today, or ending
 *   yesterday if today's report isn't in yet (it is still alive until midnight).
 * - Missing a whole calendar day resets the current streak to 0.
 */
export function computeStats(days = {}, today) {
  const dates = Object.keys(days).filter((d) => days[d] > 0).sort();
  const totalMinutes = dates.reduce((sum, d) => sum + days[d], 0);

  let longestStreak = 0;
  let run = 0;
  for (let i = 0; i < dates.length; i += 1) {
    run = i > 0 && daysBetween(dates[i - 1], dates[i]) === 1 ? run + 1 : 1;
    longestStreak = Math.max(longestStreak, run);
  }

  const set = new Set(dates);
  let currentStreak = 0;
  let cursor = set.has(today) ? today : addDays(today, -1);
  while (set.has(cursor)) {
    currentStreak += 1;
    cursor = addDays(cursor, -1);
  }

  return {
    currentStreak,
    longestStreak,
    totalStudyDays: dates.length,
    totalReports: dates.length,
    totalMinutes,
    checkedInToday: set.has(today),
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
