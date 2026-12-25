"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Copy, ExternalLink, EyeOff, Undo2, Upload } from "lucide-react";
import { toast } from "sonner";

import { PageTitle, primaryClass, secondaryClass } from "@/components/ui/modal";
import { TV_URL } from "@/lib/navigation";
import { uploadMedia } from "@/lib/services/mediaStorage";
import {
  getThanks,
  getThanksSettings,
  setThanksStatus,
  updateThanksSettings,
  type ThanksMessage,
  type ThanksSettings,
  type ThanksStatus,
} from "@/lib/services/thanks";
import type { TablesUpdate } from "@/types/database";

const LINK = "https://www.caampstudio.mx/gracias";
const VIDEO = ["video/mp4", "video/quicktime"];
const MAX_MB = 50;

const TABS: { status: ThanksStatus; label: string; empty: string }[] = [
  { status: "pending", label: "Por aprobar", empty: "No hay mensajes por aprobar. Los nuevos aparecen aquí solos." },
  { status: "approved", label: "En la TV", empty: "Todavía no has aprobado ninguno." },
  { status: "hidden", label: "Ocultos", empty: "No has ocultado ninguno." },
];

const when = (date: string) =>
  new Date(date).toLocaleString("es-MX", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

export default function MessagesPage() {
  const [tab, setTab] = useState<ThanksStatus>("pending");
  const [list, setList] = useState<{ status: ThanksStatus; messages: ThanksMessage[]; total: number } | null>(null);
  const [settings, setSettings] = useState<ThanksSettings | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState<string[]>([]);
  const [uploading, setUploading] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const round = useRef(0);

  const load = useCallback(async () => {
    const mine = ++round.current;
    try {
      const result = await getThanks(tab);
      // Si mientras tanto se pidió otra lista, esta ya no cuenta.
      if (mine !== round.current) return;
      setList({ status: tab, ...result });
      setFailed(false);
    } catch (error) {
      console.error(error);
      if (mine === round.current) setFailed(true);
    }
  }, [tab]);

  useEffect(() => {
    load();
    const timer = setInterval(() => {
      if (!document.hidden) load();
    }, 8000);
    return () => clearInterval(timer);
  }, [load]);

  useEffect(() => {
    getThanksSettings().then(setSettings, (error) => {
      console.error(error);
      setFailed(true);
    });
  }, []);

  async function move(item: ThanksMessage, status: ThanksStatus, label: string) {
    const from = item.status;
    round.current++;
    setBusy((ids) => [...ids, item.id]);
    try {
      await setThanksStatus(item.id, status);
      setList((now) => now && { ...now, messages: now.messages.filter((m) => m.id !== item.id), total: Math.max(0, now.total - 1) });
      toast.success(label, {
        action: {
          label: "Deshacer",
          onClick: () => {
            setThanksStatus(item.id, from).then(load, () => toast.error("No se pudo deshacer."));
          },
        },
      });
    } catch (error) {
      console.error(error);
      toast.error("No se pudo guardar. Intenta de nuevo.");
    }
    setBusy((ids) => ids.filter((id) => id !== item.id));
    load();
  }

  async function change(changes: TablesUpdate<"thanks_settings">, label: string) {
    try {
      setSettings(await updateThanksSettings(changes));
      toast.success(label);
    } catch (error) {
      console.error(error);
      toast.error("No se pudo guardar. Intenta de nuevo.");
    }
  }

  async function upload(file?: File) {
    if (!file) return;
    if (!VIDEO.includes(file.type)) return void toast.error("Usa un video MP4 o MOV.");
    if (file.size > MAX_MB * 1024 * 1024) return void toast.error(`El video pesa más de ${MAX_MB} MB. Expórtalo en 720p o más corto.`);
    setUploading(true);
    try {
      await change({ video_url: await uploadMedia(file) }, "Video listo en la página");
    } catch (error) {
      console.error(error);
      toast.error("No se pudo subir el video. Intenta de nuevo.");
    }
    setUploading(false);
  }

  const current = TABS.find((item) => item.status === tab)!;
  const ready = list?.status === tab ? list : null;

  return (
    <>
      <PageTitle title="Mensajes" description="Lo que escriben los clientes. Solo sale en la TV lo que tú apruebes.">
        <button
          type="button"
          className={secondaryClass}
          onClick={() => navigator.clipboard.writeText(LINK).then(() => toast.success("Link copiado"), () => toast.error(LINK))}
        >
          <Copy size={18} />
          Copiar link
        </button>
        <a href={settings?.is_open ? "/gracias" : "/gracias?prueba"} target="_blank" rel="noreferrer" className={secondaryClass}>
          <ExternalLink size={18} />
          {settings?.is_open ? "Ver página" : "Probar página"}
        </a>
      </PageTitle>

      {failed ? (
        <p role="alert" className="mb-6 rounded-2xl border border-red-500/50 bg-red-500/10 p-4">
          No se pudieron cargar los mensajes. Revisa tu internet; si sigue igual, falta activar los mensajes en la base de datos.
        </p>
      ) : null}

      <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <section>
          <div className="mb-5 grid grid-cols-3 gap-1 rounded-xl bg-zinc-900 p-1">
            {TABS.map((item) => (
              <button
                key={item.status}
                type="button"
                aria-pressed={tab === item.status}
                onClick={() => setTab(item.status)}
                className={`min-h-11 rounded-lg px-2 text-sm font-medium sm:text-base ${tab === item.status ? "bg-white text-black" : "text-zinc-300 hover:bg-zinc-800"}`}
              >
                {item.label}
                {ready && tab === item.status ? ` (${ready.total})` : ""}
              </button>
            ))}
          </div>

          {!ready ? (
            failed ? null : <p className="text-zinc-400">Cargando...</p>
          ) : ready.messages.length === 0 ? (
            <p className="rounded-2xl border border-zinc-800 p-8 text-zinc-400">{current.empty}</p>
          ) : (
            <ul className="space-y-3">
              {ready.messages.map((item) => (
                <li key={item.id} className="rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4 sm:p-5">
                  <div className="flex items-center gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-lg font-semibold text-black">
                      {[...item.name][0]?.toLocaleUpperCase("es")}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{item.name}</span>
                      <span className="block text-sm text-zinc-400">{when(item.created_at)}</span>
                    </span>
                  </div>
                  <p className="my-4 text-lg break-words">{item.message}</p>
                  <div className="flex gap-3">
                    {tab === "pending" ? (
                      <button type="button" disabled={busy.includes(item.id)} onClick={() => move(item, "approved", "Aprobado")} className={`${primaryClass} flex-1`}>
                        <Check size={20} />
                        Aprobar
                      </button>
                    ) : null}
                    {tab === "hidden" ? (
                      <button type="button" disabled={busy.includes(item.id)} onClick={() => move(item, "approved", "Aprobado")} className={`${secondaryClass} flex-1`}>
                        <Undo2 size={18} />
                        Aprobar
                      </button>
                    ) : (
                      <button type="button" disabled={busy.includes(item.id)} onClick={() => move(item, "hidden", tab === "approved" ? "Ya no sale en la TV" : "Oculto")} className={`${secondaryClass} flex-1`}>
                        <EyeOff size={18} />
                        {tab === "approved" ? "Quitar de la TV" : "Ocultar"}
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <aside className="space-y-5">
          <Switch
            label="Recibir mensajes"
            hint="Abre la página para los clientes."
            on={settings?.is_open ?? false}
            disabled={!settings}
            onChange={(is_open) => change({ is_open }, is_open ? "La página está abierta" : "La página está cerrada")}
          />
          <Switch
            label="Mostrar en la TV"
            hint="Los aprobados entran entre el horario y los anuncios."
            on={settings?.on_tv ?? false}
            disabled={!settings}
            onChange={(on_tv) => change({ on_tv }, on_tv ? "Los mensajes salen en la TV" : "Los mensajes ya no salen en la TV")}
          />

          <div className="rounded-2xl border border-zinc-800 p-4">
            <h2 className="font-medium">Video de gracias</h2>
            {settings?.video_url ? (
              <video key={settings.video_url} src={settings.video_url} controls playsInline preload="metadata" className="mt-3 max-h-80 w-full rounded-xl bg-black" />
            ) : (
              <p className="mt-1 text-sm text-zinc-400">Todavía no hay video. Sin él, la página pasa directo al mensaje.</p>
            )}
            <input
              ref={picker}
              type="file"
              accept={VIDEO.join(",")}
              hidden
              onChange={(event) => {
                upload(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
            <button type="button" disabled={!settings || uploading} onClick={() => picker.current?.click()} className={`${secondaryClass} mt-4 w-full`}>
              <Upload size={18} />
              {uploading ? "Subiendo..." : settings?.video_url ? "Cambiar video" : "Subir video"}
            </button>
            <p className="mt-3 text-sm text-zinc-400">Vertical, de unos 30 segundos y hasta {MAX_MB} MB.</p>
          </div>

          <figure>
            <iframe src={`${TV_URL}/?vertical&vista=thanks`} title="Vista previa de los mensajes en la TV" className="aspect-[9/16] w-full rounded-2xl border border-zinc-800 bg-black" />
            <figcaption className="mt-3 text-sm text-zinc-400">
              Así se ven en la TV los aprobados.{" "}
              <a href={`${TV_URL}/?vertical&vista=thanks&prueba=14`} target="_blank" rel="noreferrer" className="underline underline-offset-4">Ver con ejemplos</a>
            </figcaption>
          </figure>
        </aside>
      </div>
    </>
  );
}

function Switch({ label, hint, on, disabled, onChange }: { label: string; hint: string; on: boolean; disabled: boolean; onChange: (on: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className="flex w-full items-center justify-between gap-4 rounded-2xl border border-zinc-800 p-4 text-left transition hover:bg-zinc-900 disabled:opacity-50"
    >
      <span>
        <span className="block font-medium">{label}</span>
        <span className="mt-1 block text-sm text-zinc-400">{hint}</span>
      </span>
      <span className={`flex h-8 w-14 shrink-0 rounded-full p-1 transition ${on ? "bg-[#00C853]" : "bg-zinc-700"}`}>
        <span className={`size-6 rounded-full bg-white transition ${on ? "translate-x-6" : ""}`} />
      </span>
    </button>
  );
}
