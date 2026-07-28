/**
 * Roles, newest first. See §5.7.
 *
 * `outcomes` are results, not duties — "cut LCP from 4.1s to 1.6s", not
 * "responsible for performance".
 */

export type ExperienceEntry = {
  role: string;
  org: string;
  /** e.g. "2023 — Present" */
  period: string;
  outcomes: string[];
};

export const experience: ExperienceEntry[] = [];
