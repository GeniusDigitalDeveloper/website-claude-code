import type { NextConfig } from "next";
import { writeFileSync } from "node:fs";

// ID binaan unik: aplikasi yang sedang dibuka bandingkan dengan /version.json dan muat semula sendiri bila berbeza.
const buildId = Date.now().toString(36);
writeFileSync(new URL("./public/version.json", import.meta.url), JSON.stringify({ id: buildId, masa: new Date().toISOString() }));

// Dihoskan di domain sedia ada: https://permatacamar.org/akademik (Firebase Hosting site "permata-camar").
// Tukar NEXT_PUBLIC_BASE_PATH jika mahu laluan lain (kosong = akar domain).
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? ""; // akar domain akademik.permatacamar.org

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  trailingSlash: false,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_BASE_PATH: basePath, NEXT_PUBLIC_BUILD_ID: buildId },
};

export default nextConfig;
