import { demoMode } from "../../data";
import { canRequestPersonalAnalytics } from "../personal-analytics/access";
import type { WrappedStats } from "./types";

// The real numbers live in a local file that git ignores: the repository is public.
const snapshots = import.meta.glob<WrappedStats>("./snapshot.local.json", { eager: true, import: "default" });
export const wrappedStats: WrappedStats | null = Object.values(snapshots)[0] ?? null;

/** For now only Kilian sees the year story; later it opens for everyone on 31 December. */
export const canSeeWrapped = (userId: string) =>
  canRequestPersonalAnalytics(userId) || (demoMode && userId === "kilian");
