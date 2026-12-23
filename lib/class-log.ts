import type { Admin, ClassLog } from "@/lib/admin-demo";
import { CLASS_MINUTES, endOf, fortnight, inFortnight, type DemoClass, type Fortnight } from "@/lib/booking-demo";
import { hash } from "@/lib/demo-people";
import { addDays, toISODate } from "@/lib/dates";

/** Bitácora de clases: hora real de inicio y fin, retrasos y penalizaciones de coaches. */
export const STEPS = ["Llamado de atención", "Una semana sin dar clases", "Suspensión hasta que administración lo valore"];

export function logOf(state: Admin, item: DemoClass): ClassLog {
  const saved = state.logs[item.key];
  if (saved) return saved;
  // Las clases anteriores a la demo salen puntuales: no se inventan retrasos de coaches reales.
  if (endOf(item).toISOString() > state.seededAt) return { start: null, end: null, forgiven: [] };
  const start = item.start.getTime() + (hash(item.key) % 60) * 1000;
  return { start: new Date(start).toISOString(), end: new Date(start + (CLASS_MINUTES + (hash(item.key) % 3) - 1) * 60000).toISOString(), forgiven: [] };
}

/** Minutos completos de retraso al empezar. */
export const delayOf = (item: DemoClass, log: ClassLog) => (log.start ? Math.max(0, Math.floor((new Date(log.start).getTime() - item.start.getTime()) / 60000)) : 0);

export const isPenalty = (state: Admin, item: DemoClass, log: ClassLog) => delayOf(item, log) > state.prefs.grace;

export type Penalty = { item: DemoClass; delay: number; at: string };
export function penalties(state: Admin, all: DemoClass[], coachId: string, period: Fortnight): Penalty[] {
  return all
    .filter((item) => inFortnight(item, period) && item.coaches.some((coach) => String(coach.id) === coachId))
    .map((item) => ({ item, log: logOf(state, item) }))
    .filter(({ item, log }) => isPenalty(state, item, log) && !log.forgiven.includes(coachId))
    .map(({ item, log }) => ({ item, delay: delayOf(item, log), at: log.start! }));
}

export const periodKey = (coachId: string, period: Fortnight) => `${coachId}@${toISODate(period.from)}`;

export type CoachStatus = { level: 0 | 1 | 2 | 3; title: string; detail: string; count: number; until: Date | null; key: string | null };
/** El conteo vuelve a cero cada quincena, pero un castigo que sigue corriendo se conserva. */
export function coachStatus(state: Admin, all: DemoClass[], coachId: string): CoachStatus {
  const now = new Date();
  const [current, previous] = [fortnight(), fortnight(1)].map((period) => ({ period, list: penalties(state, all, coachId, period) }));
  const count = current.list.length;

  for (const { period, list } of [current, previous]) {
    const key = periodKey(coachId, period);
    if (list.length < 2 || state.reinstated.includes(key)) continue;
    if (list.length >= 3) return { level: 3, title: "Suspendido", detail: "Juntó 3 penalizaciones en la quincena. Regresa cuando administración lo valore.", count, until: null, key };
    const second = new Date(list[1].at);
    const until = addDays(new Date(second.getFullYear(), second.getMonth(), second.getDate()), 7);
    if (until > now) return { level: 2, title: "Una semana sin dar clases", detail: `Juntó 2 penalizaciones en la quincena. Regresa el ${until.toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" })}.`, count, until, key };
  }
  if (count) return { level: 1, title: count === 1 ? "Llamado de atención" : "De regreso", detail: `Lleva ${count} de 3 penalizaciones esta quincena.`, count, until: null, key: null };
  return { level: 0, title: "Al corriente", detail: "Sin penalizaciones esta quincena.", count, until: null, key: null };
}

/** Clases del horario que caen dentro del castigo y necesitan suplente. */
export const toCover = (status: CoachStatus, all: DemoClass[], coachId: string) =>
  status.level < 2 ? [] : all.filter((item) => item.start > new Date() && (!status.until || item.start < status.until) && item.coaches.some((coach) => String(coach.id) === coachId));
