import imageCompression from "browser-image-compression";

import { PLANS, duration, money, plural } from "@/lib/booking-plans";
import { supabase } from "@/lib/supabase";

/** Fotos, clases y fechas del sitio. Todo vive en un archivo del bucket "media" que solo el equipo puede cambiar. */
export const FOCUS = ["Upper body", "Lower body", "Core", "Full body", "Barre"] as const;
export type Focus = (typeof FOCUS)[number];

export type Video = {
  id: string;
  title: string;
  coach: string;
  focus: Focus;
  minutes: number;
  gear: string;
  /** CAAMP 21, el programa de tres semanas */
  program: boolean;
  url: string;
};
export type SiteEvent = { id: string; name: string; when: string; place: string; price: string; note: string };
export type Photo = { url: string; y: number };
export type Slot = "estudio" | "linea" | "proformance" | "metodo" | "Upper body" | "Lower body" | "Core" | "Full body" | "Barre";
export type Question = { q: string; a: string };
export type SitePlan = { name: string; detail: string; price: string; kind: "pack" | "membership" };
export type Block = { id: BlockId; on: boolean };
export type SiteContent = {
  photos: Partial<Record<Slot, Photo>>;
  videos: Video[];
  events: SiteEvent[];
  whatsapp: string;
  /** Usuario, sin arroba */
  instagram: string;
  address: string;
  texts: Texts;
  pillars: string[];
  faq: Question[];
  plans: SitePlan[];
  /** Orden de la portada, y qué partes se enseñan */
  home: Block[];
};

export const BLOCKS = { method: "Metodología", online: "Clases en línea", pro: "PROFORMANCE", faq: "Preguntas" } as const;
export type BlockId = keyof typeof BLOCKS;

/** Textos del sitio como arrancan. Se cambian en CAAMP OS, en Sitio web. */
export const TEXTS = {
  doorStudio: "Entrena con nosotros en Hermosillo",
  doorOnline: "Muy pronto, clases nuevas",
  doorPro: "Nuestra certificación",
  methodTitle: "Entrena fuerte, con método.",
  methodText: "CAAMP es un estudio de entrenamiento funcional. Evolve, nuestra metodología, junta cuatro formas de entrenar en una sola clase.",
  bandTitle: "Muy pronto, clases nuevas en línea.",
  proTeaser: "La certificación de CAAMP. Aprende la metodología Evolve con el equipo que la da todos los días.",
  faqTitle: "Antes de tu primera clase",
  sign: "Train. Evolve. Belong.",
  studioTitle: "Nos vemos adentro.",
  studioText: "20 lugares por clase. Llega en los primeros 5 minutos, después cerramos la puerta.",
  onlineTitle: "Entrena con CAAMP donde estés.",
  onlineText: "Estamos preparando clases nuevas. Escríbenos y te avisamos cuando abran.",
  proText: "La certificación de CAAMP. Aprende a dar clases con la metodología que usamos en el estudio.",
  proEmpty: "La siguiente fecha se anuncia pronto. Pide información y te avisamos primero.",
  proMethodTitle: "Lo que hay detrás de cada clase.",
  proMethodText: "Evolve busca progreso constante, conexión con el cuerpo y un rendimiento que se pueda sostener. Se apoya en cuatro pilares.",
};
export type Texts = typeof TEXTS;

/** Reservas mientras CAAMP siga en Cycling Boost. La página /boost manda a la tienda que toca. */
export const RESERVE_URL = "/boost";
export const BOOST_IOS = "https://apps.apple.com/mx/app/boost-bookings/id1582304603";
export const BOOST_ANDROID = "https://play.google.com/store/apps/details?id=com.jmerasystems.studiosapp";
export const START: SiteContent = {
  photos: {},
  events: [],
  whatsapp: "6741094518",
  instagram: "caampst",
  address: "Ignacio Alatorre 201, Col. Pitic, Hermosillo, Sonora",
  videos: [],
  texts: TEXTS,
  pillars: ["Funcional", "Weightlifting", "Bodybuilding", "Secuencias dinámicas"],
  faq: [
    { q: "¿Necesito experiencia para tomar una clase?", a: "No. Todos los ejercicios tienen una versión más fácil y una más difícil, y tu coach te guía para encontrar la tuya." },
    { q: "¿Qué diferencia hay entre upper, lower y full body?", a: "Upper body trabaja espalda, pecho, hombros y brazos. Lower body trabaja glúteos, cuádriceps e isquiotibiales. Full body trabaja todo en la misma clase." },
    { q: "¿Hasta qué hora puedo llegar?", a: "Los primeros 5 minutos son de calentamiento. Después se cierra la puerta y ya no se puede entrar." },
    { q: "¿Puedo cancelar mi lugar?", a: "Sí, hasta 3 horas antes de la clase. Así alguien más alcanza a tomarlo." },
  ],
  plans: PLANS.map((plan) => ({
    name: plan.name,
    detail: `${plan.classes ? `${plural(plan.classes)}, ` : ""}${duration(plan)}`,
    price: money(plan.price),
    kind: plan.kind,
  })),
  home: (Object.keys(BLOCKS) as BlockId[]).map((id) => ({ id, on: true })),
};

