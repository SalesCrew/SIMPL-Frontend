import { useEffect, useRef } from "react";
import { PARTY_CARD } from "./milestone";
import { random } from "./show";

const WIDTH = 168;
const HEIGHT = 104;
const LABELS: [fill: string, ink: string, text: string][] = [
  ["#edf4e8", "#557346", "Feature"],
  ["#fbeced", "#a46171", "Bug"],
  ["#fbf2e6", "#9b7340", "Priorität"],
  ["#ecf1f9", "#506f98", "Verbesserung"],
];

/** A SIMPL card, painted once and then only stamped. */
function paintCard(number: number, [fill, ink, text]: (typeof LABELS)[number]) {
  const card = document.createElement("canvas");
  card.width = WIDTH;
  card.height = HEIGHT;
  const pen = card.getContext("2d")!;
  pen.fillStyle = "#fff";
  pen.strokeStyle = "#8fa382";
  pen.beginPath();
  pen.roundRect(0.5, 0.5, WIDTH - 1, HEIGHT - 1, 10);
  pen.fill();
  pen.stroke();
  pen.font = '600 11px "Atlassian Sans", sans-serif';
  pen.fillStyle = fill;
  pen.beginPath();
  pen.roundRect(12, 12, pen.measureText(text).width + 14, 19, 5);
  pen.fill();
  pen.fillStyle = ink;
  pen.fillText(text, 19, 25.5);
  pen.font = '700 17px "Atlassian Sans", sans-serif';
  pen.fillStyle = "#20302a";
  pen.fillText(`Karte ${number}`, 12, 55);
  pen.fillStyle = "#e3e9df";
  pen.fillRect(12, 68, 120, 6);
  pen.fillRect(12, 81, 84, 6);
  return card;
}

/** The old solitaire victory: cards bounce off and leave their trail. The canvas is never cleared, so a frame costs a few stamps. */
export default function SolitaireWin() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const pen = canvas?.getContext("2d");
    if (!canvas || !pen) return;
    const width = (canvas.width = window.innerWidth);
    const height = (canvas.height = window.innerHeight);
    const flying: { face: HTMLCanvasElement; x: number; y: number; vx: number; vy: number }[] = [];
    let number = PARTY_CARD;
    let next = 0;
    let last = 0;
    let frame = requestAnimationFrame(function tick(now) {
      if (now >= next) {
        const fromLeft = number % 2 === 0;
        flying.push({
          face: paintCard(number, LABELS[number % LABELS.length]),
          x: width * (fromLeft ? random(0.04, 0.3) : random(0.6, 0.86)),
          y: random(-20, height * 0.16),
          vx: (fromLeft ? 1 : -1) * random(0.22, 0.5),
          vy: random(-0.1, 0.15),
        });
        number -= 1;
        next = now + 190;
      }
      // Two half steps keep the trail dense when frames are slow.
      const step = Math.min(last ? now - last : 16, 50) / 2;
      last = now;
      for (let half = 0; half < 2; half++)
        for (const card of flying) {
          card.vy += 0.0032 * step;
          card.x += card.vx * step;
          card.y += card.vy * step;
          if (card.y > height - HEIGHT) {
            card.y = height - HEIGHT;
            card.vy *= -0.78;
          }
          pen.drawImage(card.face, Math.round(card.x), Math.round(card.y));
        }
      for (let index = flying.length - 1; index >= 0; index--)
        if (flying[index].x < -WIDTH || flying[index].x > width) flying.splice(index, 1);
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  return <canvas ref={ref} className="cp-canvas" aria-hidden="true" />;
}
