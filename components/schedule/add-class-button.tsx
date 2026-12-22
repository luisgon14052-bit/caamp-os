"use client";

import { Plus } from "lucide-react";

export function AddClassButton({ day, onClick }: { day: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Agregar clase el ${day.toLowerCase()}`}
      className="flex size-10 items-center justify-center rounded-lg bg-white text-black transition hover:bg-zinc-200"
    >
      <Plus size={18} />
    </button>
  );
}
