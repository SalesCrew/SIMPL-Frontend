import { Camera, Coffee, Heart, MessageSquare, Moon, Rabbit, RotateCcw, Scissors, ScrollText, Snail, Sparkles, Star, Sunrise, Type } from "lucide-react";
import { Fragment, type CSSProperties, type ReactNode } from "react";
import { LETTER } from "./letter";
import { SimplSignature } from "../../components/SimplSignature";
import { at, Count, Letters, num, Rise, Say } from "./motion";
import type { StoryPage } from "./Player";
import type { Award, AwardIcon, Project, ProjectStage, Side, WrappedStats } from "./types";

const MONTH = ["Jänner", "Februar", "März", "April", "Mai", "Juni", "Juli", "August", "September", "Oktober", "November", "Dezember"];
const MONTH_SHORT = ["Jän", "Feb", "Mär", "Apr", "Mai", "Jun", "Jul", "Aug", "Sep", "Okt", "Nov", "Dez"];
const DAY = ["Montag", "Dienstag", "Mittwoch", "Donnerstag", "Freitag", "Samstag", "Sonntag"];
const DAY_SHORT = ["Mo", "Di", "Mi", "Do", "Fr", "Sa", "So"];

const monthOf = (iso: string) => Number(iso.slice(5, 7)) - 1;
const dayLong = (iso: string) => `${Number(iso.slice(8, 10))}. ${MONTH[monthOf(iso)]}`;
const dayShort = (iso: string) => `${Number(iso.slice(8, 10))}. ${MONTH_SHORT[monthOf(iso)]}`;
const argmax = (values: number[]) => values.reduce((best, v, i) => (v > values[best] ? i : best), 0);
const css = (vars: Record<string, string | number>) => vars as CSSProperties;
/** "einer Stunde", "3 Stunden": rounded the way people say it. */
const hoursText = (hours: number) => (hours < 1.25 ? "einer Stunde" : `${Math.round(hours)} Stunden`);
const hoursShort = (hours: number) => (hours < 1.25 ? "1 h" : `${Math.round(hours)} h`);
const DAY_MS = 86_400_000;
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY_MS);
/** 133 s → "2 Minuten" for a sentence, "2:13" + "Min." for a big number. */
const quickWords = (sec: number) => (sec < 60 ? `${sec} Sekunden` : sec < 120 ? "einer Minute" : sec < 3600 ? `${Math.floor(sec / 60)} Minuten` : `${Math.round(sec / 3600)} Stunden`);
const quickValue = (sec: number): [string, string] =>
  sec < 60 ? [String(sec), "Sek."] : sec < 3600 ? [`${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`, "Min."] : [String(Math.round(sec / 3600)), "Std."];
const seeded = (i: number) => { const x = Math.sin(i * 12.9898 + 4.1414) * 43758.5453; return x - Math.floor(x); };

