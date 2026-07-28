# CLAUDE.md — Portfolio Build Spec

Build instructions for this portfolio. Read this before creating any file.
Follow the phases in order. Each phase must render and pass `npm run build`
before starting the next one.

**Owner identity (name, role, links, email) lives in ONE file: `src/config.ts`.**
Never hard-code the name, email, or social URLs anywhere else.

---

## 0. Locked decisions — do not relitigate

| Area | Decision | Why |
|---|---|---|
| Bundler | Vite 8 (already scaffolded) | — |
| Framework | React 19 + React Compiler (already in `vite.config.ts`) | — |
| Language | TypeScript, `strict: true` | — |
| 3D | **Raw `three`** — NOT react-three-fiber | GSAP mutates camera/mesh objects every frame; r3f adds a reconciler between GSAP and the render loop for zero benefit |
| Animation | `gsap` + `ScrollTrigger` (both free since 3.13) | One library drives 3D *and* DOM on the same timeline |
| Smooth scroll | `lenis` | ScrollTrigger integrates with it in 3 lines |
| Styling | Tailwind CSS v4 via `@tailwindcss/vite` | Tokens live in `@theme`, no config file |
| Routing | **None.** Single page, anchor nav | A portfolio with 7 sections does not need a router |
| Forms | One `fetch` POST to `VITE_CONTACT_ENDPOINT` | No form library, no backend to maintain |

### Never add
`@react-three/fiber`, `drei`, `rapier`, `cannon`, framer-motion, a state manager,
a UI kit, a carousel library, or a second animation library. If something here
seems to need one, you have chosen the wrong approach — re-read §6.

### React 19 note
The React Compiler auto-memoizes. Three.js objects are mutated **outside** React
— keep them in `useRef`/closure scope, never in `useState`. A canvas re-render is
a bug, not a refresh.

---

## 1. Install (Phase 0)

```bash
npm i three gsap lenis
npm i -D @types/three tailwindcss @tailwindcss/vite
```

Add to `vite.config.ts` plugins: `tailwindcss()`.
Add to `src/index.css` line 1: `@import "tailwindcss";`

Then drop the Draco decoder into `public/draco/` (copy from
`node_modules/three/examples/jsm/libs/draco/gltf/`). Required for Phase 3.

`.env.local`:
```
VITE_CONTACT_ENDPOINT=<your form endpoint>
```
Never commit `.env.local`. Never put a secret key in any `VITE_*` var — they ship
to the browser.

---

## 2. Target file map

Create files only when the phase that needs them arrives. Empty scaffolding is
forbidden.

```
src/
  config.ts                 # identity, nav items, social links — single source of truth
  data/
    projects.ts             # Project[] — real projects only, no lorem
    experience.ts           # Timeline entries
    stack.ts                # Tech list, grouped
  three/                    # ALL Three.js. No React imports allowed in here.
    scene.ts                # renderer, camera, render loop, mount/unmount
    model.ts                # GLTF + Draco load, material tweaks
    lighting.ts             # HDR env, key/rim lights, turnOnLights()
    scrollTimeline.ts       # THE hero choreography (see §6)
    pointer.ts              # cursor → head-bone lerp
  components/
    Preloader.tsx
    Nav.tsx
    Hero.tsx                # hero DOM; canvas mounts inside it
    About.tsx
    Stack.tsx
    Projects.tsx
    ProjectCard.tsx
    Experience.tsx
    Contact.tsx
    Footer.tsx
  hooks/
    useLenis.ts
    useReducedMotion.ts
  App.tsx
public/
  models/portfolio.glb      # Draco-compressed, < 4 MB
  hero-poster.webp          # static hero fallback for mobile / no-WebGL
  draco/
```

---

## 3. Design tokens — define before any component

Put these in `src/index.css` under `@theme`. Every component reads tokens; no raw
hex values in JSX.

```css
@import "tailwindcss";

@theme {
  /* Color — dark-first. One accent. Resist adding a second. */
  --color-bg:        #0b080c;   /* page */
  --color-surface:   #141017;   /* cards */
  --color-line:      #262029;   /* 1px borders — the main structural device */
  --color-text:      #f2eef5;
  --color-muted:     #9a93a3;   /* body copy, min 4.5:1 on --color-bg */
  --color-accent:    #7c5cff;   /* links, focus ring, CTA only */

  /* Type — one display face, one text face. No third font. */
  --font-display: "Clash Display", system-ui, sans-serif;
  --font-sans:    "Inter", system-ui, sans-serif;

  /* Fluid scale — clamp() so no per-breakpoint font sizes are ever needed */
  --text-hero: clamp(2.75rem, 9vw, 8rem);
  --text-h2:   clamp(2rem, 5vw, 4rem);
  --text-h3:   clamp(1.25rem, 2vw, 1.75rem);
  --text-body: clamp(1rem, 1.1vw, 1.125rem);

  /* Rhythm — section padding is the same everywhere */
  --space-section: clamp(6rem, 12vw, 12rem);
  --radius:   0.75rem;
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);
}
```

