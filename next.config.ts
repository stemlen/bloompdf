import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "export",
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      { protocol: "https", hostname: "stemlen.com" },
      { protocol: "https", hostname: "fairlx.com" },
      { protocol: "https", hostname: "schoolstacker.app" },
    ],
  },
  webpack: (config, { isServer, webpack }) => {
    if (!isServer) {
      // Some browser libraries (pptxgenjs) reference Node built-ins behind
      // runtime checks. Strip the "node:" scheme and stub the modules out.
      config.plugins.push(
        new webpack.NormalModuleReplacementPlugin(/^node:/, (resource: { request: string }) => {
          resource.request = resource.request.replace(/^node:/, "");
        })
      );
      config.resolve.fallback = {
        ...(config.resolve.fallback ?? {}),
        fs: false,
        https: false,
        http: false,
        os: false,
        path: false,
        stream: false,
        zlib: false,
        crypto: false,
        "image-size": false,
      };
    }
    return config;
  },
};

export default nextConfig;
