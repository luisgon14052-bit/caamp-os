"use client";

import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Upload,
} from "lucide-react";

import { toast } from "sonner";

import {
  publishSchedule,
  createWeeklySchedule,
  getScheduleItemsBySchedule,
  duplicateScheduleItems,
} from "@/lib/services/weeklySchedules";

import { useSchedule } from "@/lib/context/schedule-context";

export function WeekHeader() {
  const { scheduleId } = useSchedule();

  async function handlePublish() {
    try {
      await publishSchedule(scheduleId);

      toast.success("Horario publicado", {
        description: "El horario ya está disponible en CAAMP TV.",
      });
    } catch (error) {
      console.error(error);

      toast.error("No se pudo publicar el horario.");
    }
  }

  async function handleDuplicate() {
    try {
      const items = await getScheduleItemsBySchedule(scheduleId);

      const nextWeek = new Date();
      nextWeek.setDate(nextWeek.getDate() + 7);

      const weekStart = nextWeek.toISOString().split("T")[0];

      const newSchedule = await createWeeklySchedule(weekStart);

      await duplicateScheduleItems(
        newSchedule.id,
        items ?? []
      );

      toast.success("Semana duplicada", {
        description: `${items?.length ?? 0} clases copiadas.`,
      });
    } catch (error) {
      console.error(error);

      toast.error("No se pudo duplicar la semana.");
    }
  }

  return (
    <div className="flex items-center justify-between">
      <div>
        <h1
          className="text-4xl font-bold"
          style={{ fontFamily: "var(--font-tt-hoves)" }}
        >
          Schedule
        </h1>

        <p className="mt-2 text-zinc-400">
          Semana del 14 al 20 de julio
        </p>
      </div>

      <div className="flex items-center gap-3">
        <button className="flex items-center gap-2 rounded-xl border border-zinc-700 px-4 py-2">
          <ChevronLeft size={18} />
          Semana anterior
        </button>

        <button className="flex items-center gap-2 rounded-xl border border-zinc-700 px-4 py-2">
          Semana siguiente
          <ChevronRight size={18} />
        </button>

        <button
          onClick={handleDuplicate}
          className="flex items-center gap-2 rounded-xl border border-zinc-700 px-4 py-2 transition hover:bg-zinc-800"
        >
          <Copy size={18} />
          Duplicate Week
        </button>

        <button
          onClick={handlePublish}
          className="flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-black transition hover:bg-zinc-200"
        >
          <Upload size={18} />
          Publicar
        </button>
      </div>
    </div>
  );
}