Rules:
- Max content width `1280px`, gutter `clamp(1.25rem, 5vw, 6rem)`. One container
  utility, used by every section.
- Borders and spacing carry the hierarchy. **No glassmorphism, no gradient text,
  no floating blurred blobs** except the single hero rim light.
- Every interactive element needs `:hover`, `:focus-visible`, `:active`, and
  `:disabled` states. `focus-visible` uses `--color-accent`, 2px, 2px offset.

---

## 4. Build order

Ship each phase fully — including its error and empty states — before moving on.

| Phase | Deliverable | Done when |
|---|---|---|
| 0 | Install, tokens, container utility, `config.ts` | `npm run dev` shows a dark page with correct type scale |
| 1 | Static sections in flat HTML/Tailwind, real content, **zero animation** | Whole page reads well top to bottom, mobile → desktop, with JS animation disabled |
| 2 | Lenis + reduced-motion hook + scroll-reveal for sections | Sections fade/rise once on enter. Reduced motion = instant, no transform |
| 3 | Hero 3D — static frame only (§6, steps 1–5) | Model renders lit and framed, resizes, disposes on unmount |
| 4 | Hero scroll choreography (§6, steps 6–8) | Character welds to the page while scrolling; no jank at 60fps |
| 5 | Preloader gate + failure path | Force a 404 on the GLB: page still becomes usable |
| 6 | Contact form: validate, submit, loading/success/error | Submitting with a bad endpoint shows an error, not a silent failure |
| 7 | SEO, OG image, Lighthouse, a11y pass | §8 budget met |

**Phase 1 before Phase 3 is not negotiable.** A portfolio that is beautiful only
after a 3 MB model loads is a broken portfolio.

---

## 5. Section specs

Order on the page = order below. Each block is the comment header to paste at the
top of that component file.

### 5.1 Preloader — `Preloader.tsx`

```tsx
/**
 * Preloader — covers the page until the hero is ready to be seen.
 *
 * Purpose : hide the un-lit 3D scene + font swap; buy time for GLB decode.
 * Content : name, a counter 0→100, one thin progress rule. Nothing else.
 * Motion  : counter climbs fast to ~60, crawls to ~90, snaps to 100 only when
 *           the model resolves. On 100 → wipe up, reveal hero, unlock Lenis.
 * States  : loading | done | FAILED — on failure jump straight to 100, unlock
 *           scroll, and tell Hero to render the poster image. Never let the
 *           overlay outlive a failed load.
 * Mobile  : 3D is skipped entirely; preloader runs a fixed 800ms and exits.
 * A11y    : aria-busy on <body>, aria-live="polite" on the counter,
 *           reduced motion → no wipe, just remove.
 */
```

### 5.2 Nav — `Nav.tsx`

```tsx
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
 */
```

### 5.3 Hero — `Hero.tsx` (the 3D section)

```tsx
/**
 * Hero — full-viewport 3D landing. See CLAUDE.md §6 for the mechanics.
 *
 * Layout  : DOM text on the left/centre, canvas absolutely positioned and
 *           `position: fixed` at >=1025px so the model stays welded to the
 *           viewport while the page scrolls under it. This is load-bearing.
 * Content : name (--text-hero), one rotating role line, one sentence of value
 *           (what you build, for whom), primary CTA + secondary CTA,
 *           a scroll cue at the bottom.
 * Motion  : text reveals per-line after the preloader. The model responds to
 *           cursor while scrollY < 200. Scroll drives camera + character + the
 *           hero text fade on ONE shared timeline.
 * Fallback: <1025px OR no WebGL OR load error → hero-poster.webp, no canvas,
 *           identical text layout. The section must never depend on the canvas.
 * A11y    : canvas is aria-hidden (decorative). The <h1> carries the real name.
 *           Reduced motion → static framed pose, no scrub, no cursor tracking.
 */
```

### 5.4 About — `About.tsx`

```tsx
/**
 * About — who you are and why someone should hire you. ~120 words, not a bio.
 *
 * Layout  : two columns >=1024px (portrait | copy), stacked below.
 * Content : 2 short paragraphs + 3 proof stats (years, projects shipped,
 *           stack focus). Stats must be true; delete the row rather than pad it.
 * Motion  : copy reveals line by line on enter, once (`once: true`). The
 *           portrait gets a small parallax only — no rotation, no tilt.
 */
```

