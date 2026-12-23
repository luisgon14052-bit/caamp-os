import { PLANS, planOf, type OwnedPlan, type Plan } from "@/lib/booking-plans";
import { ROWS, SPOTS, clock, endOf, type DemoClass } from "@/lib/booking-demo";
import { CARE, NAMES, careOf, hash, roster } from "@/lib/demo-people";
import { dot, toISODate } from "@/lib/dates";

/**
 * Datos de la demo de administración. Clientes, ventas, gastos y tarifas son inventados;
 * los planes, el horario y los coaches son los del estudio. Todo vive en este navegador.
 */
export type Method = "En línea" | "Efectivo" | "Terminal" | "Transferencia";
export const METHODS: Method[] = ["Efectivo", "Terminal", "Transferencia", "En línea"];

export type ClientEvent = { at: string; kind: "strike" | "fine" | "paid" | "forgiven"; text: string };

export type Client = {
  id: string;
  name: string;
  phone: string;
  planId: string | null;
  left: number | null;
  expires: string;
  frozen: boolean;
  frozenAt?: string;
  away: number;
  visits: number;
  debt: number;
  /** Cancelaciones tardías. Al juntar las del límite se pone la multa y no puede reservar. */
  strikes: number;
  fine: number;
  /** Por qué tiene cada strike o multa. */
  events: ClientEvent[];
  waiver: boolean;
  care: string;
  emergency: string;
  note: string;
  joined: string;
};
export type SaleItem = { kind: "plan" | "product" | "fine"; ref: string; label: string; qty: number; price: number };
export type Sale = { id: string; at: string; clientId: string | null; client: string; items: SaleItem[]; discount: number; total: number; method: Method; paid: boolean; you?: boolean };
export type Product = { id: string; name: string; price: number; stock: number };
export type StockMove = { id: string; at: string; product: string; qty: number; kind: "Venta" | "Entrada" };
export type CashMove = { id: string; at: string; label: string; amount: number };
export type Cut = { id: string; at: string; expected: number; counted: number };
export type Expense = { id: string; category: string; label: string; amount: number };
export type Coupon = { id: string; code: string; percent: number; active: boolean };
export type Cancel = { spot: number; name: string; clientId: string | null; at: string; late: boolean; base?: boolean };
export type Room = { here: number[] | null; cancels: Cancel[]; added: { spot: number; clientId: string; paid: boolean }[]; wait: string[] | null };
export type RoleName = "Dueño" | "Recepción" | "Coach";
export type StaffMember = { id: string; name: string; role: RoleName };
export type Notice = { id: string; at: string; title: string; body: string; to: string; count: number };
/** `grace`: minutos de retraso que todavía no penalizan al coach. */
export type Prefs = { cancelHours: number; strikes: number; fine: number; autoWait: boolean; grace: number };
/** Horas reales de la clase. `forgiven`: coaches a los que administración les quitó la penalización. */
export type ClassLog = { start: string | null; end: string | null; forgiven: string[] };
export type AuditEntry = { id: string; at: string; text: string; reason: string };

export const SECTIONS = ["Inicio", "Reservas", "Clientes", "Vender", "Caja", "Bitácora", "Reportes", "Números", "Coaches", "Ajustes"] as const;
export type Section = (typeof SECTIONS)[number];

export type Admin = {
  version: number;
  month: string;
  clients: Client[];
  sales: Sale[];
  products: Product[];
  stock: StockMove[];
  cash: CashMove[];
  fund: number;
  cuts: Cut[];
  expenses: Expense[];
  platforms: { Wellhub: number; Totalpass: number };
  plans: (Plan & { active: boolean })[];
  coupons: Coupon[];
  rooms: Record<string, Room>;
  rates: Record<string, number>;
  bonus: number;
  /** Hasta este momento los datos de asistencia y bitácora son de ejemplo. */
  seededAt: string;
  logs: Record<string, ClassLog>;
  audit: AuditEntry[];
  /** Coach y quincena que administración ya valoró y reincorporó. */
  reinstated: string[];
  prefs: Prefs;
  staff: StaffMember[];
  access: Record<"Recepción" | "Coach", Section[]>;
  notices: Notice[];
  reminded: string[];
};

