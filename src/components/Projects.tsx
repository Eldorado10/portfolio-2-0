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
import { projects } from "../data/projects";
import { ProjectCard } from "./ProjectCard";

export function Projects() {
  if (projects.length === 0) return null;

  const featured = projects.slice(0, 2);
  const rest = projects.slice(2);

  return (
    <section
      id="work"
      aria-labelledby="work-title"
      className="container-page section-y border-t border-line"
    >
      <h2 id="work-title" data-reveal className="text-h2">
        Selected work
      </h2>

      <div className="mt-16 space-y-24">
        {featured.map((project, i) => (
          <ProjectCard
            key={project.slug}
            project={project}
            featured
            flip={i % 2 === 1}
          />
        ))}
      </div>

      {rest.length > 0 && (
        <div className="mt-24 grid gap-12 md:grid-cols-2 md:gap-x-10">
          {rest.map((project) => (
            <ProjectCard key={project.slug} project={project} />
          ))}
        </div>
      )}
    </section>
  );
}
