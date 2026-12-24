"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ImagePlus, Play, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import * as tus from "tus-js-client";

import { Player } from "@/components/site/online";
import { Field, inputClass, primaryClass, secondaryClass } from "@/components/ui/modal";
import { callOnline, getOnlineClasses, type OnlineClass } from "@/lib/online/client";
import { grantsAccess, type OnlineStatus } from "@/lib/online/shared";
import { FOCUS, uploadPhoto } from "@/lib/site";
import { supabase } from "@/lib/supabase";

type Person = { user_id: string; email: string; online_subscriptions: { id: string; status: string; period_end: string | null; ends_on_period: boolean; live: boolean }[] };

/** Clases y suscriptores. Aquí cada cambio se guarda al momento; no espera al botón de publicar. */
export function OnlineAdmin() {
  const [status, setStatus] = useState<OnlineStatus | null>(null);
  const [classes, setClasses] = useState<OnlineClass[] | null>(null);
  const [people, setPeople] = useState<Person[]>([]);
  const [playing, setPlaying] = useState<OnlineClass | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    try {
      const response = await fetch("/api/online/status", { cache: "no-store" });
      setStatus(await response.json());
      setClasses(await getOnlineClasses());
      const { data, error } = await supabase.from("online_members").select("user_id, email, online_subscriptions(id, status, period_end, ends_on_period, live)").order("created_at", { ascending: false });
      if (error) throw error;
      setPeople(data);
    } catch (error) {
      console.error(error);
      setFailed(true);
    }
  }, []);
  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  if (failed) return <p className="text-zinc-300">Las clases todavía no están conectadas a la base de datos.</p>;
  if (!status || !classes) return <p className="text-zinc-400">Cargando...</p>;
  const active = people.filter((person) => person.online_subscriptions.some((sub) => grantsAccess(sub, !status.testing)));

  return (
    <div className="space-y-12">
      <section>
        <h2 className="text-xl font-semibold">Clases</h2>
        <p className="mt-1 text-zinc-400">Lo que cambies aquí se guarda al momento.</p>
        {!status.open ? <p className="mt-4 rounded-xl border border-zinc-700 p-4 text-zinc-300">Todavía no está abierto al público. Solo tu equipo ve las clases y las suscripciones.</p> : null}
        <div className="mt-5 space-y-4">
          {status.videos ? <NewClass onDone={load} /> : <p className="text-zinc-300">Falta conectar Bunny para poder subir videos.</p>}
          {classes.map((item) => <ClassRow key={item.id} item={item} onChange={load} onPlay={() => setPlaying(item)} />)}
        </div>
      </section>

      <section>
        <h2 className="text-xl font-semibold">Suscriptores</h2>
        <p className="mt-1 text-zinc-400">{active.length} al corriente{status.testing ? ", en modo de prueba" : ""}. Los pagos y reembolsos se ven en Stripe.</p>
        {people.length ? (
          <ul className="mt-5 divide-y divide-zinc-800 rounded-2xl border border-zinc-800 bg-zinc-900/70">
            {people.map((person) => (
              <li key={person.user_id} className="flex flex-wrap items-center justify-between gap-x-4 p-4">
                <span className="min-w-0 truncate">{person.email}</span>
                <span className="text-zinc-400">{stateOf(person, !status.testing)}</span>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
      {playing ? <Player item={playing} onClose={() => setPlaying(null)} /> : null}
    </div>
  );
}

function stateOf(person: Person, live: boolean) {
  const subs = person.online_subscriptions.filter((sub) => sub.live === live);
  const sub = subs.find((item) => grantsAccess(item, live)) ?? subs[0];
  if (!sub) return "No terminó de pagar";
  const date = sub.period_end ? new Date(sub.period_end).toLocaleDateString("es-MX", { day: "numeric", month: "short" }) : "";
  if (grantsAccess(sub, live)) return sub.ends_on_period ? `Canceló, termina el ${date}` : `Se renueva el ${date}`;
  return ["past_due", "unpaid"].includes(sub.status) ? "Su pago no pasó" : "Terminó";
}

function NewClass({ onDone }: { onDone: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const upload = useRef<tus.Upload | null>(null);
  const [percent, setPercent] = useState<number | null>(null);

  useEffect(() => {
    if (percent === null) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [percent]);

  async function start(file: File) {
    setPercent(0);
    try {
      const title = file.name.replace(/\.[^.]+$/, "").slice(0, 60);
      const permit = await callOnline<{ endpoint: string; headers: Record<string, string> }>("upload", { title });
      await new Promise<void>((resolve, reject) => {
        upload.current = new tus.Upload(file, {
          endpoint: permit.endpoint,
          headers: permit.headers,
          retryDelays: [0, 3000, 5000, 10000, 20000, 60000],
          storeFingerprintForResuming: false,
          metadata: { filetype: file.type, title },
          onError: reject,
          onProgress: (sent, total) => setPercent(Math.floor((sent / total) * 100)),
          onSuccess: () => resolve(),
        });
        upload.current.start();
      });
      toast.success("Video arriba. En unos minutos se puede ver.");
    } catch (error) {
      console.error(error);
      toast.error(error instanceof tus.DetailedError ? "Se cortó la subida. Quita esa clase y vuelve a subir el video." : (error as Error).message);
    }
    setPercent(null);
    onDone();
  }

  return (
    <div>
      <input ref={input} type="file" accept="video/*" hidden aria-label="Video de la clase" onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) start(file); }} />
      {percent === null ? (
        <button type="button" className={primaryClass} onClick={() => input.current?.click()}><Upload size={18} /> Subir clase</button>
      ) : (
        <div className="rounded-2xl border border-zinc-700 p-4">
          <p className="mb-3">Subiendo, {percent}%. No cierres esta página.</p>
          <progress value={percent} max={100} className="h-2 w-full accent-[#00c853]" />
        </div>
      )}
    </div>
  );
}

function ClassRow({ item, onChange, onPlay }: { item: OnlineClass; onChange: () => void; onPlay: () => void }) {
  const cover = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState(item);
  const [busy, setBusy] = useState(false);
  const fields = ["title", "coach", "focus", "minutes", "gear"] as const;
  const dirty = fields.some((key) => draft[key] !== item[key]);

  async function save(change: Partial<OnlineClass>, message: string) {
    setBusy(true);
    const { error } = await supabase.from("online_classes").update(change).eq("id", item.id);
    if (error) {
      console.error(error);
      toast.error("No se pudo guardar. Intenta de nuevo.");
    } else {
      toast.success(message);
      onChange();
    }
    setBusy(false);
  }

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Nombre"><input maxLength={60} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} className={inputClass} /></Field>
        <Field label="Coach"><input maxLength={40} value={draft.coach} onChange={(event) => setDraft({ ...draft, coach: event.target.value })} className={inputClass} /></Field>
        <Field label="Enfoque">
          <select value={draft.focus} onChange={(event) => setDraft({ ...draft, focus: event.target.value })} className={inputClass}>{FOCUS.map((focus) => <option key={focus}>{focus}</option>)}</select>
        </Field>
        <Field label="Minutos"><input type="number" min={1} max={240} value={draft.minutes} onChange={(event) => setDraft({ ...draft, minutes: Number(event.target.value) })} className={inputClass} /></Field>
        <Field label="Qué se necesita (opcional)"><input maxLength={60} value={draft.gear} placeholder="Mancuernas y tapete" onChange={(event) => setDraft({ ...draft, gear: event.target.value })} className={inputClass} /></Field>
        <div>
          <p className="mb-2 text-sm font-medium text-zinc-300">Portada</p>
          <input
            ref={cover} type="file" accept="image/*" hidden aria-label={`Portada de ${item.title}`}
            onChange={async (event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              if (!file) return;
              try {
                await save({ cover: await uploadPhoto(file) }, "Portada guardada");
              } catch (error) {
                console.error(error);
                toast.error("No se pudo subir esa foto. Prueba con otra en JPG o PNG.");
              }
            }}
          />
          <button type="button" className={`${secondaryClass} w-full`} disabled={busy} onClick={() => cover.current?.click()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {item.cover ? <img src={item.cover} alt="" className="size-6 rounded object-cover" /> : <ImagePlus size={18} />}
            {item.cover ? "Cambiar portada" : "Subir portada"}
          </button>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <label className="mr-auto flex min-h-11 items-center gap-3">
          <input type="checkbox" checked={item.published} disabled={busy} onChange={(event) => save({ published: event.target.checked }, event.target.checked ? "Clase publicada" : "Clase oculta")} className="size-5 accent-[#00c853]" />
          Publicada
        </label>
        {dirty ? <button type="button" className={primaryClass} disabled={busy || !draft.title.trim() || !(draft.minutes >= 1 && draft.minutes <= 240)} onClick={() => save(Object.fromEntries(fields.map((key) => [key, draft[key]])), "Clase guardada")}>Guardar</button> : null}
        <button type="button" className={secondaryClass} onClick={onPlay}><Play size={17} /> Ver</button>
        <button
          type="button" className={`${secondaryClass} text-red-400`} disabled={busy} aria-label={`Borrar ${item.title}`}
          onClick={async () => {
            if (!confirm(`¿Borrar "${item.title}" y su video? No se puede recuperar.`)) return;
            setBusy(true);
            try {
              await callOnline("remove", { id: item.id });
              toast.success("Clase borrada");
              onChange();
            } catch (error) {
              toast.error((error as Error).message);
              setBusy(false);
            }
          }}
        >
          <Trash2 size={17} />
        </button>
      </div>
    </div>
  );
}
