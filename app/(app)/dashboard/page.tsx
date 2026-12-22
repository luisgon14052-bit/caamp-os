"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { PageTitle, primaryClass, secondaryClass } from "@/components/ui/modal";
import { addDays, formatWeek, getMonday, toISODate } from "@/lib/dates";
import { getPublishedWeeks } from "@/lib/services/weeklySchedules";

export default function DashboardPage() {
  const [weeks, setWeeks] = useState<string[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    getPublishedWeeks()
      .then((data) => setWeeks(data.map((week) => week.week_start)))
      .catch((error) => {
        console.error(error);
        setFailed(true);
      });
  }, []);

  const monday = getMonday();
  const current = toISODate(monday);
  const next = toISODate(addDays(monday, 7));
  const showing = weeks?.find((week) => week <= current);

  return (
    <>
      <PageTitle title="Inicio" description="Lo que falta para que la TV esté al día." />
      {failed ? <p className="text-red-400">No se pudo conectar. Revisa tu internet y recarga la página.</p> : null}
      {!weeks ? (
        failed ? null : <p className="text-zinc-400">Cargando...</p>
      ) : (
        <div className="divide-y divide-zinc-800 rounded-2xl border border-zinc-800 bg-zinc-900/70">
          {[
            { title: "Esta semana", start: monday, ready: weeks.includes(current) },
            { title: "Próxima semana", start: addDays(monday, 7), ready: weeks.includes(next) },
          ].map((row) => (
            <div key={row.title} className="flex flex-wrap items-center justify-between gap-3 p-5">
              <div>
                <p className="text-lg font-medium">{row.title}</p>
                <p className="text-zinc-400">{formatWeek(row.start)}</p>
              </div>
              <p className={row.ready ? "text-[#00C853]" : "text-amber-400"}>
                {row.ready ? "Publicada" : "Falta publicar"}
              </p>
            </div>
          ))}
        </div>
      )}
      {weeks && showing !== current ? (
        <p className="mt-5 text-amber-400">
          {showing
            ? `Mientras tanto, la TV repite la semana del ${formatWeek(new Date(`${showing}T00:00:00`))}.`
            : "La TV no tiene ninguna semana para mostrar."}
        </p>
      ) : null}
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/schedule" className={primaryClass}>Ir a horarios</Link>
        <Link href="/media" className={secondaryClass}>Subir un anuncio</Link>
      </div>
    </>
  );
}
