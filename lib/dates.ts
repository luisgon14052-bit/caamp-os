export const DAYS = [
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
  "Domingo",
] as const;

/** Fecha local en formato AAAA-MM-DD (sin pasar por UTC, que cambia el día en la noche). */
export function toISODate(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate()
  ).padStart(2, "0")}`;
}

/** Punto final, sin duplicarlo después de "p.m." */
export const dot = (text: string) => (text.endsWith(".") ? text : `${text}.`);

export function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function getMonday(date = new Date()) {
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return addDays(monday, -((monday.getDay() + 6) % 7));
}

export function formatWeek(start: Date) {
  const end = addDays(start, 6);
  const from = start.toLocaleDateString("es-MX", { day: "numeric", month: "long" });
  const to = end.toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" });
  return `${from} al ${to}`;
}

/** "17:20:00" a "5:20 p.m." */
export function formatTime(time: string) {
  const [h, m] = time.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "a.m." : "p.m."}`;
}

/** La hora del estudio. Hermosillo está siempre en UTC-7, así que da igual desde dónde se abra la página. */
export function studioNow() {
  const now = new Date();
  return new Date(now.getTime() + (now.getTimezoneOffset() - 7 * 60) * 60000);
}
