import { Refusal, admin, bunny, onlyStaff, route } from "@/lib/online/server";

/** Borra la clase y su video. */
export const POST = route(async (request) => {
  await onlyStaff(request);
  const { id } = (await request.json()) as { id?: unknown };
  if (typeof id !== "string") throw new Refusal("No encontramos esa clase.", 404);
  const db = admin();
  const { data, error } = await db.from("online_classes").select("video_id").eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) throw new Refusal("No encontramos esa clase.", 404);
  const { library, key } = bunny();
  const response = await fetch(`https://video.bunnycdn.com/library/${library}/videos/${data.video_id}`, { method: "DELETE", headers: { AccessKey: key } });
  if (!response.ok && response.status !== 404) throw new Error(`Bunny: ${response.status}`);
  const removed = await db.from("online_classes").delete().eq("id", id);
  if (removed.error) throw removed.error;
});
