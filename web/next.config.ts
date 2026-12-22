import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async redirects() {
    return [
      // Eski adresler yeni alan adına taşındı.
      ...["sinyra.bilalabic.com", "sinyra-labs.vercel.app", "ai-urun-radari.vercel.app"].flatMap((host) =>
        [
          ["/hakkinda", "/nasil-calisir"],
          ["/:path*", "/:path*"],
        ].map(([source, yol]) => ({ source, has: [{ type: "host" as const, value: host }], destination: `https://radar.ilyntlabs.com${yol}`, permanent: true })),
      ),
      { source: "/hakkinda", destination: "/nasil-calisir", permanent: true },
    ];
  },
};

export default nextConfig;
