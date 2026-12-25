import type { NextConfig } from "next";

/** El dominio público. En él, la portada es el sitio y no el panel de CAAMP OS. */
const site = [{ type: "host" as const, value: "(?:www\\.)?caampstudio\\.mx" }];

/** El resumen del año de los coaches: 2026.caampstudio.mx */
const recap = [{ type: "host" as const, value: "2026\\.caampstudio\\.mx" }];

const nextConfig: NextConfig = {
  images: { remotePatterns: [new URL("https://pfdzieimosggmzmwikpj.supabase.co/storage/v1/object/public/**")] },
  async rewrites() {
    return { beforeFiles: [
        { source: "/", has: site, destination: "/web" },
        { source: "/", has: recap, destination: "/2026/index.html" },
        { source: "/2026", destination: "/2026/index.html" },
        { source: "/gracias", destination: "/gracias/index.html" },
      ], afterFiles: [], fallback: [] };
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
    return [
      // Google solo debe mostrar caampstudio.mx, no la dirección de Vercel.
      { source: "/:path*", missing: site, headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
      // Ninguna otra página puede mostrar esta por dentro para engañar a alguien.
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: "frame-ancestors 'self'" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
