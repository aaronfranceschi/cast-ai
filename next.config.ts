import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /** Hide the floating dev “N” badge in development (errors still surface in the overlay). */
  devIndicators: false,
};

export default nextConfig;
