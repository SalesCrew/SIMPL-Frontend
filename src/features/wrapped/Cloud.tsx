import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { layoutCloud, type CloudWord, type Measure } from "./cloud-layout";

const SPACING = -0.03;

/** Real widths in the story's own font; null where nothing can be measured (tests). */
function measureIn(el: HTMLElement): Measure | null {
  const pen = document.createElement("canvas").getContext("2d");
  if (!pen) return null;
  pen.font = `760 100px ${getComputedStyle(el).fontFamily}`;
  return (word) => pen.measureText(word).width / 100 + word.length * SPACING;
}

/** The words of the year as a word cloud; the winner lands last, in the middle. */
export function Cloud({ words }: { words: CloudWord[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState<{ height: number; measure?: Measure }>({ height: 110 });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = measureIn(el) ?? undefined;
    const fit = () => {
      const height = Math.round((el.clientHeight / el.clientWidth) * 100);
      if (height > 0) setRoom((old) => (old.height === height && old.measure === measure ? old : { height, measure }));
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  const placed = useMemo(() => layoutCloud(words, room.height, room.measure), [words, room]);
  const winner = words[0]?.w;
  return (
    <div className="wr-cloud" aria-hidden="true" ref={ref}>
      {placed.map((p, i) => (
        <span
          key={p.w}
          className={`${p.w === winner ? "win" : `t${i < 9 ? 0 : (i * 7) % 4}`}${p.upright ? " up" : ""}`}
          style={{
            "--x": (p.x - p.width / 2).toFixed(2), "--y": (p.y - p.size / 2).toFixed(2), "--s": p.size.toFixed(2),
            "--d": `${p.w === winner ? 1.55 : (0.45 + (i / placed.length) * 1.1).toFixed(2)}s`, "--f": `${-((i * 1.7) % 6).toFixed(1)}s`,
          } as CSSProperties}
        >
          {p.w}
        </span>
      ))}
    </div>
  );
}
