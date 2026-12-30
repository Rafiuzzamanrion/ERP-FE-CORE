import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

import { publicEnv } from "./src/lib/env";

const isDev = process.env.NODE_ENV === "development";
const api = new URL(publicEnv.NEXT_PUBLIC_API_URL).origin;
const socket = new URL(publicEnv.NEXT_PUBLIC_SOCKET_URL).origin;
// Against a local API, employee documents come from the local file server.
const isLocal = ["localhost", "127.0.0.1"].includes(new URL(api).hostname);
const files = [
  "https://res.cloudinary.com",
  "https://*.backblazeb2.com",
  ...(isLocal ? ["http://127.0.0.1:*"] : []),
];

const csp = [
  "default-src 'self'",
  // Next.js starts the page with inline scripts. Development also needs eval.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob: ${files.join(" ")}`,
  "font-src 'self'",
  `connect-src 'self' ${api} ${socket} ${socket.replace(/^http/, "ws")} ${files.join(" ")}`,
  // The preview of a PDF.
  `frame-src 'self' ${files.join(" ")}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  output: "standalone",
  typedRoutes: true,
  poweredByHeader: false,
  // The rules for agents are in CLAUDE.md.
  agentRules: false,
  experimental: { agentUpgrade: false },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "**.backblazeb2.com" },
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          ...(isDev
            ? []
            : [
                {
                  key: "Strict-Transport-Security",
                  value: "max-age=63072000; includeSubDomains",
                },
              ]),
        ],
      },
    ];
  },
};

export default createNextIntlPlugin("./src/i18n/request.ts")(nextConfig);
