import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Dev : tester sur le téléphone via l'IP du réseau local (sinon le JS est bloqué, rien ne réagit).
  allowedDevOrigins: ["10.*.*.*", "192.168.*.*", "172.*.*.*"],
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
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

export default nextConfig;
