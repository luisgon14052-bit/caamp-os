import type { NextConfig } from "next";

/** El dominio público. En él, la portada es el sitio y no el panel de CAAMP OS. */
const site = [{ type: "host" as const, value: "(?:www\\.)?caampstudio\\.mx" }];

const nextConfig: NextConfig = {
  async rewrites() {
    return { beforeFiles: [{ source: "/", has: site, destination: "/web" }], afterFiles: [], fallback: [] };
  },
  async redirects() {
    return [
      { source: "/web/:page(estudio|en-linea|proformance)", destination: "/:page", permanent: false },
      // Direcciones de la página anterior en Wix, para que los links viejos no se rompan.
      { source: "/challenges", has: site, destination: "/en-linea", permanent: false },
      { source: "/pricing-plans/:path*", has: site, destination: "/en-linea", permanent: false },
      { source: "/blank", has: site, destination: "/", permanent: false },
      { source: "/blank-1", has: site, destination: "/", permanent: false },
    ];
  },
  async headers() {
    // Google solo debe mostrar caampstudio.mx, no la dirección de Vercel.
    return [{ source: "/:path*", missing: site, headers: [{ key: "X-Robots-Tag", value: "noindex" }] }];
  },
};

export default nextConfig;
