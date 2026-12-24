import { Refusal, customer, hasPayments, monthlyPrice, route, saveSubscription, stripe, stripeCustomer } from "@/lib/online/server";

export const POST = route(async (request) => {
  if (!hasPayments) throw new Refusal("Los pagos todavía no están conectados.", 503);
  const { user } = await customer(request);
  const id = await stripeCustomer(user);
  const api = stripe();

  // Nadie paga dos veces: si ya tiene una suscripción viva, se actualiza y se queda en su cuenta.
  const { data: subs } = await api.subscriptions.list({ customer: id, status: "all", limit: 20 });
  const alive = subs.find((sub) => ["active", "trialing", "past_due", "unpaid", "paused"].includes(sub.status));
  if (alive) {
    await saveSubscription(alive.id);
    throw new Refusal("Ya tienes una suscripción. Revísala en tu cuenta.", 409);
  }

  const { origin } = new URL(request.url);
  const session = await api.checkout.sessions.create({
    mode: "subscription",
    customer: id,
    line_items: [{ price: await monthlyPrice(), quantity: 1 }],
    locale: "es-419",
    success_url: `${origin}/mi-cuenta?pago=listo`,
    cancel_url: `${origin}/mi-cuenta`,
  });
  return { url: session.url };
});
