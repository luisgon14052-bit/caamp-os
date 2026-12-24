import { Refusal, admin, cloudflare, customer, hasAccess, route } from "@/lib/online/server";

const HOURS = 4;

/** Entrega un link del video que caduca, solo a quien está al corriente o es del equipo. */
export const POST = route(async (request) => {
  const { user, staff } = await customer(request);
  const { id } = (await request.json()) as { id?: unknown };
  if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id)) throw new Refusal("No encontramos esa clase.", 404);
  if (!staff && !(await hasAccess(user.id))) throw new Refusal("Necesitas una suscripción activa para ver esta clase.", 402);

  const { data, error } = await admin().from("online_classes").select("video_id, published").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data || (!data.published && !staff)) throw new Refusal("No encontramos esa clase.", 404);

  const details = await cloudflare(`/${data.video_id}`);
  if (!details.ok) throw new Error(`Cloudflare: ${details.status} ${await details.text()}`);
  const { result: video } = (await details.json()) as { result: { readyToStream: boolean; customerCode?: string; preview?: string; status?: { state?: string } } };
  if (video.status?.state === "error") throw new Refusal("Este video no se pudo procesar. Hay que subirlo otra vez.", 409);
  if (!video.readyToStream) throw new Refusal("Esta clase se está preparando. Intenta en unos minutos.", 409);

  const signed = await cloudflare(`/${data.video_id}/token`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ exp: Math.floor(Date.now() / 1000) + HOURS * 3600, downloadable: false }),
  });
  if (!signed.ok) throw new Error(`Cloudflare: ${signed.status} ${await signed.text()}`);
  const { result } = (await signed.json()) as { result: { token: string } };
  const host = video.customerCode ? `customer-${video.customerCode}.cloudflarestream.com` : new URL(video.preview!).host;
  return { url: `https://${host}/${result.token}/iframe?autoplay=true` };
});