const VERSION = 4;
const STORE = "caamp-demo-admin";
export const RATE = 250;
export const FREQUENT = 4;
const PREFS: Prefs = { cancelHours: 3, strikes: 3, fine: 300, autoWait: true, grace: 2 };
export const PAST = [214300, 241800, 268500, 301200, 335400];
export const EXPENSES = ["Renta", "Nómina staff", "Luz", "Agua", "Internet", "Limpieza", "Publicidad", "Insumos", "Otros"];

const DAY = 86400000;
const SOLD: Record<string, number> = { taste: 38, week: 14, winter: 41, quick: 46, five: 22, mcv: 61, quarter: 9, half: 3, year: 2 };
const LAST = ["Aguilar", "Bravo", "Campos", "Durán", "Esquer", "Félix", "Gámez", "Herrera", "Islas", "Juárez", "Lugo", "Montaño", "Noriega", "Ochoa", "Palafox", "Quijada", "Romo", "Sotelo", "Tapia", "Valdez"];

export const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
export const daysTo = (iso: string) => Math.ceil((new Date(iso).getTime() - Date.now()) / DAY);

function randomizer(seed: number) {
  let value = seed;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function expiry(plan: Plan, from: Date) {
  const date = new Date(from);
  if (plan.months) date.setMonth(date.getMonth() + plan.months);
  else date.setDate(date.getDate() + (plan.days ?? 30));
  return date.toISOString();
}

export function seedAdmin(classes: DemoClass[]): Admin {
  const random = randomizer(2026);
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth(), 1, 6).getTime();
  const names = [...NAMES];
  for (let i = 0; names.length < 262; i++) names.push(`${NAMES[(i * 7) % NAMES.length].split(" ")[0]} ${LAST[(i * 3 + Math.floor(i / 24)) % LAST.length]}`);

  // El orden mezclado evita que un mismo plan quede junto en la lista.
  const bag = Object.entries(SOLD).flatMap(([id, count]) => Array<string>(count).fill(id));
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }

  const clients: Client[] = [];
  const sales: Sale[] = [];
  names.forEach((name, index) => {
    const planId = bag[index] ?? null;
    const plan = PLANS.find((item) => item.id === planId);
    const at = new Date(first + random() * (now.getTime() - first));
    const used = plan?.classes ? Math.min(plan.classes, Math.floor(random() * (plan.classes + 1))) : 0;
    const care = index < NAMES.length ? careOf(name) : index % 14 === 2 ? CARE[index % 2] : null;
    const id = `c${index}`;
    clients.push({
      id,
      name,
      phone: `662 555 ${String(1000 + ((index * 37) % 9000)).padStart(4, "0")}`,
      planId,
      left: plan ? (plan.classes === null ? null : plan.classes - used) : 0,
      expires: plan ? expiry(plan, at) : new Date(first - (3 + index % 20) * DAY).toISOString(),
      frozen: false,
      away: plan ? Math.floor(random() * 6) : 20 + (index % 25),
      visits: plan ? (plan.classes ? used : 2 + Math.floor(random() * 15)) : 0,
      debt: 0,
      strikes: 0,
      fine: 0,
      events: [],
      waiver: index % 11 !== 5,
      care: care ? `${care.health[0]}. ${care.note}` : "",
      emergency: `${NAMES[(index + 5) % NAMES.length].split(" ")[0]}, 662 555 ${String(2000 + ((index * 53) % 7000))}`,
      note: "",
      joined: new Date(plan && index % 14 === 0 ? at : first - (20 + (index * 11) % 700) * DAY).toISOString(),
    });
    if (plan) {
      const method: Method = random() < 0.62 ? "En línea" : (["Terminal", "Efectivo", "Transferencia"] as Method[])[Math.floor(random() * 3)];
      sales.push({ id: `s${index}`, at: at.toISOString(), clientId: id, client: name, items: [{ kind: "plan", ref: plan.id, label: plan.name, qty: 1, price: plan.price }], discount: 0, total: plan.price, method, paid: true });
    }
  });

  // Pendientes de ejemplo que aparecen en Inicio.
  const tune = (name: string, change: Partial<Client>) => Object.assign(clients.find((item) => item.name === name)!, change);
  const soon = (days: number) => new Date(now.getTime() + days * DAY).toISOString();
  for (const name of ["Iván Castro", "Regina Mora"]) tune(name, { planId: "mcv", left: null, expires: soon(1), debt: 1850 });
  tune("Marco Peña", { away: 14 });
  tune("Carla Núñez", { away: 16 });

  // Strikes: los de la lista de cada clase, más algunos en clientes que no salen en ellas.
  const strike = (name: string, item: DemoClass, at: string) => {
    const client = clients.find((other) => other.name === name)!;
    // Quien ya debía la multa la pagó antes de volver a reservar.
    const ready = client.fine ? { ...client, strikes: 0, fine: 0, events: [...client.events, { at, kind: "paid" as const, text: `Pagó la multa de $${client.fine}` }] } : client;
    Object.assign(client, addStrike(ready, PREFS, item, at));
  };
  const past = classes.filter((item) => item.start < now);
  for (const item of past) for (const cancel of sampleCancels(item)) if (cancel.late) strike(cancel.name, item, cancel.at);
  for (let i = NAMES.length; past.length && i < clients.length; i++) {
    const count = i === 30 || i === 47 ? 3 : i % 17 === 8 ? 2 : i % 13 === 4 ? 1 : 0;
    for (let k = count; k > 0; k--) {
      const item = past[Math.max(0, past.length - k * 5 - (i % 5))];
      strike(clients[i].name, item, new Date(item.start.getTime() - (25 + ((i * 7) % 120)) * 60000).toISOString());
    }
  }

  const products: Product[] = [
    { id: "agua", name: "Agua", price: 25, stock: 48 },
    { id: "celsius", name: "Celsius", price: 55, stock: 31 },
    { id: "barebells", name: "Barebells", price: 75, stock: 4 },
    { id: "fairlife", name: "Fairlife", price: 70, stock: 17 },
    { id: "calcetas", name: "Calcetas", price: 180, stock: 12 },
  ];
  const stock: StockMove[] = [];
  for (let i = 0; i < 70; i++) {
    const product = products[Math.floor(random() * products.length)];
    const buyer = clients[Math.floor(random() * 230)];
    const at = new Date(i < 5 ? now.getTime() - (i * 47 + 9) * 60000 : first + random() * (now.getTime() - first)).toISOString();
    sales.push({ id: `p${i}`, at, clientId: buyer.id, client: buyer.name, items: [{ kind: "product", ref: product.id, label: product.name, qty: 1, price: product.price }], discount: 0, total: product.price, method: i % 3 ? "Terminal" : "Efectivo", paid: true });
    stock.push({ id: `m${i}`, at, product: product.name, qty: -1, kind: "Venta" });
  }

  return {
    version: VERSION,
    month: toISODate(now).slice(0, 7),
    clients,
    sales,
    products,
    stock,
    cash: [],
    fund: 1000,
    cuts: [],
    expenses: [
      { id: "e1", category: "Renta", label: "", amount: 62000 },
      { id: "e2", category: "Nómina staff", label: "", amount: 78000 },
      { id: "e3", category: "Luz", label: "", amount: 18500 },
      { id: "e4", category: "Publicidad", label: "", amount: 14000 },
      { id: "e5", category: "Limpieza", label: "", amount: 9500 },
      { id: "e6", category: "Internet", label: "", amount: 900 },
    ],
    platforms: { Wellhub: 18400, Totalpass: 9600 },
    plans: PLANS.map((plan) => ({ ...plan, active: true })),
    coupons: [
      { id: "k1", code: "AMIGOS10", percent: 10, active: true },
      { id: "k2", code: "NAVIDAD15", percent: 15, active: false },
    ],
    rooms: {},
    rates: {},
    bonus: 100,
    seededAt: now.toISOString(),
    logs: {},
    audit: [],
    reinstated: [],
    prefs: PREFS,
    staff: [
      { id: "t1", name: "Tú", role: "Dueño" },
      { id: "t2", name: "Front desk mañana", role: "Recepción" },
      { id: "t3", name: "Front desk tarde", role: "Recepción" },
    ],
    access: { Recepción: ["Reservas", "Clientes", "Vender", "Caja", "Bitácora"], Coach: ["Reservas"] },
    notices: [],
    reminded: [],
  };
}

