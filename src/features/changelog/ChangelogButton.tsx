import { lazy, Suspense, useMemo, useState } from "react";
import { Tooltip } from "../../components/ui/Tooltip";
import { HugeIcon, useChangelogIcon } from "./icons";
import { changelogMeta, visibleTo } from "./meta";
import { isNew, latestPublishedAt, newSince, readSeen, writeSeen } from "./seen";
import "./changelog-button.css";

const ChangelogDialog = lazy(() => import("./ChangelogDialog"));
const DevIconPicker = import.meta.env.DEV ? lazy(() => import("./dev/DevIconPicker")) : null;

export function ChangelogButton({ userId, admin, iconPicker = false }: { userId: string; admin: boolean; iconPicker?: boolean }) {
  const icon = useChangelogIcon();
  const [seen, setSeen] = useState(() => readSeen(userId));
  // The "new" cut-off is frozen when the dialog opens, so badges stay visible while reading.
  const [openedSince, setOpenedSince] = useState<number | null>(null);
  const visible = useMemo(() => changelogMeta.filter(visibleTo(admin)), [admin]);
  const since = newSince(seen);
  const unseen = visible.filter((entry) => isNew(entry, since)).length;

  const open = () => {
    setOpenedSince(since);
    const latest = latestPublishedAt(visible);
    if (latest) {
      writeSeen(userId, latest);
      setSeen(latest);
    }
  };

  return (
    <>
      <Tooltip content="Was ist neu">
        <button
          type="button"
          className={`icon-button changelog-button${unseen ? " has-unseen" : ""}`}
          aria-label={unseen ? `Was ist neu (${unseen} ${unseen === 1 ? "neue Änderung" : "neue Änderungen"})` : "Was ist neu"}
          aria-haspopup="dialog"
          aria-expanded={openedSince !== null}
          onClick={open}
        >
          <HugeIcon icon={icon} size={21} />
          {unseen > 0 && <i className="changelog-button-dot" aria-hidden="true" />}
        </button>
      </Tooltip>
      {openedSince !== null && (
        <Suspense fallback={null}>
          <ChangelogDialog admin={admin} newSince={openedSince} onClose={() => setOpenedSince(null)} />
        </Suspense>
      )}
      {DevIconPicker && iconPicker && (
        <Suspense fallback={null}>
          <DevIconPicker />
        </Suspense>
      )}
    </>
  );
}
