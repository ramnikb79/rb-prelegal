"use client";

import { useEffect, useRef, useState } from "react";
import { buttonBase } from "@/components/ui";
import type { ChatMessage } from "@/lib/chat";

type Props = {
  messages: ChatMessage[];
  sending: boolean;
  error: string | null;
  onSend: (message: string) => void;
};

export default function MndaChat({ messages, sending, error, onSend }: Props) {
  const [draft, setDraft] = useState("");
  const endOfMessages = useRef<HTMLDivElement>(null);

  // Keep the newest message in view as the conversation grows.
  useEffect(() => {
    endOfMessages.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const send = () => {
    const message = draft.trim();
    if (!message || sending) return;
    onSend(message);
    setDraft("");
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
        <ul className="flex flex-col gap-3">
          {messages.map((message, index) => (
            <Bubble key={index} message={message} />
          ))}
          {sending && <Thinking />}
        </ul>
        {error && <ErrorNote message={error} />}
        <div ref={endOfMessages} />
      </div>

      <div className="shrink-0 border-t border-slate-200 p-4">
        <div className="flex items-end gap-2">
          <textarea
            className="max-h-36 min-h-11 flex-1 resize-none rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-navy shadow-xs transition placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/25 focus:outline-none"
            rows={1}
            placeholder="Tell the assistant about your agreement…"
            aria-label="Message the assistant"
            value={draft}
            disabled={sending}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              // Enter sends; Shift+Enter starts a new line.
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
          />
          <button
            type="button"
            onClick={send}
            disabled={sending || !draft.trim()}
            className={`${buttonBase} bg-plum text-white hover:brightness-110 focus-visible:ring-plum`}
          >
            Send
          </button>
        </div>
        <p className="mt-2 text-xs text-muted">
          The assistant fills the agreement as you talk. Check the fields before you download.
        </p>
      </div>
    </div>
  );
}

function Bubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === "user";
  return (
    <li className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap ${
          isUser
            ? "rounded-br-sm bg-brand text-white"
            : "rounded-bl-sm bg-slate-100 text-navy"
        }`}
      >
        {message.content}
      </div>
    </li>
  );
}

function Thinking() {
  return (
    <li className="flex justify-start">
      <div className="rounded-2xl rounded-bl-sm bg-slate-100 px-4 py-2.5 text-sm text-muted">
        <span className="sr-only">The assistant is replying</span>
        <span aria-hidden="true">Thinking…</span>
      </div>
    </li>
  );
}

function ErrorNote({ message }: { message: string }) {
  return (
    <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">
      {message} Try sending your message again.
    </p>
  );
}
