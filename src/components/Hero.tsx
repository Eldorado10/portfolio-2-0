/**
 * Hero — full-viewport 3D landing. The mechanics live in three/characterStage.ts.
 *
 * Layout  : the character canvas is `position: fixed`, so the figure stays welded
 *           to the viewport while the page scrolls under it — it spans the hero
 *           and the About act and only leaves once About has been read. The copy
 *           sits either side of it: greeting + name left, role right and lower.
 * Content : greeting, name (the <h1>), a role line that flips between the two
 *           entries in config.roles, and one sub-line. No CTA pair — the nav
 *           already carries "Let's talk".
 * Motion  : the copy reveals in sequence once the preloader clears. Scroll drives
 *           camera, character and the hero fade through CSS custom properties
 *           written by the render loop — React never re-renders for a frame.
 * Fallback: <1025px or no WebGL → no canvas, same copy, the mobile layout in
 *           index.css. The section never depends on the canvas rendering, and a
 *           failed GLB clears the driven properties so nothing stays hidden.
 * A11y    : canvas is aria-hidden (decorative), the <h1> carries the real name,
 *           reduced motion → static framed pose, no scrub, no cursor tracking.
 */
import { useEffect, useRef, useState } from "react";
import { config } from "../config";
import { useMediaQuery } from "../hooks/useMediaQuery";
import { useReducedMotion } from "../hooks/useReducedMotion";

/**
 * Cheap capability probe. It lives here, not in three/, because its whole job
 * is to decide whether the three chunk is worth downloading — a module that
 * imports three cannot answer that question before the download.
 */
function supportsWebGL() {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}

/** "Shahriar Islam Dip" → ["Shahriar", "Islam Dip"]. Two lines, always. */
const [firstName, ...surname] = config.name.split(" ");
const nameLines = [firstName, surname.join(" ")].filter(Boolean);

const HERO_IN = "heroIn 1.1s cubic-bezier(0.65, 0, 0.35, 1) both";
const TITLE_FLIP = "9s cubic-bezier(0.65, 0, 0.35, 1) infinite";

