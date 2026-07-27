"use client";

import { Pencil, Trash2, Users, Clock } from "lucide-react";
import { AddClassButton } from "./add-class-button";

type Props = {
  day: string;
  items: any[];
  onAdd: () => void;
  onEdit: (item: any) => void;
};

export function DayColumn({
  day,
  items,
  onAdd,
  onEdit,
}: Props) {
  return (
    <div className="rounded-3xl border border-zinc-800 bg-zinc-900/70 p-6 backdrop-blur">
      <div className="mb-6 flex items-center justify-between">
        <h2 className="text-xl font-semibold tracking-tight uppercase">
          {day}
        </h2>

        <AddClassButton onClick={onAdd} />
      </div>

      <div className="space-y-4">
        {items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-800 py-10 text-center text-sm text-zinc-500">
            Sin clases
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className="group relative overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 transition-all duration-300 hover:border-zinc-600 hover:shadow-xl"
            >
              <div
                className="absolute left-0 top-0 h-full w-1.5"
                style={{
                  background: item.classes?.color ?? "#52525B",
                }}
              />

              <button
                onClick={() => onEdit(item)}
                className="w-full p-5 text-left"
              >
                <div className="flex items-start justify-between">

                  <div>

                    <h3 className="text-lg font-semibold">
                      {item.classes?.name}
                    </h3>

                    <div className="mt-3 flex items-center gap-2 text-sm text-zinc-400">
                      <Clock size={15} />
                      {item.start_time.slice(0, 5)}
                    </div>

                    <div className="mt-2 text-sm text-zinc-300">
                      {item.coaches?.name}
                    </div>

                    <div className="mt-3 flex items-center gap-2 text-xs text-zinc-500">
                      <Users size={14} />
                      {item.capacity} lugares
                    </div>

                  </div>

                  <div className="opacity-0 transition group-hover:opacity-100">
                    <Pencil size={18} />
                  </div>

                </div>
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}