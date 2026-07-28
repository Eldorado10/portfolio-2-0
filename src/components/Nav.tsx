/**
 * Nav — fixed, transparent over the hero, gains a background after 1 viewport.
 *
 * Content : monogram (home), 4 anchors from config.nav, one accent CTA
 *           ("Let's talk" → #contact). No more than 5 items total.
 * Motion  : anchors call lenis.scrollTo(target). Active item derives from
 *           ScrollTrigger, not from a scroll listener.
 * Mobile  : full-screen overlay menu. Locks body scroll while open, restores on
 *           close, closes on Escape and on route hash change.
 * A11y    : <nav aria-label="Main">, button has aria-expanded + aria-controls,
 *           focus trapped in the open overlay, focus returns to the toggle.
 *
 * Phase 1: static. The scrolled background and Lenis-driven anchors land in
 * Phase 2 — the overlay is built on native <dialog>, which supplies the focus
 * trap, Escape handling, background inertness and focus restore for free.
 */
import { useEffect, useRef, useState } from "react";
import { setScrollLocked } from "../hooks/useLenis";
import { config } from "../config";
import { projects } from "../data/projects";
import { experience } from "../data/experience";

/** Projects and Experience render nothing when their data is empty (§5.6), so
 *  the nav must not offer an anchor that scrolls to a section that isn't there. */
const hidden = new Set([
  ...(projects.length === 0 ? ["#work"] : []),
  ...(experience.length === 0 ? ["#experience"] : []),
]);
const navItems = config.nav.filter((item) => !hidden.has(item.href));

export function Nav() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    setScrollLocked(true);
    return () => setScrollLocked(false);
  }, [open]);

  const openMenu = () => {
    dialogRef.current?.showModal();
    setOpen(true);
  };
  const closeMenu = () => dialogRef.current?.close();

  return (
    <nav aria-label="Main" className="nav-bar fixed inset-x-0 top-0 z-40">
      <div className="container-page flex items-center justify-between py-5">
        <a
          href="#main"
          className="font-display text-lg tracking-tight"
          aria-label={`${config.name} — home`}
        >
          {config.monogram}
        </a>

        <ul className="hidden items-center gap-8 md:flex">
          {navItems.map((item) => (
            <li key={item.href}>
              <a
                href={item.href}
                className="text-sm text-muted transition-colors duration-200 ease-(--ease-out) hover:text-text"
              >
                {item.label}
              </a>
            </li>
          ))}
          <li>
            <a
              href={config.cta.href}
              className="rounded-(--radius) border border-accent px-4 py-2 text-sm text-accent transition-colors duration-200 ease-(--ease-out) hover:bg-accent hover:text-bg"
            >
              {config.cta.label}
            </a>
          </li>
        </ul>

        <button
          type="button"
          onClick={openMenu}
          aria-expanded={open}
          aria-controls="mobile-menu"
          className="rounded-(--radius) border border-line px-3 py-2 text-sm md:hidden"
        >
          Menu
        </button>
      </div>

      <dialog
        id="mobile-menu"
        ref={dialogRef}
        onClose={() => setOpen(false)}
        aria-label="Main menu"
        className="m-0 h-full max-h-none w-full max-w-none bg-bg p-0 text-text backdrop:bg-bg/90"
      >
        <div className="container-page flex h-full flex-col">
          <div className="flex items-center justify-between py-5">
            <span className="font-display text-lg">{config.monogram}</span>
            <button
              type="button"
              onClick={closeMenu}
              className="rounded-(--radius) border border-line px-3 py-2 text-sm"
            >
              Close
            </button>
          </div>

          <ul className="flex flex-col gap-2 pt-8">
            {[...navItems, config.cta].map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  onClick={closeMenu}
                  className="block border-b border-line py-4 font-display text-h3"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </nav>
  );
}
