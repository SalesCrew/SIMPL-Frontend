import { MessageSquare } from "lucide-react";
import { Tooltip } from "../../components/ui/Tooltip";
import "./comment-reads.css";

/** Comment count on a card; a blue dot on the bubble when someone else wrote something new. */
export function CardCommentCount({ count, unread }: { count: number; unread: boolean }) {
  const face = (
    <span
      className={`card-comments${unread ? " has-unread" : ""}`}
      role={unread ? "img" : undefined}
      aria-label={unread ? `${count} ${count === 1 ? "Kommentar" : "Kommentare"}, neue ungelesen` : undefined}
    >
      <span className="card-comments-icon">
        <MessageSquare size={13} />
        {unread && <i className="card-comments-dot" aria-hidden="true" />}
      </span>
      {count || null}
    </span>
  );
  return unread ? <Tooltip content="Neue Kommentare">{face}</Tooltip> : face;
}
