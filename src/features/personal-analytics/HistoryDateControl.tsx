import * as Popover from "@radix-ui/react-popover";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";

const DAY_MS = 864e5;
const parse = (day: string) => new Date(day + "T12:00:00Z");
const toDay = (date: Date) => date.toISOString().slice(0, 10);
const shiftDays = (day: string, n: number) => toDay(new Date(parse(day).getTime() + n * DAY_MS));
const shiftMonth = (month: string, n: number) => { const [y, m] = month.split("-").map(Number); return toDay(new Date(Date.UTC(y, m - 1 + n, 1, 12))).slice(0, 7); };
const daysInMonth = (month: string) => { const [y, m] = month.split("-").map(Number); return new Date(Date.UTC(y, m, 0, 12)).getUTCDate(); };
const longDate = new Intl.DateTimeFormat("de-AT", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const monthTitle = new Intl.DateTimeFormat("de-AT", { month: "long", year: "numeric", timeZone: "UTC" });
const typed = (day: string) => day ? `${day.slice(8, 10)}.${day.slice(5, 7)}.${day.slice(0, 4)}` : "";
const isDay = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && toDay(parse(value)) === value;
export function parseTypedDay(text: string) {
  const match = text.trim().match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
  if (!match) return null;
  const day = `${match[3]}-${match[2].padStart(2, "0")}-${match[1].padStart(2, "0")}`;
  return isDay(day) ? day : null;
}
const clamp = (day: string, min: string, max: string) => (min && day < min ? min : max && day > max ? max : day);
const WEEKDAYS = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

/** SIMPL date picker for the comparison start; writes ISO days back to the report's hidden input. */
export function HistoryDateControl({ value, min, max, label, onChange }: { value: string; min: string; max: string; label: string; onChange: (day: string) => void }) {
  const current = isDay(value) ? value : "";
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState((current || max || toDay(new Date())).slice(0, 7));
  const [focused, setFocused] = useState(current || max);
  const [draft, setDraft] = useState(typed(current));
  const [error, setError] = useState("");
  const dayRefs = useRef(new Map<string, HTMLButtonElement>());
  const moveFocus = useRef(false);
  const errorId = useId();
  useEffect(() => { if (open && moveFocus.current) { dayRefs.current.get(focused)?.focus(); moveFocus.current = false; } });
  const outside = (day: string) => !!((min && day < min) || (max && day > max));

  function changeOpen(next: boolean) {
    setOpen(next);
    if (!next) return;
    const start = clamp(current || max, min, max);
    setMonth(start.slice(0, 7)); setFocused(start); setDraft(typed(current)); setError("");
  }
  function pick(day: string) { if (!isDay(day) || outside(day)) return; onChange(day); setOpen(false); }
  function submitDraft() {
    const day = parseTypedDay(draft);
    if (!day) { setError("Bitte als TT.MM.JJJJ eingeben."); return; }
    if (outside(day)) { setError(`Möglich ist ${typed(min)} bis ${typed(max)}.`); return; }
    pick(day);
  }
  function showMonth(next: string) {
    setMonth(next);
    setFocused(previous => previous.slice(0, 7) === next ? previous : clamp(`${next}-01`, min, max));
  }
  function onDayKey(event: KeyboardEvent<HTMLButtonElement>, day: string) {
    const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    let next: string | null = null;
    if (event.key in steps) next = shiftDays(day, steps[event.key]);
    else if (event.key === "PageUp" || event.key === "PageDown") { const target = shiftMonth(day.slice(0, 7), event.key === "PageUp" ? -1 : 1); next = `${target}-${String(Math.min(Number(day.slice(8)), daysInMonth(target))).padStart(2, "0")}`; }
    else if (event.key === "Home") next = shiftDays(day, -((parse(day).getUTCDay() + 6) % 7));
    else if (event.key === "End") next = shiftDays(day, 6 - (parse(day).getUTCDay() + 6) % 7);
    if (!next) return;
    event.preventDefault();
    next = clamp(next, min, max);
    moveFocus.current = true; setFocused(next); setMonth(next.slice(0, 7));
  }

  const first = `${month}-01`, gridStart = shiftDays(first, -((parse(first).getUTCDay() + 6) % 7));
  const days = Array.from({ length: 42 }, (_, i) => shiftDays(gridStart, i));
  const monthName = monthTitle.format(parse(first));
  const shown = current ? longDate.format(parse(current)) : "Datum wählen";
  return <Popover.Root open={open} onOpenChange={changeOpen}>
    <Popover.Trigger asChild>
      <button type="button" className="select-trigger select-field personal-date-trigger" aria-label={`${label}: ${shown}`}>
        <span className="select-leading" aria-hidden="true"><CalendarDays size={14} /></span>
        <span className="select-value">{shown}</span>
        <span className="select-chevron" aria-hidden="true"><ChevronDown size={14} /></span>
      </button>
    </Popover.Trigger>
    <Popover.Portal>
      <Popover.Content className="personal-date-popover" sideOffset={8} align="start" collisionPadding={14} aria-label={label} onOpenAutoFocus={event => { event.preventDefault(); moveFocus.current = true; }}>
        <form className="personal-date-typed" onSubmit={event => { event.preventDefault(); submitDraft(); }}>
          <input value={draft} onChange={event => { setDraft(event.target.value); setError(""); }} placeholder="TT.MM.JJJJ" inputMode="numeric" autoComplete="off" aria-label={`${label} als TT.MM.JJJJ`} aria-invalid={!!error} aria-describedby={error ? errorId : undefined} />
          <button type="submit">Übernehmen</button>
        </form>
        {error && <p className="personal-date-error" id={errorId} role="alert">{error}</p>}
        <div className="personal-date-month">
          <button type="button" aria-label="Vorheriger Monat" disabled={!!min && month <= min.slice(0, 7)} onClick={() => showMonth(shiftMonth(month, -1))}><ChevronLeft size={15} /></button>
          <h4 aria-live="polite">{monthName}</h4>
          <button type="button" aria-label="Nächster Monat" disabled={!!max && month >= max.slice(0, 7)} onClick={() => showMonth(shiftMonth(month, 1))}><ChevronRight size={15} /></button>
        </div>
        <div role="grid" aria-label={`Kalender ${monthName}`} className="personal-date-grid">
          <div role="row" className="personal-date-weekdays">{WEEKDAYS.map(day => <span role="columnheader" key={day}>{day}</span>)}</div>
          {Array.from({ length: 6 }, (_, row) => <div role="row" className="personal-date-row" key={row}>
            {days.slice(row * 7, row * 7 + 7).map(day => <div role="gridcell" aria-selected={day === current} key={day}>
              <button type="button" ref={element => { if (element) dayRefs.current.set(day, element); else dayRefs.current.delete(day); }}
                disabled={outside(day)} tabIndex={day === focused ? 0 : -1} aria-label={longDate.format(parse(day))}
                className={[day.slice(0, 7) !== month && "is-other-month", day === current && "is-selected", day === max && "is-today"].filter(Boolean).join(" ") || undefined}
                onClick={() => pick(day)} onKeyDown={event => onDayKey(event, day)} onFocus={() => setFocused(day)}>{Number(day.slice(8))}</button>
            </div>)}
          </div>)}
        </div>
        <footer className="personal-date-foot">
          <button type="button" disabled={!min || current === min} onClick={() => pick(min)}>Gesamte Historie</button>
          <span>{typed(min)} – {typed(max)}</span>
        </footer>
      </Popover.Content>
    </Popover.Portal>
  </Popover.Root>;
}
