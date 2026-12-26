"use client";

import { useCallback, useEffect, useState } from "react";
import { Cake, Trash2, Tv } from "lucide-react";
import { toast } from "sonner";

import { Field, PageTitle, inputClass, primaryClass, secondaryClass } from "@/components/ui/modal";
import { toISODate } from "@/lib/dates";
import { TV_URL } from "@/lib/navigation";
import { createBirthday, deleteMedia, getMedia, isBirthday, type Media } from "@/lib/services/media";
import { sendToTv } from "@/lib/services/tvControl";

const longDay = (day: string) =>
  new Date(`${day}T12:00:00`).toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" });

export default function BirthdaysPage() {
  const today = toISODate(new Date());
  const [list, setList] = useState<Media[] | null>(null);
  const [name, setName] = useState("");
  const [day, setDay] = useState(today);
  const [preview, setPreview] = useState("Nombre");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const now = toISODate(new Date());
      const all = (await getMedia()).filter((item) => isBirthday(item) && (item.ends_on ?? "") >= now);
      setList(all.sort((a, b) => (a.starts_on ?? "").localeCompare(b.starts_on ?? "")));
    } catch (error) {
      console.error(error);
      toast.error("No se pudieron cargar los cumpleaños.");
    }
  }, []);

  useEffect(() => {
    // Un link como /cumples?nombre=Ana ya trae el nombre escrito.
    const given = new URLSearchParams(window.location.search).get("nombre")?.slice(0, 24);
    if (given) setName(given);
    load();
  }, [load]);

  // La vista previa cambia cuando se deja de escribir.
  useEffect(() => {
    const timer = setTimeout(() => setPreview(name.trim() || "Nombre"), 600);
    return () => clearTimeout(timer);
  }, [name]);

  async function run(action: () => Promise<unknown>, message: string) {
    setBusy(true);
    try {
      await action();
      toast.success(message);
      await load();
    } catch (error) {
      console.error(error);
      toast.error("No se pudo completar. Intenta de nuevo.");
    }
    setBusy(false);
  }

  return (
    <>
      <PageTitle title="Cumpleaños" description="Escribe el nombre y la felicitación sale en la TV ese día, entre las clases." />

      <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_auto]">
        <div className="space-y-10">
          <form
            className="space-y-5"
            onSubmit={(event) => {
              event.preventDefault();
              const clean = name.trim().replace(/\s+/g, " ");
              if (!clean) return void toast.error("Escribe el nombre.");
              if (list?.some((item) => item.starts_on === day && item.name.toLowerCase() === clean.toLowerCase())) {
                return void toast.error(`${clean} ya está ese día.`);
              }
              run(async () => {
                await createBirthday(clean, day);
                setName("");
              }, day === today ? `La felicitación de ${clean} ya está en la TV` : `Guardado para el ${longDay(day)}`);
            }}
          >
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Nombre">
                <input value={name} maxLength={24} autoCapitalize="words" autoComplete="off" onChange={(e) => setName(e.target.value)} className={inputClass} />
              </Field>
              <Field label="Día">
                <input type="date" required min={today} value={day} onChange={(e) => setDay(e.target.value)} className={inputClass} />
              </Field>
            </div>
            <button type="submit" disabled={busy || !list} className={`${primaryClass} min-h-14 w-full text-lg sm:w-auto`}>
              <Cake size={20} />
              Poner en la TV
            </button>
          </form>

          <section>
            <h2 className="mb-4 text-xl font-semibold">Hoy y los que siguen</h2>
            {!list ? (
              <p className="text-zinc-400">Cargando...</p>
            ) : list.length === 0 ? (
              <p className="rounded-2xl border border-zinc-800 p-6 text-zinc-400">No hay cumpleaños guardados.</p>
            ) : (
              <ul className="space-y-3">
                {list.map((item) => (
                  <li key={item.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
                    <div className="min-w-0">
                      <p className="truncate text-lg font-medium">{item.name}</p>
                      <p className="text-sm text-zinc-400">{item.starts_on === today ? "Hoy" : longDay(item.starts_on!)}</p>
                    </div>
                    <div className="flex gap-3">
                      {item.starts_on === today ? (
                        <button type="button" disabled={busy} className={secondaryClass} onClick={() => run(() => sendToTv("ad", { mediaId: item.id }), "Enviado a la TV")}>
                          <Tv size={18} />
                          Mostrar ahora
                        </button>
                      ) : null}
                      <button
                        type="button"
                        disabled={busy}
                        aria-label={`Quitar a ${item.name}`}
                        className={secondaryClass}
                        onClick={() => {
                          if (confirm(`¿Quitar la felicitación de ${item.name}?`)) run(() => deleteMedia(item), "Felicitación eliminada");
                        }}
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <figure className="mx-auto">
          <iframe
            key={preview}
            src={`${TV_URL}/?vertical&cumple=${encodeURIComponent(preview)}`}
            title="Vista previa de la felicitación"
            className="aspect-[9/16] h-[64dvh] rounded-2xl border border-zinc-800 bg-black"
          />
          <figcaption className="mt-3 text-sm text-zinc-400">Así se va a ver.</figcaption>
        </figure>
      </div>
    </>
  );
}
