/**
 * Preloader — covers the page until the hero is ready to be seen.
 *
 * Purpose : hide the font swap and the un-lit 3D scene, and give the hero
 *           reveal a clean stage to start from.
 * Content : name, a counter 0→100, one thin progress rule. Nothing else (§5.1).
 * Motion  : the counter climbs fast and eases to 92, then snaps to 100 once the
 *           page is genuinely ready. On 100 → `onReady` (the hero starts
 *           revealing), wipe up, then `onGone` (App unmounts this).
 * States  : loading | out. There is no FAILED state to model: the character is
 *           procedural, so nothing can 404. The only wait is document.fonts,
 *           and that is raced against a 2.5s cap so a stalled font file can
 *           never hold the overlay open.
 * A11y    : aria-busy on <body>, aria-live="polite" on the counter, scroll
 *           locked while covered. Reduced motion → no wipe, just removal.
 *
 * The counter is written straight to the DOM from the rAF loop. Sixty
 * setState calls a second to paint one integer is work React should never be
 * asked to do; the phase flip is the only thing worth a re-render.
 */
import { useEffect, useRef, useState } from "react";
import { config } from "../config";
import { setScrollLocked } from "../hooks/useLenis";
import { useReducedMotion } from "../hooks/useReducedMotion";

/** How long the bar takes to reach 92%. The floor on how long this is visible. */
const RAMP_MS = 1100;
/** Hard cap on waiting for fonts. Past this the overlay leaves regardless. */
const READY_TIMEOUT_MS = 2500;
/** Must match the wipe transition below. */
const WIPE_MS = 700;

const easeOut = (t: number) => 1 - (1 - t) ** 3;

type Props = { onReady: () => void; onGone: () => void };

export function Preloader({ onReady, onGone }: Props) {
  const reducedMotion = useReducedMotion();
  const [leaving, setLeaving] = useState(false);
  const countRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    setScrollLocked(true);
    document.body.setAttribute("aria-busy", "true");
    return () => {
      setScrollLocked(false);
      document.body.removeAttribute("aria-busy");
    };
  }, []);

  useEffect(() => {
    if (leaving) return;

    let frame = 0;
    let ready = false;
    const start = performance.now();
    const timeout = window.setTimeout(() => {
      ready = true;
    }, READY_TIMEOUT_MS);

    void document.fonts.ready.then(() => {
      ready = true;
    });

    const tick = (now: number) => {
      const t = Math.min((now - start) / RAMP_MS, 1);
      const value = ready && t === 1 ? 100 : easeOut(t) * 92;

      if (countRef.current) {
        countRef.current.textContent = String(Math.round(value));
      }
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${value / 100})`;
      }

      if (value === 100) {
        onReady();
        setLeaving(true);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timeout);
    };
  }, [leaving, onReady]);

  useEffect(() => {
    if (!leaving) return;
    if (reducedMotion) {
      onGone();
      return;
    }
    const timeout = window.setTimeout(onGone, WIPE_MS);
    return () => window.clearTimeout(timeout);
  }, [leaving, reducedMotion, onGone]);

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col justify-end bg-bg transition-transform duration-700 ease-(--ease-out) motion-reduce:transition-none ${
        leaving ? "-translate-y-full" : "translate-y-0"
      }`}
    >
      <div className="container-page pb-16">
        <div className="flex items-end justify-between gap-6">
          <p className="font-display text-h3">{config.name}</p>
          <p
            aria-live="polite"
            className="font-display text-h3 tabular-nums text-muted"
          >
            <span ref={countRef}>0</span>
            <span aria-hidden="true">%</span>
          </p>
        </div>

        <div aria-hidden="true" className="mt-6 h-px w-full bg-line">
          <span
            ref={barRef}
            className="block h-px origin-left scale-x-0 bg-accent"
          />
        </div>
      </div>
    </div>
  );
}
