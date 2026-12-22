import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async redirects() {
    return [
      // Eski adresler yeni alan adına taşındı.
      ...["sinyra.bilalabic.com", "sinyra-labs.vercel.app"].map((host) => ({
        source: "/:path*",
        has: [{ type: "host" as const, value: host }],
        destination: "https://radar.ilyntlabs.com/:path*",
        permanent: true,
      })),
      { source: "/hakkinda", destination: "/nasil-calisir", permanent: true },
    ];
  },
};

export default nextConfig;
