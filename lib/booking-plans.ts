/** Paquetes y membresías de la app actual (precios en pesos, diciembre de 2026). */
export type Plan = {
  id: string;
  name: string;
  kind: "pack" | "membership";
  /** null: ilimitado */
  classes: number | null;
  days?: number;
  months?: number;
  price: number;
  perDay?: number;
  canRenew?: boolean;
};

export const PLANS: Plan[] = [
  { id: "taste", name: "Taste Class", kind: "pack", classes: 1, days: 7, price: 200 },
  { id: "week", name: "Week Train", kind: "pack", classes: 7, days: 7, price: 1099 },
  { id: "winter", name: "Winter Pass", kind: "pack", classes: 8, days: 15, price: 999 },
  { id: "quick", name: "Quick Train", kind: "pack", classes: 12, days: 30, price: 1450 },
  { id: "five", name: "5:00 AM T.C", kind: "pack", classes: 30, days: 30, price: 1350 },
  { id: "mcv", name: "MCV Ilimitado", kind: "membership", classes: null, days: 30, price: 1850, perDay: 3, canRenew: true },
  { id: "quarter", name: "Trimestre", kind: "membership", classes: null, months: 3, price: 4500 },
  { id: "half", name: "Semestral", kind: "membership", classes: null, months: 6, price: 7500 },
  { id: "year", name: "Yearly", kind: "membership", classes: null, months: 12, price: 13000 },
];

export type OwnedPlan = {
  uid: string;
  planId: string;
  left: number | null;
  expires: string;
  renews: boolean;
};

export const planOf = (owned: OwnedPlan) => PLANS.find((plan) => plan.id === owned.planId)!;
export const money = (value: number) => `$${value.toLocaleString("en-US")}`;
export const plural = (count: number) => `${count} ${count === 1 ? "clase" : "clases"}`;

export function duration(plan: Plan) {
  if (plan.months === 12) return "1 año";
  if (plan.months) return `${plan.months} meses`;
  return `${plan.days} días`;
}

export function shortDate(date: string | Date) {
  return new Date(date).toLocaleDateString("es-MX", { day: "numeric", month: "long", year: "numeric" });
}

export function buy(plan: Plan, renews: boolean): OwnedPlan {
  const expires = new Date();
  if (renews) expires.setMonth(expires.getMonth() + 1);
  else if (plan.months) expires.setMonth(expires.getMonth() + plan.months);
  else expires.setDate(expires.getDate() + plan.days!);
  return { uid: `${plan.id}-${Date.now()}`, planId: plan.id, left: plan.classes, expires: expires.toISOString(), renews };
}

/** Primero lo ilimitado; si no, el paquete que vence antes. */
export function pickPlan(owned: OwnedPlan[], classStart: Date) {
  const usable = owned.filter(
    (item) => new Date(item.expires) > classStart && (item.left === null || item.left > 0)
  );
  return (
    usable.find((item) => item.left === null) ??
    usable.sort((a, b) => a.expires.localeCompare(b.expires))[0] ??
    null
  );
}
