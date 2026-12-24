import { customer, hasAccess, route, saveSubscription, stripe, stripeCustomer } from "@/lib/online/server";

/** Al volver de pagar pregunta directo a Stripe, sin esperar su aviso. */
export const POST = route(async (request) => {
  const { user } = await customer(request);
  const { data } = await stripe().subscriptions.list({ customer: await stripeCustomer(user), status: "all", limit: 20 });
  for (const sub of data) await saveSubscription(sub.id);
  return { access: await hasAccess(user.id) };
});
