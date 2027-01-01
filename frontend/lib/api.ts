/**
 * Client for the Prelegal API.
 *
 * The base URL is empty in a production build, because FastAPI serves these
 * static files and the API from the same origin.
 */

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

async function getJson<T>(path: string): Promise<T> {
  const response = await fetch(`${BASE_URL}/api${path}`);
  if (!response.ok) {
    throw new Error(`GET /api${path} failed with ${response.status}`);
  }
  return (await response.json()) as T;
}

export const fetchCatalog = () => getJson<CatalogEntry[]>("/catalog");

export const fetchTemplate = (slug: string) => getJson<Template>(`/templates/${slug}`);
