/**
 * Contact — elevated two-part section (design 1a "Console").
 *
 * Left  : the reach-me column — headline, availability, the email as a big
 *         selectable mailto link, and the real socials as tight console rows
 *         (platform name + handle + ↗), driven off config.socials.
 * Right : "Shahriar Is Listening" — a live, embedded assistant thread. It runs
 *         the same useChat contract as the floating panel but keeps its own
 *         history, so a visitor can ask right here without opening the beacon.
 *
 * The mailto route and the socials always stand on their own, so the section is
 * complete even if the chat backend is down.
 */
import { useEffect, useRef, type KeyboardEvent } from "react";
import { config } from "../config";
import { useChat } from "../hooks/useChat";
import { BotMark } from "./BotMark";

export function Contact() {
  return (
    <section
      id="contact"
      aria-labelledby="contact-title"
      className="container-page section-y border-t border-line"
    >
      <div className="grid gap-16 lg:grid-cols-[0.92fr_1.08fr] lg:gap-20">
        {/* ---- reach me ---- */}
        <div>
          <span
            data-reveal
            className="font-mono text-xs tracking-[0.28em] text-accent uppercase"
          >
            Contact
          </span>
          <h2
            id="contact-title"
            data-reveal
            className="mt-3.5 text-h2 [--i:1]"
          >
            Have something to build?
          </h2>

          <p data-reveal className="mt-6 max-w-[42ch] text-body text-muted [--i:2]">
            {config.availability}
          </p>

          <a
            href={`mailto:${config.email}`}
            data-reveal
            className="mt-8 inline-block font-display text-h3 font-bold text-accent underline-offset-8 transition-colors duration-200 ease-(--ease-out) hover:underline [--i:3]"
          >
            {config.email}
          </a>

          {config.socials.length > 0 && (
            <ul
              data-reveal
              className="mt-9 border-t border-line [--i:4]"
            >
              {config.socials.map((social) => (
                <li key={social.url}>
                  <a
                    href={social.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex items-center justify-between gap-4 border-b border-line py-4 text-text transition-colors duration-200 ease-(--ease-out) hover:text-accent"
                  >
                    <span className="flex items-baseline gap-3.5">
                      <span className="font-display text-[1.0625rem] font-bold">
                        {social.label}
                      </span>
                      {social.handle && (
                        <span className="font-mono text-xs text-faint">
                          {social.handle}
                        </span>
                      )}
                    </span>
                    <span
                      aria-hidden="true"
                      className="text-muted transition-transform duration-200 ease-(--ease-out) group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-accent motion-reduce:transition-none"
                    >
                      ↗
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* ---- live embedded chat ---- */}
        <ContactChat />
      </div>
    </section>
  );
}

function ContactChat() {
  const log = useRef<HTMLDivElement>(null);
  const { messages, draft, setDraft, state, submit, retry } = useChat();

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [messages, state]);

  return (
    <div
      data-reveal
      className="flex min-h-[27.5rem] flex-col overflow-hidden rounded-xl border border-line bg-surface [--i:1]"
    >
      <div className="border-b border-line px-6 py-5">
        <span className="font-mono text-[0.6875rem] tracking-[0.24em] text-accent uppercase">
          Live
        </span>
        <h3 className="mt-2 font-display text-2xl font-bold text-text">
          Shahriar Is Listening
        </h3>
        <p className="mt-1.5 text-sm text-muted">Go on — have your queries.</p>
      </div>

      <div
        ref={log}
        role="log"
        aria-live="polite"
        aria-relevant="additions"
        className="flex flex-1 flex-col gap-3.5 overflow-y-auto bg-bg px-6 py-5"
      >
        {messages.length === 0 && (
          <div className="flex items-start gap-2.5">
            <ChatAvatar />
            <p className="max-w-[80%] rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm leading-relaxed text-text">
              Hey — ask about Shahriar's work, stack, or availability.
            </p>
          </div>
        )}

        {messages.map((message, index) =>
          message.role === "assistant" ? (
            <div key={`a-${index}`} className="flex items-start gap-2.5">
              <ChatAvatar />
              <p className="max-w-[80%] whitespace-pre-wrap rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm leading-relaxed text-text">
                {message.content}
              </p>
            </div>
          ) : (
            <p
              key={`u-${index}`}
              className="ml-auto w-fit max-w-[78%] whitespace-pre-wrap rounded-xl bg-accent px-3.5 py-2.5 text-sm font-medium leading-relaxed text-bg"
            >
              {message.content}
            </p>
          ),
        )}

        {state === "typing" && (
          <div role="status" className="flex items-center gap-2.5">
            <ChatAvatar />
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-4 py-3.5">
              <span className="bot-dot size-1.5 rounded-full bg-accent" />
              <span className="bot-dot size-1.5 rounded-full bg-accent" />
              <span className="bot-dot size-1.5 rounded-full bg-accent" />
              <span className="sr-only">Assistant is typing</span>
            </span>
          </div>
        )}

        {state === "failed" && (
          <div role="alert" className="rounded-xl border border-accent p-4">
            <p className="text-sm">The assistant is unavailable right now.</p>
            <button
              type="button"
              onClick={retry}
              className="mt-3 min-h-11 rounded-(--radius) bg-accent px-4 py-2 text-sm text-bg"
            >
              Retry
            </button>
          </div>
        )}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        className="flex items-center gap-2.5 border-t border-line bg-surface p-4"
      >
        <label htmlFor="contact-chat-message" className="sr-only">
          Message
        </label>
        <textarea
          id="contact-chat-message"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event: KeyboardEvent<HTMLTextAreaElement>) => {
            if (
              event.key === "Enter" &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
          maxLength={500}
          rows={1}
          placeholder="Type a message…"
          disabled={state === "typing"}
          className="max-h-28 min-h-11 flex-1 resize-none rounded-lg border border-line-strong bg-bg px-3.5 py-2.5 text-sm text-text placeholder:text-faint focus-visible:border-accent disabled:opacity-60"
        />
        <button
          type="submit"
          aria-label="Send message"
          disabled={!draft.trim() || state === "typing"}
          className="grid size-[2.625rem] shrink-0 place-items-center rounded-lg bg-accent text-bg transition-colors hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
        >
          <svg
            viewBox="0 0 24 24"
            width={18}
            height={18}
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </button>
      </form>
    </div>
  );
}

function ChatAvatar() {
  return (
    <span className="mt-0.5 grid size-[1.875rem] shrink-0 place-items-center rounded-lg border border-line-strong bg-surface text-accent">
      <BotMark className="size-[17px]" />
    </span>
  );
}
