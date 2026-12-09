import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const nextConfig: NextConfig = {
  // Dev : tester sur le téléphone via l'IP du réseau local (sinon le JS est bloqué, rien ne réagit).
  allowedDevOrigins: ["10.*.*.*", "192.168.*.*", "172.*.*.*"],
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  images: {
    // Couvertures du catalogue de livres (module Lecture) : Google Books, Open Library en secours.
    remotePatterns: [
      { protocol: "https", hostname: "books.google.com", pathname: "/books/**" },
      { protocol: "https", hostname: "books.googleusercontent.com", pathname: "/**" },
      { protocol: "https", hostname: "covers.openlibrary.org", pathname: "/b/id/**" },
    ],
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

export default withNextIntl(nextConfig);
