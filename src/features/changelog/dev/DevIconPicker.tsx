// Local preview only (loaded behind import.meta.env.DEV): try Hugeicons candidates in the real topbar.
import { ChevronDown } from "lucide-react";
import { useEffect, useState } from "react";
import { HugeIcon, setChangelogIconOverride } from "../icons";
import { iconCandidates, iconStyles, type IconStyle } from "./icon-candidates";
import "./dev-icon-picker.css";

const storageKey = "simpl.changelog.devIcon";
const styleLabel: Record<IconStyle, string> = {
  "stroke-rounded": "Stroke",
  "solid-rounded": "Solid",
  "bulk-rounded": "Bulk",
  "duotone-rounded": "Duotone",
  "twotone-rounded": "Twotone",
};

export default function DevIconPicker() {
  const [choice, setChoice] = useState(() => {
    const [name, style] = (localStorage.getItem(storageKey) ?? "new-releases|stroke-rounded").split("|");
    return { name, style: style as IconStyle };
  });
  const [open, setOpen] = useState(true);

  useEffect(() => {
    const icon = iconCandidates[choice.name]?.[choice.style];
    setChangelogIconOverride(icon ?? null);
    localStorage.setItem(storageKey, `${choice.name}|${choice.style}`);
  }, [choice]);

  if (navigator.webdriver) return null;
  return (
    <aside className={`dev-icon-picker${open ? "" : " is-collapsed"}`} aria-label="Icon-Vorschau">
      <button type="button" className="dev-icon-picker-head" onClick={() => setOpen((value) => !value)} aria-expanded={open}>
        <span className="dev-icon-picker-current">
          <HugeIcon icon={iconCandidates[choice.name]?.[choice.style] ?? []} size={18} />
        </span>
        <span>
          <b>Changelog-Icon</b>
          <small>
            {choice.name} · {styleLabel[choice.style]} Rounded
          </small>
        </span>
        <ChevronDown size={15} />
      </button>
      {open && (
        <div className="dev-icon-picker-body">
          <div className="dev-icon-picker-styles" role="radiogroup" aria-label="Stil">
            {iconStyles.map((style) => (
              <button
                key={style}
                type="button"
                role="radio"
                aria-checked={choice.style === style}
                className={choice.style === style ? "is-active" : undefined}
                onClick={() => setChoice((current) => ({ ...current, style }))}
              >
                {styleLabel[style]}
              </button>
            ))}
          </div>
          <div className="dev-icon-picker-grid">
            {Object.entries(iconCandidates).map(([name, styles]) => {
              const icon = styles[choice.style];
              if (!icon) return null;
              return (
                <button
                  key={name}
                  type="button"
                  title={name}
                  aria-label={name}
                  aria-pressed={choice.name === name}
                  className={choice.name === name ? "is-active" : undefined}
                  onClick={() => setChoice((current) => ({ ...current, name }))}
                >
                  <HugeIcon icon={icon} size={20} />
                </button>
              );
            })}
          </div>
          <p>Nur in der lokalen Vorschau. Das gewählte Icon erscheint oben rechts neben deinem Profil.</p>
        </div>
      )}
    </aside>
  );
}
