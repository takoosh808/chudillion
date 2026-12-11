import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    const dev = process.env.NODE_ENV !== "production";
    // shortcut: 'unsafe-inline' scripts because Next's inline bootstrap needs it; nonces would force every page dynamic. Upgrade if pages go dynamic anyway.
    // Vercel's preview toolbar (comments, feedback) needs these hosts. Only previews; production stays locked down.
    const v = process.env.VERCEL_ENV === "preview" ? " https://vercel.live" : "";
    const csp = [
      "default-src 'self'", `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}${v}`, `style-src 'self' 'unsafe-inline'${v}`,
      `img-src 'self' data: blob:${v ? " https://vercel.live https://vercel.com" : ""}`, `font-src 'self'${v ? " https://vercel.live https://assets.vercel.com" : ""}`,
      `connect-src 'self'${v ? " https://vercel.live wss://ws-us3.pusher.com https://sockjs-us3.pusher.com" : ""}`,
      ...(v ? ["frame-src https://vercel.live"] : []),
      "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
      ...(dev ? [] : ["upgrade-insecure-requests"]),
    ].join("; ");
    return [{
      source: "/:path*",
      headers: [
        { key: "Content-Security-Policy", value: csp },
        { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
        { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
      ],
    }];
  },
  cacheComponents: true,
  partialPrefetching: true,
};

export default nextConfig;
