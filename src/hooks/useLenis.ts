/**
 * Lenis smooth scroll. Mounted once, in App.
 *
 * `anchors: true` makes Lenis intercept in-page `#hash` links itself, so Nav
 * and the skip link stay plain <a> elements — no click handlers, no shared
 * instance to pass around.
 *
 * `autoRaf: true` runs Lenis' own RAF loop. Phase 4 replaces it with the GSAP
 * ticker (CLAUDE.md §6.3 step 7) — until GSAP owns a timeline there is nothing
 * to synchronise it with.
 *
 * Reduced motion → no Lenis at all. Smooth scroll *is* the motion; native
 * jump-to-anchor is the correct behaviour, not a degraded one.
 */
import { useEffect } from "react";
import Lenis from "lenis";
import { useReducedMotion } from "./useReducedMotion";

let instance: Lenis | null = null;
/** Survives the instance, so a lock set before Lenis exists still applies. */
let locked = false;

/**
 * Freeze or release page scroll — used by the preloader and the mobile menu.
 *
 * `overflow: hidden` on <html> is not enough on its own: Lenis moves the page
 * programmatically, so it scrolls straight through the CSS lock. The instance
 * has to be paused as well. Under reduced motion there is no instance and the
 * CSS lock is the whole mechanism, which is correct.
 *
 * The flag is module state rather than a call on the instance because child
 * effects run before parent effects: the preloader locks scroll on mount, which
 * is *before* App's useLenis has constructed anything to pause.
 */
export function setScrollLocked(next: boolean) {
  locked = next;
  document.documentElement.style.overflow = next ? "hidden" : "";
  if (next) instance?.stop();
  else instance?.start();
}

export function useLenis() {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion) return;
    instance = new Lenis({ autoRaf: true, anchors: true });
    if (locked) instance.stop();
    return () => {
      instance?.destroy();
      instance = null;
    };
  }, [reducedMotion]);
}
