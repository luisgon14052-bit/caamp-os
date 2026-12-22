"use client";

import { useCallback, useEffect, useState } from "react";
import { Camera, Plus } from "lucide-react";
import { toast } from "sonner";

import { CoachFaces } from "@/components/coaches/coach-faces";
import { PhotoEditor } from "@/components/coaches/photo-editor";
import { Field, Modal, PageTitle, inputClass, primaryClass, secondaryClass } from "@/components/ui/modal";
import { createCoach, getAllCoaches, updateCoach, type Coach } from "@/lib/services/coaches";
import { uploadCoachPhoto } from "@/lib/services/storage";

export default function CoachesPage() {
  const [coaches, setCoaches] = useState<Coach[] | null>(null);
  const [photoOf, setPhotoOf] = useState<Coach | null>(null);
  const [editing, setEditing] = useState<Coach | "new" | null>(null);
  const [name, setName] = useState("");

  const load = useCallback(async () => {
    try {
      setCoaches(await getAllCoaches());
    } catch (error) {
      console.error(error);
      toast.error("No se pudieron cargar los coaches.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function run(action: () => Promise<void>, message: string) {
    try {
      await action();
      toast.success(message);
      setEditing(null);
      setPhotoOf(null);
      await load();
    } catch (error) {
      console.error(error);
      toast.error("No se pudo guardar. Intenta de nuevo.");
    }
  }

  return (
    <>
      <PageTitle title="Coaches" description="Sus nombres y fotos salen en la TV de recepción.">
        <button
          type="button"
          className={primaryClass}
          onClick={() => {
            setName("");
            setEditing("new");
          }}
        >
          <Plus size={18} />
          Agregar coach
        </button>
      </PageTitle>

      {!coaches ? (
        <p className="text-zinc-400">Cargando...</p>
      ) : (
        <ul className="divide-y divide-zinc-800 rounded-2xl border border-zinc-800 bg-zinc-900/70">
          {coaches.map((coach) => (
            <li key={coach.id} className="flex flex-wrap items-center gap-4 p-4">
              <CoachFaces coaches={[coach]} size={60} />
              <div className="min-w-32 flex-1">
                <p className="text-lg font-medium">{coach.name}</p>
                {coach.active ? null : <p className="text-sm text-zinc-400">Inactivo</p>}
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={secondaryClass} onClick={() => setPhotoOf(coach)}>
                  <Camera size={18} />
                  Editar foto
                </button>
                <button
                  type="button"
                  className={secondaryClass}
                  onClick={() => {
                    setName(coach.name);
                    setEditing(coach);
                  }}
                >
                  Nombre
                </button>
                <button
                  type="button"
                  className={secondaryClass}
                  onClick={() =>
                    run(
                      () => updateCoach(coach.id, { active: !coach.active }),
                      coach.active ? "Coach desactivado" : "Coach activado"
                    )
                  }
                >
                  {coach.active ? "Desactivar" : "Activar"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {photoOf ? (
        <PhotoEditor
          name={photoOf.name}
          currentUrl={photoOf.photo_url}
          onClose={() => setPhotoOf(null)}
          onSave={async (photo) => {
            const url = await uploadCoachPhoto(photo, photoOf.id);
            await updateCoach(photoOf.id, { photo_url: url });
            toast.success("Foto guardada");
            setPhotoOf(null);
            await load();
          }}
        />
      ) : null}

      {editing ? (
        <Modal title={editing === "new" ? "Agregar coach" : "Cambiar nombre"} onClose={() => setEditing(null)}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const value = name.trim();
              if (!value) return;
              run(
                () => (editing === "new" ? createCoach(value) : updateCoach(editing.id, { name: value })),
                "Coach guardado"
              );
            }}
          >
            <Field label="Nombre">
              <input autoFocus required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
            </Field>
            <div className="mt-6 flex justify-end">
              <button type="submit" className={primaryClass}>Guardar</button>
            </div>
          </form>
        </Modal>
      ) : null}
    </>
  );
}
