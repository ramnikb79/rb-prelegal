import type { NextConfig } from "next";

/**
 * The frontend is exported as static files and served by FastAPI on :8000, so
 * the API is same-origin in production. `next dev` runs on :3000 and talks to
 * the backend across origins, which the backend allows via CORS.
 *
 * Cache Components and Partial Prefetching are not supported with
 * `output: "export"`, so both stay off and data is fetched in the browser.
 */
const apiBaseUrl =
  process.env.NEXT_PUBLIC_API_BASE_URL ??
  (process.env.NODE_ENV === "development" ? "http://localhost:8000" : "");

const nextConfig: NextConfig = {
  output: "export",
  env: { NEXT_PUBLIC_API_BASE_URL: apiBaseUrl },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
