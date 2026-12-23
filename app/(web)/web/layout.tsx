import type { Metadata, Viewport } from "next";

import { AuthGate } from "@/components/auth/auth-gate";
import { SiteShell } from "@/components/site/site-shell";

export const metadata: Metadata = { title: "CAAMP | Estudio de entrenamiento en Hermosillo", robots: { index: false } };
export const viewport: Viewport = { themeColor: "#000000", viewportFit: "cover" };

/** Vista previa: pide sesión hasta que el sitio se publique. */
export default function WebLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate>
      <SiteShell>{children}</SiteShell>
    </AuthGate>
  );
}
