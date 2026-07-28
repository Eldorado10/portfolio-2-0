/**
 * Real shipped work only — 3 to 6 entries. See §5.6.
 *
 * `liveUrl: null` is allowed but then `liveNote` must say why (NDA, internal
 * tool, client took it down). Cover images live in src/assets and are imported,
 * so a missing file fails the build instead of shipping a broken <img>.
 */

export type Project = {
  slug: string;
  title: string;
  /** One line: the problem it solves, not a feature list. */
  problem: string;
  role: string;
  stack: string[];
  cover: string;
  coverAlt: string;
  liveUrl: string | null;
  liveNote?: string;
  repoUrl: string | null;
};

export const projects: Project[] = [];
