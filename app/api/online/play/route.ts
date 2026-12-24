import { Refusal, admin, bunny, customer, hasAccess, route, sha256 } from "@/lib/online/server";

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

  const { library, token } = bunny();
  const expires = Math.floor(Date.now() / 1000) + HOURS * 3600;
  return { url: `https://player.mediadelivery.net/embed/${library}/${data.video_id}?token=${await sha256(token + data.video_id + expires)}&expires=${expires}&autoplay=true` };
});
