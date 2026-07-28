/**
 * Single source of truth for `prefers-reduced-motion` in JS (CLAUDE.md §8).
 * CSS reads the media query directly — only reach for this hook when the
 * decision has to be made in JS.
 *
 * Live: toggling the OS setting re-renders consumers, so Lenis is torn down
 * and the 3D scene drops to a static frame without a reload.
 */
import { useMediaQuery } from "./useMediaQuery";

export function useReducedMotion() {
  return useMediaQuery("(prefers-reduced-motion: reduce)");
}
