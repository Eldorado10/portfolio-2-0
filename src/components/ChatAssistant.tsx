/**
 * ChatAssistant — the floating "Console" assistant (design 1a).
 *
 * The launcher is a bot-logo beacon (no more "Ask Shahriar" text); the open
 * panel is a compact dev-tool: bot avatar + live status in the header, an
 * avatar beside every reply, mono suggestion chips, blinking typing dots.
 *
 * Conversation logic lives in useChat so this panel and the embedded Contact
 * chat each own an independent thread while sharing send/retry.
 */
import { useEffect, useRef, type KeyboardEvent } from "react";
import { useChat } from "../hooks/useChat";
import { BotMark } from "./BotMark";

const suggestions = [
  "What does Shahriar build?",
  "Which technologies does he use?",
  "Is Shahriar available for work?",
];

function SendIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      width={17}
      height={17}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export function ChatAssistant({
  open,
  onOpen,
  onClose,
}: {
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const { messages, draft, setDraft, state, submit, ask, retry } = useChat();

  useEffect(() => {
    if (open && !dialog.current?.open) {
      dialog.current?.showModal();
      input.current?.focus();
    } else if (!open && dialog.current?.open) {
      dialog.current.close();
    }
  }, [open]);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [messages, state]);

  return (
    <>
      {/* Launcher — a bot-logo beacon with an expanding ring. */}
      <button
        type="button"
        onClick={onOpen}
        aria-label="Open Shahriar's portfolio assistant"
        hidden={open}
        className="group fixed right-5 bottom-5 z-40 grid size-16 place-items-center sm:right-7 sm:bottom-7"
      >
        <span
          aria-hidden="true"
          className="bot-ring absolute inset-0 rounded-full border border-accent motion-reduce:hidden"
        />
        <span className="relative grid size-16 place-items-center rounded-full border border-accent bg-surface text-accent shadow-[0_0_24px_-4px_color-mix(in_oklab,var(--color-accent)_60%,transparent)] transition-transform duration-200 ease-(--ease-out) group-hover:scale-105 motion-reduce:transition-none">
          <BotMark className="size-8" />
        </span>
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="chat-title"
        onCancel={onClose}
        onClose={onClose}
        className="fixed inset-auto bottom-0 left-0 m-0 h-[min(88dvh,46rem)] w-full max-w-none flex-col overflow-hidden rounded-t-(--radius) border border-line bg-surface p-0 text-text shadow-2xl backdrop:bg-bg/80 open:flex sm:right-6 sm:bottom-6 sm:left-auto sm:h-[min(80dvh,42rem)] sm:w-[min(26.25rem,calc(100vw-3rem))] sm:rounded-(--radius)"
      >
        <header className="flex items-center gap-3 border-b border-line px-5 py-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-line-strong bg-bg text-accent shadow-[0_0_20px_-6px_color-mix(in_oklab,var(--color-accent)_60%,transparent)]">
            <BotMark className="size-6" />
          </span>
          <div className="flex-1">
            <h2 id="chat-title" className="font-display text-base font-bold text-text">
              Assistant
            </h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted">
              <span className="size-1.5 rounded-full bg-online shadow-[0_0_8px_var(--color-online)]" />
              Here to guide you
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat"
            className="grid size-9 shrink-0 place-items-center rounded-lg border border-line text-2xl text-muted transition-colors hover:border-accent hover:text-text motion-reduce:transition-none"
          >
            ×
          </button>
        </header>

        <div
          ref={log}
          role="log"
          aria-live="polite"
          aria-relevant="additions"
          className="flex-1 space-y-4 overflow-y-auto px-5 py-5"
        >
          {messages.length === 0 && (
            <>
              <div className="flex items-start gap-2.5">
                <BotAvatar />
                <p className="max-w-[82%] rounded-xl border border-line bg-bg px-3.5 py-2.5 text-sm leading-relaxed text-text">
                  Hi — ask me about Shahriar's work, skills, or availability.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 pl-[2.375rem]">
                {suggestions.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => ask(suggestion)}
                    className="rounded-lg border border-line px-3 py-1.5 text-left font-mono text-xs text-muted transition-colors hover:border-accent hover:text-text motion-reduce:transition-none"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </>
          )}

          {messages.map((message, index) =>
            message.role === "assistant" ? (
              <div key={`a-${index}`} className="flex items-start gap-2.5">
                <BotAvatar />
                <p className="max-w-[82%] whitespace-pre-wrap rounded-xl border border-line bg-bg px-3.5 py-2.5 text-sm leading-relaxed text-text">
                  {message.content}
                </p>
              </div>
            ) : (
              <p
                key={`u-${index}`}
                className="ml-auto w-fit max-w-[80%] whitespace-pre-wrap rounded-xl bg-accent px-3.5 py-2.5 text-sm font-medium leading-relaxed text-bg"
              >
                {message.content}
              </p>
            ),
          )}

          {state === "typing" && (
            <div role="status" className="flex items-center gap-2.5">
              <BotAvatar />
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-bg px-4 py-3.5">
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
          className="flex items-center gap-2.5 border-t border-line p-4"
        >
          <label htmlFor="chat-message" className="sr-only">
            Message
          </label>
          <textarea
            ref={input}
            id="chat-message"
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
            placeholder="Ask a question…"
            disabled={state === "typing"}
            className="max-h-28 min-h-11 flex-1 resize-none rounded-lg border border-line-strong bg-bg px-3.5 py-2.5 text-sm text-text placeholder:text-faint focus-visible:border-accent disabled:opacity-60"
          />
          <button
            type="submit"
            aria-label="Send message"
            disabled={!draft.trim() || state === "typing"}
            className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-bg transition-colors hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:transition-none"
          >
            <SendIcon />
          </button>
        </form>
      </dialog>
    </>
  );
}

function BotAvatar() {
  return (
    <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-lg border border-line-strong bg-bg text-accent">
      <BotMark className="size-[15px]" />
    </span>
  );
}
