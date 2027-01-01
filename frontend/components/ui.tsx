"use client";

import type { ReactNode } from "react";

export const inputClass =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-navy shadow-xs transition " +
  "placeholder:text-muted focus:border-brand focus:ring-2 focus:ring-brand/25 focus:outline-none";

export const buttonBase =
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition " +
  "focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:opacity-50";

/**
 * A titled pane that scrolls its own body, so both columns stay in view.
 *
 * Pass `scroll={false}` when the content scrolls part of itself, as the chat
 * does to keep its composer pinned to the bottom.
 */
export function Panel({
  title,
  subtitle,
  scroll = true,
  children,
}: {
  title: string;
  subtitle: string;
  scroll?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <header className="border-b border-slate-200 px-6 py-4">
        <h2 className="text-sm font-semibold tracking-wide text-navy uppercase">{title}</h2>
        <p className="mt-0.5 text-sm text-muted">{subtitle}</p>
      </header>
      <div className={`min-h-0 flex-1 ${scroll ? "overflow-y-auto" : "overflow-hidden"}`}>
        {children}
      </div>
    </section>
  );
}

export function SectionHeading({ children }: { children: ReactNode }) {
  return (
    <h3 className="flex items-center gap-3 text-xs font-bold tracking-widest text-navy uppercase">
      <span className="h-4 w-1 rounded-full bg-gold" aria-hidden="true" />
      {children}
    </h3>
  );
}

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-navy">{label}</span>
      {children}
      {hint && !error && <span className="text-xs text-muted">{hint}</span>}
      {error && <span className="text-xs font-medium text-red-600">{error}</span>}
    </label>
  );
}
