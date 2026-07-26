import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // В каталоге выше лежит чужой package-lock.json — фиксируем корень трассировки на проекте.
  outputFileTracingRoot: path.join(process.cwd()),
  experimental: {
    serverActions: {
      bodySizeLimit: "25mb",
    },
  },
};

export default nextConfig;