export function buildPages(s: WrappedStats): StoryPage[] {
  const top = s.creators[0];
  const peakMonth = s.months.reduce((a, b) => (b.created > a.created ? b : a));
  const lowMonth = s.months.reduce((a, b) => (b.created < a.created ? b : a));
  const busyDay = argmax(s.weekdays.created);
  const doneDay = argmax(s.weekdays.done);
  const peakHour = argmax(s.hours.created);
  const chars = s.text.descriptions + s.text.comments;
  const bookPages = Math.round(chars / 1800);
  const word = s.words[0];
  const first = s.milestones[0];
  const perWeek = Math.round(s.done / Math.max(1, daysBetween(s.since, s.asOf) / 7));
  const rec = s.records;
  const apps = s.projects ?? [];
  const mains = apps.filter((a) => a.kind !== "tool");
  const tools = apps.filter((a) => a.kind === "tool");
  /** How much runs in production: a broken-off quarter counts as ¼, a half as ½. */
  const live = stageAmount(tilesOf(apps), "produktion");
  const breaks = apps.some((a) => a.split);
  const move = moveAt(apps);

  const pages: StoryPage[] = [
    {
      key: "cover", scene: "cover", duration: 5200, label: `SIMPL Wrapped ${s.year}. Unser Jahr in Karten.`,
      render: () => (
        <div className="wr-p wr-center wr-cover">
          <FloatingCards />
          <Rise className="wr-eyebrow">SIMPL Wrapped · {s.workspace}</Rise>
          <h2 className="wr-year"><Letters text={String(s.year)} /></h2>
          <Say className="wr-say-foot" delay={1.05} text="Unser Jahr in **Karten.** Los geht’s." />
        </div>
      ),
    },
    {
      key: "total", scene: "total", label: `${s.cards} Karten, ${s.done} davon fertig, ${s.open} offen.`,
      render: () => (
        <div className="wr-p">
          <Rise className="wr-eyebrow">Seit dem {dayLong(s.since)}</Rise>
          <Say text={`**${num(s.cards)} Karten.** ${num(s.done)} davon sind schon **fertig.**`} />
          <div className="wr-hero"><Count to={s.cards} delay={0.5} duration={1.6} /></div>
          <CardGrid total={s.cards} done={s.done} />
          <Rise className="wr-note" delay={2.4}><b>{s.open}</b> {s.open === 1 ? "ist" : "sind"} noch offen. Fürs neue Jahr.</Rise>
        </div>
      ),
    },
    {
      key: "months", scene: "months", label: `Rekordmonat ${MONTH[monthOf(peakMonth.m)]} mit ${peakMonth.created} neuen Karten.`,
      render: () => {
        const max = peakMonth.created;
        return (
          <div className="wr-p">
            <Rise className="wr-eyebrow">Neue Karten pro Monat</Rise>
            <Say text={`Der **${MONTH[monthOf(peakMonth.m)]}** hat alles gesprengt: **${peakMonth.created}** neue Karten.`} />
            <div className="wr-bars">
              {s.months.map((m, i) => (
                <div key={m.m} className={`wr-bar${m === peakMonth ? " top" : ""}`} style={css({ "--h": m.created / max, "--d": `${0.9 + i * 0.09}s` })}>
                  <span className="wr-bar-n">{m.created}</span>
                  <i />
                  <span className="wr-bar-l">{MONTH_SHORT[monthOf(m.m)]}</span>
                </div>
              ))}
            </div>
            <Rise className="wr-chip" delay={2.3}>{MONTH[monthOf(lowMonth.m)]}: nur {lowMonth.created}.{[6, 7].includes(monthOf(lowMonth.m)) ? " Sommer halt." : ""}</Rise>
          </div>
        );
      },
    },
    ...(apps.length >= 2 ? [{
      key: "projects", scene: "projects" as const, duration: (tools.length ? 12500 : 11000) + (breaks ? 2200 : 0),
      label: `${projectsText(mains.length)}${tools.length ? ` und ${tools.length} kleine Tools` : ""} dieses Jahr: ${apps
        .map((a) => `${a.label ?? a.name} ${a.split ? `zur Hälfte ${STAGE_LABEL[a.stage ?? "arbeit"]}, ${a.split.quarters.map((q) => `ein Viertel ${STAGE_LABEL[q]}`).join(", ")}` : STAGE_LABEL[a.stage ?? "arbeit"]}`)
        .join(", ")}.`,
      render: () => (
        <div className="wr-p wr-projects">
          <Rise className="wr-eyebrow">Unsere Projekte</Rise>
          <Say as="h2" text={`Dieses Jahr: **${projectsText(mains.length)}.**`} />
          <Roadmap apps={apps} />
          {live > 0 && <Rise className="wr-chip" delay={move + (breaks ? 3.7 : 1.5)}><b>{amountText(live)}</b> {live <= 1 ? "läuft" : "laufen"} schon in Produktion.</Rise>}
        </div>
      ),
    }] : []),
    {
      key: "people", scene: "people", duration: 8500, label: `${top.name} hat die meisten Karten angelegt: ${top.n}.`,
      render: () => {
        const podium = [s.creators[1], s.creators[0], s.creators[2]].filter(Boolean);
        const rest = s.creators.slice(3);
        return (
          <div className="wr-p">
            <Rise className="wr-eyebrow">Wer am meisten angelegt hat</Rise>
            <Say text={`**${top.name}** hat die meisten Karten angelegt: **${top.n}.**`} />
            <div className="wr-podium">
              {podium.map((p) => {
                const place = s.creators.indexOf(p) + 1;
                return (
                  <div key={p.name} className={`wr-step wr-step-${place}`} style={at(place === 1 ? 1.5 : place === 2 ? 1.15 : 0.9)}>
                    <span className="wr-avatar">{p.name[0]}</span>
                    <b className="wr-step-name">{p.name}</b>
                    <span className="wr-step-block">
                      <span className="wr-step-n"><Count to={p.n} delay={place === 1 ? 1.6 : 1.2} duration={1} /></span>
                      <small>{place}.</small>
                    </span>
                  </div>
                );
              })}
            </div>
            <ol className="wr-rest">
              {rest.map((p, i) => (
                <li key={p.name} style={css({ "--w": p.n / top.n, "--d": `${2.2 + i * 0.12}s` })}>
                  <span className="wr-rank">{i + 4}</span>
                  <span className="wr-name">{p.name}</span>
                  <i className="wr-track"><i /></i>
                  <b>{p.n}</b>
                </li>
              ))}
            </ol>
          </div>
        );
      },
    },
    {
      key: "week", scene: "week", label: `${DAY[busyDay]} ist Kartentag, erledigt wird am ${DAY[doneDay]}.`,
      render: () => {
        const max = Math.max(...s.weekdays.created, ...s.weekdays.done);
        return (
          <div className="wr-p">
            <Rise className="wr-eyebrow">Die Woche</Rise>
            <Say text={`Der **${DAY[busyDay]}** ist Kartentag. Erledigt wird am **${DAY[doneDay]}.**`} />
            <div className="wr-week">
              {DAY_SHORT.map((d, i) => (
                <div key={d} className={`wr-day${i === busyDay ? " busy" : ""}${i === doneDay ? " doneday" : ""}${i >= 5 ? " weekend" : ""}`} style={at(1 + i * 0.1)}>
                  <div className="wr-day-bars">
                    <i className="c" style={css({ "--h": s.weekdays.created[i] / max })} />
                    <i className="d" style={css({ "--h": s.weekdays.done[i] / max })} />
                  </div>
                  <span>{d}</span>
                </div>
              ))}
            </div>
            <Rise className="wr-legend" delay={2}><span><i className="c" />angelegt</span><span><i className="d" />erledigt</span></Rise>
          </div>
        );
      },
    },
    {
      key: "clock", scene: "clock", label: `Um ${peakHour} Uhr kommen die meisten Karten. Die späteste wurde um ${s.latestDone} erledigt.`,
      render: () => (
        <div className="wr-p">
          <Rise className="wr-eyebrow">Die Uhrzeit</Rise>
          <Say text={`Um **${peakHour} Uhr** kommen die meisten Karten rein.`} />
          <Dial hours={s.hours.created} peak={peakHour} late={s.latestDone} />
          <Rise className="wr-chip" delay={2.6}><Moon size={14} /> Die späteste wurde um <b>{s.latestDone}</b> erledigt.</Rise>
        </div>
      ),
    },
    {
      key: "read", scene: "read", label: `Die Hälfte aller Karten war nach ${hoursText(s.read.medianMinutes / 60)} gelesen.`,
      render: () => (
        <div className="wr-p">
          <Rise className="wr-eyebrow">Vom Anlegen bis „Gelesen“</Rise>
          <Say text={`Die Hälfte aller Karten war nach **${hoursText(s.read.medianMinutes / 60)}** gelesen.`} />
          <Stopwatch minutes={s.read.medianMinutes} />
          <Rise className="wr-chip" delay={2.6}><b>{s.read.withinFive}</b> sogar in unter 5 Minuten.</Rise>
        </div>
      ),
    },
    {
      key: "done", scene: "done", duration: 7500, label: `Die Hälfte aller Karten war nach ${hoursText(s.speed.medianHours)} erledigt, ${s.speed.sameDay} noch am selben Tag.`,
      render: () => (
        <div className="wr-p">
          <Rise className="wr-eyebrow">Vom Anlegen bis „Fertig“</Rise>
          <Say text={`Und nach **${hoursText(s.speed.medianHours)}** erledigt. **${s.speed.sameDay}** sogar noch am selben Tag.`} />
          <Journey read={hoursShort(s.read.medianMinutes / 60)} done={hoursShort(s.speed.medianHours)} />
          <div className="wr-pair">
            <Rise className="wr-stat" delay={2.4}><small>Rekordtag</small><b>{s.speed.recordDay.n}</b><span>erledigt am {dayShort(s.speed.recordDay.date)}</span></Rise>
            <Rise className="wr-stat" delay={2.6}><small>Pro Woche erledigt</small><b>{`≈ ${perWeek}`}</b><span>Karten im Schnitt</span></Rise>
          </div>
        </div>
      ),
    },
    ...(rec ? [{
      key: "records", scene: "records", duration: 10000,
      label: `Am schnellsten erledigt: „${rec.fastest.title}“ nach ${quickWords(rec.fastest.seconds)}. Am längsten gewartet: „${rec.slowest.title}“, ${rec.slowest.days} Tage.`,
      render: () => (
        <div className="wr-p">
          <Rise className="wr-eyebrow">Die Rekorde</Rise>
          <Say text={`Die schnellste Karte war nach **${quickWords(rec.fastest.seconds)}** fertig. Die geduldigste nach **${rec.slowest.days} Tagen.**`} />
          <div className="wr-race">
            <RecordCard tone="green" icon={<Rabbit />} kind="Am schnellsten erledigt" title={rec.fastest.title} by={rec.fastest.by} date={rec.fastest.date}
              value={quickValue(rec.fastest.seconds)} delay={1.5} run={0.5} />
            <RecordCard tone="orange" icon={<Snail />} kind="Am längsten gewartet" title={rec.slowest.title} by={rec.slowest.by} date={rec.slowest.date}
              value={[String(rec.slowest.days), "Tage"]} delay={2.1} run={5.5} />
          </div>
          <Rise className="wr-chip" delay={4.4}>
            {/zugang/i.test(rec.fastest.title) && /zugang/i.test(rec.slowest.title) ? "Beide wollten übrigens einen Zugang." : "Gut Ding braucht Weile."}
          </Rise>
        </div>
      ),
    } satisfies StoryPage] : []),
    {
      key: "word", scene: "word", label: `Das Wort des Jahres: ${word.w}, ${word.n}-mal in Kartentiteln.`,
      render: () => (
        <div className="wr-p">
          <Rise className="wr-eyebrow">Am häufigsten in Kartentiteln</Rise>
          <Say text={`Das Wort des Jahres: **${word.w}.**`} />
          <Cloud words={s.words} />
          <Rise className="wr-chip" delay={2.6}><b>{word.n}-mal</b> in einem Kartentitel</Rise>
        </div>
      ),
    },
    {
      key: "text", scene: "text", label: `${num(chars)} Zeichen geschrieben, das sind ${bookPages} Buchseiten.`,
      render: () => (
        <div className="wr-p">
          <Rise className="wr-eyebrow">Beschreibungen und Kommentare</Rise>
          <div className="wr-hero wr-hero-sm"><Count to={chars} delay={0.3} duration={1.8} /><small>Zeichen</small></div>
          <Say text={`Das sind **${bookPages} Buchseiten.** Ein kleiner Roman über Software.`} delay={1.4} />
          <Book pages={bookPages} />
          <Rise className="wr-chip" delay={3}>Dazu <b>{s.text.screenshots}</b> Screenshots.</Rise>
        </div>
      ),
    },
    {
      key: "talk", scene: "talk", label: `Die meistdiskutierte Karte hatte ${s.discussed.comments} Kommentare.`,
      render: () => (
        <div className="wr-p">
          <Rise className="wr-eyebrow">{num(s.comments)} Kommentare im Jahr</Rise>
          <Say text={`Die meistdiskutierte Karte: **${s.discussed.comments} Kommentare.**`} />
          <Discussion title={s.discussed.title} by={s.discussed.by} comments={s.discussed.comments} />
        </div>
      ),
    },
    ...s.awards.map((group, k): StoryPage => ({
      key: `awards-${k}`, scene: k % 2 ? "awards2" : "awards", duration: 9000,
      label: `Awards: ${group.map((a) => `${a.title}: ${a.name}`).join(", ")}.`,
      render: () => (
        <div className="wr-p">
          <Rise className="wr-eyebrow">Die Awards {s.awards.length > 1 ? `· ${k + 1}/${s.awards.length}` : ""}</Rise>
          <Say text={k === 0 ? "Und die **Awards** gehen an …" : "Noch mehr **Awards.**"} />
          <div className="wr-awards">{group.map((a, i) => <AwardCard key={a.title} award={a} delay={1 + i * 0.45} />)}</div>
        </div>
      ),
    })),
    {
      key: "origin", scene: "origin", duration: 8000, label: `Karte 1 kam am ${dayLong(first.date)}. Karte 500 kommt ${s.year + 1}.`,
      render: () => (
        <div className="wr-p">
          <Rise className="wr-eyebrow">Wie alles anfing</Rise>
          <Say text={`Karte **#1** kam am **${dayLong(first.date)}:** „${first.title ?? ""}“.`} />
          <ol className="wr-line">
            {s.milestones.map((m, i) => (
              <li key={m.k} style={at(1.2 + i * 0.28)}>
                <b>#{m.k}</b><span>{m.by}</span><small>{dayShort(m.date)}</small>
              </li>
            ))}
            <li className="next" style={at(1.2 + s.milestones.length * 0.28 + 0.2)}><b>#500</b><span>?</span><small>{s.year + 1}</small></li>
          </ol>
          <Say className="wr-say-small" delay={3} text={`Karte **500** kommt ${s.year + 1}. Wer sie anlegt, wird’s **merken.**`} />
        </div>
      ),
    },
    {
      key: "letter", scene: "letter", duration: 21000,
      label: `Eine Nachricht von ${LETTER.from}: ${LETTER.greeting.replaceAll("**", "")} ${LETTER.paragraphs(num(s.cards)).join(" ")} ${LETTER.closing} ${LETTER.from}`,
      render: () => {
        const paragraphs = LETTER.paragraphs(num(s.cards));
        return (
          <div className="wr-p wr-letter">
            <Hearts />
            <Rise className="wr-eyebrow">Eine Nachricht von {LETTER.from}</Rise>
            <Say as="h2" className="wr-letter-hi" delay={0.5} text={LETTER.greeting} />
            {paragraphs.map((t, i) => <Rise key={i} as="p" className="wr-letter-p" delay={1.5 + i * 2.4}>{t}</Rise>)}
            <div className="wr-sign" style={at(1.5 + paragraphs.length * 2.4 + 0.3)}>
              <span>{LETTER.closing}</span>
              <b>{LETTER.from}</b>
              <svg className="wr-swoosh" viewBox="0 0 200 24" aria-hidden="true"><path pathLength={1} d="M3 16 C 40 6, 80 22, 120 12 S 180 6, 197 14" /></svg>
              <Heart className="wr-heart" aria-hidden="true" />
            </div>
          </div>
        );
      },
    },
    {
      key: "xmas", scene: "xmas", duration: 8000, label: "Frohe Weihnachten und einen guten Rutsch!",
      render: () => (
        <div className="wr-p wr-xmas">
          <Snow />
          <Rise className="wr-eyebrow">Bevor das Jahr zu Ende geht</Rise>
          <Say as="h2" className="wr-say-big" delay={0.3} text="Frohe **Weihnachten**" />
          <Say className="wr-xmas-sub" delay={0.9} text="und einen guten **Rutsch!**" />
          <CardTree />
        </div>
      ),
    },
    {
      // The signature: the SIMPL logo builds itself once, like the end of a commercial, then the outro.
      key: "sign", scene: "sign", duration: 5200, label: `SIMPL Wrapped ${s.year}.`,
      render: () => (
        <div className="wr-p wr-center wr-brand">
          <SimplSignature delay={0.5} label="SIMPL" />
          <Rise className="wr-brand-sub" delay={2.75}>Wrapped {s.year}</Rise>
        </div>
      ),
    },
    {
      key: "outro", scene: "outro", label: `Danke, Team. Auf ${s.year + 1}.`,
      render: ({ restart, close }) => (
        <div className="wr-p wr-center wr-outro">
          <Fireworks />
          <Rise className="wr-eyebrow">SIMPL Wrapped {s.year}</Rise>
          <Say as="h2" className="wr-say-big" text={`Danke, Team. Auf **${s.year + 1}.**`} />
          <div className="wr-bento">
            <div className="wr-tile wide green" style={css({ "--d": "0.9s", "--r": "-2deg" })}>
              <div className="wr-tile-main">
                <span>Karten angelegt</span>
                <b>{num(s.cards)}</b>
                <small>{num(s.done)} davon erledigt</small>
              </div>
              <span className="wr-ring" style={css({ "--d": "0.9s", "--off": 1 - s.done / s.cards })}>
                <svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="44" /><circle cx="50" cy="50" r="44" pathLength={1} /></svg>
                <b>{Math.floor((s.done / s.cards) * 100)} %</b>
              </span>
            </div>
            <Tile tone="blue" delay={1.05} tilt={3} label="Gelesen nach" value={hoursShort(s.read.medianMinutes / 60)} note="im Schnitt" />
            <Tile tone="purple" delay={1.15} tilt={-3} label="Erledigt nach" value={hoursShort(s.speed.medianHours)} note="im Schnitt" />
            <Tile tone="orange" delay={1.25} tilt={-2} label="Meiste Karten" value={top.name} note={`${num(top.n)} Karten`} />
            <Tile tone="rose" delay={1.35} tilt={2} label="Wort des Jahres" value={word.w} note={`${num(word.n)} mal im Titel`} />
            <div className="wr-tile wide gold" style={css({ "--d": "1.45s", "--r": "2deg" })}>
              <div className="wr-tile-main">
                <span>Rekordmonat</span>
                <b>{MONTH[monthOf(peakMonth.m)]}</b>
                <small>{num(peakMonth.created)} neue Karten</small>
              </div>
              <div className="wr-tile-side">
                <span>{apps.length >= 2 ? "Projekte" : "Kommentare"}</span>
                <b>{num(apps.length >= 2 ? mains.length : s.comments)}</b>
              </div>
            </div>
          </div>
          <Rise className="wr-actions" delay={1.9}>
            <button type="button" className="wr-btn" onClick={restart}><RotateCcw aria-hidden="true" />Nochmal</button>
            <button type="button" className="wr-btn wr-btn-main" onClick={close}>Zurück zum Board</button>
          </Rise>
        </div>
      ),
    },
  ];
  return pages;
}

