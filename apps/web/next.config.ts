import path from "node:path";
import type { NextConfig } from "next";

const monorepoRoot = path.join(__dirname, "../..");

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ["@linooks/ui"],
  outputFileTracingRoot: monorepoRoot,
  webpack: (config) => {
    // @linooks/contracts `type: module` ama dist içi importları uzantısız.
    config.module.rules.push({
      test: /\.js$/,
      include: path.join(monorepoRoot, "packages/contracts/dist"),
      resolve: { fullySpecified: false },
    });
    return config;
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
