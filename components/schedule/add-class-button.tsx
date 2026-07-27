"use client";

import { Plus } from "lucide-react";

type AddClassButtonProps = {
  onClick: () => void;
};

export function AddClassButton({ onClick }: AddClassButtonProps) {
  return (
    <button
  onClick={() => {
    console.log("BOTON");
    alert("BOTON");
    onClick();
  }}
  className="flex items-center gap-2 text-sm bg-white text-black px-3 py-2 rounded-lg hover:opacity-90 transition"
>
  <Plus size={16} />
  Agregar
</button>
  );
}