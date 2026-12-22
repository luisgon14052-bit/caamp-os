"use client";

import { ChevronLeft, ChevronRight, Tv } from "lucide-react";

import { primaryClass, secondaryClass } from "@/components/ui/modal";
import { useSchedule } from "@/lib/context/schedule-context";
import { formatWeek, getMonday } from "@/lib/dates";

type Props = {
  published: boolean;
  empty: boolean;
  busy: boolean;
  onPublish: (published: boolean) => void;
};

export function WeekHeader({ published, empty, busy, onPublish }: Props) {
  const { weekStart, moveWeek, goToToday } = useSchedule();
  const isCurrent = weekStart.getTime() === getMonday().getTime();

  return (
    <div className="mb-8 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold sm:text-4xl">Horarios</h1>
          <p className="mt-2 text-lg text-zinc-300">
            {formatWeek(weekStart)}
            {isCurrent ? <span className="text-zinc-400"> (esta semana)</span> : null}
          </p>
        </div>

        <div className="flex gap-2">
          <button type="button" aria-label="Semana anterior" onClick={() => moveWeek(-1)} className={secondaryClass}>
            <ChevronLeft size={20} />
          </button>
          {isCurrent ? null : (
            <button type="button" onClick={goToToday} className={secondaryClass}>Hoy</button>
          )}
          <button type="button" aria-label="Semana siguiente" onClick={() => moveWeek(1)} className={secondaryClass}>
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      <div
        className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4 sm:px-5 ${
          published ? "border-[#00C853]/50 bg-[#00C853]/10" : "border-zinc-700 bg-zinc-900"
        }`}
      >
        <div className="flex items-center gap-3">
          <Tv size={22} className={published ? "text-[#00C853]" : "text-zinc-400"} />
          <div>
            <p className="font-medium">{published ? "Publicada" : "Borrador"}</p>
            <p className="text-sm text-zinc-400">
              {published
                ? "Lo que cambies aquí llega solo a la TV en menos de un minuto."
                : "La TV no muestra esta semana hasta que la publiques."}
            </p>
          </div>
        </div>
        {published ? (
          <button type="button" disabled={busy} onClick={() => onPublish(false)} className={secondaryClass}>
            Quitar de la TV
          </button>
        ) : (
          <button type="button" disabled={busy || empty} onClick={() => onPublish(true)} className={primaryClass}>
            Publicar semana
          </button>
        )}
      </div>
    </div>
  );
}
