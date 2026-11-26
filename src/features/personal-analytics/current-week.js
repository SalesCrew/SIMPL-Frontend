import { monday } from './calendar-series.js';

/** Current Vienna calendar week, independent of the report's historical date window.
 * Input is audited and already scoped to the selected label and special-card filters.
 * An archive-only fallback is not evidence of a real completion.
 */
export function completedThisWeek(tasks, snapshotDay) {
  const from = monday(snapshotDay);
  return new Set(tasks.filter(task => task.id && task.completion_source !== 'archive-fallback'
    && task.output_date >= from && task.output_date <= snapshotDay).map(task => task.id)).size;
}
