export const MILESTONE_STEP = 50;

const dayNumber = day => Math.round(Date.parse(day + 'T00:00:00Z') / 86400000);

/** Blocks of `step` completed tasks along a cumulative daily series.
 * `rows` are chronological days `{ day, value }`, where `value` is the running total
 * through that day (null where the chart has no value).
 * A milestone is the first day whose total reaches a multiple of `step`; several
 * milestones can fall on the same day. A block runs from the series start or the
 * previous milestone to the next milestone, and `days` is the calendar distance
 * between those two dividers. `current` describes the unfinished block after the
 * last milestone.
 */
export function cumulativeBlocks(rows, step = MILESTONE_STEP) {
  const valid = rows.map((row, index) => ({ day: row.day, value: row.value, index }))
    .filter(row => typeof row.value === 'number' && Number.isFinite(row.value));
  if (!valid.length || !(step > 0)) return { milestones: [], blocks: [], current: null };
  const milestones = [];
  let next = step;
  for (const row of valid) {
    while (row.value >= next) {
      milestones.push({ target: next, index: row.index, day: row.day });
      next += step;
    }
  }
  const start = valid[0], end = valid.at(-1);
  const blocks = milestones.map((milestone, k) => {
    const from = k ? milestones[k - 1] : start;
    return {
      first: milestone.target - step + 1, last: milestone.target,
      startIndex: from.index, endIndex: milestone.index,
      startDay: from.day, endDay: milestone.day,
      days: dayNumber(milestone.day) - dayNumber(from.day),
    };
  });
  const from = milestones.at(-1) ?? start, reached = milestones.at(-1)?.target ?? 0;
  const done = end.value - reached;
  const current = done > 0 ? {
    first: reached + 1, done, startIndex: from.index, startDay: from.day,
    days: dayNumber(end.day) - dayNumber(from.day),
  } : null;
  return { milestones, blocks, current };
}

/** Index of the block a chart day belongs to; days after the last milestone have none. */
export function blockIndexForDay(blocks, index) {
  return blocks.findIndex(block => index <= block.endIndex);
}

export const blockDuration = days => days <= 1 ? '1 Tag' : days + ' Tage';