/** Las reglas que se editan en Ajustes, para usarlas también en la vista de cliente. */
export function loadPrefs(): Prefs {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) ?? "null") as Admin | null;
    if (saved?.version === VERSION) return saved.prefs;
  } catch {}
  return PREFS;
}

export function loadAdmin(classes: DemoClass[]): Admin {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) ?? "null") as Admin | null;
    if (saved?.version === VERSION && saved.month === toISODate(new Date()).slice(0, 7)) return saved;
  } catch {}
  return seedAdmin(classes);
}

export function saveAdmin(state: Admin) {
  try {
    localStorage.setItem(STORE, JSON.stringify(state));
  } catch {}
}

export type AppCancel = { key: string; spot: number; at: string; late: boolean; reason?: string };
export type AppData = { owned: OwnedPlan[]; bookings: Record<string, { spot: number }>; user: string; cancels: AppCancel[]; fines: { at: string; amount: number }[] };
export function loadApp(): AppData {
  try {
    const saved = JSON.parse(localStorage.getItem("caamp-demo-app") ?? "null");
    return { owned: saved?.owned ?? [], bookings: saved?.bookings ?? {}, user: saved?.user ?? "", cancels: saved?.cancels ?? [], fines: saved?.fines ?? [] };
  } catch {
    return { owned: [], bookings: {}, user: "", cancels: [], fines: [] };
  }
}

