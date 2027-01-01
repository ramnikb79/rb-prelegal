/**
 * Client for the Prelegal API.
 *
 * The base URL is empty in a production build, because FastAPI serves these
 * static files and the API from the same origin.
 */

import type { AiFields, ChatMessage } from "@/lib/chat";

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "";

export type CatalogEntry = {
  slug: string;
  name: string;
  description: string;
  available: boolean;
};

export type Template = {
  slug: string;
  name: string;
  markdown: string;
};

export type ChatReply = {
  reply: string;
  fields: AiFields;
};

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${BASE_URL}/api${path}`);
  if (!response.ok) {
    throw new Error(`GET /api${path} failed with ${response.status}`);
  }
  return (await response.json()) as T;
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(`${BASE_URL}/api${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(`POST /api${path} failed with ${response.status}`);
  }
  return (await response.json()) as T;
}

export const fetchCatalog = () => getJson<CatalogEntry[]>("/catalog");

export const fetchTemplate = (slug: string) => getJson<Template>(`/templates/${slug}`);

/** Sends the whole conversation and the draft: the API keeps no state of its own. */
export const sendChat = (messages: ChatMessage[], fields: AiFields) =>
  postJson<ChatReply>("/chat/mutual-nda", { messages, fields });
