"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ExternalLink, ImagePlus, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Field, PageTitle, inputClass, primaryClass, secondaryClass } from "@/components/ui/modal";
import { cn } from "@/lib/utils";
import {
  BLOCKS, DRAFT, READY, loadSite, updateSite, uploadPhoto,
  type SiteContent, type SiteEvent, type SitePlan, type Slot, type Texts,
} from "@/lib/site";

const PUBLIC_URL = "https://www.caampstudio.mx";
const TABS = [
  { id: "home", name: "Portada", page: "/web", path: "/" },
  { id: "studio", name: "Estudio", page: "/estudio", path: "/estudio" },
  { id: "online", name: "En línea", page: "/en-linea", path: "/en-linea" },
  { id: "pro", name: "PROFORMANCE", page: "/proformance", path: "/proformance" },
  { id: "contact", name: "Contacto", page: "/web", path: "/" },
] as const;
type TabId = (typeof TABS)[number]["id"];

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export function SiteAdmin() {
  const [saved, setSaved] = useState<SiteContent | null>(null);
  const [draft, setDraft] = useState<SiteContent | null>(null);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState<TabId>("home");
  const [busy, setBusy] = useState(false);
  const frame = useRef<HTMLIFrameElement>(null);
  const latest = useRef<SiteContent | null>(null);
  const dirty = !!draft && !same(draft, saved);
  const active = TABS.find((item) => item.id === tab)!;

  useEffect(() => {
    loadSite().then((content) => {
      setSaved(content);
      setDraft(content);
    }, (error) => {
      console.error(error);
      setFailed(true);
    });
  }, []);

  const send = useCallback(() => {
    if (latest.current) frame.current?.contentWindow?.postMessage({ type: DRAFT, content: latest.current }, location.origin);
  }, []);
  useEffect(() => {
    latest.current = draft;
    send();
  }, [draft, send]);
  useEffect(() => {
    const receive = (event: MessageEvent) => {
      if (event.origin === location.origin && event.data?.type === READY) send();
    };
    window.addEventListener("message", receive);
    return () => window.removeEventListener("message", receive);
  }, [send]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  if (failed) return <p className="text-zinc-400">No se pudo cargar el sitio. Recarga la página.</p>;
  if (!draft || !saved) return <p className="text-zinc-400">Cargando...</p>;

  const set: Set = (key, value) => setDraft((old) => ({ ...old!, [key]: value }));

  async function publish() {
    const digits = draft!.whatsapp.replace(/\D/g, "").length;
    if (digits < 10) return void toast.error("Revisa el WhatsApp. Deben ser 10 números.");
    if (!draft!.instagram) return void toast.error("Falta el usuario de Instagram.");
    setBusy(true);
    try {
      // Solo se manda lo que cambió aquí, para no borrar lo que otra persona guardó mientras tanto.
      const keys = (Object.keys(draft!) as (keyof SiteContent)[]).filter((key) => !same(draft![key], saved![key]));
      const next = await updateSite((old) => {
        const content = { ...old, ...Object.fromEntries(keys.map((key) => [key, draft![key]])) } as SiteContent;
        // Lo que se agregó y se dejó vacío no se publica.
        return {
          ...content,
          pillars: content.pillars.filter((pillar) => pillar.trim()),
          faq: content.faq.filter((item) => item.q.trim()),
          plans: content.plans.filter((plan) => plan.name.trim()),
          events: content.events.filter((event) => event.name.trim()),
        };
      });
      setSaved(next);
      setDraft(next);
      toast.success("Publicado. Ya se ve en caampstudio.mx");
    } catch (error) {
      console.error(error);
      toast.error("No se pudo publicar. Revisa tu internet e intenta de nuevo.");
    }
    setBusy(false);
  }

  return (
    <div className="pb-28">
      <PageTitle title="Sitio web" description="Lo que ven tus clientes en caampstudio.mx.">
        <a href={PUBLIC_URL + active.path} target="_blank" rel="noreferrer" className={secondaryClass}><ExternalLink size={18} /> Ver página</a>
      </PageTitle>

      <div role="tablist" aria-label="Páginas" className="-mx-4 mb-8 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={item.id === tab}
            onClick={() => setTab(item.id)}
            className={cn("shrink-0 rounded-full px-5 py-3 font-medium", item.id === tab ? "bg-white text-black" : "bg-zinc-900 text-zinc-300 hover:bg-zinc-800")}
          >
            {item.name}
          </button>
        ))}
      </div>

      <div className="grid items-start gap-10 xl:grid-cols-[minmax(0,1fr)_390px]">
        <div className="max-w-2xl space-y-12">
          {tab === "home" ? <HomeTab content={draft} set={set} /> : null}
          {tab === "studio" ? <StudioTab content={draft} set={set} /> : null}
          {tab === "online" ? <OnlineTab content={draft} set={set} /> : null}
          {tab === "pro" ? <ProTab content={draft} set={set} /> : null}
          {tab === "contact" ? <ContactTab content={draft} set={set} /> : null}
        </div>
        <aside className="sticky top-24 hidden xl:block">
          <p className="mb-3 text-sm text-zinc-400">Así se va a ver en el celular</p>
          <iframe ref={frame} key={active.page} src={active.page} title="Vista previa" className="h-[calc(100dvh-15rem)] min-h-[480px] w-full rounded-3xl border border-zinc-700 bg-black" />
        </aside>
      </div>

      {dirty ? (
        <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t border-zinc-700 bg-zinc-900 px-4 py-4 sm:px-8 lg:left-72">
          <p className="hidden sm:block">Tienes cambios sin publicar</p>
          <div className="flex flex-1 justify-end gap-3">
            <button type="button" disabled={busy} className={secondaryClass} onClick={() => confirm("¿Descartar los cambios que no has publicado?") && setDraft(saved)}>Descartar</button>
            <button type="button" disabled={busy} className={primaryClass} onClick={publish}>{busy ? "Publicando..." : "Publicar"}</button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

type Set = <K extends keyof SiteContent>(key: K, value: SiteContent[K]) => void;
type TabProps = { content: SiteContent; set: Set };

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-xl font-semibold">{title}</h2>
      {hint ? <p className="mt-1 text-zinc-400">{hint}</p> : null}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

function Text({ content, set, name, label, long }: TabProps & { name: keyof Texts; label: string; long?: boolean }) {
  const props = {
    value: content.texts[name],
    onChange: (event: { target: { value: string } }) => set("texts", { ...content.texts, [name]: event.target.value }),
    className: inputClass,
  };
  return <Field label={label}>{long ? <textarea rows={3} maxLength={400} {...props} /> : <input maxLength={90} {...props} />}</Field>;
}

function PhotoField({ content, set, slot, label }: TabProps & { slot: Slot; label: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const photo = content.photos[slot];
  const put = (next: SiteContent["photos"][Slot]) => {
    const photos = { ...content.photos };
    if (next) photos[slot] = next;
    else delete photos[slot];
    set("photos", photos);
  };
  return (
    <div>
      <p className="mb-2 text-sm font-medium text-zinc-300">{label}</p>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        aria-label={`Foto de ${label}`}
        onChange={async (event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (!file) return;
          setBusy(true);
          try {
            put({ url: await uploadPhoto(file), y: 30 });
          } catch (error) {
            console.error(error);
            toast.error("No se pudo subir esa foto. Prueba con otra en JPG o PNG.");
          }
          setBusy(false);
        }}
      />
      {photo ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo.url} alt="" className="aspect-video w-full rounded-xl object-cover" style={{ objectPosition: `50% ${photo.y}%` }} />
          <label className="mt-3 flex items-center gap-4 text-sm text-zinc-300">
            <span className="shrink-0">Mover encuadre</span>
            <input type="range" min={0} max={100} value={photo.y} onChange={(event) => put({ ...photo, y: Number(event.target.value) })} className="h-11 w-full accent-white" />
          </label>
          <div className="mt-1 flex gap-3">
            <button type="button" disabled={busy} className={secondaryClass} onClick={() => input.current?.click()}>{busy ? "Subiendo..." : "Cambiar foto"}</button>
            <button type="button" disabled={busy} className={secondaryClass} onClick={() => put(undefined)}>Quitar foto</button>
          </div>
        </>
      ) : (
        <button type="button" disabled={busy} onClick={() => input.current?.click()} className="flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-zinc-600 text-zinc-300 hover:bg-zinc-900">
          <ImagePlus size={28} />
          {busy ? "Subiendo..." : "Subir foto"}
        </button>
      )}
    </div>
  );
}

const iconButton = "flex size-11 shrink-0 items-center justify-center rounded-xl text-zinc-300 hover:bg-zinc-800 disabled:opacity-25";

/** Lista donde se agrega, se quita y se cambia el orden. */
function List<T>({ items, onChange, create, add, name, children }: {
  items: T[];
  onChange: (items: T[]) => void;
  create?: () => T;
  add?: string;
  name: (item: T) => string;
  children: (item: T, change: (next: T) => void) => React.ReactNode;
}) {
  const move = (from: number, to: number) => {
    const next = [...items];
    next.splice(to, 0, ...next.splice(from, 1));
    onChange(next);
  };
  return (
    <div>
      <ul className="space-y-3">
        {items.map((item, index) => (
          <li key={index} className="flex items-start gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
            <div className="min-w-0 flex-1">{children(item, (next) => onChange(items.map((old, at) => (at === index ? next : old))))}</div>
            <div className="flex flex-col sm:flex-row">
              <button type="button" className={iconButton} disabled={!index} onClick={() => move(index, index - 1)} aria-label={`Subir ${name(item)}`}><ArrowUp size={19} /></button>
              <button type="button" className={iconButton} disabled={index === items.length - 1} onClick={() => move(index, index + 1)} aria-label={`Bajar ${name(item)}`}><ArrowDown size={19} /></button>
              {create ? <button type="button" className={iconButton} onClick={() => onChange(items.filter((_, at) => at !== index))} aria-label={`Quitar ${name(item)}`}><Trash2 size={18} /></button> : null}
            </div>
          </li>
        ))}
      </ul>
      {create ? <button type="button" className={`${secondaryClass} mt-4`} onClick={() => onChange([...items, create()])}><Plus size={18} /> {add}</button> : null}
    </div>
  );
}

function HomeTab(props: TabProps) {
  const { content, set } = props;
  return (
    <>
      <Section title="Fotos de la portada" hint="La misma foto sale en la portada y arriba de cada página.">
        <PhotoField {...props} slot="estudio" label="Estudio" />
        <Text {...props} name="doorStudio" label="Frase de Estudio" />
        <PhotoField {...props} slot="linea" label="En línea" />
        <Text {...props} name="doorOnline" label="Frase de En línea" />
        <PhotoField {...props} slot="proformance" label="PROFORMANCE" />
        <Text {...props} name="doorPro" label="Frase de PROFORMANCE" />
      </Section>
      <Section title="Orden de la portada" hint="Acomoda las partes con las flechas y apaga las que no quieras enseñar.">
        <List items={content.home} onChange={(home) => set("home", home)} name={(block) => BLOCKS[block.id]}>
          {(block, change) => (
            <label className="flex min-h-11 items-center gap-3 text-lg">
              <input type="checkbox" checked={block.on} onChange={(event) => change({ ...block, on: event.target.checked })} className="size-5 accent-[#00c853]" />
              {BLOCKS[block.id]}
            </label>
          )}
        </List>
      </Section>
      <Section title="Metodología">
        <Text {...props} name="methodTitle" label="Título" />
        <Text {...props} name="methodText" label="Texto" long />
        <List items={content.pillars} onChange={(pillars) => set("pillars", pillars)} create={() => ""} add="Agregar pilar" name={(pillar) => pillar || "pilar"}>
          {(pillar, change) => <input aria-label="Pilar" maxLength={40} value={pillar} onChange={(event) => change(event.target.value)} className={inputClass} />}
        </List>
      </Section>
      <Section title="Otros textos">
        <Text {...props} name="bandTitle" label="Título de clases en línea" />
        <Text {...props} name="proTeaser" label="Texto de PROFORMANCE" long />
        <Text {...props} name="sign" label="Frase del final" />
      </Section>
      <Section title="Preguntas">
        <Text {...props} name="faqTitle" label="Título" />
        <List items={content.faq} onChange={(faq) => set("faq", faq)} create={() => ({ q: "", a: "" })} add="Agregar pregunta" name={(item) => item.q || "pregunta"}>
          {(item, change) => (
            <div className="space-y-3">
              <input aria-label="Pregunta" placeholder="Pregunta" maxLength={120} value={item.q} onChange={(event) => change({ ...item, q: event.target.value })} className={inputClass} />
              <textarea aria-label="Respuesta" placeholder="Respuesta" rows={3} maxLength={500} value={item.a} onChange={(event) => change({ ...item, a: event.target.value })} className={inputClass} />
            </div>
          )}
        </List>
      </Section>
    </>
  );
}

function StudioTab(props: TabProps) {
  const { content, set } = props;
  return (
    <>
      <Section title="Arriba de la página" hint="La foto se cambia en Portada.">
        <Text {...props} name="studioTitle" label="Título" />
        <Text {...props} name="studioText" label="Texto" long />
      </Section>
      <Section title="Horario y coaches" hint="Salen solos del horario publicado y de las fotos de cada coach.">
        <div className="flex flex-wrap gap-3">
          <Link href="/schedule" className={secondaryClass}>Cambiar horario</Link>
          <Link href="/coaches" className={secondaryClass}>Cambiar coaches</Link>
        </div>
      </Section>
      <Section title="Planes" hint="Aquí solo se enseñan. Los precios reales se cobran en Boost, así que cámbialos en los dos lados.">
        <List<SitePlan> items={content.plans} onChange={(plans) => set("plans", plans)} create={() => ({ name: "", detail: "", price: "$", kind: "pack" })} add="Agregar plan" name={(plan) => plan.name || "plan"}>
          {(plan, change) => (
            <div className="grid gap-3 sm:grid-cols-2">
              <input aria-label="Nombre del plan" placeholder="Nombre" maxLength={40} value={plan.name} onChange={(event) => change({ ...plan, name: event.target.value })} className={inputClass} />
              <input aria-label="Precio" placeholder="$1,000" maxLength={20} value={plan.price} onChange={(event) => change({ ...plan, price: event.target.value })} className={inputClass} />
              <input aria-label="Qué incluye" placeholder="8 clases, 15 días" maxLength={60} value={plan.detail} onChange={(event) => change({ ...plan, detail: event.target.value })} className={inputClass} />
              <select aria-label="Tipo de plan" value={plan.kind} onChange={(event) => change({ ...plan, kind: event.target.value as SitePlan["kind"] })} className={inputClass}>
                <option value="pack">Por clases</option>
                <option value="membership">Sin límite</option>
              </select>
            </div>
          )}
        </List>
      </Section>
    </>
  );
}

function OnlineTab(props: TabProps) {
  return (
    <>
      <Section title="Arriba de la página" hint="La foto se cambia en Portada.">
        <Text {...props} name="onlineTitle" label="Título" />
        <Text {...props} name="onlineText" label="Texto" long />
      </Section>
      <Section title="Clases">
        <p className="text-zinc-300">Aquí vas a subir las clases nuevas cuando estén listos los cobros. Si se subieran antes, cualquiera las vería gratis.</p>
      </Section>
    </>
  );
}

function ProTab(props: TabProps) {
  const { content, set } = props;
  const field = (event: SiteEvent, change: (next: SiteEvent) => void, key: keyof SiteEvent, label: string, placeholder: string) => (
    <input aria-label={label} placeholder={placeholder} maxLength={80} value={event[key]} onChange={(input) => change({ ...event, [key]: input.target.value })} className={inputClass} />
  );
  return (
    <>
      <Section title="Arriba de la página" hint="La foto se cambia en Portada.">
        <Text {...props} name="proText" label="Texto" long />
      </Section>
      <Section title="Próximas fechas">
        <List items={content.events} onChange={(events) => set("events", events)} create={() => ({ id: crypto.randomUUID(), name: "PROFORMANCE", when: "", place: "CAAMP Studio", price: "", note: "" })} add="Agregar fecha" name={(event) => event.name || "fecha"}>
          {(event, change) => (
            <div className="grid gap-3 sm:grid-cols-2">
              {field(event, change, "name", "Nombre", "Nombre")}
              {field(event, change, "when", "Cuándo", "20 al 22 de febrero")}
              {field(event, change, "place", "Dónde", "Dónde")}
              {field(event, change, "price", "Precio", "Precio")}
              <textarea aria-label="Algo más" placeholder="Qué incluye, cupo, horario" rows={2} maxLength={300} value={event.note} onChange={(input) => change({ ...event, note: input.target.value })} className={`${inputClass} sm:col-span-2`} />
            </div>
          )}
        </List>
        <Text {...props} name="proEmpty" label="Texto cuando no hay fechas" long />
      </Section>
      <Section title="Metodología" hint="Los pilares se cambian en Portada.">
        <Text {...props} name="proMethodTitle" label="Título" />
        <Text {...props} name="proMethodText" label="Texto" long />
      </Section>
    </>
  );
}

function ContactTab({ content, set }: TabProps) {
  return (
    <Section title="Contacto">
      <Field label="WhatsApp para informes" hint="10 dígitos. En la página siempre salen los dos: WhatsApp e Instagram.">
        <input type="tel" maxLength={16} value={content.whatsapp} onChange={(event) => set("whatsapp", event.target.value.replace(/[^\d+ ]/g, ""))} className={inputClass} />
      </Field>
      <Field label="Usuario de Instagram" hint="Solo el usuario, por ejemplo caampst.">
        <input maxLength={30} autoCapitalize="none" value={content.instagram} onChange={(event) => set("instagram", event.target.value.replace(/[^\w.]/g, ""))} className={inputClass} />
      </Field>
      <Field label="Dirección" hint="También la usa el botón de cómo llegar.">
        <input maxLength={120} value={content.address} onChange={(event) => set("address", event.target.value)} className={inputClass} />
      </Field>
    </Section>
  );
}
