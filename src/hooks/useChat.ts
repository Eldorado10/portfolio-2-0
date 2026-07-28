/**
 * useChat — one conversation against /api/chat. Extracted from the old
 * ChatAssistant so the floating panel and the embedded Contact chat can each
 * own an independent thread while sharing the send/retry logic.
 *
 * A failed send never drops the typed history — the same contract the old
 * component had (§5.8 spirit).
 */
import { useState } from "react";

export type Message = { role: "user" | "assistant"; content: string };
export type ChatState = "idle" | "typing" | "failed";

export function useChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [state, setState] = useState<ChatState>("idle");

  const send = async (history: Message[]) => {
    setMessages(history);
    setState("typing");
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: history }),
      });
      const body = (await response.json()) as { reply?: string; error?: string };
      if (!response.ok || !body.reply) throw new Error(body.error);
      setMessages([...history, { role: "assistant", content: body.reply }]);
      setState("idle");
    } catch {
      setState("failed");
    }
  };

  const submit = () => {
    const content = draft.trim();
    if (!content || state === "typing") return;
    setDraft("");
    void send([...messages, { role: "user", content }]);
  };

  const ask = (content: string) => {
    if (state !== "typing") void send([...messages, { role: "user", content }]);
  };

  const retry = () => void send(messages);

  return { messages, draft, setDraft, state, submit, ask, retry };
}
