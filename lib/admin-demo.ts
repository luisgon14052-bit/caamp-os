import { PLANS, planOf, type OwnedPlan, type Plan } from "@/lib/booking-plans";
import { SPOTS, type DemoClass } from "@/lib/booking-demo";
import { CARE, NAMES, roster } from "@/lib/demo-people";
import { toISODate } from "@/lib/dates";

/**
 * Datos de la demo de administración. Clientes, ventas, gastos y tarifas son inventados;
 * los planes, el horario y los coaches son los del estudio. Todo vive en este navegador.
 */
export type Method = "En línea" | "Efectivo" | "Terminal" | "Transferencia";
export const METHODS: Method[] = ["Efectivo", "Terminal", "Transferencia", "En línea"];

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
  waiver: boolean;
  care: string;
  emergency: string;
  note: string;
  joined: string;
};
export type SaleItem = { kind: "plan" | "product"; ref: string; label: string; qty: number; price: number };
export type Sale = { id: string; at: string; clientId: string | null; client: string; items: SaleItem[]; discount: number; total: number; method: Method; paid: boolean; you?: boolean };
export type Product = { id: string; name: string; price: number; stock: number };
export type StockMove = { id: string; at: string; product: string; qty: number; kind: "Venta" | "Entrada" };
export type CashMove = { id: string; at: string; label: string; amount: number };
export type Cut = { id: string; at: string; expected: number; counted: number };
export type Expense = { id: string; category: string; label: string; amount: number };
export type Coupon = { id: string; code: string; percent: number; active: boolean };
export type Room = { here: number[]; gone: number[]; added: { spot: number; clientId: string; paid: boolean }[]; wait: string[] | null };
export type RoleName = "Dueño" | "Recepción" | "Coach";
export type StaffMember = { id: string; name: string; role: RoleName };
export type Notice = { id: string; at: string; title: string; body: string; to: string; count: number };
export type Prefs = { cancelHours: number; earlyHours: number; refund: boolean; autoWait: boolean; payLater: boolean };

export const SECTIONS = ["Inicio", "Reservas", "Clientes", "Vender", "Caja", "Reportes", "Números", "Coaches", "Ajustes"] as const;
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
  prefs: Prefs;
  staff: StaffMember[];
  access: Record<"Recepción" | "Coach", Section[]>;
  notices: Notice[];
  reminded: string[];
};

const VERSION = 2;
const STORE = "caamp-demo-admin";
export const RATE = 250;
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

export function seedAdmin(): Admin {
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
    const care = index % 9 === 2 ? CARE[index % CARE.length] : null;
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
    prefs: { cancelHours: 4, earlyHours: 8, refund: true, autoWait: true, payLater: false },
    staff: [
      { id: "t1", name: "Tú", role: "Dueño" },
      { id: "t2", name: "Recepción mañana", role: "Recepción" },
      { id: "t3", name: "Recepción tarde", role: "Recepción" },
    ],
    access: { Recepción: ["Reservas", "Clientes", "Vender", "Caja"], Coach: ["Reservas"] },
    notices: [],
    reminded: [],
  };
}

export function loadAdmin(): Admin {
  try {
    const saved = JSON.parse(localStorage.getItem(STORE) ?? "null") as Admin | null;
    if (saved?.version === VERSION && saved.month === toISODate(new Date()).slice(0, 7)) return saved;
  } catch {}
  return seedAdmin();
}

export function saveAdmin(state: Admin) {
  try {
    localStorage.setItem(STORE, JSON.stringify(state));
  } catch {}
}

export type AppData = { owned: OwnedPlan[]; bookings: Record<string, { spot: number }>; user: string };
export function loadApp(): AppData {
  try {
    const saved = JSON.parse(localStorage.getItem("caamp-demo-app") ?? "null");
    return { owned: saved?.owned ?? [], bookings: saved?.bookings ?? {}, user: saved?.user ?? "" };
  } catch {
    return { owned: [], bookings: {}, user: "" };
  }
}

/** Las compras hechas en la vista de cliente también cuentan como ventas. */
export function appSales(app: AppData): Sale[] {
  return app.owned.map((owned) => {
    const plan = planOf(owned);
    const at = new Date(Number(owned.uid.split("-").pop())).toISOString();
    return { id: owned.uid, at, clientId: null, client: app.user ? `${app.user} (tú)` : "Tu compra en la demo", items: [{ kind: "plan", ref: plan.id, label: plan.name, qty: 1, price: plan.price }], discount: 0, total: plan.price, method: "En línea", paid: true, you: true };
  });
}

export type Status = "Activo" | "Por vencer" | "Vencido" | "Congelado" | "Debe";
export function statusOf(client: Client): Status {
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

export type Seat = { spot: number; name: string; client?: Client; care: string; first: boolean; you: boolean; paid: boolean };
export function roomOf(state: Admin, app: AppData, item: DemoClass) {
  const room: Room = state.rooms[item.key] ?? { here: [], gone: [], added: [], wait: null };
  const byName = new Map(state.clients.map((client) => [client.name, client]));
  const byId = new Map(state.clients.map((client) => [client.id, client]));
  const base = roster(item, app.bookings[item.key]?.spot, app.user);
  const seats: Seat[] = [
    ...base
      .filter((person) => !room.gone.includes(person.spot))
      .map((person) => ({
        spot: person.spot,
        name: person.you ? `${person.name} (tú)` : person.name,
        client: person.you ? undefined : byName.get(person.name),
        care: person.health.length ? `${person.health.join(", ")}. ${person.note}` : "",
        first: person.first,
        you: !!person.you,
        paid: true,
      })),
    ...room.added.map((entry) => {
      const client = byId.get(entry.clientId);
      return { spot: entry.spot, name: client?.name ?? "Cliente", client, care: client?.care ?? "", first: false, you: false, paid: entry.paid };
    }),
  ].sort((a, b) => a.spot - b.spot);
  // Las clases llenas traen dos personas en espera, para poder probar la lista.
  const wait = room.wait ?? (item.taken.length === SPOTS ? NAMES.filter((name) => !base.some((person) => person.name === name)).slice(0, 2).map((name) => byName.get(name)!.id) : []);
  return { room: { ...room, wait }, seats, wait: wait.map((id) => byId.get(id)).filter((client) => client !== undefined) };
}

export type CoachPay = { id: string; name: string; photo: string | null; week: number; count: number; rate: number; total: number; fill: number };
/** Clases del mes estimadas a partir del horario real de los próximos 7 días. */
export function payroll(state: Admin, classes: DemoClass[]): CoachPay[] {
  const weeks = new Date().getDate() / 7;
  const coaches = new Map(classes.flatMap((item) => item.coaches).map((coach) => [coach.id, coach]));
  return [...coaches.values()]
    .map((coach) => {
      const own = classes.filter((item) => item.coaches.some((other) => other.id === coach.id));
      const count = Math.round(own.length * weeks);
      const rate = state.rates[coach.id] ?? RATE;
      return { id: String(coach.id), name: coach.name, photo: coach.photo_url ?? null, week: own.length, count, rate, total: count * rate, fill: own.reduce((sum, item) => sum + item.taken.length, 0) / (own.length * SPOTS) };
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