// ---------- Visuals ----------

function FloatingCards() {
  // Spots above and below the title, so the cards never cross the text.
  const cards: [string, number, number][] = [
    ["green", 6, 13], ["blue", 60, 9], ["orange", 30, 25], ["purple", 72, 27],
    ["rose", 8, 80], ["green", 50, 88], ["orange", 70, 74],
  ];
  return (
    <div className="wr-floaters" aria-hidden="true">
      {cards.map(([tone, x, y], i) => (
        <span key={i} className={`wr-mini ${tone}`} style={css({ "--x": `${x}%`, "--y": `${y}%`, "--r": `${-12 + seeded(i + 9) * 24}deg`, "--d": `${0.15 + i * 0.12}s`, "--t": `${3.2 + seeded(i + 5) * 2.4}s`, "--s": 0.72 + seeded(i + 7) * 0.4 })}>
          <i /><b /><b />
        </span>
      ))}
    </div>
  );
}

function CardGrid({ total, done }: { total: number; done: number }) {
  return (
    <div className="wr-grid" aria-hidden="true">
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={i < done ? "on" : "open"} style={at(0.5 + (i / total) * 1.6)} />
      ))}
    </div>
  );
}

function Dial({ hours, peak, late }: { hours: number[]; peak: number; late: string }) {
  const max = Math.max(...hours);
  const point = (h: number, r: number) => {
    const a = (h / 24) * Math.PI * 2 - Math.PI / 2;
    return [150 + Math.cos(a) * r, 150 + Math.sin(a) * r] as const;
  };
  const [lh, lm] = late.split(":").map(Number);
  const [mx, my] = point(lh + lm / 60, 128);
  return (
    <div className="wr-dial">
      <svg viewBox="0 0 300 300" aria-hidden="true">
        <circle cx="150" cy="150" r="62" className="wr-dial-ring" />
        {hours.map((v, h) => {
          const [x0, y0] = point(h + 0.5, 70);
          const [x1, y1] = point(h + 0.5, 70 + 4 + (v / max) * 62);
          return <line key={h} x1={x0} y1={y0} x2={x1} y2={y1} className={h === peak ? "peak" : v ? "on" : "off"} style={at(0.9 + h * 0.035)} />;
        })}
        {[0, 6, 12, 18].map((h) => {
          const [x, y] = point(h, 146);
          return <text key={h} x={x} y={y + 4} className="wr-dial-h">{h}</text>;
        })}
        <circle cx={mx} cy={my} r="5" className="wr-dial-moon" style={at(2.6)} />
      </svg>
      <div className="wr-dial-c"><b><Count to={peak} delay={0.9} duration={1.1} /></b><span>Uhr</span></div>
    </div>
  );
}