/** Las compras hechas en la vista de cliente también cuentan como ventas. */
export function appSales(app: AppData): Sale[] {
  const client = app.user ? `${app.user} (tú)` : "Tu compra en la demo";
  const fines: Sale[] = app.fines.map((fine) => ({ id: `fine-${fine.at}`, at: fine.at, clientId: null, client, items: [{ kind: "fine", ref: "fine", label: FINE_LABEL, qty: 1, price: fine.amount }], discount: 0, total: fine.amount, method: "En línea", paid: true, you: true }));
  const plans: Sale[] = app.owned.map((owned) => {
    const plan = planOf(owned);
    const at = new Date(Number(owned.uid.split("-").pop())).toISOString();
    return { id: owned.uid, at, clientId: null, client, items: [{ kind: "plan", ref: plan.id, label: plan.name, qty: 1, price: plan.price }], discount: 0, total: plan.price, method: "En línea", paid: true, you: true };
  });
  return [...plans, ...fines];
}

export const FINE_LABEL = "Multa por cancelar tarde";

export type Status = "Multa" | "Activo" | "Por vencer" | "Vencido" | "Congelado" | "Debe";
export function statusOf(client: Client): Status {
  if (client.fine) return "Multa";
  if (client.debt) return "Debe";
  if (client.frozen) return "Congelado";
  const days = daysTo(client.expires);
  if (!client.planId || days <= 0 || client.left === 0) return "Vencido";
  return days <= 5 || (client.left !== null && client.left <= 2) ? "Por vencer" : "Activo";
}

