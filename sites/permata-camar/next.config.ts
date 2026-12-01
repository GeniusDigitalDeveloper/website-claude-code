import type { NextConfig } from "next";

// Static export → Firebase Hosting (folder `out/`)
const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