function Stopwatch({ minutes }: { minutes: number }) {
  const shown = Math.min(minutes, 60) / 60;
  return (
    <div className="wr-watch">
      <svg viewBox="0 0 240 240" aria-hidden="true">
        {Array.from({ length: 60 }, (_, i) => {
          const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
          const r0 = i % 5 ? 100 : 94;
          return <line key={i} x1={120 + Math.cos(a) * r0} y1={120 + Math.sin(a) * r0} x2={120 + Math.cos(a) * 106} y2={120 + Math.sin(a) * 106} className={i / 60 < shown ? "on" : undefined} style={at(0.8 + (i / 60) * 1.4)} />;
        })}
        <circle cx="120" cy="120" r="84" className="wr-watch-track" />
        <circle cx="120" cy="120" r="84" className="wr-watch-fill" pathLength={1} style={css({ "--p": shown })} />
      </svg>
      <div className="wr-watch-c"><b>{minutes < 75 ? <Count to={Math.round(minutes)} delay={0.8} duration={1.4} /> : Math.round(minutes / 60)}</b><span>{minutes < 75 ? "Minuten" : "Stunden"}</span></div>
    </div>
  );
}

function Journey({ read, done }: { read: string; done: string }) {
  return (
    <div className="wr-journey" aria-hidden="true">
      <i className="wr-journey-line" />
      <i className="wr-journey-dot" />
      {[["Angelegt", "0"], ["Gelesen", read], ["Fertig", done]].map(([k, v], i) => (
        <div key={k} className="wr-stop" style={at(0.9 + i * 0.55)}><i /><b>{v}</b><span>{k}</span></div>
      ))}
    </div>
  );
}

