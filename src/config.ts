/**
 * Single source of truth for owner identity, navigation and social links.
 * Nothing here may be duplicated in a component — import from this file.
 */

export type NavItem = { label: string; href: string };
/** `short` is the two-letter code the hero's vertical rail shows. */
export type Social = { label: string; url: string; handle?: string; short: string };

export const config = {
  name: "Shahriar Islam Dip",
  monogram: "SD",
  email: "dipshahriar27@gmail.com",

  /* Hero copy. Two halves of one sentence, split across the character.
     `roles` is the pair the title block flips between — exactly two, because
     the flip is a two-frame keyframe animation, not a list. */
  greeting: "Hello! I'm",
  roles: ["Full Stack Developer", "Vibe Coder"] as const,
  heroSub: "who ships with vibe code",

  tagline: "Full Stack Developer",

  /* One statement, one screen. The About section shows this alone. */
  aboutStatement:
    "I'm a full-stack developer who builds with vibe code — shipping fast, feeling the interface out as it grows, then hardening it. React and Node on the surface, real systems underneath. I care about how software moves, not just what it renders.",

  /* Long form. Not rendered anywhere — this is the fact sheet the chat
     assistant answers from (netlify/functions/chat.ts). */
  biography: [
    "I'm a full-stack developer working mostly in React, TypeScript and Node. The part I care about is the seam between design and engineering — taking a layout that only exists as an idea and making it hold up at 375px, on a slow connection, with a keyboard.",
    "Day to day that means component systems that don't rot, data access that's authorised on the server rather than hidden in the UI, and motion used to explain something instead of to decorate it. I'd rather ship a smaller thing that works everywhere than a larger one that demos well.",
  ],

  /* Hero character assets. Both live under public/ and are fetched at runtime,
     so anything here is publicly downloadable — see CLAUDE.md §6.4. */
  character: {
    model: "/models/cyberpunk-character-dip.glb",
    hdr: "/models/char_enviorment.hdr",
  },

  availability:
    "Open to frontend and full-stack work. Send a line about the project and I'll reply within a couple of days.",

  /* Drop a PDF in public/ and point this at it (e.g. "/shahriar-islam-dip.pdf").
     Empty → the hero renders no résumé link rather than a dead one. */
  resumeUrl: "",

  /* §5.2 — 4 anchors max, plus the accent CTA below. */
  nav: [
    { label: "About", href: "#about" },
    { label: "Stack", href: "#stack" },
    { label: "Work", href: "#work" },
    { label: "Experience", href: "#experience" },
  ] satisfies NavItem[],

  cta: { label: "Let's talk", href: "#contact" } satisfies NavItem,

  /* Real profiles. `handle` is the short display label the Contact rows show
     next to the platform name; Nav and Footer use `label` only. */
  socials: [
    {
      label: "GitHub",
      short: "GH",
      url: "https://github.com/Eldorado10",
      handle: "Eldorado10",
    },
    {
      label: "LinkedIn",
      short: "IN",
      url: "https://www.linkedin.com/in/mr-eldorado-536900229/",
      handle: "mr-eldorado",
    },
    {
      label: "Fiverr",
      short: "FV",
      url: "https://www.fiverr.com/shahriardev",
      handle: "shahriardev",
    },
  ] satisfies Social[],
} as const;