const FOLDER = "site";
const FILE = "content.json";
const bucket = () => supabase.storage.from("media");

export async function loadSite(): Promise<SiteContent> {
  const { data: files, error } = await bucket().list(FOLDER, { search: FILE });
  if (error) throw error;
  if (!files.some((file) => file.name === FILE)) return START;
  const { data, error: failed } = await bucket().download(`${FOLDER}/${FILE}`, {}, { cache: "no-store" });
  if (failed) throw failed;
  return clean(JSON.parse(await data.text()) as Partial<SiteContent>);
}

/** Lo que ven los visitantes: lee el archivo por su dirección pública, sin permisos especiales. */
export async function loadPublicSite(): Promise<SiteContent> {
  const response = await fetch(`${bucket().getPublicUrl(`${FOLDER}/${FILE}`).data.publicUrl}?t=${Date.now()}`, { cache: "no-store" });
  // Si todavía no se ha guardado nada, Supabase contesta 400 o 404.
  if (response.status === 400 || response.status === 404) return START;
  if (!response.ok) throw new Error(`content.json: ${response.status}`);
  return clean((await response.json()) as Partial<SiteContent>);
}

function clean(saved: Partial<SiteContent>): SiteContent {
  const content = { ...START, ...saved, texts: { ...TEXTS, ...saved.texts }, whatsapp: saved.whatsapp || START.whatsapp };
  // No se muestran las clases viejas sin video ni las fotos de la página anterior en Wix: salen coaches que ya no están.
  const photos = Object.fromEntries(Object.entries(content.photos).filter(([, photo]) => !photo.url.includes("wixstatic.com")));
  return { ...content, photos, videos: content.videos.filter((video) => video.url) };
}

/** La página de administrar le manda sus cambios a la vista previa con este mensaje. */
export const DRAFT = "caamp-draft";
export const READY = "caamp-ready";

/** Parte de lo último guardado, para no borrar lo que otra persona acaba de cambiar. */
export async function updateSite(change: (content: SiteContent) => SiteContent) {
  const next = change(await loadSite());
  const { error } = await bucket().upload(`${FOLDER}/${FILE}`, new Blob([JSON.stringify(next)], { type: "application/json" }), {
    upsert: true,
    cacheControl: "0",
    contentType: "application/json",
  });
  if (error) throw error;
  return next;
}

export async function uploadPhoto(file: File) {
  const photo = await imageCompression(file, { maxSizeMB: 1.2, maxWidthOrHeight: 2400, fileType: "image/jpeg", useWebWorker: false });
  const path = `${FOLDER}/${crypto.randomUUID()}.jpg`;
  const { error } = await bucket().upload(path, photo, { contentType: "image/jpeg", cacheControl: "31536000" });
  if (error) throw error;
  return bucket().getPublicUrl(path).data.publicUrl;
}

export type Source = { kind: "frame" | "file"; src: string; cover?: string };
/** Acepta links de YouTube y Vimeo como se copian del navegador, o un archivo .mp4. */
export function sourceOf(link: string): Source | null {
  let url: URL;
  try {
    url = new URL(link.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const host = url.hostname.replace(/^(www|m)\./, "");
  const parts = url.pathname.split("/").filter(Boolean);
  if (host === "youtu.be" || host === "youtube.com") {
    const id = host === "youtu.be" ? parts[0] : url.searchParams.get("v") ?? (["shorts", "live", "embed"].includes(parts[0]) ? parts[1] : "");
    if (!id || !/^[\w-]{11}$/.test(id)) return null;
    return { kind: "frame", src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`, cover: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` };
  }
  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const at = parts.findIndex((part) => /^\d+$/.test(part));
    if (at < 0) return null;
    const hash = url.searchParams.get("h") ?? parts[at + 1];
    return { kind: "frame", src: `https://player.vimeo.com/video/${parts[at]}?autoplay=1${hash ? `&h=${encodeURIComponent(hash)}` : ""}` };
  }
  return /\.(mp4|webm)$/i.test(url.pathname) ? { kind: "file", src: url.href } : null;
}

export const whatsappUrl = (phone: string, text: string) => {
  const digits = phone.replace(/\D/g, "");
  return `https://wa.me/${digits.length === 10 ? `52${digits}` : digits}?text=${encodeURIComponent(text)}`;
};
export const instagramUrl = (user: string) => `https://www.instagram.com/${encodeURIComponent(user)}`;
export const mapUrl = (address: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
