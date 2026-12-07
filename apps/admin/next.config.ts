import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ["@linooks/ui", "@linooks/contracts"],
};

export default nextConfig;