function Cloud({ words }: { words: { w: string; n: number }[] }) {
  const [win, ...rest] = words.slice(0, 14);
  if (!win) return null;
  const max = win.n;
  const half = Math.ceil(rest.length / 2);
  // The winner sits in the middle, the others around it; bigger words for more mentions.
  const order = [...rest.slice(0, half), win, ...rest.slice(half)];
  return (
    <div className="wr-cloud" aria-hidden="true">
      {order.map((w) => {
        const i = words.indexOf(w);
        return (
          <span key={w.w} className={w === win ? "win" : undefined} style={css({ "--s": 0.3 + (w.n / max) * 0.34, "--d": `${w === win ? 1.7 : 0.6 + i * 0.07}s`, "--f": `${-seeded(i) * 6}s` })}>{w.w}</span>
        );
      })}
    </div>
  );
}

function Book({ pages }: { pages: number }) {
  return (
    <div className="wr-book" aria-hidden="true">
      {Array.from({ length: Math.min(pages, 60) }, (_, i) => (
        <i key={i} style={css({ "--d": `${1.6 + i * 0.03}s`, "--r": `${-3 + seeded(i) * 6}deg`, "--x": `${-6 + seeded(i + 4) * 12}px` })} />
      ))}
    </div>
  );
}

function Discussion({ title, by, comments }: { title: string; by: string; comments: number }) {
  const short = title.length > 70 ? `${title.slice(0, 68).trimEnd()} …` : title;
  return (
    <div className="wr-talk" aria-hidden="true">
      <div className="wr-mock" style={at(0.9)}>
        <span className="wr-mock-by"><i>{by[0]}</i>{by}</span>
        <p>{short}</p>
        <span className="wr-mock-foot"><MessageSquare size={14} /> <Count to={comments} delay={1.4} duration={2.4} /></span>
      </div>
      {Array.from({ length: comments }, (_, i) => (
        <span key={i} className="wr-bubble" style={css({ "--x": `${8 + seeded(i) * 78}%`, "--y": `${seeded(i + 30) < 0.5 ? 4 + seeded(i + 2) * 18 : 72 + seeded(i + 2) * 20}%`, "--d": `${1.4 + i * 0.2}s`, "--w": `${38 + seeded(i + 11) * 44}px` })}><i /></span>
      ))}
    </div>
  );
}

