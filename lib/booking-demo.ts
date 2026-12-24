import { DAYS, addDays, getMonday, studioNow, toISODate } from "@/lib/dates";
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
  const luck = random();
  // Las de 19 tienen una cancelación tardía: sirven para ver el bono de clase llena.
  const count = luck < 0.14 ? SPOTS : luck < 0.26 ? SPOTS - 1 : 6 + Math.floor(random() * 11);
  const spots = Array.from({ length: SPOTS }, (_, index) => index + 1);
  for (let i = spots.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [spots[i], spots[j]] = [spots[j], spots[i]];
  }
  return spots.slice(0, count);
}

export const CLASS_MINUTES = 55;
export const endOf = (item: DemoClass) => new Date(item.start.getTime() + CLASS_MINUTES * 60000);

export type Fortnight = { from: Date; to: Date; label: string };
/** Quincena de una fecha: del 1 al 15, o del 16 al fin de mes. `back` cuenta quincenas hacia atrás. */
export function fortnight(back = 0, date = new Date()): Fortnight {
  const half = date.getFullYear() * 24 + date.getMonth() * 2 + (date.getDate() > 15 ? 1 : 0) - back;
  const year = Math.floor(half / 24);
  const month = Math.floor((half % 24) / 2);
  const second = half % 2 === 1;
  const from = new Date(year, month, second ? 16 : 1);
  const to = second ? new Date(year, month + 1, 0) : new Date(year, month, 15);
  return { from, to, label: `${from.getDate()} al ${to.getDate()} ${from.toLocaleDateString("es-MX", { month: "short" }).replace(".", "")}` };
}
export const inFortnight = (item: DemoClass, period: Fortnight) => item.start >= period.from && item.start < addDays(period.to, 1);

/** Los próximos 7 días, y todo lo que hace falta para dos quincenas de historial. */
export async function loadDemo(): Promise<{ days: DemoDay[]; all: DemoClass[] }> {
  const now = studioNow();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const from = fortnight(1, now).from;
  const last = new Date(Math.max(fortnight(0, now).to.getTime(), addDays(today, 6).getTime()));
  const range = await loadDemoDays(from, Math.round((last.getTime() - from.getTime()) / 86400000) + 1);
  const start = range.findIndex((day) => toISODate(day.date) === toISODate(today));
  return { days: range.slice(start, start + 7), all: range.flatMap((day) => day.classes) };
}

/** Clases con el mismo horario publicado que muestra la TV. Antes de la primera semana publicada se repite esa. */
export async function loadDemoDays(from: Date, count: number): Promise<DemoDay[]> {
  const [weeks, coaches, classes] = await Promise.all([getPublishedWeeks(), getAllCoaches(), getClasses()]);
  const dates = Array.from({ length: count }, (_, index) => addDays(from, index));
  const weekOf = (date: Date) => weeks.find((week) => week.week_start <= toISODate(getMonday(date))) ?? weeks[weeks.length - 1];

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
  const now = studioNow();
  if (toISODate(date) === toISODate(now)) return "Hoy";
  if (toISODate(date) === toISODate(addDays(now, 1))) return "Mañana";
  const text = date.toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" });
  return text[0].toUpperCase() + text.slice(1);
}
