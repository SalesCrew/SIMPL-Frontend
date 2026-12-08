import type { Comment } from "../../types";

/**
 * Comments written before the blue dot existed count as read for everyone, so the
 * board does not light up all at once on the first day.
 */
export const COMMENT_READS_START = "2026-12-08T04:28:52Z";

/** Card id → time of the newest comment the person has seen on that card. */
export type CommentReads = Readonly<Record<string, string>>;

const time = (value: string) => Date.parse(value);

/** The later of two stamps per card, so a stamp only ever moves forward. */
export function mergeReads(a: CommentReads, b: CommentReads): CommentReads {
  const merged: Record<string, string> = { ...a };
  for (const [card, at] of Object.entries(b))
    if (!merged[card] || time(at) > time(merged[card])) merged[card] = at;
  return merged;
}

/** Cards with a comment by someone else that is newer than the person's own stamp. */
export function unreadCommentCards(
  comments: readonly Comment[],
  reads: CommentReads,
  userId: string,
  since: string | null = COMMENT_READS_START,
): Set<string> {
  const floor = since ? time(since) : -Infinity;
  const unread = new Set<string>();
  for (const comment of comments) {
    if (comment.author_id === userId || unread.has(comment.card_id)) continue;
    const at = time(comment.created_at);
    const stamp = reads[comment.card_id];
    if (at > floor && (stamp === undefined || at > time(stamp))) unread.add(comment.card_id);
  }
  return unread;
}

/** The newest comment on a card, by anyone: opening the card reads everything up to it. */
export function latestCommentAt(comments: readonly Comment[], cardId: string): string | null {
  let latest: string | null = null;
  for (const comment of comments)
    if (comment.card_id === cardId && (!latest || time(comment.created_at) > time(latest))) latest = comment.created_at;
  return latest;
}

/** Whether opening the card moves the person's stamp forward. */
export function needsStamp(reads: CommentReads, cardId: string, latest: string | null): latest is string {
  return !!latest && (!reads[cardId] || time(latest) > time(reads[cardId]));
}
