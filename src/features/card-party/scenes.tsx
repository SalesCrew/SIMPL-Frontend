import { useEffect, useState, type ComponentType, type CSSProperties } from "react";
import { PARTY_CARD } from "./milestone";
import { MEME_CUTS, MEME_MS, pick, random, type SceneName } from "./show";
import SolitaireWin from "./SolitaireWin";
import { Boom, Figure, Photo, PHOTOS, SHEETS, type Sheet } from "./sprites";

type SceneProps = { firstName: string; cardTitle: string };

const SLIPS = [
  "nur kurz", "kleine Sache", "5 Minuten", "ASAP", "final_v7", "eine Frage noch", "bei mir geht's",
  "geht das auch in Blau?", "wäre cool, wenn", "noch schnell", "final_final", "war das schon immer so?",
];
const COLORS = ["green", "blue", "purple", "orange", "rose", "mint", "sky", "butter"];

/** Explosions all over the place, `from` to `until` seconds into the scene. */
function Booms({ count, from = 0, until, size = [26, 52] }: { count: number; from?: number; until: number; size?: [number, number] }) {
  const [booms] = useState(() =>
    Array.from({ length: count }, (_, index) => ({
      size: random(...size),
      // Walks across the screen in thirds, so they spread out instead of piling up.
      style: { left: `${((index * 37 + random(0, 24)) % 92) + 4}%`, top: `${random(12, 84)}%`, "--delay": `${(from + ((until - from) * index) / count).toFixed(2)}s` } as CSSProperties,
    })),
  );
  return booms.map((boom, index) => <Boom key={index} {...boom} />);
}

function Conga({ cast, seconds, ceiling = false, back = false }: { cast: Sheet[]; seconds: number; ceiling?: boolean; back?: boolean }) {
  return (
    <div className={`cp-conga${ceiling ? " cp-ceiling" : ""}${back ? " cp-back" : ""}`} style={{ "--time": `${seconds}s` } as CSSProperties}>
      {Array.from({ length: 9 }, (_, index) => <Figure key={index} sheet={pick(cast, index)} style={{ "--offset": `${-0.13 * index}s` } as CSSProperties} />)}
    </div>
  );
}

function Slips({ count, seconds }: { count: number; seconds: number }) {
  const [slips] = useState(() =>
    Array.from({ length: count }, (_, index) => ({
      text: index % 2 ? "" : pick(SLIPS, index / 2),
      color: pick(COLORS, index),
      style: {
        left: `${random(-2, 98)}%`,
        "--drift": `${random(-160, 160)}px`,
        "--spin": `${random(-700, 700)}deg`,
        animationDuration: `${random(1.3, 2.4)}s`,
        animationDelay: `${random(0, seconds - 1)}s`,
      } as CSSProperties,
    })),
  );
  return slips.map(({ text, color, style }, index) => <span key={index} className={`cp-slip ${color}${text ? "" : " cp-bit"}`} style={style}>{text}</span>);
}

const Number500 = () => <p className="cp-number">{[...String(PARTY_CARD)].map((digit, index) => <span key={index}><i>{digit}</i></span>)}</p>;

const Blast = () => <Booms count={9} from={0.25} until={1.4} size={[30, 62]} />;

const Disco = ({ firstName }: SceneProps) => (
  <>
    <Conga cast={[SHEETS.tuxedo, SHEETS.orange]} seconds={3.6} ceiling back />
    <Slips count={26} seconds={3} />
    <Number500 />
    <p className="cp-label">{firstName}, du hast Karte {PARTY_CARD} angelegt!<small>Kilian freut sich. (Kilian weint.)</small></p>
    <div className="cp-band">
      <Figure sheet={SHEETS.orange} /><Figure sheet={SHEETS.grey} /><Figure sheet={SHEETS.tuxedo} />
    </div>
  </>
);

/** Cool cats don't look at explosions. */
const Hero = ({ cardTitle }: SceneProps) => (
  <>
    <Booms count={13} until={2.5} size={[34, 74]} />
    <div className="cp-walk"><Figure sheet={SHEETS.hero} /></div>
    <p className="cp-label cp-top">du, nachdem du Kilian „{cardTitle}“ reingedrückt hast</p>
  </>
);

const Solitaire = ({ firstName, cardTitle }: SceneProps) => (
  <>
    <SolitaireWin />
    <section className="cp-window">
      <header><span>Kilian.exe</span><span className="cp-window-x">×</span></header>
      <div className="cp-window-body">
        <span className="cp-error-icon">×</span>
        <p><strong>Kilian.exe reagiert nicht mehr.</strong><span className="cp-cause">Ursache: {firstName} mit „{cardTitle}“</span></p>
      </div>
      <div className="cp-window-actions"><span className="cp-fake-button cp-runaway">Beheben</span></div>
      <svg className="cp-cursor" viewBox="0 0 12 19" aria-hidden="true"><path d="M.5.8v15.4l3.6-3.4 2.3 5.4 2.3-1-2.2-5.2h5z" fill="#fff" stroke="#000" /></svg>
    </section>
    <Boom size={125} style={{ left: "50%", top: "50%" }} />
  </>
);

const Memes = () => {
  const [cut, setCut] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(() => setCut((value) => Math.min(value + 1, MEME_CUTS - 1)), MEME_MS);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <div key={cut} className={`cp-cut cp-cut-${cut}`}>
      {cut === 0 && <Photo src={PHOTOS.dog} title="POV: Kilian liest deine Karte" />}
      {cut === 1 && (
        <div className="cp-full"><img src={PHOTOS.hamster} alt="" /><b className="cp-impact">{PARTY_CARD - 1} Karten</b><b className="cp-impact cp-bottom">und dann kamst du</b></div>
      )}
      {cut === 2 && (
        <>
          <p className="cp-label cp-top">kilian: „wer hat karte {PARTY_CARD} angelegt?“</p>
          <div className="cp-solo cp-shiver"><Figure sheet={SHEETS.raccoon} /></div>
          <p className="cp-label cp-low">du:</p>
        </>
      )}
      {cut === 3 && (
        <>
          <Booms count={6} until={0.6} size={[40, 70]} />
          <div className="cp-solo"><Figure sheet={SHEETS.capybara} /></div>
          <p className="cp-label cp-top">kilians backlog brennt. du:</p>
        </>
      )}
    </div>
  );
};

const Everything = () => (
  <>
    <Booms count={14} until={2.9} />
    <Slips count={30} seconds={2.8} />
    <Conga cast={[SHEETS.grey, SHEETS.orange]} seconds={2.8} ceiling />
    <Conga cast={[SHEETS.tuxedo, SHEETS.orange, SHEETS.grey]} seconds={2.8} back />
    <div className="cp-run"><Figure sheet={SHEETS.pigeon} /></div>
    <div className="cp-run cp-run-2"><Figure sheet={SHEETS.pigeon} /></div>
    <div className="cp-fly"><Figure sheet={SHEETS.raccoon} /></div>
    <div className="cp-fly cp-fly-2"><Figure sheet={SHEETS.capybara} /></div>
    <div className="cp-spin"><Figure sheet={SHEETS.spin} /></div>
  </>
);

const Silence = () => (
  <div className="cp-stare">
    <img src={PHOTOS.stare} alt="" />
    <p>ok.</p>
    <p>kilian macht das schon.</p>
  </div>
);

export const SCENES: Record<SceneName, ComponentType<SceneProps>> = {
  blast: Blast,
  disco: Disco,
  hero: Hero,
  solitaire: Solitaire,
  memes: Memes,
  everything: Everything,
  silence: Silence,
};
