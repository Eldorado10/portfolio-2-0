/**
 * BotMark — the assistant's face mark. Pure geometry (a rounded head, an
 * antenna and two glowing eyes), sized by `className`, coloured by the current
 * text colour so it inherits --color-accent wherever it sits.
 */
export function BotMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="4" y="7.5" width="16" height="11" rx="4.5" />
      <path d="M12 3.4V7.5" />
      <circle cx="12" cy="2.6" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="9.3" cy="13" r="1.3" fill="currentColor" stroke="none" />
      <circle cx="14.7" cy="13" r="1.3" fill="currentColor" stroke="none" />
    </svg>
  );
}