export const isActive = (client: Client) => client.planId !== null && daysTo(client.expires) > 0 && client.left !== 0;
export const paidTotal = (sales: Sale[]) => sales.reduce((sum, sale) => sum + (sale.paid ? sale.total : 0), 0);
export const planName = (state: Admin, id: string | null) => state.plans.find((plan) => plan.id === id)?.name ?? "Sin plan";
export const givePlan = (client: Client, plan: Plan): Client => ({ ...client, planId: plan.id, left: plan.classes, expires: expiry(plan, new Date()), frozen: false, away: 0 });

/** Al reactivar, el vencimiento se recorre los días que el plan estuvo congelado. */
export function toggleFreeze(client: Client): Client {
  if (!client.frozen) return { ...client, frozen: true, frozenAt: new Date().toISOString() };
  const paused = Date.now() - new Date(client.frozenAt ?? Date.now()).getTime();
  return { ...client, frozen: false, frozenAt: undefined, expires: new Date(new Date(client.expires).getTime() + paused).toISOString() };
}

/** true si ya pasó la hora límite para cancelar sin penalización. */
export const isLate = (start: Date, hours: number, now = new Date()) => start.getTime() - now.getTime() < hours * 3600000;

export function span(minutes: number) {
  const hours = Math.floor(minutes / 60);
  const rest = Math.round(minutes % 60);
  return [hours ? `${hours} h` : "", rest || !hours ? `${rest} min` : ""].filter(Boolean).join(" ");
}

/** Explica un strike: qué clase era, cuándo canceló y cuál era la hora límite. */
export function lateReason(item: Pick<DemoClass, "name" | "start">, at: string, prefs: Prefs, verb = "Canceló") {
  const minutes = (item.start.getTime() - new Date(at).getTime()) / 60000;
  const limit = new Date(item.start.getTime() - prefs.cancelHours * 3600000);
  return `${item.name} del ${item.start.toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" })}, ${dot(clock(item.start))} ${verb} a las ${clock(new Date(at))}, ${minutes < 0 ? "cuando ya había empezado" : `${span(minutes)} antes`}. El límite era a las ${clock(limit)}`;
}

/** Cancelar tarde: pierde la clase y suma un strike. Al llegar al límite se le pone la multa. */
export function addStrike(client: Client, prefs: Prefs, item: DemoClass, at: string): Client {
  const strikes = client.strikes + 1;
  const events: ClientEvent[] = [...client.events, { at, kind: "strike", text: lateReason(item, at, prefs) }];
  if (strikes < prefs.strikes) return { ...client, strikes, events };
  return { ...client, strikes, fine: prefs.fine, events: [...events, { at, kind: "fine", text: `Multa de $${prefs.fine} por juntar ${strikes} strikes` }] };
}

/** Solo administración, y siempre queda el motivo en la bitácora. */
export function forgiveStrike(state: Admin, id: string, reason: string): Admin {
  const client = state.clients.find((item) => item.id === id)!;
  const strikes = Math.max(0, client.strikes - 1);
  const event: ClientEvent = { at: new Date().toISOString(), kind: "forgiven", text: `Administración quitó 1 strike: ${reason}` };
  const next = { ...client, strikes, fine: strikes >= state.prefs.strikes ? client.fine : 0, events: [...client.events, event] };
  return audit({ ...state, clients: state.clients.map((item) => (item.id === id ? next : item)) }, `Quitó 1 strike a ${client.name}`, reason);
}

export const audit = (state: Admin, text: string, reason: string): Admin => ({ ...state, audit: [{ id: uid(), at: new Date().toISOString(), text, reason }, ...state.audit] });

