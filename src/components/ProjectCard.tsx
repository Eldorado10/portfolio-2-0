import type { Project } from "../data/projects";

type Props = { project: Project; featured?: boolean; flip?: boolean };

/**
 * A card is not a link — the title is. "Live" and "Code" are separate links
 * whose accessible names include the project title. A broken cover falls back
 * to --color-surface rather than a broken-image glyph.
 */
export function ProjectCard({ project, featured = false, flip = false }: Props) {
  const cover = (
    <div
      className={`overflow-hidden rounded-(--radius) border border-line bg-surface transition-colors duration-300 ease-(--ease-out) group-hover:border-accent ${
        featured ? "aspect-16/10" : "aspect-3/2"
      }`}
    >
      <img
        src={project.cover}
        alt={project.coverAlt}
        loading="lazy"
        decoding="async"
        onError={(e) => {
          e.currentTarget.style.display = "none";
        }}
        className="h-full w-full object-cover transition-transform duration-500 ease-(--ease-out) group-hover:scale-[1.03] motion-reduce:transform-none"
      />
    </div>
  );

  const body = (
    <div className={featured ? "flex flex-col justify-center" : "mt-5"}>
      <h3 className="text-h3">
        <a
          href={project.liveUrl ?? project.repoUrl ?? "#work"}
          className="transition-colors duration-200 ease-(--ease-out) hover:text-accent"
        >
          {project.title}
        </a>
      </h3>

      <p className="mt-3 max-w-[52ch] text-body text-muted">{project.problem}</p>
      <p className="mt-2 text-sm text-muted">{project.role}</p>

      <ul className="mt-5 flex flex-wrap gap-2">
        {project.stack.map((tech) => (
          <li
            key={tech}
            className="rounded-(--radius) border border-line px-3 py-1 text-xs text-muted"
          >
            {tech}
          </li>
        ))}
      </ul>

      <div className="mt-6 flex flex-wrap items-center gap-5 text-sm">
        {project.liveUrl ? (
          <a
            href={project.liveUrl}
            target="_blank"
            rel="noreferrer"
            className="text-accent hover:underline"
          >
            Live<span className="sr-only"> site — {project.title}</span>
          </a>
        ) : (
          project.liveNote && (
            <span className="text-muted">{project.liveNote}</span>
          )
        )}

        {project.repoUrl && (
          <a
            href={project.repoUrl}
            target="_blank"
            rel="noreferrer"
            className="text-muted transition-colors duration-200 ease-(--ease-out) hover:text-text"
          >
            Code<span className="sr-only"> repository — {project.title}</span>
          </a>
        )}
      </div>
    </div>
  );

  if (!featured) {
    return (
      <article data-reveal className="group">
        {cover}
        {body}
      </article>
    );
  }

  return (
    <article data-reveal className="group grid gap-10 lg:grid-cols-2 lg:gap-16">
      <div className={flip ? "lg:order-2" : undefined}>{cover}</div>
      {body}
    </article>
  );
}
