import { Refusal, admin, bunny, hasVideos, onlyStaff, route, sha256 } from "@/lib/online/server";

/** Crea la clase y da permiso para subir ese único video directo a Bunny desde la compu. */
export const POST = route(async (request) => {
  await onlyStaff(request);
  if (!hasVideos) throw new Refusal("Bunny todavía no está conectado.", 503);
  const body = (await request.json()) as { title?: unknown };
  const title = typeof body.title === "string" ? body.title.trim().slice(0, 60) : "";
  if (!title) throw new Refusal("Ponle nombre a la clase.");

  const { library, key } = bunny();
  const response = await fetch(`https://video.bunnycdn.com/library/${library}/videos`, {
    method: "POST",
    headers: { AccessKey: key, "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ title }),
  });
  if (!response.ok) throw new Error(`Bunny: ${response.status} ${await response.text()}`);
  const { guid } = (await response.json()) as { guid: string };

  const { data, error } = await admin().from("online_classes").insert({ title, video_id: guid }).select("id").single();
  if (error) throw error;
  const expires = Math.floor(Date.now() / 1000) + 24 * 3600;
  return {
    id: data.id,
    endpoint: "https://video.bunnycdn.com/tusupload",
    headers: { AuthorizationSignature: await sha256(library + key + expires + guid), AuthorizationExpire: String(expires), LibraryId: library, VideoId: guid },
  };
});
