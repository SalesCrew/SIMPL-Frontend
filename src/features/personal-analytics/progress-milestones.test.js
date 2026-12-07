import { describe, expect, it } from 'vitest';
import { blockDuration, blockIndexForDay, cumulativeBlocks } from './progress-milestones.js';

const series = values => values.map(([day, value]) => ({ day, value }));

describe('cumulative 50-task blocks', () => {
  it('marks the first day each multiple of 50 is reached and measures days between dividers', () => {
    const rows = series([['2026-05-20', 10], ['2026-05-21', 30], ['2026-06-18', 52], ['2026-06-19', 60], ['2026-07-19', 100], ['2026-07-20', 120]]);
    const { milestones, blocks, current } = cumulativeBlocks(rows);
    expect(milestones).toEqual([{ target: 50, index: 2, day: '2026-06-18' }, { target: 100, index: 4, day: '2026-07-19' }]);
    expect(blocks.map(b => [b.first, b.last, b.startDay, b.endDay, b.days])).toEqual([
      [1, 50, '2026-05-20', '2026-06-18', 29],
      [51, 100, '2026-06-18', '2026-07-19', 31],
    ]);
    expect(current).toEqual({ first: 101, done: 20, startIndex: 4, startDay: '2026-07-19', days: 1 });
  });

  it('keeps several milestones reached on one day as zero-day blocks on the same divider', () => {
    const { milestones, blocks } = cumulativeBlocks(series([['2026-08-01', 40], ['2026-08-13', 160]]));
    expect(milestones.map(m => [m.target, m.index])).toEqual([[50, 1], [100, 1], [150, 1]]);
    expect(blocks.map(b => b.days)).toEqual([12, 0, 0]);
    expect(blockDuration(0)).toBe('1 Tag');
    expect(blockDuration(12)).toBe('12 Tage');
  });

  it('skips empty values, handles exact hits and leaves no open block on a milestone', () => {
    const { milestones, current } = cumulativeBlocks(series([['2026-09-01', null], ['2026-09-02', 0], ['2026-09-03', 50]]));
    expect(milestones).toEqual([{ target: 50, index: 2, day: '2026-09-03' }]);
    expect(current).toBeNull();
    expect(cumulativeBlocks(series([['2026-09-01', null]]))).toEqual({ milestones: [], blocks: [], current: null });
  });

  it('describes progress before the first milestone as the open first block', () => {
    const { blocks, current } = cumulativeBlocks(series([['2026-10-01', 5], ['2026-10-11', 32]]));
    expect(blocks).toEqual([]);
    expect(current).toEqual({ first: 1, done: 32, startIndex: 0, startDay: '2026-10-01', days: 10 });
  });

  it('assigns each chart day to the block whose divider ends it', () => {
    const { blocks } = cumulativeBlocks(series([['2026-05-20', 10], ['2026-05-21', 50], ['2026-05-22', 70], ['2026-05-23', 100], ['2026-05-24', 101]]));
    expect([0, 1, 2, 3, 4].map(i => blockIndexForDay(blocks, i))).toEqual([0, 0, 1, 1, -1]);
  });
});
