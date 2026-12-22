"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { Field, PageTitle, inputClass, primaryClass } from "@/components/ui/modal";
import { useAccount } from "@/components/auth/auth-gate";
import { addStaff, getStaff, removeStaff } from "@/lib/services/staff";
import type { Tables } from "@/types/database";

export default function SettingsPage() {
  const account = useAccount();
  const [staff, setStaff] = useState<Tables<"staff">[]>([]);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const isAdmin = staff.some((person) => person.email === account.email && person.is_admin);

  const load = useCallback(async () => {
    try {
      setStaff(await getStaff());
    } catch (error) {
      console.error(error);
      toast.error("No se pudo cargar el equipo.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function run(action: () => Promise<void>, message: string) {
    try {
      await action();
      toast.success(message);
      await load();
    } catch (error) {
      console.error(error);
      toast.error("No se pudo completar. Intenta de nuevo.");
    }
  }

  return (
    <>
      <PageTitle title="Equipo" description="Quién puede entrar y cambiar horarios, fotos y anuncios." />
      <ul className="divide-y divide-zinc-800 rounded-2xl border border-zinc-800 bg-zinc-900/70">
        {staff.map((person) => (
          <li key={person.email} className="flex items-center justify-between gap-4 p-4">
            <div className="min-w-0">
              <p className="truncate font-medium">{person.name ?? person.email}</p>
              <p className="truncate text-sm text-zinc-400">
                {person.email}{person.is_admin ? ", administrador" : ""}
              </p>
            </div>
            {isAdmin && person.email !== account.email ? (
              <button
                type="button"
                className="p-2 text-red-400 hover:text-red-300"
                onClick={() => {
                  if (confirm(`¿Quitar el acceso de ${person.name ?? person.email}?`)) {
                    run(() => removeStaff(person.email), "Acceso eliminado");
                  }
                }}
              >
                Quitar
              </button>
            ) : null}
          </li>
        ))}
      </ul>

      {isAdmin ? (
        <form
          className="mt-8 max-w-lg space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            run(async () => {
              await addStaff(email, name);
              setEmail("");
              setName("");
            }, "Acceso agregado");
          }}
        >
          <h2 className="text-xl font-semibold">Dar acceso</h2>
          <Field label="Nombre">
            <input value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
          </Field>
          <Field label="Correo" hint="Su usuario y contraseña se crean en Supabase, en Authentication > Users > Add user, con este mismo correo.">
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} />
          </Field>
          <button type="submit" className={primaryClass}>Dar acceso</button>
        </form>
      ) : null}
    </>
  );
}
