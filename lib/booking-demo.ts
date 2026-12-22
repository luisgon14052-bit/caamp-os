import { DAYS, addDays, getMonday, toISODate } from "@/lib/dates";
import { getClasses } from "@/lib/services/classes";
import { getAllCoaches, type Coach } from "@/lib/services/coaches";
import { getScheduleItems } from "@/lib/services/schedule";
import { getPublishedWeeks } from "@/lib/services/weeklySchedules";

/** Filas del salón, con la misma numeración de la app actual. El 21 es del coach. */
export const ROWS = [
  [1, 2, 3, 4, 5, 6, 7, 8],
  [9, 10, 11, 12, 13, 14, 15],
  [16, 17, 18, 19, 20],
];
export const SPOTS = 20;
export const COACH_SPOT = 21;
export const WARMUP_MINUTES = 5;

const FOCUS: Record<string, string> = {
  Lunes: "Lower body • Quads",
  Martes: "Upper body • Pull day",
  Miércoles: "All about the core",
  Jueves: "Lower body • Glutes",
  Viernes: "Upper body • Push day",
  Sábado: "Full body",
  Domingo: "Full body",
};

export type DemoClass = {
  key: string;
  start: Date;
  name: string;
  focus: string;
  coaches: Coach[];
  taken: number[];
};
export type DemoDay = { date: Date; classes: DemoClass[] };

/** Lugares ocupados de ejemplo: siempre los mismos para cada clase. */
function sampleTaken(key: string) {
  let seed = 7;
  for (const letter of key) seed = (seed * 31 + letter.charCodeAt(0)) >>> 0;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const count = random() < 0.14 ? SPOTS : 6 + Math.floor(random() * 11);
  const spots = Array.from({ length: SPOTS }, (_, index) => index + 1);
  for (let i = spots.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [spots[i], spots[j]] = [spots[j], spots[i]];
  }
  return spots.slice(0, count);
}

/** Los próximos 7 días, con el mismo horario publicado que muestra la TV. */
export async function loadDemoDays(): Promise<DemoDay[]> {
  const [weeks, coaches, classes] = await Promise.all([getPublishedWeeks(), getAllCoaches(), getClasses()]);
  const today = new Date();
  const dates = Array.from({ length: 7 }, (_, index) =>
    addDays(new Date(today.getFullYear(), today.getMonth(), today.getDate()), index)
  );
  const weekOf = (date: Date) => weeks.find((week) => week.week_start <= toISODate(getMonday(date)));

  const ids = [...new Set(dates.map((date) => weekOf(date)?.id).filter((id) => id !== undefined))];
  const items = (await Promise.all(ids.map(getScheduleItems))).flat();

  return dates.map((date) => {
    const week = weekOf(date);
    const day = DAYS[(date.getDay() + 6) % 7];
    return {
      date,
      classes: items
        .filter((item) => item.schedule_id === week?.id && item.day === day)
        .map((item) => {
          const [hour, minute] = item.start_time.split(":").map(Number);
          const start = new Date(date);
          start.setHours(hour, minute);
          const studioClass = classes.find((c) => c.id === item.class_id);
          const name = studioClass?.name ?? "Clase";
          const key = `${item.id}|${toISODate(date)}`;
          return {
            key,
            start,
            name,
            focus: item.notes ?? (name === "Strength" ? FOCUS[day] : ""),
            coaches: [item.coach_id, item.coach2_id]
              .map((id) => coaches.find((coach) => coach.id === id))
              .filter((coach) => coach !== undefined),
            taken: sampleTaken(key),
          };
        }),
    };
  });
}

export function clock(date: Date) {
  const h = date.getHours();
  return `${h % 12 || 12}:${String(date.getMinutes()).padStart(2, "0")}\u00a0${h < 12 ? "a.m." : "p.m."}`;
}

export function dayLabel(date: Date) {
  const now = new Date();
  if (toISODate(date) === toISODate(now)) return "Hoy";
  if (toISODate(date) === toISODate(addDays(now, 1))) return "Mañana";
  const text = date.toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" });
  return text[0].toUpperCase() + text.slice(1);
}
