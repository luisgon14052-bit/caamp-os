"use client";

import { useCallback, useEffect, useState } from "react";
import { Upload } from "lucide-react";
import { toast } from "sonner";

import { Field, Modal, PageTitle, inputClass, primaryClass, secondaryClass } from "@/components/ui/modal";
import { toISODate } from "@/lib/dates";
import { createMedia, deleteMedia, getMedia, isBirthday, updateMedia, type Media } from "@/lib/services/media";
import { uploadMedia } from "@/lib/services/mediaStorage";

const ACCEPT = "image/jpeg,image/png,image/webp,video/mp4,video/webm";
const MAX_MB = 50;

function status(item: Media) {
  const today = toISODate(new Date());
  if (!item.active) return "En pausa";
  if (item.starts_on && item.starts_on > today) return `Empieza el ${item.starts_on}`;
  if (item.ends_on && item.ends_on < today) return "Terminó";
  return item.ends_on ? `En la TV hasta el ${item.ends_on}` : "En la TV";
}

export default function MediaPage() {
  const [media, setMedia] = useState<Media[] | null>(null);
  const [editing, setEditing] = useState<Media | "new" | null>(null);

  const load = useCallback(async () => {
    try {
      setMedia((await getMedia()).filter((item) => !isBirthday(item)));
    } catch (error) {
      console.error(error);
      toast.error("No se pudieron cargar los anuncios.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function run(action: () => Promise<void>, message: string) {
    try {
      await action();
      toast.success(message);
      await load();
    } catch (error) {
      console.error(error);
      toast.error("No se pudo completar. Intenta de nuevo.");
    }
  }

  return (
    <>
      <PageTitle title="Anuncios" description="Fotos y videos que se alternan con las clases en la TV.">
        <button type="button" className={primaryClass} onClick={() => setEditing("new")}>
          <Upload size={18} />
          Subir anuncio
        </button>
      </PageTitle>

      {!media ? (
        <p className="text-zinc-400">Cargando...</p>
      ) : media.length === 0 ? (
        <p className="rounded-2xl border border-zinc-800 p-8 text-zinc-400">
          Todavía no hay anuncios. Sube una foto o un video vertical y saldrá solo en la TV.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {media.map((item) => (
            <li key={item.id} className="flex gap-4 rounded-2xl border border-zinc-800 bg-zinc-900/70 p-4">
              {item.type === "video" ? (
                <video src={item.url ?? ""} muted preload="metadata" className="h-44 w-24 shrink-0 rounded-lg bg-black object-cover" />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.url ?? ""} alt="" className="h-44 w-24 shrink-0 rounded-lg bg-black object-cover" />
              )}
              <div className="flex min-w-0 flex-1 flex-col">
                <p className="truncate text-lg font-medium">{item.name}</p>
                <p className="text-sm text-zinc-400">{status(item)}</p>
                <div className="mt-auto flex flex-wrap gap-x-4 text-sm">
                  <button type="button" className="py-2 underline-offset-4 hover:underline" onClick={() => setEditing(item)}>Editar</button>
                  <button
                    type="button"
                    className="py-2 underline-offset-4 hover:underline"
                    onClick={() => run(() => updateMedia(item.id, { active: !item.active }), item.active ? "Anuncio en pausa" : "Anuncio activado")}
                  >
                    {item.active ? "Pausar" : "Activar"}
                  </button>
                  <button
                    type="button"
                    className="py-2 text-red-400 hover:text-red-300"
                    onClick={() => {
                      if (confirm("¿Eliminar este anuncio?")) run(() => deleteMedia(item), "Anuncio eliminado");
                    }}
                  >
                    Eliminar
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {editing ? (
        <MediaDialog item={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSaved={load} />
      ) : null}
    </>
  );
}

function MediaDialog({ item, onClose, onSaved }: { item: Media | null; onClose: () => void; onSaved: () => Promise<void> }) {
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState(item?.name ?? "");
  const [startsOn, setStartsOn] = useState(item?.starts_on ?? "");
  const [endsOn, setEndsOn] = useState(item?.ends_on ?? "");
  const [seconds, setSeconds] = useState(item?.seconds ?? 12);
  const [busy, setBusy] = useState(false);
  const isVideo = file ? file.type.startsWith("video/") : item?.type === "video";

  function choose(next?: File) {
    if (!next) return;
    if (!ACCEPT.split(",").includes(next.type)) {
      toast.error("Usa una foto JPG o PNG, o un video MP4.");
      return;
    }
    if (next.size > MAX_MB * 1024 * 1024) {
      toast.error(`El archivo pesa más de ${MAX_MB} MB. Expórtalo en 1080p.`);
      return;
    }
    setFile(next);
    if (!name) setName(next.name.replace(/\.[^.]+$/, ""));
  }

  async function save(event: React.FormEvent) {
    event.preventDefault();
    if (!item && !file) {
      toast.error("Elige una foto o un video.");
      return;
    }
    if (startsOn && endsOn && endsOn < startsOn) {
      toast.error("La fecha final va después de la inicial.");
      return;
    }
    setBusy(true);
    try {
      const values = { name: name.trim(), starts_on: startsOn || null, ends_on: endsOn || null, seconds };
      if (item) await updateMedia(item.id, values);
      else await createMedia({ ...values, active: true, type: isVideo ? "video" : "image", url: await uploadMedia(file!) });
      toast.success("Anuncio guardado");
      onClose();
      await onSaved();
    } catch (error) {
      console.error(error);
      toast.error("No se pudo guardar el anuncio.");
      setBusy(false);
    }
  }

  return (
    <Modal title={item ? "Editar anuncio" : "Subir anuncio"} onClose={onClose}>
      <form onSubmit={save} className="space-y-5">
        {item ? null : (
          <Field label="Foto o video" hint="Vertical, 1080 x 1920. Video en MP4, sin sonido, de hasta 50 MB.">
            <input type="file" accept={ACCEPT} onChange={(e) => choose(e.target.files?.[0])} className={inputClass} />
          </Field>
        )}
        <Field label="Nombre">
          <input required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Desde (opcional)">
            <input type="date" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Hasta (opcional)">
            <input type="date" value={endsOn} onChange={(e) => setEndsOn(e.target.value)} className={inputClass} />
          </Field>
        </div>
        {isVideo ? null : (
          <Field label="Segundos en pantalla">
            <input type="number" min={5} max={60} value={seconds} onChange={(e) => setSeconds(Number(e.target.value))} className={inputClass} />
          </Field>
        )}
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} className={secondaryClass}>Cancelar</button>
          <button type="submit" disabled={busy} className={primaryClass}>{busy ? "Subiendo..." : "Guardar"}</button>
        </div>
      </form>
    </Modal>
  );
}