function RecordCard({ tone, icon, kind, title, by, date, value, delay, run }: {
  tone: string; icon: ReactNode; kind: string; title: string; by: string; date: string; value: [string, string]; delay: number; run: number;
}) {
  return (
    <div className={`wr-rec ${tone}`} style={css({ "--d": `${delay}s`, "--run": `${run}s`, "--d2": `${delay + 0.7}s` })}>
      <div className="wr-rec-top">
        <span className="wr-rec-k">{kind}</span>
        <b className="wr-rec-v">{value[0]}<small>{value[1]}</small></b>
      </div>
      <p className="wr-rec-title">„{title}“</p>
      <span className="wr-rec-by">angelegt von {by} · {dayShort(date)}</span>
      <span className="wr-rec-track" aria-hidden="true"><i /><span className="wr-rec-runner">{icon}</span></span>
    </div>
  );
}

const STAGES: ProjectStage[] = ["planung", "arbeit", "test", "produktion"];
const STAGE_LABEL: Record<ProjectStage, string> = { planung: "In Planung", arbeit: "In Arbeit", test: "In Testphase", produktion: "In Produktion" };
/** Seconds into the projects page when the apps leave their grid for the roadmap: after the last one popped in. */
const moveAt = (apps: Project[]) => (apps.some((a) => a.kind === "tool") ? 4.6 : 3.8);
const projectsText = (n: number) => (n === 1 ? "1 Projekt" : `${n} Projekte`);

type Spot = { x: number; y: number; w: number; f?: number };
/** Horizontal centre of the content box, in cqw. */
const MID = 43;

/** Grid before the move: projects big with captions, the small tools in smaller rows below them. */
function gridSpots(mains: Project[], tools: Project[]) {
  const spots = new Map<Project, Spot>();
  const cols = mains.length <= 4 ? 2 : mains.length <= 6 ? 3 : 4;
  const [w, pitch, rowH, f] = cols === 2 ? [26, 34, 41, 3.8] : cols === 3 ? [22, 28, 37, 3.4] : [17.5, 22, 31, 2.9];
  const place = (list: Project[], n: number, top: number, size: [number, number, number, number]) =>
    list.forEach((a, i) => {
      const row = Math.floor(i / n);
      const inRow = Math.min(n, list.length - row * n);
      spots.set(a, { x: MID - size[0] / 2 + (i % n - (inRow - 1) / 2) * size[1], y: top + row * size[2], w: size[0], f: size[3] });
    });
  place(mains, cols, 1, [w, pitch, rowH, f]);
  const tag = 1 + Math.ceil(mains.length / cols) * rowH;
  place(tools, tools.length <= 5 ? tools.length : Math.ceil(tools.length / 2), tag + 6, [12, 17, 19, 2.3]);
  return { spots, tag };
}

/** A piece of a broken logo: its clip shape, its bounding box in percent of the tile [left, right, top, bottom] and its share of the app. */
type Piece = { key: string; clip: string; box: [number, number, number, number]; share: number };
/** What sits on the roadmap: one tile per app, or the pieces of an app that breaks. */
type RoadTile = { app: Project; stage: ProjectStage; piece?: Piece };
const TILE = 11.5;
/** Apps per stage; the pieces of a broken app count with their share (½, ¼). */
const stageAmount = (tiles: RoadTile[], stage: ProjectStage) => tiles.filter((t) => t.stage === stage).reduce((sum, t) => sum + (t.piece?.share ?? 1), 0);
/** 9.25 → "9¼", 0.75 → "¾". */
const amountText = (n: number) => {
  const whole = Math.floor(n + 1e-9);
  const quarter = Math.round((n - whole) * 4);
  return `${whole > 0 || !quarter ? whole : ""}${["", "¼", "½", "¾"][quarter]}`;
};
const tilesOf = (apps: Project[]): RoadTile[] =>
  apps.flatMap((app): RoadTile[] =>
    app.split
      ? breakShapes(app.split.half).pieces.map((piece, k) => ({ app, stage: k === 0 ? app.stage ?? "arbeit" : app.split!.quarters[k - 1], piece }))
      : [{ app, stage: app.stage ?? "arbeit" }],
  );

/** Roadmap: per stage the projects first, then pieces of broken apps, then the tools; a full line wraps below. */
function roadSpots(tiles: RoadTile[]) {
  const spots = new Map<RoadTile, Spot>();
  for (const stage of STAGES) {
    const here = tiles.filter((t) => t.stage === stage);
    let x = 11;
    let y = 6.6;
    let lineH = 0;
    let lineMain = false;
    const rank = (t: RoadTile) => (t.app.kind === "tool" ? 2 : t.piece ? 1 : 0);
    for (const t of [...here].sort((a, b) => rank(a) - rank(b))) {
      const tool = t.app.kind === "tool";
      const box = t.piece?.box;
      const w = tool ? 7.6 : box ? (TILE * (box[1] - box[0])) / 100 : TILE;
      const h = box ? (TILE * (box[3] - box[2])) / 100 : w;
      if (x > 11 && x + w > 86) {
        y += lineH + 1.8;
        x = 11;
        lineH = 0;
        lineMain = false;
      }
      lineMain ||= !tool;
      spots.set(t, { x, y: y + (h < TILE && lineMain ? (TILE - h) / 2 : 0), w });
      lineH = Math.max(lineH, lineMain ? TILE : w);
      x += w + (tool ? 1.8 : 2.2);
    }
  }
  return spots;
}

/**
 * The cracks through a breaking logo, in percent of the tile, drawn for a half on the right:
 * one from the top edge to the bottom edge, and one from its middle to the left edge.
 */
