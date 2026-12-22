"use client";

import { AddClassButton } from "./add-class-button";
import { CoachFaces } from "@/components/coaches/coach-faces";
import { formatTime } from "@/lib/dates";
import type { StudioClass } from "@/lib/services/classes";
import type { Coach } from "@/lib/services/coaches";
import type { ScheduleItem } from "@/lib/services/schedule";

type Props = {
  day: string;
  date: Date;
  isToday: boolean;
  items: ScheduleItem[];
  coaches: Coach[];
  classes: StudioClass[];
  onAdd: () => void;
  onEdit: (item: ScheduleItem) => void;
};

export function DayColumn({ day, date, isToday, items, coaches, classes, onAdd, onEdit }: Props) {
  return (
    <section
      className={`rounded-2xl border bg-zinc-900/70 p-4 ${isToday ? "border-zinc-400" : "border-zinc-800"}`}
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold">
          {day} <span className="font-normal text-zinc-400">{date.getDate()}</span>
        </h2>
        <AddClassButton day={day} onClick={onAdd} />
      </div>

      {items.length === 0 ? <p className="py-3 text-sm text-zinc-400">Sin clases</p> : null}

      <ul className="space-y-2">
        {items.map((item) => {
          const pair = [item.coach_id, item.coach2_id].map((id) => coaches.find((coach) => coach.id === id));
          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onEdit(item)}
                className="flex w-full items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-950 p-3 text-left transition hover:border-zinc-500"
              >
                <CoachFaces coaches={pair} size={40} />
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{formatTime(item.start_time)}</span>
                  <span className="block truncate text-sm text-zinc-300">
                    {classes.find((c) => c.id === item.class_id)?.name ?? "Clase"}
                  </span>
                  <span className="block truncate text-sm text-zinc-400">
                    {pair.filter(Boolean).map((coach) => coach!.name).join(" + ") || "Sin coach"}
                  </span>
                  {item.notes ? <span className="block truncate text-sm text-[#00C853]">{item.notes}</span> : null}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
