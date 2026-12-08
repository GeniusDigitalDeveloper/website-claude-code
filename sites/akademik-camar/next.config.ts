import type { NextConfig } from "next";

// Dihoskan di domain sedia ada: https://permatacamar.org/akademik (Firebase Hosting site "permata-camar").
// Tukar NEXT_PUBLIC_BASE_PATH jika mahu laluan lain (kosong = akar domain).
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? ""; // akar domain akademik.permatacamar.org

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  trailingSlash: false,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};

export default nextConfig;
