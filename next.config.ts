import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  reactStrictMode: true,
  poweredByHeader: false,
  output: "standalone",
  experimental: {
    agentUpgrade: "security",
  },
};

export default nextConfig;
