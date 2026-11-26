import { describe, expect, it } from 'vitest';
import { completedThisWeek } from './current-week.js';

const task = (id, output_date, extra = {}) => ({ id, output_date, completion_source: 'completed', ...extra });
describe('actual current-week completions', () => {
  it('counts Monday through the live snapshot, not the previous Sunday or future days', () => {
    const tasks = [task('sun', '2026-11-22'), task('mon', '2026-11-23'), task('today', '2026-11-26'), task('tomorrow', '2026-11-27')];
    expect(completedThisWeek(tasks, '2026-11-26')).toBe(2);
  });
  it('counts a card once, retaining finished archived cards but excluding archive-only fallback stamps', () => {
    const tasks = [task('done', '2026-11-24'), task('done', '2026-11-24'),
      task('archived-after-finishing', '2026-11-25', { archived_at: '2026-11-26T08:00:00Z' }),
      task('archive-only', '2026-11-25', { completion_source: 'archive-fallback' }), { output_date: '2026-11-25' }];
    expect(completedThisWeek(tasks, '2026-11-26')).toBe(2);
  });
  it('uses the same calendar week across New Year and daylight-saving changes', () => {
    expect(completedThisWeek([task('mon', '2026-12-28'), task('sun', '2026-12-27'), task('fri', '2027-01-01')], '2027-01-01')).toBe(2);
    expect(completedThisWeek([task('mon', '2026-10-19'), task('sun', '2026-10-25'), task('next', '2026-10-26')], '2026-10-25')).toBe(2);
  });
  it('returns zero for an empty selection and counts only the supplied project selection', () => {
    const tasks = [task('a', '2026-11-24', { label_ids: ['compass'] }), task('b', '2026-11-25', { label_ids: ['spark'] })];
    expect(completedThisWeek([], '2026-11-26')).toBe(0);
    expect(completedThisWeek(tasks.filter(t => t.label_ids.includes('compass')), '2026-11-26')).toBe(1);
  });
});
