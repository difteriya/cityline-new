import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import path from "node:path";
const config: NextConfig = {
  outputFileTracingRoot: path.resolve(process.cwd(), "../.."),
  distDir: process.env.CITYLINE_BUILD_DIR || ".next",
  experimental: {globalNotFound:true},
  htmlLimitedBots: /.*/,
  transpilePackages: ["@difcms/page-renderer"],
  poweredByHeader: false,
  async rewrites() {
    const base=process.env.CITYLINE_CMS_ORIGIN;
    if(!base)return [];
    const origin=new URL(base);
    if(!['http:','https:'].includes(origin.protocol)||origin.username||origin.password||origin.pathname!=='/'||origin.search||origin.hash)
      throw Error('Invalid CMS media origin');
    // Only public registered uploads are proxied; admin/upload endpoints stay private to the CMS host.
    return [{source:'/api/v1/media/files/:file([0-9a-f-]{36}\\.[a-z0-9]+)',destination:`${origin.origin}/api/v1/media/files/:file`}];
  },
  webpack(config) {
    config.resolve.modules = [
      ...(config.resolve.modules ?? []),
      path.join(process.cwd(), "node_modules"),
    ];
    return config;
  },
  async redirects() {
    return [
      { source: "/", destination: "/az", permanent: true },
      { source: "/home-three", destination: "/az", permanent: true },
      ...["tarif", "xidmetlerimiz", "uncategorized"].map((group) => ({
        source: `/${group}/:slug`,
        destination: `/az/${group}/:slug`,
        permanent: true,
      })),
      ...[
        "tarifler",
        "xidmetler",
        "about-us",
        "elaqe",
        "blog",
        "kampaniyalar",
        "texniki-isler",
        "biznes",
      ].map((path) => ({
        source: `/${path}`,
        destination: `/az/${path}`,
        permanent: true,
      })),
    ];
  },
};
export default createNextIntlPlugin("./src/i18n/request.ts")(config);
