/// <reference types="vite/client" />

/**
 * Typed so `import.meta.env` is not `any`. Every VITE_* value ships to the
 * browser — never put a secret here (CLAUDE.md §1).
 */
interface ImportMetaEnv {
  /** Form POST target. Absent → the contact form is not rendered. */
  readonly VITE_CONTACT_ENDPOINT?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
