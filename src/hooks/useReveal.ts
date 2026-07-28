/**
 * Scroll reveal. One document-wide IntersectionObserver adds `is-revealed` to
 * every `[data-reveal]` element the first time it enters the viewport, then
 * unobserves it — that unobserve is what makes the reveal happen once and
 * never replay on scroll-up.
 *
 * JS only toggles a class; the fade/rise lives in index.css and is gated on
 * `prefers-reduced-motion: no-preference`, so reduced motion renders the
 * finished state immediately with no transform (CLAUDE.md §8).
 *
 * Elements are collected on mount. Everything on this page is static markup,
 * so there is no MutationObserver — add one only if a section starts mounting
 * revealable content late.
 */
import { useEffect } from "react";

export function useReveal() {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          // Reveal on entry — but also when the element is already *above* the
          // fold. A fast wheel flick moves the page further in one frame than
          // the observer's band is tall, so the element can go from below the
          // viewport to above it without ever being sampled as intersecting.
          // Without this, that element stays at opacity 0 for the rest of the
          // session. Only skip while it is still below the fold.
          const passed = entry.boundingClientRect.top < 0;
          if (!entry.isIntersecting && !passed) continue;
          entry.target.classList.add("is-revealed");
          observer.unobserve(entry.target);
        }
      },
      // Fire a little before the element's top edge clears the fold, so the
      // motion finishes as it settles into reading position.
      { rootMargin: "0px 0px -12% 0px" },
    );

    for (const el of document.querySelectorAll("[data-reveal]")) {
      observer.observe(el);
    }

    return () => observer.disconnect();
  }, []);
}
