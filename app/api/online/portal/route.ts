import { customer, route, stripe, stripeCustomer } from "@/lib/online/server";

/** Página de Stripe para cambiar la tarjeta, ver recibos o cancelar. */
export const POST = route(async (request) => {
  const { user } = await customer(request);
  const session = await stripe().billingPortal.sessions.create({
    customer: await stripeCustomer(user),
    locale: "es-419",
    return_url: `${new URL(request.url).origin}/mi-cuenta`,
  });
  return { url: session.url };
});
