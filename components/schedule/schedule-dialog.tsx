"use client";

import { useState } from "react";
import { toast } from "sonner";

import { Field, Modal, inputClass, primaryClass, secondaryClass } from "@/components/ui/modal";
import type { StudioClass } from "@/lib/services/classes";
import type { Coach } from "@/lib/services/coaches";
import {
  createScheduleItem,
  deleteScheduleItem,
  updateScheduleItem,
  type ScheduleItem,
} from "@/lib/services/schedule";
import { ensureWeek } from "@/lib/services/weeklySchedules";

type Props = {
  week: string;
  day: string;
  item: ScheduleItem | null;
  coaches: Coach[];
  classes: StudioClass[];
  onClose: () => void;
  onSaved: () => Promise<void>;
};

export function ScheduleDialog({ week, day, item, coaches, classes, onClose, onSaved }: Props) {
  const [startTime, setStartTime] = useState(item?.start_time.slice(0, 5) ?? "");
  const [classId, setClassId] = useState(item?.class_id ?? "");
  const [coachId, setCoachId] = useState(item?.coach_id ?? "");
  const [duo, setDuo] = useState(Boolean(item?.coach2_id));
  const [coach2Id, setCoach2Id] = useState(item?.coach2_id ?? "");
  const [duration, setDuration] = useState(item?.duration ?? 55);
  const [notes, setNotes] = useState(item?.notes ?? "");
  const [busy, setBusy] = useState(false);

  const activeClasses = classes.filter((c) => c.active !== false || c.id === classId);
  const activeCoaches = coaches.filter((c) => c.active || c.id === coachId || c.id === coach2Id);

  async function run(action: () => Promise<void>, done: string, failed: string) {
    setBusy(true);
    try {
      await action();
      toast.success(done);
      onClose();
      await onSaved();
    } catch (error) {
      console.error(error);
      toast.error(failed);
      setBusy(false);
    }
  }

  function save(event: React.FormEvent) {
    event.preventDefault();
    const values = {
      day,
      start_time: startTime,
      class_id: classId,
      coach_id: coachId,
      coach2_id: duo ? coach2Id : null,
      duration,
      notes: notes.trim() || null,
    };

    run(
      async () => {
        if (item) return updateScheduleItem(item.id, values);
        const schedule = await ensureWeek(week);
        await createScheduleItem({ ...values, capacity: 20, schedule_id: schedule.id });
      },
      item ? "Clase actualizada" : "Clase agregada",
      "No se pudo guardar la clase."
    );
  }

  return (
    <Modal title={item ? "Editar clase" : "Agregar clase"} subtitle={day} onClose={onClose}>
      <form onSubmit={save} className="space-y-5">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Hora">
            <input type="time" required value={startTime} onChange={(e) => setStartTime(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Minutos">
            <input type="number" min={5} max={240} required value={duration} onChange={(e) => setDuration(Number(e.target.value))} className={inputClass} />
          </Field>
        </div>

        <Field label="Clase">
          <select
            required
            value={classId}
            onChange={(e) => {
              setClassId(e.target.value);
              setDuration(classes.find((c) => c.id === e.target.value)?.duration ?? 55);
            }}
            className={inputClass}
          >
            <option value="">Elige una clase</option>
            {activeClasses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>

        <Field label="Coach">
          <select required value={coachId} onChange={(e) => setCoachId(e.target.value)} className={inputClass}>
            <option value="">Elige un coach</option>
            {activeCoaches.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </Field>

        <label className="flex items-center gap-3 py-1">
          <input type="checkbox" checked={duo} onChange={(e) => setDuo(e.target.checked)} className="size-5 accent-white" />
          Clase duo (dos coaches)
        </label>

        {duo ? (
          <Field label="Segundo coach">
            <select required value={coach2Id} onChange={(e) => setCoach2Id(e.target.value)} className={inputClass}>
              <option value="">Elige un coach</option>
              {activeCoaches.filter((c) => c.id !== coachId).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
        ) : null}

        <Field label="Enfoque (opcional)" hint="Sale en la TV. Si lo dejas vacío en Strength, se usa el enfoque normal del día.">
          <input maxLength={40} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Lower body • Glutes" className={inputClass} />
        </Field>

        <div className="flex flex-wrap justify-end gap-3 pt-2">
          {item ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                if (confirm("¿Eliminar esta clase?")) {
                  run(() => deleteScheduleItem(item.id), "Clase eliminada", "No se pudo eliminar la clase.");
                }
              }}
              className="mr-auto rounded-xl px-3 py-3 text-red-400 hover:text-red-300"
            >
              Eliminar
            </button>
          ) : null}
          <button type="button" onClick={onClose} className={secondaryClass}>Cancelar</button>
          <button type="submit" disabled={busy} className={primaryClass}>{busy ? "Guardando..." : "Guardar"}</button>
        </div>
      </form>
    </Modal>
  );
}
