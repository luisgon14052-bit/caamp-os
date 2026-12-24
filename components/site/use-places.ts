"use client";

import { useEffect, useState } from "react";

import { toISODate } from "@/lib/dates";
import { supabase } from "@/lib/supabase";

export type PlacesState = { places: Record<string, number>; team?: { note: string; open: boolean } };

/** Lugares libres de Boost, al día cada minuto mientras la página esté a la vista. */
export function usePlaces() {
  const [state, setState] = useState<PlacesState>({ places: {} });
  useEffect(() => {
    let alive = true;
    let staff: Promise<boolean> | null = null;
    const load = async () => {
      if (document.hidden) return;
      let next: PlacesState = { places: {} };
      try {
        const token = (await supabase.auth.getSession()).data.session?.access_token;
        staff ??= token ? Promise.resolve(supabase.rpc("is_staff")).then(({ data }) => data === true) : Promise.resolve(false);
        const team = !!token && (await staff);
        const response = await fetch(`/api/lugares${team ? "?equipo=1" : ""}`, team ? { headers: { authorization: `Bearer ${token}` } } : undefined);
        if (response.ok) {
          const data = await response.json();
          next = { places: data.places, team: team ? { note: data.note, open: data.open } : undefined };
        }
      } catch (error) {
        console.error(error);
      }
      // Si algo falla se esconden los números: mejor nada que un dato viejo.
      if (alive) setState(next);
    };
    load();
    const timer = setInterval(load, 60_000);
    document.addEventListener("visibilitychange", load);
    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
    };
  }, []);
  return state;
}

/** Busca la clase por su hora de inicio. Acepta hasta 10 minutos de diferencia entre la TV y Boost. */
export function placesFor(places: Record<string, number>, start: Date) {
  const day = toISODate(start);
  const minute = start.getHours() * 60 + start.getMinutes();
  let best: { gap: number; free: number } | undefined;
  for (const [key, free] of Object.entries(places)) {
    if (!key.startsWith(day)) continue;
    const gap = Math.abs(Number(key.slice(11, 13)) * 60 + Number(key.slice(14, 16)) - minute);
    if (gap <= 10 && (!best || gap < best.gap)) best = { gap, free };
  }
  return best?.free;
}
export const placesText = (free: number) => (free === 0 ? "Llena" : free === 1 ? "Queda 1 lugar" : `Quedan ${free} lugares`);
