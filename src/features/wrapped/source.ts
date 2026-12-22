import { demoMode, supabase } from "../../data";
import { canRequestPersonalAnalytics } from "../personal-analytics/access";
import type { Project, ProjectStage, Side, WrappedStats } from "./types";

export const WRAPPED_YEAR = 2026;
/** Stamp in feature_tour_acknowledgements once someone has reached the last page. */
export const WRAPPED_TOUR = "wrapped-2026";
/** Everyone in Development sees the story from 22 December 2026, 18:40 Vienna time: ten minutes after the numbers are compiled for the last time. */
export const WRAPPED_STARTS_AT = Date.parse("2026-12-22T18:40:00+01:00");

export const isWrappedWorkspace = (workspace: { name: string }) => workspace.name.trim().toLowerCase() === "development";

/** Kilian can open it before the start, to check it. */
export const canPreviewWrapped = (userId: string) =>
  canRequestPersonalAnalytics(userId) || (demoMode && userId === "kilian");

// Local demo only: real numbers from a file that git ignores, because the repository is public.
const localSnapshot = import.meta.glob<WrappedStats>("./snapshot.local.json", { import: "default" });

/** The compiled numbers; in the app they come from a table only workspace members can read. */
export async function loadWrappedStats(workspaceId: string | null, year = WRAPPED_YEAR): Promise<WrappedStats | null> {
  if (demoMode) {
    const load = Object.values(localSnapshot)[0];
    const data: unknown = load ? await load() : null;
    return isWrappedStats(data) ? withProjects(data, null) : null;
  }
  if (!workspaceId || !supabase) return null;
  const { data, error } = await supabase
    .from("wrapped_snapshots")
    .select("data, assets")
    .eq("workspace_id", workspaceId)
    .eq("year", year)
    .maybeSingle();
  if (error) throw error;
  const stats: unknown = data?.data;
  return isWrappedStats(stats) ? withProjects(stats, data?.assets) : null;
}

const STAGES: ProjectStage[] = ["planung", "arbeit", "test", "produktion"];
const SIDES: Side[] = ["l", "r", "t", "b"];
const SAFE_LOGO = /^(data:image\/(svg\+xml|png|webp|jpeg)[;,]|\/images\/[\w.-]+$)/;

/**
 * Projects come with counts from the compiled numbers; display name, stage and logo are kept apart
 * (`assets`), so recompiling the numbers never touches them. Apps without their own SIMPL project
 * can be listed in `assets` alone (they need a stage) and show up without a card count.
 * `split: { half, quarters }` breaks an app's logo into a half (stays in its stage) and two quarters for other stages.
 * Anything malformed is dropped.
 */
export function withProjects(stats: WrappedStats, assets: unknown): WrappedStats {
  const extra = isObj(assets) && isObj(assets.projects) ? assets.projects : {};
  const projects: Project[] = [];
  const counted = (Array.isArray(stats.projects) ? (stats.projects as unknown[]) : []).filter(
    (raw): raw is Record<string, unknown> & { name: string; cards: number } => isObj(raw) && isStr(raw.name) && isNum(raw.cards),
  );
  const known = new Set(counted.map((raw) => raw.name));
  const extras = Object.keys(extra)
    .filter((name) => !known.has(name) && isObj(extra[name]) && STAGES.includes((extra[name] as Record<string, unknown>).stage as ProjectStage))
    .sort((a, b) => order(extra[a]) - order(extra[b]) || a.localeCompare(b))
    .map((name) => ({ name, cards: 0 }));
  for (const raw of [...counted, ...extras] as Record<string, unknown>[]) {
    if (!isStr(raw.name) || !isNum(raw.cards)) continue;
    const more = isObj(extra[raw.name]) ? (extra[raw.name] as Record<string, unknown>) : {};
    const pick = (key: string) => (isStr(more[key]) ? more[key] : raw[key]);
    const label = pick("label");
    const stage = pick("stage");
    const logo = pick("logo");
    const kind = pick("kind");
    const fill = "fill" in more ? more.fill : raw.fill;
    const rawSplit = "split" in more ? more.split : raw.split;
    const split = isObj(rawSplit) ? rawSplit : {};
    const quarters = Array.isArray(split.quarters) && split.quarters.length === 2 && split.quarters.every((q) => STAGES.includes(q as ProjectStage))
      ? (split.quarters as [ProjectStage, ProjectStage])
      : undefined;
    projects.push({
      name: raw.name,
      cards: raw.cards,
      label: isStr(label) && label.trim() ? label : undefined,
      stage: STAGES.includes(stage as ProjectStage) ? (stage as ProjectStage) : undefined,
      logo: isStr(logo) && SAFE_LOGO.test(logo) ? logo : undefined,
      ...(kind === "tool" ? { kind: "tool" as const } : {}),
      ...(fill === true && isStr(logo) && SAFE_LOGO.test(logo) ? { fill: true } : {}),
      ...(quarters ? { split: { half: SIDES.includes(split.half as Side) ? (split.half as Side) : "r", quarters } } : {}),
    });
  }
  return { ...stats, projects };
}

const order = (v: unknown) => (isObj(v) && isNum(v.order) ? v.order : 0);
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isStr = (v: unknown): v is string => typeof v === "string";
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const nums = (v: unknown, length: number) => Array.isArray(v) && v.length === length && v.every(isNum);

/** Guards the story against a broken row: without the essentials nothing is shown. */
export function isWrappedStats(v: unknown): v is WrappedStats {
  if (!isObj(v)) return false;
  const { weekdays, hours, read, speed, text, discussed } = v;
  return (
    isNum(v.year) && isStr(v.workspace) && isStr(v.since) && isStr(v.asOf) &&
    isNum(v.cards) && v.cards > 0 && isNum(v.done) && isNum(v.open) && isNum(v.comments) &&
    Array.isArray(v.months) && v.months.length > 0 &&
    Array.isArray(v.creators) && v.creators.length > 0 &&
    isObj(weekdays) && nums(weekdays.created, 7) && nums(weekdays.done, 7) &&
    isObj(hours) && nums(hours.created, 24) && nums(hours.done, 24) &&
    isStr(v.latestDone) && isObj(read) && isNum(read.medianMinutes) && isObj(speed) && isNum(speed.medianHours) && isObj(speed.recordDay) &&
    Array.isArray(v.words) && v.words.length > 0 && isObj(text) && isObj(discussed) && isStr(discussed.title) &&
    Array.isArray(v.milestones) && v.milestones.length > 0 && Array.isArray(v.awards)
  );
}
