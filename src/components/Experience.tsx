/**
 * Experience — vertical timeline. Data from data/experience.ts.
 *
 * Content : role, org, period, 1-2 lines of outcome (shipped X, cut Y by Z).
 * Layout  : single column with a 1px rule and node markers. Do NOT build the
 *           left/right zig-zag timeline — it breaks on mobile and reads worse.
 * Motion  : the rule draws down via scrub as the section passes. That's all.
 */
import { experience } from "../data/experience";

export function Experience() {
  if (experience.length === 0) return null;

  return (
    <section
      id="experience"
      aria-labelledby="experience-title"
      className="container-page section-y border-t border-line"
    >
      <h2 id="experience-title" className="text-h2">
        Experience
      </h2>

      <ol className="mt-14 border-l border-line">
        {experience.map((entry) => (
          <li
            key={`${entry.org}-${entry.period}`}
            className="relative pb-14 pl-8 last:pb-0"
          >
            <span
              aria-hidden="true"
              className="absolute top-2 -left-[4.5px] size-2 rounded-full bg-accent"
            />
            <p className="text-sm text-muted">{entry.period}</p>
            <h3 className="mt-2 text-h3">{entry.role}</h3>
            <p className="mt-1 text-body text-muted">{entry.org}</p>
            <ul className="mt-4 max-w-[58ch] space-y-2 text-body text-muted">
              {entry.outcomes.map((outcome) => (
                <li key={outcome}>{outcome}</li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  );
}