export function payFine(state: Admin, client: Client, method: Method): Admin {
  const sale: Sale = { id: uid(), at: new Date().toISOString(), clientId: client.id, client: client.name, items: [{ kind: "fine", ref: "fine", label: FINE_LABEL, qty: 1, price: client.fine }], discount: 0, total: client.fine, method, paid: true };
  return { ...state, sales: [...state.sales, sale], clients: state.clients.map((item) => (item.id === client.id ? { ...item, strikes: 0, fine: 0, events: [...item.events, { at: sale.at, kind: "paid", text: `Pagó la multa de $${client.fine}. Vuelve a cero strikes` }] } : item)) };
}

/** Al venderle un plan, se cobran las clases que tomó sin tener uno. */
export function settleRooms(state: Admin, clientId: string): Admin {
  let used = 0;
  const rooms = Object.fromEntries(Object.entries(state.rooms).map(([key, room]) => [key, { ...room, added: room.added.map((entry) => {
    if (entry.clientId !== clientId || entry.paid) return entry;
    used++;
    return { ...entry, paid: true };
  }) }]));
  return { ...state, rooms, clients: state.clients.map((client) => (client.id === clientId && client.left !== null ? { ...client, left: Math.max(0, client.left - used) } : client)) };
}

/** Cancelaciones de ejemplo, siempre las mismas para cada clase. */
function sampleCancels(item: DemoClass): Cancel[] {
  const inside = new Set(roster(item, undefined, "").map((person) => person.name));
  const names = NAMES.filter((name) => !inside.has(name));
  const free = ROWS.flat().filter((spot) => !item.taken.includes(spot));
  const luck = hash(`${item.key}c`);
  const hours: number[] = [];
  if (item.taken.length < SPOTS) {
    if (item.taken.length === SPOTS - 1 || luck % 6 === 0) hours.push(0.5 + (luck % 20) / 10);
    if (luck % 3 === 1 && free.length > 1) hours.push(4 + (luck % 15));
  }
  return hours.map((before, index) => ({ spot: free[index], name: names[index], clientId: null, at: new Date(item.start.getTime() - before * 3600000).toISOString(), late: before < 3 }));
}

/** Clases que ha tomado un cliente con un coach este mes. */
export const visitsWith = (client: Client, coachId: string) => Math.min(client.visits, hash(`${client.id}|${coachId}`) % 9);

