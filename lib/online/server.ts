import "server-only";

import { createClient, type User } from "@supabase/supabase-js";
import Stripe from "stripe";

import { SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/config";
import type { Database } from "@/types/database";
import { ONLINE_PRICE, grantsAccess } from "./shared";

/** Claves privadas. Se pegan en Vercel, en Environment Variables, y nunca llegan al navegador. */
const env = {
  supabase: process.env.SUPABASE_SECRET_KEY,
  stripe: process.env.STRIPE_SECRET_KEY,
  webhook: process.env.STRIPE_WEBHOOK_SECRET,
  account: process.env.CLOUDFLARE_ACCOUNT_ID,
  stream: process.env.CLOUDFLARE_STREAM_TOKEN,
};
/** Mientras no diga "true", solo el equipo ve y prueba las suscripciones. */
export const isOpen = process.env.ONLINE_OPEN === "true";
export const isLive = /^(sk|rk)_live_/.test(env.stripe ?? "");
export const hasPayments = !!(env.supabase && env.stripe && env.webhook);
export const hasVideos = !!(env.supabase && env.account && env.stream);

/** Un error que sí se le puede enseñar a la persona. */
export class Refusal extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}
const need = (value: string | undefined, name: string) => {
  if (!value) throw new Error(`Falta ${name} en Vercel`);
  return value;
};

export const admin = () => createClient<Database>(SUPABASE_URL, need(env.supabase, "SUPABASE_SECRET_KEY"), { auth: { persistSession: false, autoRefreshToken: false } });
export const stripe = () => new Stripe(need(env.stripe, "STRIPE_SECRET_KEY"));
export const webhookSecret = () => need(env.webhook, "STRIPE_WEBHOOK_SECRET");
/** Llama a Cloudflare Stream, donde se guardan los videos. */
export const cloudflare = (path = "", init: RequestInit = {}) =>
  fetch(`https://api.cloudflare.com/client/v4/accounts/${need(env.account, "CLOUDFLARE_ACCOUNT_ID")}/stream${path}`, {
    ...init,
    headers: { authorization: `Bearer ${need(env.stream, "CLOUDFLARE_STREAM_TOKEN")}`, ...init.headers },
    cache: "no-store",
  });

/** Envuelve cada ruta: los errores esperados se explican y los demás solo quedan en el registro. */
export function route(run: (request: Request) => Promise<unknown>) {
  return async (request: Request) => {
    try {
      return Response.json((await run(request)) ?? {});
    } catch (error) {
      if (error instanceof Refusal) return Response.json({ error: error.message }, { status: error.status });
      console.error(error);
      return Response.json({ error: "Algo falló de nuestro lado. Intenta de nuevo en un momento." }, { status: 500 });
    }
  };
}

/** Quién llama, comprobado con Supabase, y si es del equipo. */
export async function whoIs(request: Request): Promise<{ user: User; staff: boolean }> {
  const token = request.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token) throw new Refusal("Entra a tu cuenta para seguir.", 401);
  const db = createClient<Database>(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data, error } = await db.auth.getUser(token);
  if (error || !data.user?.email) throw new Refusal("Tu sesión terminó. Vuelve a entrar.", 401);
  const { data: staff } = await db.rpc("is_staff");
  return { user: data.user, staff: staff === true };
}
export async function onlyStaff(request: Request) {
  const who = await whoIs(request);
  if (!who.staff) throw new Refusal("Esto es solo para el equipo.", 403);
  return who;
}
/** Un cliente. Antes de abrir al público solo pasa el equipo. */
export async function customer(request: Request) {
  const who = await whoIs(request);
  if (!isOpen && !who.staff) throw new Refusal("Las clases en línea abren muy pronto.", 403);
  return who;
}

/** El cliente de Stripe de esta persona. Se crea la primera vez, y otra vez al pasar de prueba a cobros reales. */
export async function stripeCustomer(user: User) {
  const db = admin();
  const { data, error } = await db.from("online_members").select("stripe_customer, live").eq("user_id", user.id).maybeSingle();
  if (error) throw error;
  if (data?.stripe_customer && data.live === isLive) return data.stripe_customer;
  const created = await stripe().customers.create(
    { email: user.email, metadata: { user_id: user.id } },
    { idempotencyKey: `customer-${user.id}` }
  );
  const saved = await db.from("online_members").upsert({ user_id: user.id, email: user.email!, stripe_customer: created.id, live: isLive });
  if (saved.error) throw saved.error;
  return created.id;
}

/** Copia a la base lo que dice Stripe. Siempre pregunta lo más nuevo, así no importa en qué orden lleguen los avisos. */
export async function saveSubscription(id: string) {
  const sub = await stripe().subscriptions.retrieve(id);
  const db = admin();
  const { data: member, error } = await db.from("online_members").select("user_id").eq("stripe_customer", String(sub.customer)).maybeSingle();
  if (error) throw error;
  if (!member) return; // Es de otra cosa que se cobra con la misma cuenta de Stripe.
  const end = Math.max(0, ...sub.items.data.map((item) => item.current_period_end));
  const saved = await db.from("online_subscriptions").upsert({
    id: sub.id,
    user_id: member.user_id,
    status: sub.status,
    period_end: end ? new Date(end * 1000).toISOString() : null,
    ends_on_period: sub.cancel_at_period_end || !!sub.cancel_at,
    live: sub.livemode,
    updated_at: new Date().toISOString(),
  });
  if (saved.error) throw saved.error;
}

export async function hasAccess(userId: string) {
  const { data, error } = await admin().from("online_subscriptions").select("id, status, period_end, ends_on_period, live").eq("user_id", userId);
  if (error) throw error;
  return data.some((sub) => grantsAccess(sub, isLive));
}

const LOOKUP = `evolve_en_linea_${ONLINE_PRICE}_mxn`;
/** El precio mensual en Stripe. Si no existe, lo crea. */
export async function monthlyPrice() {
  const api = stripe();
  const { data } = await api.prices.list({ lookup_keys: [LOOKUP], active: true, limit: 1 });
  if (data[0]) return data[0].id;
  const price = await api.prices.create(
    { currency: "mxn", unit_amount: ONLINE_PRICE * 100, recurring: { interval: "month" }, lookup_key: LOOKUP, product_data: { name: "CAAMP en línea, Evolve" } },
    { idempotencyKey: LOOKUP }
  );
  return price.id;
}
