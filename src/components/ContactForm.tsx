/**
 * ContactForm — the 3-field form from §5.8. Rendered only when an endpoint is
 * configured, so `endpoint` arrives as a proven string rather than a maybe.
 *
 * Validation runs on blur and again on submit. On submit the first invalid
 * field takes focus, so a keyboard user is put exactly where the problem is
 * instead of having to hunt for the red text.
 *
 * A failed send never clears the values — retyping a long message because the
 * network blipped is the worst outcome this component can produce.
 */
import { useState, type ChangeEvent, type FocusEvent, type FormEvent } from "react";

const FIELDS = ["name", "email", "message"] as const;
type FieldName = (typeof FIELDS)[number];
type Values = Record<FieldName, string>;
type Errors = Partial<Record<FieldName, string>>;

const EMPTY: Values = { name: "", email: "", message: "" };
const MIN_MESSAGE = 20;

/** Deliberately loose — an address is only ever proven by delivering to it. */
const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validate(values: Values): Errors {
  const errors: Errors = {};

  if (!values.name.trim()) {
    errors.name = "Please add your name.";
  }

  const email = values.email.trim();
  if (!email) {
    errors.email = "An email address is required, or I can't reply.";
  } else if (!EMAIL_SHAPE.test(email)) {
    errors.email = "That doesn't look like an email address.";
  }

  const message = values.message.trim();
  if (!message) {
    errors.message = "Please write a message.";
  } else if (message.length < MIN_MESSAGE) {
    const short = MIN_MESSAGE - message.length;
    errors.message = `A little more detail — ${short} more character${short === 1 ? "" : "s"}.`;
  }

  return errors;
}

export function ContactForm({ endpoint }: { endpoint: string }) {
  const [values, setValues] = useState<Values>(EMPTY);
  const [errors, setErrors] = useState<Errors>({});
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({});
  const [status, setStatus] = useState<"idle" | "pending" | "sent" | "failed">("idle");

  const onChange = (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const name = event.target.name as FieldName;
    const next = { ...values, [name]: event.target.value };
    setValues(next);
    // Only clear a message already on screen. Do not start complaining about a
    // field the moment someone begins typing into it.
    if (touched[name]) setErrors(validate(next));
  };

  const onBlur = (event: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const name = event.target.name as FieldName;
    setTouched({ ...touched, [name]: true });
    setErrors(validate(values));
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;

    const nextErrors = validate(values);
    setErrors(nextErrors);
    setTouched({ name: true, email: true, message: true });

    const firstInvalid = FIELDS.find((field) => nextErrors[field]);
    if (firstInvalid) {
      const element = form.elements.namedItem(firstInvalid);
      if (element instanceof HTMLElement) element.focus();
      return;
    }

    // Honeypot: a person never sees this field. Report success without sending,
    // so the bot learns nothing from the response.
    const honeypot = form.elements.namedItem("company");
    if (honeypot instanceof HTMLInputElement && honeypot.value) {
      setStatus("sent");
      return;
    }

    setStatus("pending");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(values),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      setStatus("sent");
    } catch {
      setStatus("failed");
    }
  };

  if (status === "sent") {
    return (
      <div
        role="status"
        className="flex flex-col justify-center rounded-(--radius) border border-line bg-surface p-8"
      >
        <h3 className="text-h3">Message sent.</h3>
        <p className="mt-3 text-body text-muted">
          Thanks — I'll reply to <span className="text-text">{values.email}</span>{" "}
          within a couple of days.
        </p>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={onSubmit} data-reveal className="[--i:1]">
      <Field
        name="name"
        label="Name"
        value={values.name}
        error={touched.name ? errors.name : undefined}
        onChange={onChange}
        onBlur={onBlur}
        autoComplete="name"
      />

      <Field
        name="email"
        label="Email"
        type="email"
        value={values.email}
        error={touched.email ? errors.email : undefined}
        onChange={onChange}
        onBlur={onBlur}
        autoComplete="email"
      />

      <Field
        name="message"
        label="Message"
        multiline
        value={values.message}
        error={touched.message ? errors.message : undefined}
        onChange={onChange}
        onBlur={onBlur}
      />

      {/* Honeypot. Positioned off-screen rather than display:none so naive bots
          still find and fill it; the wrapper takes it out of the accessibility
          tree and tabIndex -1 takes it out of the tab order. */}
      <div aria-hidden="true" className="absolute left-[-9999px] w-px">
        <label htmlFor="company">Company</label>
        <input
          id="company"
          name="company"
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <button
        type="submit"
        disabled={status === "pending"}
        className="mt-8 inline-flex items-center gap-3 rounded-(--radius) bg-accent px-6 py-3 text-bg transition-opacity duration-200 ease-(--ease-out) hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {status === "pending" && (
          <span
            aria-hidden="true"
            className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
          />
        )}
        {status === "pending" ? "Sending…" : "Send message"}
      </button>

      {/* Announced without stealing focus from the button. */}
      <p aria-live="polite" className="mt-4 text-sm text-accent">
        {status === "failed" &&
          "That didn't send — check your connection and try again. Nothing you typed was lost."}
      </p>
    </form>
  );
}

type FieldProps = {
  name: FieldName;
  label: string;
  value: string;
  error?: string;
  onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  onBlur: (event: FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  type?: string;
  multiline?: boolean;
  autoComplete?: string;
};

function Field({
  name,
  label,
  value,
  error,
  onChange,
  onBlur,
  type = "text",
  multiline = false,
  autoComplete,
}: FieldProps) {
  const errorId = `${name}-error`;
  // --color-line is the section-divider token and lands at ~1.3:1 on the page
  // background — invisible as a control boundary. muted/60 clears the 3:1 that
  // WCAG 1.4.11 asks of an input's edge. No `outline-none` here: the global
  // :focus-visible ring in index.css is the focus indicator, and the border
  // colour is only a secondary cue.
  const className = `mt-2 w-full rounded-(--radius) border bg-surface px-4 py-3 text-body transition-colors duration-200 ease-(--ease-out) focus-visible:border-accent ${
    error ? "border-accent" : "border-muted/60"
  }`;
  const shared = {
    id: name,
    name,
    value,
    onChange,
    onBlur,
    autoComplete,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? errorId : undefined,
  };

  return (
    <div className="mt-6 first:mt-0">
      <label htmlFor={name} className="text-sm text-muted">
        {label}
      </label>

      {multiline ? (
        <textarea {...shared} rows={5} className={`${className} resize-y`} />
      ) : (
        <input {...shared} type={type} className={className} />
      )}

      {error && (
        <p id={errorId} className="mt-2 text-sm text-accent">
          {error}
        </p>
      )}
    </div>
  );
}
