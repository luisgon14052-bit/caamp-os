"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Camera, MoveVertical } from "lucide-react";
import { toast } from "sonner";

import { loadDemo, type DemoDay } from "@/lib/booking-demo";
import { supabase } from "@/lib/supabase";
import { INSTAGRAM, RESERVE_URL, loadPublicSite, updateSite, uploadPhoto, type SiteContent, type Slot } from "@/lib/site";
import s from "./site.module.css";

type Site = {
  content: SiteContent;
  days: DemoDay[];
  editing: boolean;
  save: (change: (content: SiteContent) => SiteContent, message: string) => Promise<boolean>;
};
const SiteContext = createContext<Site | null>(null);
export const useSite = () => useContext(SiteContext)!;

const LINKS = [
  { href: "/estudio", label: "Estudio" },
  { href: "/en-linea", label: "En línea" },
  { href: "/proformance", label: "PROFORMANCE" },
];

export function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [content, setContent] = useState<SiteContent | null>(null);
  const [days, setDays] = useState<DemoDay[]>([]);
  const [failed, setFailed] = useState(false);
  const [editing, setEditing] = useState(false);
  const [staff, setStaff] = useState(false);

  useEffect(() => {
    loadPublicSite().then(setContent, (error) => {
      console.error(error);
      setFailed(true);
    });
    loadDemo().then((demo) => setDays(demo.days), console.error);
    // Los permisos reales están en Supabase; esto solo decide si se enseñan los botones.
    supabase.auth.getSession().then(async ({ data }) => {
      if (data.session) setStaff((await supabase.rpc("is_staff")).data === true);
    }, console.error);
  }, []);

  const save = useCallback<Site["save"]>(async (change, message) => {
    try {
      setContent(await updateSite(change));
      toast.success(message);
      return true;
    } catch (error) {
      console.error(error);
      toast.error("No se pudo guardar. Revisa tu internet e intenta de nuevo.");
      return false;
    }
  }, []);

  if (failed) return <main className={s.wait}>No se pudo cargar el sitio. Recarga la página.</main>;
  if (!content) return <main className={s.wait}>Cargando...</main>;

  const nav = LINKS.map((link) => (
    <Link key={link.href} href={link.href} aria-current={pathname === link.href ? "page" : undefined}>
      {link.label}
    </Link>
  ));

  return (
    <SiteContext.Provider value={{ content, days, editing, save }}>
      <div className={s.site}>
        {staff ? <div className={s.preview}>
          <span>Esta barra solo la ve tu equipo</span>
          <button type="button" aria-pressed={editing} onClick={() => setEditing(!editing)}>
            {editing ? "Terminar" : "Editar sitio"}
          </button>
        </div> : null}
        <header className={s.header}>
          <Link href="/web" aria-label="CAAMP, inicio" className={s.logo} />
          <nav aria-label="Principal" className={s.nav}>{nav}</nav>
          <a href={RESERVE_URL} target="_blank" rel="noreferrer" className={s.reserve}>Reservar</a>
        </header>
        <main key={pathname} className={s.main}>{children}</main>
        <footer className={s.footer}>
          <p className={s.sign}>Train. Evolve. Belong.</p>
          <div>
            <a href={INSTAGRAM} target="_blank" rel="noreferrer">Instagram</a>
            <Link href="/estudio">Horario y planes</Link>
            <Link href="/en-linea">Clases en línea</Link>
            <Link href="/proformance">PROFORMANCE</Link>
          </div>
          <small>CAAMP Studio, Hermosillo, Sonora</small>
        </footer>
        <nav aria-label="Secciones" className={s.tabs}>{nav}</nav>
      </div>
    </SiteContext.Provider>
  );
}

/** Foto que se cambia tocándola cuando la edición está prendida. */
export function SitePhoto({ slot, alt = "", className }: { slot: Slot; alt?: string; className?: string }) {
  const { content } = useSite();
  const photo = content.photos[slot];
  if (!photo) return <span className={s.blank} aria-hidden="true" />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={photo.url} alt={alt} className={className} style={{ objectPosition: `50% ${photo.y}%` }} />;
}

export function PhotoTools({ slot, name }: { slot: Slot; name: string }) {
  const { content, editing, save } = useSite();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  if (!editing) return null;
  const photo = content.photos[slot];

  async function change(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try {
      const url = await uploadPhoto(file);
      await save((old) => ({ ...old, photos: { ...old.photos, [slot]: { url, y: 30 } } }), "Foto cambiada");
    } catch (error) {
      console.error(error);
      toast.error("No se pudo subir esa foto. Prueba con otra en JPG o PNG.");
    }
    setBusy(false);
  }

  return (
    <div className={s.tools}>
      <input ref={input} type="file" accept="image/*" hidden aria-label={`Foto de ${name}`} onChange={(event) => { change(event.target.files?.[0]); event.target.value = ""; }} />
      <button type="button" disabled={busy} onClick={() => input.current?.click()} aria-label={`Cambiar foto de ${name}`}>
        <Camera size={18} />
        {busy ? "Subiendo..." : "Cambiar foto"}
      </button>
      {photo ? <button
        type="button"
        disabled={busy}
        aria-label={`Mover encuadre de ${name}`}
        title="Mueve el encuadre de arriba hacia abajo"
        onClick={() => save((old) => ({ ...old, photos: { ...old.photos, [slot]: { url: photo.url, y: photo.y >= 90 ? 0 : Math.min(100, photo.y + 20) } } }), "Encuadre movido")}
      >
        <MoveVertical size={18} />
      </button> : null}
    </div>
  );
}
