import type { Metadata, Viewport } from "next";

import { SiteShell } from "@/components/site/site-shell";

export const metadata: Metadata = {
  title: "CAAMP | Estudio de entrenamiento en Hermosillo",
  description: "Entrenamiento funcional en Hermosillo. Horario de la semana, coaches, planes y PROFORMANCE, nuestra certificación.",
};
export const viewport: Viewport = { themeColor: "#000000", viewportFit: "cover" };

/** Sitio público. Solo el equipo ve los botones para editar. */
export default function WebLayout({ children }: { children: React.ReactNode }) {
  return <SiteShell>{children}</SiteShell>;
}
