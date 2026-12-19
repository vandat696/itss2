import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const config: NextConfig = {
  experimental: { serverActions: { bodySizeLimit: "7mb" } },
  poweredByHeader: false,
  async rewrites() {
    return { beforeFiles: [{ source: "/gioi-thieu", destination: "/landing/index.html" }] };
  },
};
export default createNextIntlPlugin()(config);
