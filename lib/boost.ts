import "server-only";

import { FEW } from "./places";

/** Lee de Boost los lugares libres de cada clase, con una cuenta de cliente hecha solo para eso. Nunca reserva ni cambia nada. */
const HOST = "https://boostapp.top";
const env = { user: process.env.BOOST_EMAIL, password: process.env.BOOST_PASSWORD };
export const hasBoost = !!(env.user && env.password);
/** Son públicos. Con BOOST_OPEN en "false" en Vercel, solo los ve el equipo. */
export const placesOpen = process.env.BOOST_OPEN !== "false";

/** Lugares libres por hora de inicio en el estudio: { "2026-12-24T10:30": 1 }. Si quedan más de FEW no se dice cuántos. */
export type Places = Record<string, number>;
const MINUTE = 60_000;

let token = "";
let lockedUntil = 0;
let saved: { at: number; result: Promise<Places> } | null = null;

const call = (path: string, init: RequestInit = {}) =>
  fetch(HOST + path, { ...init, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(8000) });

async function login() {
  // Si Boost rechaza la cuenta, espera antes de insistir para que no la bloqueen.
  if (Date.now() < lockedUntil) throw new Error("Boost no aceptó el usuario o la contraseña");
  const response = await call("/members/login/", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ username: env.user, password: env.password }),
  });
  if (!response.ok) {
    if (response.status < 500) lockedUntil = Date.now() + 15 * MINUTE;
    throw new Error(response.status < 500 ? "Boost no aceptó el usuario o la contraseña" : `Boost no contestó (${response.status})`);
  }
  const access = (await response.json())?.tokens?.access;
  if (typeof access !== "string") throw new Error("Boost cambió su forma de entrar");
  token = access;
}

/** Hermosillo está siempre en UTC-7. */
const studioKey = (time: number) => new Date(time - 7 * 60 * MINUTE).toISOString().slice(0, 16);

type Slot = { start?: unknown; start_time?: unknown; available_spaces?: unknown };
function slotKey({ start, start_time }: Slot) {
  if (typeof start !== "string") return null;
  if (/T.*(Z|[+-]\d\d:?\d\d)$/.test(start)) {
    const time = Date.parse(start);
    return Number.isNaN(time) ? null : studioKey(time);
  }
  // Sin zona horaria, ya es la hora del estudio.
  const clock = start.includes("T") ? start.slice(11, 16) : typeof start_time === "string" ? start_time.slice(0, 5) : "";
  const key = `${start.slice(0, 10)}T${clock}`;
  return /^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(key) ? key : null;
}

async function read(): Promise<Places> {
  const day = 24 * 60 * MINUTE;
  const midnight = Math.floor((Date.now() - 7 * 60 * MINUTE) / day) * day + 7 * 60 * MINUTE;
  const at = (time: number) => new Date(time).toISOString().replace(/\.\d+Z$/, "-00:00");
  const slots = () => call(`/schedules/v1.1/slots/?start=${at(midnight)}&end=${at(midnight + 7 * day)}`, { headers: { authorization: `Bearer ${token}` } });

  if (!token) await login();
  let response = await slots();
  if (response.status === 401 || response.status === 403) {
    await login();
    response = await slots();
  }
  if (!response.ok) throw new Error(`Boost no contestó el horario (${response.status})`);
  const list: unknown = await response.json();
  if (!Array.isArray(list)) throw new Error("Boost cambió la forma de su horario");

  const places: Places = {};
  for (const slot of list as Slot[]) {
    const key = slotKey(slot);
    const free = slot.available_spaces;
    if (key && typeof free === "number" && Number.isFinite(free)) places[key] = Math.min(FEW + 1, Math.max(0, Math.floor(free)));
  }
  if (list.length && !Object.keys(places).length) throw new Error("Boost cambió la forma de su horario");
  return places;
}

/** Pregunta a Boost máximo una vez por minuto, aunque haya muchas personas viendo el horario. */
export function getPlaces() {
  if (!saved || Date.now() - saved.at > 55_000) saved = { at: Date.now(), result: read() };
  return saved.result;
}
