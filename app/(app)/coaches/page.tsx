"use client";
import { uploadCoachPhoto } from "@/lib/services/storage";
import { useEffect, useState } from "react";
import { Plus, Users } from "lucide-react";
import {
  getCoaches,
  createCoach,
  deleteCoach,
  updateCoachPhoto,
} from "@/lib/services/coaches";

type Coach = {
  id: string;
  name: string;
  photo_url: string | null;
  color: string | null;
  active: boolean | null;
};

export default function CoachesPage() {
  const [coaches, setCoaches] = useState<Coach[]>([]);
  const [loading, setLoading] = useState(true);

  async function loadCoaches() {
    setLoading(true);

    try {
      const data = await getCoaches();
      setCoaches(data);
    } catch (err) {
      console.error(err);
    }

    setLoading(false);
  }

  useEffect(() => {
    loadCoaches();
  }, []);

  return (
    <div className="p-10">
      <div className="flex items-center justify-between mb-10">
        <div>
          <h1 className="text-4xl font-bold flex items-center gap-3">
            <Users size={34} />
            Coaches
          </h1>

          <p className="text-zinc-400 mt-2">
            Administra los coaches de CAAMP.
          </p>
        </div>

        <button
          onClick={async () => {
            const name = prompt("Nombre del coach");

            if (!name) return;

            try {
              await createCoach(name, "#8B5CF6");
              loadCoaches();
            } catch (err: any) {
              alert(err.message);
            }
          }}
          className="bg-white text-black px-5 py-3 rounded-xl flex items-center gap-2 font-medium hover:opacity-90"
        >
          <Plus size={18} />
          Nuevo coach
        </button>
      </div>

      {loading ? (
        <p>Cargando...</p>
      ) : (
        <div className="grid gap-4">
          {coaches.map((coach) => (
            <div
              key={coach.id}
              className="bg-zinc-900 rounded-2xl p-5 flex items-center justify-between"
            >
              <div className="flex items-center gap-4">
                <label className="cursor-pointer">
  <input
    type="file"
    accept="image/*"
    className="hidden"
    onChange={async (e) => {
      const file = e.target.files?.[0];

      if (!file) return;

      try {
        const photoUrl = await uploadCoachPhoto(
          file,
          coach.id
        );

        await updateCoachPhoto(
          coach.id,
          photoUrl
        );

        await loadCoaches();
      } catch (err) {
        console.error(err);
        alert("No se pudo subir la foto.");
      }
    }}
  />

  <img
    src={
      coach.photo_url ??
      "https://placehold.co/120x120/27272a/ffffff?text=%F0%9F%91%A4"
    }
    alt={coach.name}
    className="w-14 h-14 rounded-full object-cover border border-zinc-700 hover:opacity-80 transition"
  />
</label>

                <div>
                  <h2 className="font-semibold text-lg">
                    {coach.name}
                  </h2>

                  <p className="text-zinc-400 text-sm">
                    {coach.active ? "Activo" : "Inactivo"}
                  </p>
                </div>
              </div>

              <button
                onClick={async () => {
                  if (!confirm("¿Eliminar coach?")) return;

                  await deleteCoach(coach.id);
                  loadCoaches();
                }}
                className="text-red-400 hover:text-red-300"
              >
                Eliminar
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}