/**
 * Footer — closing line, socials, year, "built with" credit.
 * No newsletter, no sitemap columns, no back-to-top duplicate of the nav.
 */
import { config } from "../config";

export function Footer() {
  return (
    <footer className="container-page border-t border-line py-10">
      <div className="flex flex-col gap-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <p>
          © {new Date().getFullYear()} {config.name}
        </p>

        {config.socials.length > 0 && (
          <ul className="flex flex-wrap gap-6">
            {config.socials.map((social) => (
              <li key={social.url}>
                <a
                  href={social.url}
                  target="_blank"
                  rel="noreferrer"
                  className="transition-colors duration-200 ease-(--ease-out) hover:text-text"
                >
                  {social.label}
                </a>
              </li>
            ))}
          </ul>
        )}

        <p>Built with React, Three.js and GSAP.</p>
      </div>
    </footer>
  );
}
