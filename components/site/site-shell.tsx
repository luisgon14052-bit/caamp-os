"use client";

import { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { loadDemo, type DemoDay } from "@/lib/booking-demo";
import { DRAFT, READY, RESERVE_URL, instagramUrl, loadPublicSite, mapUrl, whatsappUrl, type SiteContent, type Slot } from "@/lib/site";
import { supabase } from "@/lib/supabase";
import s from "./site.module.css";

type Site = { content: SiteContent; days: DemoDay[] };
const SiteContext = createContext<Site | null>(null);
export const useSite = () => useContext(SiteContext)!;

const LINKS = [
  { href: "/estudio", label: "Estudio" },
  { href: "/en-linea", label: "En línea" },
  { href: "/proformance", label: "PROFORMANCE" },
];

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [saved, setSaved] = useState<SiteContent | null>(null);
  const [draft, setDraft] = useState<SiteContent | null>(null);
  const [days, setDays] = useState<DemoDay[]>([]);
  const [failed, setFailed] = useState(false);
  const [staff, setStaff] = useState(false);
  const content = draft ?? saved;

  useEffect(() => {
    loadPublicSite().then(setSaved, (error) => {
      console.error(error);
      setFailed(true);
    });
    loadDemo().then((demo) => setDays(demo.days), console.error);

    // Dentro de CAAMP OS enseña los cambios antes de publicarlos. Solo escucha a la misma dirección.
    if (window.parent !== window) {
      const receive = (event: MessageEvent) => {
        if (event.origin === location.origin && event.source === window.parent && event.data?.type === DRAFT) setDraft(event.data.content);
      };
      window.addEventListener("message", receive);
      window.parent.postMessage({ type: READY }, location.origin);
      return () => window.removeEventListener("message", receive);
    }
    supabase.auth.getSession().then(async ({ data }) => {
      if (data.session) setStaff((await supabase.rpc("is_staff")).data === true);
    }, console.error);
  }, []);

  if (!content) return <main className={s.wait}>{failed ? "No se pudo cargar el sitio. Recarga la página." : "Cargando..."}</main>;

  const nav = LINKS.map((link) => (
    <Link key={link.href} href={link.href} aria-current={pathname === link.href ? "page" : undefined}>
      {link.label}
    </Link>
  ));

  return (
    <SiteContext.Provider value={{ content, days }}>
      <div className={s.site}>
        {staff ? (
          <div className={s.preview}>
            <span>Esta barra solo la ve tu equipo</span>
            <Link href="/sitio">Administrar sitio</Link>
          </div>
        ) : null}
        <header className={s.header}>
          <Link href="/web" aria-label="CAAMP, inicio" className={s.logo} />
          <nav aria-label="Principal" className={s.nav}>{nav}</nav>
          <a href={RESERVE_URL} target="_blank" rel="noreferrer" className={s.reserve}>Reservar</a>
        </header>
        <main key={pathname} className={s.main}>{children}</main>
        <footer className={s.footer}>
          <p className={s.sign}>{content.texts.sign}</p>
          <div>
            <a href={whatsappUrl(content.whatsapp, "Hola, quiero información de CAAMP.")} target="_blank" rel="noreferrer">WhatsApp</a>
            <a href={instagramUrl(content.instagram)} target="_blank" rel="noreferrer">Instagram</a>
            <Link href="/estudio">Horario y planes</Link>
            <Link href="/en-linea">Clases en línea</Link>
            <Link href="/proformance">PROFORMANCE</Link>
          </div>
          <address><a href={mapUrl(content.address)} target="_blank" rel="noreferrer">{content.address}</a></address>
        </footer>
        <nav aria-label="Secciones" className={s.tabs}>{nav}</nav>
      </div>
    </SiteContext.Provider>
  );
}

export function SitePhoto({ slot, alt = "", className }: { slot: Slot; alt?: string; className?: string }) {
  const photo = useSite().content.photos[slot];
  if (!photo) return <span className={s.blank} aria-hidden="true" />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={photo.url} alt={alt} className={className} style={{ objectPosition: `50% ${photo.y}%` }} />;
}
