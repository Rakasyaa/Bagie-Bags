import type { NextConfig } from "next";

/**
 * URL lama dari prototype HTML (GitHub Pages) diarahkan ke route Next.js
 * agar link yang sudah tersebar tetap berfungsi.
 */
const legacyRedirects = [
  { source: "/index.html", destination: "/" },
  { source: "/products.html", destination: "/products" },
  { source: "/product-detail.html", destination: "/products" },
  { source: "/AboutUs.html", destination: "/about" },
  { source: "/keranjang.html", destination: "/cart" },
  { source: "/user.html", destination: "/account" },
];

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/**",
      },
    ],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: "6mb",
    },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    return legacyRedirects.map((r) => ({ ...r, permanent: false }));
  },
};

export default nextConfig;
