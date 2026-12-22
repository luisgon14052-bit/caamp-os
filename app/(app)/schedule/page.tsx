"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Copy } from "lucide-react";
import { toast } from "sonner";

import { DayColumn } from "@/components/schedule/day-column";
import { ScheduleDialog } from "@/components/schedule/schedule-dialog";
import { WeekHeader } from "@/components/schedule/week-header";
import { primaryClass } from "@/components/ui/modal";
import { useSchedule } from "@/lib/context/schedule-context";
import { DAYS, addDays, toISODate } from "@/lib/dates";
import { getClasses, type StudioClass } from "@/lib/services/classes";
import { getAllCoaches, type Coach } from "@/lib/services/coaches";
import { getScheduleItems, type ScheduleItem } from "@/lib/services/schedule";
import { copyPreviousWeek, getWeek, setPublished } from "@/lib/services/weeklySchedules";

type WeekData = { week: string; id: string | null; published: boolean; items: ScheduleItem[] };

export default function SchedulePage() {
  const { weekStart } = useSchedule();
  const week = toISODate(weekStart);
  const wanted = useRef(week);

  const [data, setData] = useState<WeekData | null>(null);
  const [coaches, setCoaches] = useState<Coach[]>([]);
  const [classes, setClasses] = useState<StudioClass[]>([]);
  const [dialog, setDialog] = useState<{ day: string; item: ScheduleItem | null } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    wanted.current = week;
    try {
      const schedule = await getWeek(week);
      const items = schedule ? await getScheduleItems(schedule.id) : [];
      // Si ya cambiaron de semana, esta respuesta ya no sirve.
      if (wanted.current !== week) return;
      setData({ week, id: schedule?.id ?? null, published: Boolean(schedule?.published), items });
    } catch (error) {
      console.error(error);
      toast.error("No se pudo cargar la semana. Revisa tu internet.");
    }
  }, [week]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    Promise.all([getAllCoaches(), getClasses()])
      .then(([coachList, classList]) => {
        setCoaches(coachList);
        setClasses(classList);
      })
      .catch((error) => {
        console.error(error);
        toast.error("No se pudieron cargar coaches y clases.");
      });
  }, []);

  const current = data?.week === week ? data : null;

  async function run(action: () => Promise<string>) {
    setBusy(true);
    try {
      toast.success(await action());
      await load();
    } catch (error) {
      console.error(error);
      toast.error("No se pudo completar. Intenta de nuevo.");
    }
    setBusy(false);
  }

  return (
    <>
      <WeekHeader
        published={current?.published ?? false}
        empty={!current?.items.length}
        busy={busy || !current}
        onPublish={(published) => {
          if (!current?.id) return;
          if (!published && !confirm("¿Quitar esta semana de la TV?")) return;
          const id = current.id;
          run(async () => {
            await setPublished(id, published);
            return published ? "Semana publicada en la TV" : "Semana guardada como borrador";
          });
        }}
      />

      {!current ? (
        <p className="text-zinc-400">Cargando...</p>
      ) : (
        <>
          {current.items.length === 0 ? (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-700 p-5">
              <div>
                <p className="text-lg font-medium">Esta semana está vacía</p>
                <p className="text-zinc-400">Copia el último horario y cambia solo lo que sea diferente.</p>
              </div>
              <button
                type="button"
                disabled={busy}
                className={primaryClass}
                onClick={() =>
                  run(async () => {
                    const copied = await copyPreviousWeek(week);
                    return copied ? `${copied} clases copiadas` : "No hay un horario anterior para copiar";
                  })
                }
              >
                <Copy size={18} />
                Copiar semana anterior
              </button>
            </div>
          ) : null}

          <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
            {DAYS.map((day, index) => {
              const date = addDays(weekStart, index);
              return (
                <DayColumn
                  key={day}
                  day={day}
                  date={date}
                  isToday={toISODate(date) === toISODate(new Date())}
                  items={current.items.filter((item) => item.day === day)}
                  coaches={coaches}
                  classes={classes}
                  onAdd={() => setDialog({ day, item: null })}
                  onEdit={(item) => setDialog({ day, item })}
                />
              );
            })}
          </div>
        </>
      )}

      {dialog ? (
        <ScheduleDialog
          week={week}
          day={dialog.day}
          item={dialog.item}
          coaches={coaches}
          classes={classes}
          onClose={() => setDialog(null)}
          onSaved={load}
        />
      ) : null}
    </>
  );
}
