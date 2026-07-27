"use client";
import { toast } from "sonner";
import { useEffect, useState } from "react";
import { getCoaches } from "@/lib/services/coaches";
import { getClasses } from "@/lib/services/classes";
import {
  createScheduleItem,
  updateScheduleItem,
  deleteScheduleItem,
} from "@/lib/services/schedule";

type ScheduleDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  day: string;
  item?: any;
  onSaved: () => Promise<void>;
};

export function ScheduleDialog({
  open,
  onOpenChange,
  day,
  item,
}: ScheduleDialogProps) {
  const [coaches, setCoaches] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);

  const [startTime, setStartTime] = useState("");
  const [coachId, setCoachId] = useState("");
  const [classId, setClassId] = useState("");
  const [capacity, setCapacity] = useState(20);
  const [notes, setNotes] = useState("");

useEffect(() => {
  if (!open) return;

  if (item) {
    setStartTime(item.start_time?.slice(0, 5) ?? "");
    setCoachId(item.coach_id ?? "");
    setClassId(item.class_id ?? "");
    setCapacity(item.capacity ?? 20);
    setNotes(item.notes ?? "");
  } else {
    setStartTime("");
    setCoachId("");
    setClassId("");
    setCapacity(20);
    setNotes("");
  }
}, [item, open]);

  useEffect(() => {
    console.log("ScheduleDialog", {
  open,
  coaches,
  classes,
});
    if (!open) return;

    async function loadData() {
  console.log("LOAD DATA");

  try {
    console.log("Antes coaches");
    const coachesData = await getCoaches();
    console.log("Coaches:", coachesData);

    console.log("Antes classes");
    const classesData = await getClasses();
    console.log("Classes:", classesData);

    setCoaches(coachesData ?? []);
    setClasses(classesData ?? []);
  } catch (error) {
    console.error("ERROR:", error);
  }
}

    loadData();
  }, [open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70">
      <div className="w-[520px] rounded-2xl border border-zinc-800 bg-zinc-900 p-8">

        <h2 className="text-2xl font-bold">
  {item ? "Editar clase" : "Nueva clase"}
</h2>

        <p className="mb-6 mt-2 text-zinc-400">
          {day}
        </p>

        <div className="space-y-4">

          <input
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className="w-full rounded-xl bg-zinc-800 px-4 py-3 outline-none"
          />

          <select
            value={coachId}
            onChange={(e) => setCoachId(e.target.value)}
            className="w-full rounded-xl bg-zinc-800 px-4 py-3 outline-none"
          >
            <option value="">
              Selecciona un coach
            </option>

            {coaches.map((coach) => (
              <option
                key={coach.id}
                value={coach.id}
              >
                {coach.name}
              </option>
            ))}
          </select>

          <select
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            className="w-full rounded-xl bg-zinc-800 px-4 py-3 outline-none"
          >
            <option value="">
              Selecciona una clase
            </option>

            {classes.map((item) => (
              <option
                key={item.id}
                value={item.id}
              >
                {item.name}
              </option>
            ))}
          </select>

          <input
            type="number"
            value={capacity}
            onChange={(e) => setCapacity(Number(e.target.value))}
            className="w-full rounded-xl bg-zinc-800 px-4 py-3 outline-none"
            placeholder="Capacidad"
          />

          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="h-24 w-full rounded-xl bg-zinc-800 px-4 py-3 outline-none"
            placeholder="Notas (opcional)"
          />

        </div>

       <div className="mt-8 flex justify-end gap-3">
  <button
  onClick={() => toast.success("Hola CAAMP 🚀")}
    className="rounded-xl border border-zinc-700 px-5 py-3"
  >
    Cancelar
  </button>

  {item && (
    <button
      onClick={async () => {
        if (!confirm("¿Eliminar esta clase?")) return;

        try {
          await deleteScheduleItem(item.id);


toast.success("Clase eliminada");

        

onOpenChange(false);

setStartTime("");
setCoachId("");
setClassId("");
setCapacity(20);
setNotes("");
        } catch (error) {
          console.error(error);
          toast.error("No se pudo eliminar la clase");
        }
      }}
      className="rounded-xl bg-red-600 px-5 py-3 font-medium text-white hover:bg-red-700"
    >
      Eliminar
    </button>
  )}

  <button
    onClick={async () => {
      if (!startTime || !coachId || !classId) {
  toast.error("Completa todos los campos.");
  return;
}

      try {
        if (item) {
          await updateScheduleItem(item.id, {
            day,
            start_time: startTime,
            coach_id: coachId,
            class_id: classId,
            capacity,
            notes,
            duration: 55,
          });

          toast.success("Clase actualizada");
        } else {
          await createScheduleItem({
            schedule_id: "147fd889-3259-44e6-b52d-c52be3586eca",
            day,
            start_time: startTime,
            coach_id: coachId,
            class_id: classId,
            capacity,
            notes,
            duration: 55,
          });

          toast.success("Clase creada");
        }

        onOpenChange(false);

        setStartTime("");
        setCoachId("");
        setClassId("");
        setCapacity(20);
        setNotes("");
      } catch (error) {
        console.error(error);
        toast.error("No se pudo guardar la clase");
      }
    }}
    className="rounded-xl bg-white px-5 py-3 font-medium text-black"
  >
    {item ? "Guardar cambios" : "Guardar"}
  </button>
</div>
      </div>
    </div>
  );
}