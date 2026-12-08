import { demoMode, supabase } from "../../data";
import { mergeReads, type CommentReads } from "./model";

type Storage = Pick<globalThis.Storage, "getItem" | "setItem">;

export type ReadsDeps = {
  load: (userId: string) => Promise<CommentReads>;
  save: (userId: string, cardId: string, through: string) => Promise<void>;
};

const demoKey = (userId: string) => `simpl.comment-reads.${userId}`;

/** Local demo: stamps live on this device only, one set per demo person. */
export function demoReads(storage: Storage = localStorage): ReadsDeps {
  const read = (userId: string): CommentReads => {
    try {
      const value = JSON.parse(storage.getItem(demoKey(userId)) || "{}");
      return value && typeof value === "object" ? value : {};
    } catch {
      return {};
    }
  };
  return {
    load: async (userId) => read(userId),
    save: async (userId, cardId, through) => {
      storage.setItem(demoKey(userId), JSON.stringify(mergeReads(read(userId), { [cardId]: through })));
    },
  };
}

export const liveReads: ReadsDeps = {
  async load(userId) {
    const reads: Record<string, string> = {};
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await supabase!
        .from("card_comment_reads")
        .select("card_id,read_through")
        .eq("user_id", userId)
        .order("card_id")
        .range(offset, offset + 999);
      if (error) throw error;
      for (const row of data) reads[row.card_id] = row.read_through;
      if (data.length < 1000) return reads;
    }
  },
  async save(_userId, cardId, through) {
    const { error } = await supabase!.rpc("mark_card_comments_read", { p_card: cardId, p_through: through });
    if (error) throw error;
  },
};

export const defaultReads = (): ReadsDeps => (demoMode ? demoReads() : liveReads);