export function Hero({ ready }: { ready: boolean }) {
  const canvasMount = useRef<HTMLDivElement>(null);
  const isDesktop = useMediaQuery("(min-width: 1025px)");
  const reducedMotion = useReducedMotion();
  const [webgl] = useState(supportsWebGL);
  const showCanvas = isDesktop && webgl;
  /* Inline, not in CSS: the `animation` shorthand below resets
     animation-play-state to `running`, and an inline shorthand outranks any
     stylesheet rule trying to hold it paused. Same reason the design does it. */
  const play = ready ? "running" : "paused";

  useEffect(() => {
    const mount = canvasMount.current;
    // Gated on `ready` so the scene is not built underneath the preloader —
    // nothing should compete with the wipe for the main thread.
    if (!mount || !showCanvas || !ready) return;

    // three is imported here and nowhere else, so it stays in its own chunk and
    // narrow viewports never download it (CLAUDE.md §7).
    let cancelled = false;
    let dispose: (() => void) | undefined;

    void import("../three/characterStage").then(({ createCharacterStage }) => {
      // The effect can tear down before this resolves — on a fast
      // narrow-then-widen, or in StrictMode's double mount.
      if (cancelled) return;
      dispose = createCharacterStage(mount, {
        modelUrl: config.character.model,
        hdrUrl: config.character.hdr,
        reducedMotion,
      }).dispose;
    });

    return () => {
      cancelled = true;
      dispose?.();
    };
  }, [showCanvas, ready, reducedMotion]);

  return (
    <>
      {showCanvas && (
        <>
          {/* The character layer. Fixed, so it outlives the hero section and
              rides over About; `--charExit` lifts it away once About is read. */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed bottom-0 left-1/2 z-[11] h-screen w-full max-w-[1920px]"
            style={{
              transform:
                "translateX(calc(-50% + var(--charShift, 0) * 26%)) translateY(calc(var(--charExit, 0) * -100%))",
            }}
          >
            <div className="hero-rim" />
            <div
              ref={canvasMount}
              className="absolute inset-0 z-[2]"
              style={{ left: "52px", top: "9px" }}
            />
          </div>

          {/* Fades the character's crown into the page under the nav. */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 top-0 z-[12] h-[130px]"
            style={{
              backgroundImage:
                "linear-gradient(0deg, transparent, var(--color-bg) 70%)",
            }}
          />
        </>
      )}

      <section
        id="hero"
        aria-labelledby="hero-name"
        className="relative mx-auto h-svh w-full max-w-[1920px]"
      >
        <div
          className="relative z-[12] mx-auto h-full w-[94%] max-w-[1920px]"
          style={{
            opacity: "calc(1 - var(--heroFade, 0))",
            transform: "translateY(calc(var(--heroFade, 0) * 40%))",
          }}
        >
          <div
            data-hero-intro=""
            className="absolute top-[40%] right-[70%] z-[9] -translate-y-1/2"
          >
            <div className="overflow-hidden">
              <h2
                data-hero-anim=""
                className="m-0 text-[35px] leading-[1.2] font-light tracking-[2px] text-accent"
                style={{ animation: HERO_IN, animationDelay: "0.1s", animationPlayState: play }}
              >
                {config.greeting}
              </h2>
            </div>

            <h1
              id="hero-name"
              className="m-0 text-[60px] leading-[55px] font-medium tracking-[2px] uppercase"
            >
              {nameLines.map((line, i) => (
                <span key={line} className="block overflow-hidden pb-[4px]">
                  <span
                    data-hero-anim=""
                    className="block"
                    style={{
                      animation: HERO_IN,
                      animationDelay: `${0.24 + i * 0.14}s`,
                      animationPlayState: play,
                    }}
                  >
                    {line}
                  </span>
                </span>
              ))}
            </h1>
          </div>

          <div
            data-hero-info=""
            className="absolute top-[calc(51%-20px)] left-[70%] z-[9] -translate-y-1/2 text-left"
          >
            <div className="overflow-hidden">
              <h3
                data-hero-anim=""
                className="m-0 text-[35px] leading-[1.2] font-light tracking-[2px] text-accent"
                style={{ animation: HERO_IN, animationDelay: "0.5s", animationPlayState: play }}
              >
                A
              </h3>
            </div>

            {/* Two stacked layers cross-flipping on one 9s loop — the second is
                hidden outright under reduced motion (see index.css). */}
            <div
              data-title-row=""
              className="relative -ml-[5px] h-[84px] overflow-hidden"
            >
              {config.roles.map((role, i) => (
                <div
                  key={role}
                  data-hero-anim=""
                  data-title={i === 0 ? "a" : "b"}
                  className="absolute inset-0"
                  style={{
                    animation: `${i === 0 ? "titleA" : "titleB"} ${TITLE_FLIP}`,
                    animationPlayState: play,
                  }}
                >
                  <div
                    data-title-line=""
                    className="text-[75px] leading-[84px] font-semibold tracking-[2px] whitespace-nowrap text-hero-title uppercase"
                  >
                    {role}
                  </div>
                </div>
              ))}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 z-[3]"
                style={{
                  backgroundImage:
                    "linear-gradient(0deg, var(--color-bg) 8%, transparent 70%)",
                }}
              />
            </div>

            <div className="mt-[10px] overflow-hidden">
              <p
                data-sub=""
                data-hero-anim=""
                className="m-0 text-[20px] font-normal tracking-[5px] text-muted uppercase"
                style={{ animation: HERO_IN, animationDelay: "0.75s", animationPlayState: play }}
              >
                {config.heroSub}
              </p>
            </div>
          </div>

          <p
            aria-hidden="true"
            className="absolute bottom-[34px] left-1/2 -translate-x-1/2 text-[11px] tracking-[4px] text-[#5b5560] uppercase"
          >
            scroll
          </p>
        </div>

        {config.socials.length > 0 && (
          <ul
            aria-label="Elsewhere"
            className="absolute bottom-[20px] left-[calc(3%-10px)] z-[13] hidden flex-col gap-[18px] text-[13px] font-bold tracking-[1.5px] text-muted lg:flex"
          >
            {config.socials.map((social) => (
              <li key={social.url}>
                <a
                  href={social.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  aria-label={social.label}
                  className="block transition-colors duration-200 ease-(--ease-out) hover:text-text"
                >
                  {social.short}
                </a>
              </li>
            ))}
          </ul>
        )}

        {config.resumeUrl && (
          <a
            href={config.resumeUrl}
            className="absolute right-[3%] bottom-[40px] z-[13] hidden origin-bottom-left translate-x-full rotate-[-90deg] text-[20px] leading-[20px] font-semibold tracking-[4px] whitespace-nowrap text-muted uppercase transition-colors duration-200 ease-(--ease-out) hover:text-text lg:block"
          >
            Résumé
          </a>
        )}
      </section>
    </>
  );
}
