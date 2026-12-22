import type { Coach } from "@/lib/services/coaches";

/** Una o dos fotos redondas (clase duo). */
export function CoachFaces({ coaches, size = 36 }: { coaches: (Coach | undefined)[]; size?: number }) {
  return (
    <span className="flex shrink-0">
      {coaches.filter(Boolean).map((coach, index) => (
        <span
          key={coach!.id}
          role="img"
          aria-label={coach!.name}
          className="flex items-center justify-center rounded-full border-2 border-zinc-950 bg-zinc-700 text-xs font-medium"
          style={{
            width: size,
            height: size,
            marginLeft: index ? -size / 3 : 0,
            backgroundImage: coach!.photo_url ? `url("${coach!.photo_url}")` : undefined,
            backgroundSize: "190%",
            backgroundPosition: "center 12%",
          }}
        >
          {coach!.photo_url ? null : coach!.name.slice(0, 1)}
        </span>
      ))}
    </span>
  );
}
