/**
 * About — one screen, one statement. The character from the hero is still on
 * screen beside it: this section is the second beat of that shot, not a page.
 *
 * Layout  : full viewport, copy pinned left at half width so the figure keeps
 *           the right side of the frame. Below 1025px the copy widens to 86%
 *           and the canvas is not mounted at all (see index.css).
 * Motion  : `--aboutIn` is written by the render loop in three/characterStage.ts
 *           as the scroll passes — one CSS property, no observer, no re-render.
 *           It defaults to 1, so with no canvas the copy is simply there.
 * A11y    : the heading is the section's accessible name; nothing here depends
 *           on the canvas having rendered.
 */
import { config } from "../config";

export function About() {
  return (
    <section
      id="about"
      aria-labelledby="about-title"
      className="relative mx-auto flex h-svh w-[94%] max-w-[1920px] items-center justify-start"
    >
      <div
        data-about-copy=""
        className="w-1/2"
        style={{
          opacity: "var(--aboutIn, 1)",
          transform: "translateY(calc((1 - var(--aboutIn, 1)) * -14%))",
        }}
      >
        <h2
          id="about-title"
          className="m-0 mb-[15px] text-[25px] font-normal tracking-[7px] text-accent uppercase"
        >
          About Me
        </h2>
        <p className="m-0 text-[1.9vw] leading-[2.3vw] font-semibold tracking-[0.5px] text-pretty [word-spacing:2px]">
          {config.aboutStatement}
        </p>
      </div>
    </section>
  );
}