### 5.5 Stack — `Stack.tsx`

```tsx
/**
 * Stack — what you actually build with. Data from data/stack.ts.
 *
 * Content : grouped (Frontend / Backend / Data / Tooling). Name + icon only —
 *           no invented percentage bars or "95% proficient" ratings.
 * Layout  : CSS grid, auto-fit minmax(140px, 1fr). No carousel, no marquee
 *           unless the list exceeds 20 items.
 * Motion  : stagger-in on enter, 30ms apart, once.
 */
```

### 5.6 Projects — `Projects.tsx` + `ProjectCard.tsx`

```tsx
/**
 * Projects — the section that gets you hired. Give it the most space.
 *
 * Content : 3-6 real projects from data/projects.ts. Each: title, one-line
 *           problem, role, stack tags, cover image (WebP, sized, lazy after the
 *           first), live URL, repo URL. A card with no live link says why.
 * Layout  : first 2 full-bleed alternating rows; remainder a 2-col grid.
 * Motion  : cover scales 1.03 on hover with the accent border appearing.
 *           Reduced motion → border only, no scale.
 * States  : empty array → render nothing (not an "coming soon" placeholder).
 *           Broken image → show the title block on --color-surface.
 * A11y    : the whole card is not a link — the title is. Separate "Live" and
 *           "Code" links with accessible names including the project title.
 */
```

### 5.7 Experience — `Experience.tsx`

```tsx
/**
 * Experience — vertical timeline. Data from data/experience.ts.
 *
 * Content : role, org, period, 1-2 lines of outcome (shipped X, cut Y by Z).
 * Layout  : single column with a 1px rule and node markers. Do NOT build the
 *           left/right zig-zag timeline — it breaks on mobile and reads worse.
 * Motion  : the rule draws down via scrub as the section passes. That's all.
 */
```

### 5.8 Contact — `Contact.tsx`

```tsx
/**
 * Contact — one obvious way to reach you.
 *
 * Content : a real headline ("Have something to build?"), the email as a
 *           selectable mailto link, socials, and a 3-field form
 *           (name, email, message).
 * Validation: client-side on blur AND on submit — required, email shape,
 *           message >= 20 chars. Errors render under the field, tied by
 *           aria-describedby, and the first invalid field receives focus.
 * Submit  : POST to import.meta.env.VITE_CONTACT_ENDPOINT. Disable the button
 *           and show a spinner while pending. Success replaces the form with a
 *           confirmation. Network/HTTP error shows a retryable message and
 *           keeps the typed values — never clear the form on failure.
 * A11y    : real <label>s (no placeholder-as-label), aria-live="polite" on the
 *           status region, honeypot field for bots (hidden, not display:none
 *           from screen readers — use a wrapper with aria-hidden + tabindex=-1).
 */
```

### 5.9 Footer — `Footer.tsx`

```tsx
/**
 * Footer — closing line, socials, year, "built with" credit.
 * No newsletter, no sitemap columns, no back-to-top duplicate of the nav.
 */
```

**Deliberately excluded:** testimonials, services/pricing, blog, stats counters
that animate. Add a section only when you have genuine content for it — an empty
section costs more credibility than a missing one.

---

## 6. The hero mechanic (§Phase 3–4 detail)

### 6.1 The core idea

3D properties and DOM properties tween on the **same scrubbed GSAP timeline**.
GSAP mutates the Three.js objects directly; the render loop reads them each
frame; React never re-renders.

```ts
tl.fromTo(character.rotation, { y: 0 }, { y: 0.7 }, 0)  // 3D
  .to(camera.position, { z: 22 }, 0)                     // 3D
  .to(".hero-copy", { opacity: 0, y: -40 }, 0)           // DOM
```

This is why the model feels welded to the page instead of floating above it. If
you copy one thing from this document, copy this.

### 6.2 Model requirements — settle these BEFORE modelling

The code will hard-code these names. Getting them wrong means re-exporting.

- Draco-compressed `.glb`, **< 4 MB**, textures ≤ 2K, single skinned mesh.
- Origin at the feet, facing +Z, scaled in metres. Fix offsets in Blender —
  never patch bone positions in JS.
- Named nodes: `head` (cursor look-at), `neck` (scroll bend), and if the scene
  has a screen: `screen` (emissive plane) + its material.
- Animation clips, exact names: `idle`, `intro`, plus optional `typing`.
- Export only the bones you animate. Every extra track costs mixer time.

### 6.3 Step by step

1. **Static canvas** — mount a `<div ref>`, create `WebGLRenderer`
   (`alpha: true`, DPR capped at 2, antialias only when DPR < 2), a
   `PerspectiveCamera`, and `OrbitControls` temporarily. Render an empty scene.
   Verify resize works and that unmount disposes renderer + geometries.
