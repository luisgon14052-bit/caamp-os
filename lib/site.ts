import imageCompression from "browser-image-compression";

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
export type SiteContent = { photos: Partial<Record<Slot, Photo>>; videos: Video[]; events: SiteEvent[]; whatsapp: string };

export const BUY_URL = "https://www.caampstudio.mx/pricing-plans/list";
/** Reservas mientras CAAMP siga en Cycling Boost. La página /boost manda a la tienda que toca. */
export const RESERVE_URL = "/boost";
export const BOOST_IOS = "https://apps.apple.com/mx/app/boost-bookings/id1582304603";
export const BOOST_ANDROID = "https://play.google.com/store/apps/details?id=com.jmerasystems.studiosapp";
export const INSTAGRAM = "https://www.instagram.com/caamp.mx";
export const ONLINE_PRICE = 399;

const wix = (id: string) => `https://static.wixstatic.com/media/${id}/v1/fit/w_1800,h_1800,q_85/caamp.jpg`;
/** Las fotos de la página actual. Se usan mientras no se cambien desde el sitio. */
export const PHOTOS: Record<Slot, Photo> = {
  estudio: { url: wix("88bcac_e488caa60202448380189ce419b23301f000.jpg"), y: 50 },
  linea: { url: wix("88bcac_8ccfe11674d1445ba33ca4da83597316~mv2.jpg"), y: 12 },
  proformance: { url: wix("88bcac_959535bd0ff647958e03913ec7e9b111~mv2.jpg"), y: 45 },
  metodo: { url: wix("88bcac_91b908d1aa7d444e9d3087ebab03b404~mv2.jpg"), y: 40 },
  "Upper body": { url: wix("88bcac_8ccfe11674d1445ba33ca4da83597316~mv2.jpg"), y: 12 },
  "Lower body": { url: wix("88bcac_91b908d1aa7d444e9d3087ebab03b404~mv2.jpg"), y: 45 },
  Core: { url: wix("88bcac_16385977cb214341b160a8f18bef5413~mv2.jpg"), y: 50 },
  "Full body": { url: wix("88bcac_84bac712c6c449b6832d37dca498db96~mv2.jpg"), y: 65 },
  Barre: { url: wix("88bcac_c4586f8fb8264bca8bad0cf7dcf29eb2~mv2.jpg"), y: 30 },
};

/** Las clases viejas de Wix no se pasan: la sección arranca vacía hasta que se suban las nuevas. */
export const START: SiteContent = {
  photos: {},
  events: [],
  whatsapp: "",
  videos: [],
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
  const content = { ...START, ...saved };
  // Las clases viejas quedaron guardadas sin video. No se muestran.
  return { ...content, videos: content.videos.filter((video) => video.url) };
}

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

/** WhatsApp del estudio si ya está puesto; si no, Instagram. */
export const askUrl = (phone: string, name: string) => (phone ? whatsappUrl(phone, `Hola, quiero información de ${name}.`) : INSTAGRAM);

export const whatsappUrl = (phone: string, text: string) => {
  const digits = phone.replace(/\D/g, "");
  return `https://wa.me/${digits.length === 10 ? `52${digits}` : digits}?text=${encodeURIComponent(text)}`;
};
