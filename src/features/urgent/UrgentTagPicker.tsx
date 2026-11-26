import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import * as Popover from "@radix-ui/react-popover";
import { ArrowRight, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight, Clock3, LoaderCircle, X } from "lucide-react";
import { calendarDays, dayDate, displayDay, inputDay, monthShift, parseDay, relativeDeadline, shiftDay, viennaToday, weekDeadline, type WeekEnd } from "./deadline";
import "./urgent.css";

export function UrgentBadge() {
  return <span className="label urgent-tag urgent-tag-static"><span className="urgent-dot" aria-hidden="true" />Urgent</span>;
}
export function UrgentDeadlineLine({ deadline, today = viennaToday(), completed = false }: { deadline: string; today?: string; completed?: boolean }) {
  const overdue = !completed && deadline < today;
  return <span className={`urgent-deadline-line${overdue ? " is-overdue" : ""}${completed ? " is-completed" : ""}`}><Clock3 size={12} aria-hidden="true" /><time dateTime={deadline}>{overdue ? "Überfällig · " : "Fällig · "}{relativeDeadline(deadline, today)}</time></span>;
}

export function UrgentTagPicker({ value, onChange, disabled = false, today: suppliedToday, weekEnd = 5 }: {
  value: string | null; onChange: (deadline: string | null) => void | boolean | Promise<boolean | void>; disabled?: boolean; today?: string; weekEnd?: WeekEnd;
}) {
  const [open, setOpen] = useState(false), [today, setToday] = useState(suppliedToday ?? viennaToday());
  const [draft, setDraft] = useState(""), [touched, setTouched] = useState(false), [month, setMonth] = useState(today.slice(0, 7));
  const [calendarOpen, setCalendarOpen] = useState(false), [focusedDay, setFocusedDay] = useState(today);
  const [saving, setSaving] = useState(false), [saveError, setSaveError] = useState("");
  const pending = useRef(false);
  const [quickChoice, setQuickChoice] = useState<string | null>(null);
  const quickRef = useRef<HTMLButtonElement>(null), inputRef = useRef<HTMLInputElement>(null), applyRef = useRef<HTMLButtonElement>(null), afterCalendar = useRef<"input" | "apply" | null>(null), dayRefs = useRef(new Map<string, HTMLButtonElement>()), focusCalendar = useRef(false);
  const titleId = useId(), descriptionId = useId(), inputId = useId(), errorId = useId();
  const selected = parseDay(draft), valid = !!selected && selected >= today;
  const dirty = selected !== value, week = weekDeadline(today, weekEnd);
  const error = draft && !selected ? "Gib ein gültiges Datum als TT.MM.JJJJ ein." : selected && selected < today ? "Wähle eine Deadline ab heute." : "";
  useEffect(() => {
    if (calendarOpen && focusCalendar.current) { dayRefs.current.get(focusedDay)?.focus(); focusCalendar.current = false; }
  }, [calendarOpen, month, focusedDay]);
  useEffect(() => { if (!calendarOpen && afterCalendar.current) { (afterCalendar.current === "apply" ? applyRef.current : inputRef.current)?.focus(); afterCalendar.current = null; } }, [calendarOpen]);
  function changeOpen(next: boolean) {
    if (pending.current) return;
    if (next) {
      const current = suppliedToday ?? viennaToday(), first = value && value >= current ? value : current;
      setSaveError(""); setQuickChoice(null); setToday(current); setDraft(value ? inputDay(value) : ""); setTouched(false); setCalendarOpen(false); setMonth(first.slice(0, 7)); setFocusedDay(first);
    }
    setOpen(next);
  }
  function choose(day: string, shortcut?: string) { setSaveError(""); if (calendarOpen) { afterCalendar.current = "apply"; setCalendarOpen(false); } setQuickChoice(shortcut ?? null); setDraft(inputDay(day)); setTouched(false); setMonth(day.slice(0, 7)); setFocusedDay(day); }
  async function commit(deadline: string | null) {
    if (pending.current) return;
    pending.current = true; setSaving(true); setSaveError("");
    try {
      const accepted = await onChange(deadline);
      if (accepted === false) { setSaveError("Die Änderung konnte nicht gespeichert werden. Bitte versuch es erneut."); return; }
      setOpen(false);
    } catch { setSaveError("Die Änderung konnte nicht gespeichert werden. Bitte versuch es erneut."); }
    finally { pending.current = false; setSaving(false); }
  }
  function apply() { if (!valid || !selected) { setTouched(true); return; } void commit(selected); }
  function navigate(event: KeyboardEvent<HTMLButtonElement>, day: string) {
    let next = day;
    if (event.key === "ArrowLeft") next = shiftDay(day, -1);
    else if (event.key === "ArrowRight") next = shiftDay(day, 1);
    else if (event.key === "ArrowUp") next = shiftDay(day, -7);
    else if (event.key === "ArrowDown") next = shiftDay(day, 7);
    else if (event.key === "Home") next = shiftDay(day, -((dayDate(day).getUTCDay() + 6) % 7));
    else if (event.key === "End") next = shiftDay(day, 6 - ((dayDate(day).getUTCDay() + 6) % 7));
    else if (event.key === "PageUp" || event.key === "PageDown") {
      const destination = monthShift(day.slice(0, 7), event.key === "PageUp" ? -1 : 1);
      const last = dayDate(shiftDay(`${monthShift(destination, 1)}-01`, -1)).getUTCDate();
      next = `${destination}-${String(Math.min(Number(day.slice(8)), last)).padStart(2, "0")}`;
    } else return;
    event.preventDefault(); if (next < today) next = today;
    focusCalendar.current = true; setFocusedDay(next); setMonth(next.slice(0, 7));
  }
  const days = calendarDays(month), monthName = new Intl.DateTimeFormat("de-AT", { month: "long", year: "numeric", timeZone: "UTC" }).format(dayDate(`${month}-01`));
  return <Popover.Root open={open} onOpenChange={changeOpen} modal>
    <Popover.Trigger asChild><button type="button" disabled={disabled || saving} className={`label urgent-tag urgent-tag-trigger${value ? " is-active" : ""}`} aria-label={value ? `Urgent · Deadline ${displayDay(value, "long")} bearbeiten` : "Urgent auswählen und Deadline festlegen"}>
      {value ? <Check size={11} aria-hidden="true" /> : <span className="urgent-dot" aria-hidden="true" />}Urgent{value && <><span className="urgent-tag-separator" /><span className="urgent-tag-date">{relativeDeadline(value, suppliedToday ?? viennaToday())}</span></>}<ChevronDown size={11} aria-hidden="true" />
    </button></Popover.Trigger>
    <Popover.Portal><Popover.Content className={`urgent-popover${calendarOpen ? " is-calendar" : ""}`} side="bottom" align="start" sideOffset={10} collisionPadding={16} aria-labelledby={titleId} aria-describedby={descriptionId}
      onOpenAutoFocus={event => { event.preventDefault(); quickRef.current?.focus(); }} onEscapeKeyDown={event => { event.stopPropagation(); if (pending.current) event.preventDefault(); }} onInteractOutside={event => { if (pending.current) event.preventDefault(); }} onKeyDown={event => event.stopPropagation()}>
      <header className="urgent-popover-header"><div className="urgent-popover-heading"><button type="button" disabled={!calendarOpen || saving} className="urgent-heading-icon" aria-label={calendarOpen ? "Zur Datumeingabe zurück" : "Deadline"} onClick={() => { afterCalendar.current = "input"; setCalendarOpen(false); }}>{calendarOpen ? <ChevronLeft size={17} /> : <CalendarDays size={17} />}</button><div><h3 id={titleId}>{calendarOpen ? "Datum wählen" : value ? "Deadline bearbeiten" : "Deadline festlegen"}</h3><p id={descriptionId}>{calendarOpen ? "Wähle einen Tag für die Deadline." : "Bis wann muss die Karte fertig sein?"}</p></div></div><Popover.Close disabled={saving} className="urgent-close" aria-label="Deadline-Auswahl schließen"><X size={15} /></Popover.Close></header>
      <fieldset disabled={saving} className="urgent-popover-body" aria-busy={saving}>
        {!calendarOpen && <>
        <div className="urgent-quick-actions" role="group" aria-label="Deadline schnell auswählen">
          {[{ label: "Heute", date: today }, { label: "Morgen", date: shiftDay(today, 1) }, { label: weekEnd === 5 && (dayDate(today).getUTCDay() === 6 || dayDate(today).getUTCDay() === 0) ? "Nächster Freitag" : "Ende der Woche", date: week }].map((quick, index) => <button key={quick.label} ref={index === 0 ? quickRef : undefined} type="button" className={selected === quick.date && quickChoice === quick.label ? "is-selected" : ""} aria-pressed={selected === quick.date && quickChoice === quick.label} onClick={() => choose(quick.date, quick.label)}><span>{quick.label}</span><small>{new Intl.DateTimeFormat("de-AT", { weekday: "short", day: "numeric", month: "numeric", timeZone: "UTC" }).format(dayDate(quick.date))}</small>{selected === quick.date && quickChoice === quick.label && <Check size={10} aria-hidden="true" />}</button>)}
        </div>
        <label className="urgent-input-label" htmlFor={inputId}>Deadline</label>
        <div className={`urgent-date-input${touched && error ? " has-error" : ""}`}><input type="text" ref={inputRef} id={inputId} value={draft} placeholder="TT.MM.JJJJ" inputMode="numeric" autoComplete="off" maxLength={10} aria-invalid={!!(touched && error)} aria-describedby={touched && error ? errorId : undefined}
          onChange={event => { const next = event.target.value; setDraft(next); setSaveError(""); setQuickChoice(null); setTouched(false); const day = parseDay(next); if (day && day >= today) { setMonth(day.slice(0, 7)); setFocusedDay(day); } }} onBlur={() => setTouched(true)} onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); apply(); } }} />
          <button type="button" className={calendarOpen ? "is-active" : ""} aria-label={calendarOpen ? "Kalender schließen" : "Datum im Kalender wählen"} aria-expanded={calendarOpen} onClick={() => { focusCalendar.current = true; setCalendarOpen(true); }}><CalendarDays size={16} /></button>
        </div>
        {touched && error ? <p className="urgent-input-error" id={errorId} role="alert">{error}</p> : <p className="urgent-input-note">{selected && valid ? `${displayDay(selected)} · bis Tagesende` : "Ein Datum genügt · fällig bis Tagesende"}</p>}
        </>}
        {calendarOpen && <div className="urgent-calendar" data-urgent-calendar="custom">
          <div className="urgent-calendar-heading"><h4 aria-live="polite">{monthName}</h4><div><button type="button" aria-label="Vorheriger Monat" disabled={month <= today.slice(0, 7)} onClick={() => { setMonth(monthShift(month, -1)); setFocusedDay(`${monthShift(month, -1)}-01` < today ? today : `${monthShift(month, -1)}-01`); }}><ChevronLeft size={16} /></button><button type="button" aria-label="Nächster Monat" onClick={() => { setMonth(monthShift(month, 1)); setFocusedDay(`${monthShift(month, 1)}-01`); }}><ChevronRight size={16} /></button></div></div>
          <div role="grid" aria-label={`Deadline-Kalender ${monthName}`}>
            <div role="row" className="urgent-weekdays">{["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"].map(day => <span role="columnheader" key={day}>{day}</span>)}</div>
            {Array.from({ length: 6 }, (_, row) => <div role="row" className="urgent-calendar-row" key={row}>{days.slice(row * 7, row * 7 + 7).map(day => <div role="gridcell" aria-selected={selected === day} key={day}><button type="button" ref={element => { if (element) dayRefs.current.set(day, element); else dayRefs.current.delete(day); }} disabled={day < today} tabIndex={day === focusedDay ? 0 : -1} className={`${day.slice(0, 7) !== month ? "is-other-month " : ""}${day === today ? "is-today " : ""}${selected === day ? "is-selected" : ""}`} aria-label={displayDay(day, "long")} aria-current={day === today ? "date" : undefined} onClick={() => choose(day)} onKeyDown={event => navigate(event, day)}>{Number(day.slice(8))}</button></div>)}</div>)}
          </div>
        </div>}
      </fieldset>
      {saveError && <p className="urgent-save-error" role="alert">{saveError}</p>}
      <footer className="urgent-popover-footer">{value ? <button type="button" disabled={saving} className="urgent-remove" onClick={() => void commit(null)}>Urgent entfernen</button> : <Popover.Close disabled={saving} className="urgent-cancel">Abbrechen</Popover.Close>}<button type="button" className="urgent-apply" ref={applyRef} disabled={saving || !valid || !dirty} onClick={apply}>{saving ? "Wird gespeichert …" : value ? "Deadline speichern" : "Urgent setzen"}{saving ? <LoaderCircle className="spin" size={13} /> : value ? <Check size={13} /> : <ArrowRight size={13} />}</button></footer>
    </Popover.Content></Popover.Portal>
  </Popover.Root>;
}
