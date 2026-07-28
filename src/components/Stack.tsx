/**
 * Stack — what you actually build with. Data from data/stack.ts.
 *
 * Content : grouped (Frontend / Backend / Database / Tools). Name + icon only —
 *           no invented percentage bars or "95% proficient" ratings.
 * Layout  : editorial two-column. Left rail holds the group index, an oversized
 *           ghost label and the count; it sticks while its own items scroll
 *           past on the right. Single column below 768px, nothing sticks.
 * Motion  : per-item entrance + the rail rule drawing ride the shared
 *           [data-reveal] observer; the plates then breathe on an ambient loop
 *           (see .stack-item / .stack-plate in index.css). Hover lifts the
 *           icon plate only.
 */
import type { CSSProperties } from "react";
import { stack } from "../data/stack";

export function Stack() {
  return (
    <section
      id="stack"
      aria-labelledby="stack-title"
      className="container-page section-y border-t border-line"
    >
      <div data-reveal className="flex flex-wrap items-end justify-between gap-6">
        <h2 id="stack-title" className="text-h2">
          Stack
        </h2>
        <p className="max-w-[34ch] text-body text-muted">
          The tools I reach for by default — everything here has shipped to
          production, not just a tutorial.
        </p>
      </div>

      <div className="mt-16 md:mt-24">
        {stack.map((group, groupIndex) => (
          <div
            key={group.title}
            className="grid gap-8 border-t border-line py-12 first:border-t-0 last:pb-0 md:grid-cols-[minmax(0,17rem)_1fr] md:gap-16 md:py-16"
          >
            <div className="md:sticky md:top-28 md:self-start">
              <span className="font-mono text-xs tracking-[0.3em] text-accent tabular-nums">
                {String(groupIndex + 1).padStart(2, "0")}
              </span>

              <h3 className="mt-3 font-display text-4xl leading-[0.95] font-extrabold tracking-[-0.03em] text-muted/45 uppercase sm:text-5xl lg:text-6xl">
                {group.title}
              </h3>

              <span
                aria-hidden="true"
                data-reveal
                className="stack-rule mt-5 block h-px w-14 origin-left bg-accent"
              />

              <p className="mt-4 text-xs tracking-[0.2em] text-muted/70 uppercase">
                {group.items.length} tools
              </p>
            </div>

            <ul className="flex flex-wrap gap-x-8 gap-y-8 md:gap-x-10 md:pt-2">
              {group.items.map((item, i) => (
                <li
                  key={item.name}
                  data-reveal
                  style={{ "--i": Math.min(i, 9) } as CSSProperties}
                  className="stack-item group flex items-center gap-3.5"
                >
                  <span className="stack-plate grid size-12 shrink-0 place-items-center rounded-(--radius) border border-line bg-surface/60 transition duration-300 ease-(--ease-out) group-hover:border-accent/50 group-hover:bg-surface motion-safe:group-hover:-translate-y-1 motion-reduce:transition-none">
                    <img
                      src={item.icon}
                      alt=""
                      width={28}
                      height={28}
                      loading="lazy"
                      decoding="async"
                      className="size-7 object-contain transition-transform duration-300 ease-(--ease-out) motion-safe:group-hover:scale-110 motion-reduce:transition-none"
                    />
                  </span>

                  <span className="text-sm whitespace-nowrap transition-colors duration-300 group-hover:text-accent motion-reduce:transition-none">
                    {item.name}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
