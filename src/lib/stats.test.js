import test from 'node:test';
import assert from 'node:assert/strict';
import { computeStats, rankMembers } from './stats.js';
import { addDays, lagosDate } from './dates.js';

test('no reports gives zeros', () => {
  const s = computeStats({}, '2026-12-15');
  assert.equal(s.currentStreak, 0);
  assert.equal(s.longestStreak, 0);
  assert.equal(s.totalStudyDays, 0);
});

test('consecutive days ending today', () => {
  const s = computeStats({ '2026-12-13': 60, '2026-12-14': 90, '2026-12-15': 150 }, '2026-12-15');
  assert.equal(s.currentStreak, 3);
  assert.equal(s.longestStreak, 3);
  assert.equal(s.totalMinutes, 300);
  assert.equal(s.checkedInToday, true);
});

test('streak stays alive until today ends', () => {
  const s = computeStats({ '2026-12-13': 60, '2026-12-14': 60 }, '2026-12-15');
  assert.equal(s.currentStreak, 2);
  assert.equal(s.checkedInToday, false);
});

test('missing a day resets the current streak but keeps the longest', () => {
  const days = { '2026-12-08': 60, '2026-12-09': 60, '2026-12-10': 60, '2026-12-11': 60, '2026-12-13': 60 };
  const s = computeStats(days, '2026-12-15');
  assert.equal(s.currentStreak, 0);
  assert.equal(s.longestStreak, 4);
  assert.equal(s.totalStudyDays, 5);
});

test('month and year boundaries', () => {
  const s = computeStats({ '2026-12-30': 30, '2026-12-31': 30, '2027-01-01': 30 }, '2027-01-01');
  assert.equal(s.currentStreak, 3);
  assert.equal(addDays('2027-03-01', -1), '2027-02-28');
});

test('Lagos date uses UTC+1, not the device time zone', () => {
  assert.equal(lagosDate(new Date('2026-12-15T22:59:00Z')), '2026-12-15');
  assert.equal(lagosDate(new Date('2026-12-15T23:00:00Z')), '2026-12-16');
});

test('ranking by study days with shared ranks', () => {
  const ranked = rankMembers([
    { name: 'A', stats: { totalStudyDays: 5, currentStreak: 1, totalMinutes: 10 } },
    { name: 'B', stats: { totalStudyDays: 9, currentStreak: 0, totalMinutes: 10 } },
    { name: 'C', stats: { totalStudyDays: 5, currentStreak: 3, totalMinutes: 10 } },
  ]);
  assert.deepEqual(ranked.map((r) => [r.name, r.rank]), [['B', 1], ['C', 2], ['A', 2]]);
});

test('a restored day keeps the streak alive without adding to it', () => {
  const days = { '2026-12-10': 60, '2026-12-11': 60, '2026-12-13': 60, '2026-12-14': 60 };
  const s = computeStats(days, '2026-12-15', { '2026-12-12': true });
  assert.equal(s.currentStreak, 4);
  assert.equal(s.longestStreak, 4);
  assert.equal(s.totalStudyDays, 4);
});

test('restore is offered the day after a single missed day', () => {
  const days = { '2026-12-12': 60, '2026-12-13': 60 };
  const s = computeStats(days, '2026-12-15');
  assert.equal(s.currentStreak, 0);
  assert.equal(s.canRestore, true);
  assert.equal(s.streakToRestore, 2);
});

test('restore is not offered after two missed days', () => {
  const s = computeStats({ '2026-12-12': 60 }, '2026-12-15');
  assert.equal(s.canRestore, false);
});

test('only one rest day per week', () => {
  const days = { '2026-12-08': 60, '2026-12-10': 60, '2026-12-11': 60, '2026-12-12': 60, '2026-12-13': 60 };
  const s = computeStats(days, '2026-12-15', { '2026-12-09': true });
  assert.equal(s.canRestore, false);
  const later = computeStats(days, '2026-12-15', { '2026-12-07': true });
  assert.equal(later.canRestore, true);
});
