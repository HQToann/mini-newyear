import type { NextConfig } from "next";

const internalApiUrl =
  process.env.INTERNAL_API_URL || "http://backend:8000/api/v1";

const nextConfig: NextConfig = {
  // Giu nguyen dau gach cheo cuoi cho API Django DRF khi rewrite
  skipTrailingSlashRedirect: true,
  images: {
    unoptimized: true,
  },
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*/",
        destination: `${internalApiUrl}/:path*/`,
      },
      {
        source: "/api/v1/:path*",
        destination: `${internalApiUrl}/:path*`,
      },
    ];
  },
};

export default nextConfig;