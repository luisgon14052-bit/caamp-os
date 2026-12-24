import { getPlaces, hasBoost, placesOpen, type Places } from "@/lib/boost";
import { Refusal, onlyStaff } from "@/lib/online/server";

export const dynamic = "force-dynamic";

/** Lugares libres de la semana. Con ?equipo=1 contesta al equipo aunque todavía no sea público, y dice qué falla. */
export async function GET(request: Request) {
  const team = new URL(request.url).searchParams.has("equipo");
  let places: Places = {};
  let note = "";
  try {
    if (team) await onlyStaff(request);
    if (!hasBoost) note = "Falta guardar la cuenta de Boost en Vercel.";
    else if (team || placesOpen) places = await getPlaces();
  } catch (error) {
    if (error instanceof Refusal) return Response.json({ error: error.message }, { status: error.status, headers: { "cache-control": "no-store" } });
    console.error("Boost:", error instanceof Error ? error.message : "error");
    note = error instanceof Error ? error.message : "Boost no contestó.";
  }
  return Response.json(team ? { places, note, open: placesOpen } : { places }, {
    // La TV de recepción vive en otra dirección y también los lee. Son los mismos datos que ve cualquiera.
    headers: team ? { "cache-control": "private, no-store" } : { "cache-control": "public, max-age=0, s-maxage=55", "access-control-allow-origin": "*" },
  });
}