export type Seat = { spot: number; name: string; client?: Client; care: string; first: boolean; you: boolean; paid: boolean };
export function roomOf(state: Admin, app: AppData, item: DemoClass) {
  const room: Room = state.rooms[item.key] ?? { here: null, cancels: [], added: [], wait: null };
  const byName = new Map(state.clients.map((client) => [client.name, client]));
  const byId = new Map(state.clients.map((client) => [client.id, client]));
  const base = roster(item, app.bookings[item.key]?.spot, app.user);
  const out = new Set(room.cancels.filter((cancel) => cancel.base).map((cancel) => cancel.spot));
  const seats: Seat[] = [
    ...base
      .filter((person) => person.you || !out.has(person.spot))
      .map((person) => ({
        spot: person.spot,
        name: person.you ? `${person.name} (tú)` : person.name,
        client: person.you ? undefined : byName.get(person.name),
        care: person.health.length ? `${person.health.join(", ")}. ${person.note}` : "",
        first: person.you ? person.first : (byName.get(person.name)?.visits ?? 0) <= 1,
        you: !!person.you,
        paid: true,
      })),
    ...room.added.map((entry) => {
      const client = byId.get(entry.clientId);
      return { spot: entry.spot, name: client?.name ?? "Cliente", client, care: client?.care ?? "", first: client?.visits === 0, you: false, paid: entry.paid };
    }),
  ].sort((a, b) => a.spot - b.spot);

  const now = new Date();
  const cancels: Cancel[] = [
    ...sampleCancels(item).filter((cancel) => cancel.at <= state.seededAt),
    ...room.cancels,
    ...app.cancels.filter((cancel) => cancel.key === item.key).map((cancel) => ({ ...cancel, name: `${app.user || "Tú"} (tú)`, clientId: null })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  // Las clases llenas traen dos personas en espera, para poder probar la lista.
  const wait = room.wait ?? (item.taken.length === SPOTS ? NAMES.filter((name) => !base.some((person) => person.name === name)).slice(0, 2).map((name) => byName.get(name)!.id) : []);
  const ended = endOf(item) < now;
  const missing = hash(item.key) % 3 === 0 ? seats[hash(item.key) % Math.max(1, seats.length)]?.spot : undefined;
  const here = room.here ?? (ended ? seats.map((seat) => seat.spot).filter((spot) => spot !== missing) : []);
  // Para el bono, quien canceló tarde cuenta como si hubiera ocupado su lugar.
  // Cada persona cuenta una vez, y no cuenta si volvió a entrar.
  const late = new Set(cancels.filter((cancel) => cancel.late && !seats.some((seat) => seat.name === cancel.name)).map((cancel) => cancel.name));
  const counted = Math.min(SPOTS, seats.length + late.size);
  return { room: { ...room, here, wait }, seats, cancels, counted, full: counted >= SPOTS, ended, wait: wait.map((id) => byId.get(id)).filter((client) => client !== undefined) };
}

export type PayRow = { item: DemoClass; ended: boolean; seats: number; late: number; full: boolean; pay: number };
/** Pago por clase de un coach. El bono solo se suma cuando la clase ya se dio. */
export function payRows(state: Admin, app: AppData, classes: DemoClass[], coachId: string): PayRow[] {
  const rate = state.rates[coachId] ?? RATE;
  return classes
    .filter((item) => item.coaches.some((coach) => String(coach.id) === coachId))
    .map((item) => {
      const { seats, cancels, full, ended } = roomOf(state, app, item);
      return { item, ended, seats: seats.length, late: cancels.filter((cancel) => cancel.late).length, full, pay: rate + (ended && full ? state.bonus : 0) };
    });
}

export type CoachPay = { id: string; name: string; photo: string | null; count: number; full: number; rate: number; total: number; fill: number };
/** Nómina de las clases ya dadas en el periodo que se le pase. */
export function payroll(state: Admin, app: AppData, classes: DemoClass[]): CoachPay[] {
  const coaches = new Map(classes.flatMap((item) => item.coaches).map((coach) => [coach.id, coach]));
  return [...coaches.values()]
    .map((coach) => {
      const id = String(coach.id);
      const rows = payRows(state, app, classes, id).filter((row) => row.ended);
      return {
        id,
        name: coach.name,
        photo: coach.photo_url ?? null,
        count: rows.length,
        full: rows.filter((row) => row.full).length,
        rate: state.rates[id] ?? RATE,
        total: rows.reduce((sum, row) => sum + row.pay, 0),
        fill: rows.length ? rows.reduce((sum, row) => sum + row.seats, 0) / (rows.length * SPOTS) : 0,
      };
    })
    .sort((a, b) => b.total - a.total);
}

export function downloadCSV(name: string, rows: (string | number)[][]) {
  // Un texto que empieza con = + - @ Excel lo ejecutaría como fórmula.
  const cell = (value: string | number) => `"${(typeof value === "string" && /^[=+\-@]/.test(value) ? `'${value}` : String(value)).replaceAll('"', '""')}"`;
  const url = URL.createObjectURL(new Blob([`\ufeff${rows.map((row) => row.map(cell).join(",")).join("\n")}`], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `${name}-${toISODate(new Date())}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function when(iso: string) {
  const date = new Date(iso);
  const time = date.toLocaleTimeString("es-MX", { hour: "numeric", minute: "2-digit" });
  return toISODate(date) === toISODate(new Date()) ? `Hoy, ${time}` : `${date.toLocaleDateString("es-MX", { day: "numeric", month: "short" })}, ${time}`;
}
