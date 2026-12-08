import { demoMode, supabase } from "../../data";

/** The tour that introduces „Was ist neu“. A new tour needs a new id, so everyone sees it once. */
export const CHANGELOG_TOUR = "was-ist-neu";

/**
 * Device marker next to the database stamp: "done" skips the lookup on this device,
 * "pending" means "Alles klar" was pressed but the stamp has not reached the database yet.
 */
type Marker = "done" | "pending";
type MarkerStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const markerKey = (tour: string, userId: string) => `simpl.tour.${tour}.${userId}`;

export function readMarker(tour: string, userId: string, storage: MarkerStorage | undefined = globalThis.localStorage): Marker | null {
  try {
    const value = storage?.getItem(markerKey(tour, userId));
    return value === "done" || value === "pending" ? value : null;
  } catch {
    return null;
  }
}

export function writeMarker(tour: string, userId: string, marker: Marker | null, storage: MarkerStorage | undefined = globalThis.localStorage) {
  try {
    if (marker) storage?.setItem(markerKey(tour, userId), marker);
    else storage?.removeItem(markerKey(tour, userId));
  } catch {
    // Private mode or full storage: the database stamp still decides.
  }
}

export async function loadAcknowledgement(tour: string, userId: string) {
  const { data, error } = await supabase!
    .from("feature_tour_acknowledgements")
    .select("tour")
    .eq("user_id", userId)
    .eq("tour", tour)
    .maybeSingle();
  if (error) throw error;
  return Boolean(data);
}

export async function saveAcknowledgement(tour: string, userId: string) {
  const { error } = await supabase!.from("feature_tour_acknowledgements").insert({ user_id: userId, tour });
  // 23505: already stamped (another tab or device) – that is the goal, not a failure.
  if (error && error.code !== "23505") throw error;
}

export type TourDeps = {
  /** Local demo: no database, the device marker is the stamp. */
  demo: boolean;
  storage?: MarkerStorage;
  load: (tour: string, userId: string) => Promise<boolean>;
  save: (tour: string, userId: string) => Promise<void>;
};

const liveDeps: TourDeps = { demo: demoMode, load: loadAcknowledgement, save: saveAcknowledgement };

/** Stamps the tour in the database; the device marker stays "pending" until that worked. */
export async function acknowledgeTour(tour: string, userId: string, deps: TourDeps = liveDeps) {
  writeMarker(tour, userId, deps.demo ? "done" : "pending", deps.storage);
  if (deps.demo) return;
  try {
    await deps.save(tour, userId);
    writeMarker(tour, userId, "done", deps.storage);
  } catch {
    // Stays "pending": the next start retries quietly and does not show the tour again.
  }
}

/** True when the tour must be shown. Runs as soon as the account is known, before the board has loaded. */
export async function shouldShowTour(tour: string, userId: string, deps: TourDeps = liveDeps) {
  const marker = readMarker(tour, userId, deps.storage);
  if (marker === "done") return false;
  if (marker === "pending") {
    void acknowledgeTour(tour, userId, deps);
    return false;
  }
  if (deps.demo) return true;
  try {
    const acknowledged = await deps.load(tour, userId);
    if (acknowledged) writeMarker(tour, userId, "done", deps.storage);
    return !acknowledged;
  } catch {
    // Without a reliable answer (offline, stamp table not there yet) SIMPL does not interrupt.
    return false;
  }
}