2. **Load the model** — `GLTFLoader` + `DRACOLoader` (`/draco/`). Log
   `gltf.animations.map(a => a.name)` and every `gltf.scene.traverse(o => o.name)`
   once, and reconcile against §6.2 before writing another line.
3. **Light it** — HDR env map via `RGBELoader`, `ACESFilmicToneMapping`. The env
   map does 80% of the work; add one directional rim light for shape. Start every
   intensity at `0` and expose `turnOnLights()` that GSAPs them up — the
   preloader calls it.
4. **Animate** — `AnimationMixer`, `mixer.update(clock.getDelta())` in the loop.
   Play `idle`. Nothing else yet.
5. **Frame the camera** — delete OrbitControls. Hand-tune FOV/position/zoom until
   the *still* frame looks like a rendered photo. A long lens (FOV ~15) flattens
   perspective and reads as premium; a wide lens reads as a video game.
   **Write the final numbers into a `CAMERA` const** — the timelines are authored
   relative to them.
6. **Cursor look-at** — lerp the `head` bone toward the normalised pointer,
   clamp to ±30°, and **only while `scrollY < 200`**. Past that, ease to a fixed
   pose. Never attach this to a React state update.
7. **Scroll timeline** — `gsap.registerPlugin(ScrollTrigger)`, wire Lenis:
   ```ts
   lenis.on("scroll", ScrollTrigger.update);
   gsap.ticker.add((t) => lenis.raf(t * 1000));
   gsap.ticker.lagSmoothing(0);
   ```
   Build the 3D tweens first, then add DOM tweens into the same timeline at
   position `0`. Tune with `start`/`end`, not with `duration` — inside a `scrub`
   timeline durations are proportional weights, not seconds.
   Wrap the whole build in `if (window.innerWidth > 1024 && !reducedMotion)`.
8. **Resize** — debounce to ~200ms. Update renderer/camera on every resize, but
   only `ScrollTrigger.refresh()` / rebuild timelines when the 1024px breakpoint
   is actually crossed. Mobile browsers fire `resize` when the URL bar hides.

### 6.4 Non-negotiables (these are the bugs that bite)

- Hoist **one** named `onResize` function; `addEventListener` and
  `removeEventListener` must receive the same reference or cleanup silently does
  nothing and listeners stack.
- Every `setInterval`/`setTimeout`/ScrollTrigger/mixer/geometry/material/renderer
  created in the effect is destroyed in its cleanup. No exceptions.
- Wrap the load in `.catch()` → force the preloader to 100, unlock Lenis, render
  the poster. Also handle `webglcontextlost` on the canvas.
- No `.glb` variant left in `public/` that you don't intend to serve publicly —
  anything under `public/` is downloadable. Client-side "encryption" is not
  protection; the key ships with the bundle. Don't bother.

---

## 7. Performance budget

Enforce at Phase 7; measure with `npm run build` + Lighthouse mobile.

- Initial JS (excl. 3D chunk) **< 150 KB gzip**. Three.js is lazy-loaded via
  `import()` inside the desktop-only branch — it must not enter the main chunk.
- GLB < 4 MB, HDR < 1 MB (use a 1K `.hdr`), every image WebP with explicit
  `width`/`height` and `loading="lazy"` below the fold.
- LCP < 2.5s, CLS < 0.05, no long task > 200ms after the preloader clears.
- Fonts: `woff2`, self-hosted, `font-display: swap`, preload the display face only.

---

## 8. Accessibility & motion — checked before "done"

- `useReducedMotion()` is read in **one** place per animated module. When set:
  no scrub, no parallax, no auto-loops; timelines jump to end state.
- Keyboard: full tab order, visible `focus-visible` ring, skip-to-content link,
  no focus trap outside the mobile menu.
- Contrast ≥ 4.5:1 for body, ≥ 3:1 for large text — `--color-muted` on
  `--color-bg` is the one to verify.
- Every image has real `alt` (empty `alt=""` only for decoration). Icon-only
  buttons have `aria-label`.
- `<html lang>`, one `<h1>`, no heading level skipped, landmarks on every section
  (`<section aria-labelledby>`).

---

## 9. Definition of done

A phase is done when **all** of these pass:

```bash
npm run build     # tsc -b must be clean; no `any`, no @ts-ignore
npm run lint
npm run preview   # test the built output, not just dev
```

plus: keyboard-only pass through the section, mobile 375px and desktop 1440px
checked for overflow, and every loading/empty/error state manually triggered.

Report what changed, what was verified, and anything left broken. Do not report
a phase complete because the code was written.
