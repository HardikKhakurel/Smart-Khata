import type { NextConfig } from "next";

// Smart Khata is fully per-user and dynamic, so Cache Components stays off.
const nextConfig: NextConfig = {
  experimental: {
    serverActions: { bodySizeLimit: "4.5mb" }, // receipt photos and logos
  },
  // SQL migrations are read from /db at runtime; ship them with the server functions.
  outputFileTracingIncludes: { "/**/*": ["./db/**/*"] },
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
