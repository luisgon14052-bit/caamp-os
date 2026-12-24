import type Stripe from "stripe";

import { saveSubscription, stripe, webhookSecret } from "@/lib/online/server";

/** Avisos de Stripe: pagos, renovaciones, fallas y cancelaciones. */
export async function POST(request: Request) {
  let event: Stripe.Event;
  try {
    event = await stripe().webhooks.constructEventAsync(await request.text(), request.headers.get("stripe-signature") ?? "", webhookSecret());
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Firma no válida" }, { status: 400 });
  }
  try {
    if (event.type.startsWith("customer.subscription.")) await saveSubscription((event.data.object as Stripe.Subscription).id);
  } catch (error) {
    console.error(error);
    // Con un error, Stripe vuelve a intentar más tarde.
    return Response.json({ error: "No se guardó" }, { status: 500 });
  }
  return Response.json({ received: true });
}