const CRACK_DOWN: number[][] = [[46, 0], [43.5, 9], [47, 18], [43, 27], [46.5, 36], [43.5, 44], [46, 50], [43.5, 58], [47, 67], [43, 76], [46.5, 85], [44, 93], [46, 100]];
const CRACK_SIDE: number[][] = [[46, 50], [38, 55], [31, 47], [23, 55], [15, 48], [7, 54], [0, 50]];
/** Turns the drawing (half on the right) to the side that stays together. */
const TURN: Record<Side, (p: number[]) => number[]> = {
  r: ([x, y]) => [x, y],
  l: ([x, y]) => [100 - x, y],
  b: ([x, y]) => [y, x],
  t: ([x, y]) => [y, 100 - x],
};
/** The three pieces (half, first quarter, second quarter) and the two crack lines for a half on `side`. */
function breakShapes(side: Side) {
  const turn = (pts: number[][]) => pts.map(TURN[side]);
  const piece = (key: string, pts: number[][], share: number): Piece => {
    const at = turn(pts);
    const xs = at.map(([x]) => x);
    const ys = at.map(([, y]) => y);
    return { key, share, clip: `polygon(${at.map(([x, y]) => `${x}% ${y}%`).join(", ")})`, box: [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)] };
  };
  const line = (pts: number[][]) => turn(pts).map(([x, y]) => `${x},${y}`).join(" ");
  return {
    pieces: [
      piece("half", [[100, 0], [100, 100], ...[...CRACK_DOWN].reverse()], 0.5),
      piece("first", [[0, 0], ...CRACK_DOWN.slice(0, 7), ...CRACK_SIDE.slice(1)], 0.25),
      piece("second", [...[...CRACK_SIDE].reverse(), ...CRACK_DOWN.slice(7), [0, 100]], 0.25),
    ],
    lines: [line(CRACK_DOWN), line(CRACK_SIDE)],
  };
}
/** Colours of an SVG logo, so the shards that fly off have the logo's colours; white for other logos. */
function logoColors(logo?: string) {
  if (!logo?.startsWith("data:image/svg+xml")) return [];
  try {
    return [...new Set(decodeURIComponent(logo).match(/#[0-9a-f]{6}\b/gi) ?? [])].slice(0, 3);
  } catch {
    return [];
  }
}
/** Size of a breaking app while it hangs in the foreground, in cqw. */
const FRONT = 32;

/**
 * First the apps pop in as a grid of icons, then each one flies to its stage on the roadmap.
 * Small tools are smaller in both. Positions are CSS variables: the grid spot is the start of the move,
 * the roadmap spot is the rest state.
 */
function Roadmap({ apps }: { apps: Project[] }) {
  const mains = apps.filter((a) => a.kind !== "tool");
  const tools = apps.filter((a) => a.kind === "tool");
  const move = moveAt(apps);
  const grid = gridSpots(mains, tools);
  const tiles = tilesOf(apps);
  const road = roadSpots(tiles);
  const popAt = (i: number) => (i < mains.length ? 1.1 + i * 0.16 : 1.35 + mains.length * 0.16 + (i - mains.length) * 0.08);
  return (
    <div className="wr-road">
      <i className="wr-road-line" style={at(move + 0.15)} />
      {STAGES.map((stage, r) => {
        const count = stageAmount(tiles, stage);
        return (
          <div key={stage} className={`wr-road-stage ${stage}${count ? "" : " empty"}`} style={css({ "--row": r, "--d": `${move + 0.3 + r * 0.12}s` })}>
            <i /><span>{STAGE_LABEL[stage]}</span>{count > 0 && <b>{amountText(count)}</b>}
          </div>
        );
      })}
      {tools.length > 0 && (
        <span className="wr-tools-tag" style={css({ "--gy": grid.tag, "--d": `${popAt(mains.length) - 0.15}s`, "--m": `${move}s` })}>
          Dazu {tools.length === 1 ? "ein kleines Tool" : `${tools.length} kleine Tools`}
        </span>
      )}
      {[...mains, ...tools].map((app, i) => {
        const g = grid.spots.get(app)!;
        const m = move + i * (i < mains.length ? 0.07 : 0.04);
        if (app.split) return <Breaking key={app.name} app={app} grid={g} pieces={tiles.filter((t) => t.app === app).map((t) => [t, road.get(t)!])} pop={popAt(i)} m={m} />;
        const r = road.get(tiles.find((t) => t.app === app)!)!;
        return (
          <div
            key={app.name}
            className={`wr-app${app.kind === "tool" ? " tool" : ""}`}
            style={css({
              "--gx": g.x, "--gy": g.y, "--gw": g.w, "--gf": g.f ?? 2.6,
              "--x": r.x, "--y": r.y, "--w": r.w, "--row": STAGES.indexOf(app.stage ?? "arbeit"),
              "--d": `${popAt(i)}s`, "--m": `${m}s`,
            })}
          >
            <span className={`wr-app-icon${app.fill ? " fill" : ""}`}>{app.logo ? <img src={app.logo} alt="" draggable={false} /> : <b>{(app.label ?? app.name)[0]}</b>}</span>
            <span className="wr-app-cap"><b>{app.label ?? app.name}</b>{app.cards > 0 && <small>{num(app.cards)} Karten</small>}</span>
          </div>
        );
      })}
    </div>
  );
}

/**
 * An app that is partly further along: while the others fly to the roadmap it rises into the foreground,
 * shakes, cracks and breaks. The half flies to the app's own stage, each quarter to its own stage.
 * Rest state (and reduced motion): just the pieces on the roadmap.
 */
function Breaking({ app, grid, pieces, pop, m }: { app: Project; grid: Spot; pieces: [RoadTile, Spot][]; pop: number; m: number }) {
  const [down, side] = breakShapes(app.split!.half).lines;
  const colors = logoColors(app.logo);
  const front = { "--cx": MID - FRONT / 2, "--cw": FRONT, "--m": `${m}s` };
  const icon = (clip?: string) => (
    <span className={`wr-app-icon${app.fill ? " fill" : ""}`} style={clip ? { clipPath: clip } : undefined}>
      {app.logo ? <img src={app.logo} alt="" draggable={false} /> : <b>{(app.label ?? app.name)[0]}</b>}
    </span>
  );
  return (
    <Fragment>
      <i className="wr-split-dim" style={css(front)} aria-hidden="true" />
      <div className="wr-app split-whole" style={css({ ...front, "--gx": grid.x, "--gy": grid.y, "--gw": grid.w, "--gf": grid.f ?? 2.6, "--d": `${pop}s` })}>
        <span className="wr-split-shake">
          {icon()}
          <svg className="wr-split-crack" viewBox="0 0 100 100" aria-hidden="true">
            <polyline className="glow" points={down} pathLength={1} />
            <polyline className="glow late" points={side} pathLength={1} />
            <polyline className="line" points={down} pathLength={1} />
            <polyline className="line late" points={side} pathLength={1} />
          </svg>
        </span>
        <span className="wr-app-cap"><b>{app.label ?? app.name}</b>{app.cards > 0 && <small>{num(app.cards)} Karten</small>}</span>
      </div>
      {pieces.map(([t, r]) => {
        const { key, clip, box, share } = t.piece!;
        // Each piece flies off away from the middle of the tile; the quarters further and with more spin.
        const nx = (box[0] + box[1]) / 2 - 50;
        const ny = (box[2] + box[3]) / 2 - 50;
        const len = Math.hypot(nx, ny) || 1;
        const away = share < 0.5 ? 4.2 : 2.2;
        const spin = (Math.sign(-nx * ny) || Math.sign(nx) || 1) * (share < 0.5 ? 14 : 4);
        return (
          <div
            key={key}
            className={`wr-app piece ${key}`}
            aria-hidden="true"
            style={css({
              ...front,
              "--x": r.x - (TILE * box[0]) / 100, "--y": r.y - (TILE * box[2]) / 100, "--w": TILE, "--row": STAGES.indexOf(t.stage),
              "--sx": (nx / len) * away, "--sy": (ny / len) * away, "--sr": `${spin}deg`,
            })}
          >
            {icon(clip)}
          </div>
        );
      })}
      <span className="wr-split-burst" style={css(front)} aria-hidden="true">
        <b />
        {Array.from({ length: 18 }, (_, k) => (
          <i
            key={k}
            style={css({
              "--a": `${(k / 18) * 360 + seeded(k + 70) * 16}deg`, "--r": 14 + seeded(k + 90) * 22, "--s": 1.1 + seeded(k + 110) * 2.2,
              "--t": `${(seeded(k + 130) - 0.5) * 540}deg`, "--c": k % 3 === 0 || !colors.length ? "#ffffff" : colors[k % colors.length],
            })}
          />
        ))}
      </span>
    </Fragment>
  );
}

function Tile({ tone, label, value, note, delay, tilt }: { tone: string; label: string; value: string; note: string; delay: number; tilt: number }) {
  return (
    <div className={`wr-tile ${tone}`} style={css({ "--d": `${delay}s`, "--r": `${tilt}deg` })}>
      <span>{label}</span>
      <b>{value}</b>
      <small>{note}</small>
    </div>
  );
}

/** New Year's fireworks behind the last page: bursts that go off one after another, again and again. */
function Fireworks() {
  const bursts: [number, number, string, number][] = [[18, 12, "#f0cf7a", 0.4], [80, 8, "#f2a7b5", 1.3], [56, 22, "#c5dbb8", 2.1], [10, 34, "#8ba9cf", 2.8], [88, 30, "#f0cf7a", 3.5]];
  return (
    <div className="wr-fireworks" aria-hidden="true">
      {bursts.map(([x, y, c, d], b) => (
        <span key={b} className="wr-burst" style={css({ "--x": `${x}%`, "--y": `${y}%`, "--s": 0.75 + seeded(b + 40) * 0.5 })}>
          {Array.from({ length: 14 }, (_, i) => <i key={i} style={css({ "--a": `${(i / 14) * 360}deg`, "--c": c, "--d": `${d}s` })} />)}
        </span>
      ))}
    </div>
  );
}

/** A Christmas tree stacked from little SIMPL cards, built from the trunk up, with a star on top. */
function CardTree() {
  const rows = [1, 2, 3, 4];
  const tones = ["rose", "orange", "blue", "purple", "green"];
  let n = 0;
  return (
    <div className="wr-tree" aria-hidden="true">
      <span className="wr-tree-star" style={at(2.9)}><Star /></span>
      {rows.map((count, r) => (
        <div key={r} className="wr-tree-row">
          {Array.from({ length: count }, (_, i) => {
            const k = n++;
            return <span key={i} className={`wr-tree-card ${tones[k % tones.length]}`} style={at(2.4 - r * 0.32 + i * 0.05)}><i /><b /></span>;
          })}
        </div>
      ))}
      <span className="wr-tree-trunk" style={at(1.1)} />
    </div>
  );
}

function Snow() {
  return (
    <div className="wr-snow" aria-hidden="true">
      {Array.from({ length: 44 }, (_, i) => (
        <i key={i} style={css({ "--x": `${seeded(i + 80) * 100}%`, "--y": `${seeded(i + 130) * 100}cqh`, "--s": `${0.6 + seeded(i + 90) * 1.4}cqw`, "--d": `${-seeded(i + 100) * 9}s`, "--t": `${7 + seeded(i + 110) * 6}s`, "--o": 0.35 + seeded(i + 120) * 0.55 })} />
      ))}
    </div>
  );
}

function Hearts() {
  return (
    <div className="wr-hearts" aria-hidden="true">
      {Array.from({ length: 7 }, (_, i) => (
        <Heart key={i} style={css({ "--x": `${8 + seeded(i + 40) * 84}%`, "--s": 0.6 + seeded(i + 50) * 0.9, "--d": `${-seeded(i + 60) * 9}s`, "--t": `${8 + seeded(i + 70) * 5}s` })} />
      ))}
    </div>
  );
}

const AWARD_ICON: Record<AwardIcon, ReactNode> = {
  sunrise: <Sunrise size={18} />, scissors: <Scissors size={18} />, scroll: <ScrollText size={18} />, heart: <Heart size={18} />,
  camera: <Camera size={18} />, text: <Type size={18} />, coffee: <Coffee size={18} />, message: <MessageSquare size={18} />,
  spark: <Sparkles size={18} />,
};

function AwardCard({ award, delay }: { award: Award; delay: number }) {
  return (
    <div className={`wr-award ${award.tone}`} style={at(delay)}>
      <span className="wr-award-icon">{AWARD_ICON[award.icon]}</span>
      <span className="wr-award-t">{award.title}</span>
      <b className="wr-award-n">{award.name}</b>
      <span className="wr-award-v"><b>{award.value}</b> {award.note}</span>
    </div>
  );
}
