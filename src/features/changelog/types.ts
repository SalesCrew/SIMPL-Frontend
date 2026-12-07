/** One changelog entry = one file in `entries/<id>.json`. The schema is documented in
 * docs/CHANGELOG_ENTRIES.md and checked by changelog.test.ts. */
export type ChangelogKind = "feature" | "improvement" | "fix";
export type ChangelogAudience = "everyone" | "admin";

/** Explanation of one marking. The marking itself (circle/box and its number) is drawn into
 * the screenshot by scripts/changelog-shot.mjs; the app only shows this text next to the image. */
export interface ChangelogAnnotation {
  /** Short name of what is marked, shown next to its number. */
  label: string;
  /** One or two sentences on how it works. */
  text?: string;
}

/** Area of all markings in a screenshot, as fractions (0–1, origin top left); crops list thumbnails. */
export interface ChangelogFocus {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ChangelogStep {
  /** Served path, e.g. /changelog/<id>/step-1.jpg */
  image: string;
  /** Screenshot size in CSS pixels; only the ratio is used for layout. */
  width: number;
  height: number;
  alt: string;
  title: string;
  text: string;
  /** In the order of the numbers drawn into the image. */
  annotations?: ChangelogAnnotation[];
  focus?: ChangelogFocus;
}

export interface ChangelogSection {
  title: string;
  text?: string;
  items?: string[];
  tone?: "default" | "tip" | "note";
}

export interface ChangelogEntry {
  id: string;
  /** ISO 8601 with offset, e.g. 2026-12-07T15:20:00+01:00 */
  publishedAt: string;
  audience: ChangelogAudience;
  kind: ChangelogKind;
  title: string;
  summary: string;
  area?: string;
  /** UUID of the SIMPL card this change completed; that card shows the megaphone. null = no card. */
  cardId: string | null;
  steps?: ChangelogStep[];
  sections?: ChangelogSection[];
}

export interface ChangelogMeta {
  id: string;
  publishedAt: string;
  audience: ChangelogAudience;
  cardId: string | null;
}
