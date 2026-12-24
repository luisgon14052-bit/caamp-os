import { Refusal, admin, cloudflare, hasVideos, onlyStaff, route } from "@/lib/online/server";

/** Lo más largo que puede durar una clase. Cloudflare aparta este tiempo mientras se sube. */
const MAX_SECONDS = 2 * 3600;
const MAX_BYTES = 30 * 1024 ** 3;
const base64 = (text: string) => Buffer.from(text).toString("base64");

/** Crea la clase y da un link de un solo uso para subir ese video directo a Cloudflare desde la compu. */
export const POST = route(async (request) => {
  await onlyStaff(request);
  if (!hasVideos) throw new Refusal("Cloudflare todavía no está conectado.", 503);
  const body = (await request.json()) as { title?: unknown; size?: unknown };
  const title = typeof body.title === "string" ? body.title.trim().slice(0, 60) : "";
  if (!title) throw new Refusal("Ponle nombre a la clase.");
  if (typeof body.size !== "number" || !Number.isInteger(body.size) || body.size < 1) throw new Refusal("Ese archivo está vacío. Escoge otro.");
  if (body.size > MAX_BYTES) throw new Refusal("Ese video pesa más de 30 GB. Expórtalo en 1080p.");

  const response = await cloudflare("?direct_user=true", {
    method: "POST",
    headers: {
      "Tus-Resumable": "1.0.0",
      "Upload-Length": String(body.size),
      // requiresignedurls: sin un link firmado por el servidor, el video no se puede ver.
      "Upload-Metadata": `name ${base64(title)},maxDurationSeconds ${base64(String(MAX_SECONDS))},requiresignedurls`,
    },
  });
  const url = response.headers.get("location");
  const video = response.headers.get("stream-media-id");
  if (!response.ok || !url || !video) throw new Error(`Cloudflare: ${response.status} ${await response.text()}`);

  const { error } = await admin().from("online_classes").insert({ title, video_id: video });
  if (error) throw error;
  return { url };
});
