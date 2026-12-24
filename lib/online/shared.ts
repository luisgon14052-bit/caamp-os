/** Lo que comparten el navegador y el servidor sobre las clases en línea. */
export const ONLINE_PRICE = 399;

export type OnlineStatus = { open: boolean; payments: boolean; videos: boolean; testing: boolean };
export type OnlineSubscription = { id: string; status: string; period_end: string | null; ends_on_period: boolean; live: boolean };

/** Con esto se abre una clase. Si el pago falla, Stripe cambia el estado y se cierra. */
export function grantsAccess(sub: OnlineSubscription, live: boolean) {
  const paid = sub.status === "active" || sub.status === "trialing";
  // Tres días de margen por si el aviso de renovación de Stripe llega tarde.
  const current = !sub.period_end || new Date(sub.period_end).getTime() > Date.now() - 3 * 86400000;
  return paid && current && sub.live === live;
}
