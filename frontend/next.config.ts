import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // A single static page: export it and serve it from Cloudflare Workers static assets.
  output: "export",
  images: { unoptimized: true },
};

export default nextConfig;
