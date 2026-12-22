"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";

import { Field, Modal, PageTitle, inputClass, primaryClass, secondaryClass } from "@/components/ui/modal";
import { getClasses, saveClass, type StudioClass } from "@/lib/services/classes";

export default function ClassesPage() {
  const [classes, setClasses] = useState<StudioClass[] | null>(null);
  const [editing, setEditing] = useState<StudioClass | "new" | null>(null);
  const [name, setName] = useState("");
  const [duration, setDuration] = useState(55);

  const load = useCallback(async () => {
    try {
      setClasses(await getClasses());
    } catch (error) {
      console.error(error);
      toast.error("No se pudieron cargar las clases.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function open(item: StudioClass | "new") {
    setName(item === "new" ? "" : item.name);
    setDuration(item === "new" ? 55 : item.duration ?? 55);
    setEditing(item);
  }

  async function save(id: string | null, values: Parameters<typeof saveClass>[1]) {
    try {
      await saveClass(id, values);
      toast.success("Clase guardada");
      setEditing(null);
      await load();
    } catch (error) {
      console.error(error);
      toast.error("No se pudo guardar la clase.");
    }
  }

  return (
    <>
      <PageTitle title="Clases" description="Los tipos de clase que puedes poner en el horario.">
        <button type="button" className={primaryClass} onClick={() => open("new")}>
          <Plus size={18} />
          Agregar clase
        </button>
      </PageTitle>

      {!classes ? (
        <p className="text-zinc-400">Cargando...</p>
      ) : (
        <ul className="divide-y divide-zinc-800 rounded-2xl border border-zinc-800 bg-zinc-900/70">
          {classes.map((item) => (
            <li key={item.id} className="flex flex-wrap items-center gap-4 p-4">
              <div className="flex-1">
                <p className="text-lg font-medium">{item.name}</p>
                <p className="text-sm text-zinc-400">
                  {item.duration ?? 55} min{item.active === false ? ", inactiva" : ""}
                </p>
              </div>
              <button type="button" className={secondaryClass} onClick={() => open(item)}>Editar</button>
              <button
                type="button"
                className={secondaryClass}
                onClick={() => save(item.id, { name: item.name, active: item.active === false })}
              >
                {item.active === false ? "Activar" : "Desactivar"}
              </button>
            </li>
          ))}
        </ul>
      )}

      {editing ? (
        <Modal title={editing === "new" ? "Agregar clase" : "Editar clase"} onClose={() => setEditing(null)}>
          <form
            className="space-y-5"
            onSubmit={(event) => {
              event.preventDefault();
              if (name.trim()) save(editing === "new" ? null : editing.id, { name: name.trim(), duration });
            }}
          >
            <Field label="Nombre">
              <input autoFocus required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
            </Field>
            <Field label="Duración en minutos">
              <input type="number" min={5} max={240} required value={duration} onChange={(e) => setDuration(Number(e.target.value))} className={inputClass} />
            </Field>
            <div className="flex justify-end">
              <button type="submit" className={primaryClass}>Guardar</button>
            </div>
          </form>
        </Modal>
      ) : null}
    </>
  );
}
