import { ROWS, type DemoClass } from "@/lib/booking-demo";

/** Personas inventadas para la demo. */
export const NAMES = [
  "Ana Torres", "Diego Salas", "Fernanda Ruiz", "Marco Peña", "Lucía Vega", "Iván Castro", "Paola Díaz", "Raúl Méndez",
  "Carla Núñez", "Tomás Ibarra", "Elena Soto", "Hugo Rivas", "Daniela Cruz", "Óscar Luna", "Regina Mora", "Pablo Ortiz",
  "Valeria Gil", "Andrés Rojas", "Mónica León", "Julio Parra", "Inés Duarte", "Bruno Lara", "Natalia Ríos", "Emilio Cano",
];
export const CARE = [
  { health: ["Espalda"], note: "Hernia lumbar, sin peso muerto pesado." },
  { health: ["Hombro"], note: "Le molesta al subir los brazos." },
  { health: ["Embarazo o posparto"], note: "Segundo trimestre, con permiso de su médico." },
  { health: ["Asma"], note: "Trae su inhalador en la mochila." },
  { health: ["Cirugía reciente"], note: "Rodilla derecha, hace cuatro meses." },
];

// Siempre la misma persona con la misma condición, en todas las vistas.
const CARE_OF: Record<string, number> = { "Diego Salas": 0, "Paola Díaz": 1, "Valeria Gil": 2, "Hugo Rivas": 3, "Mónica León": 4, "Tomás Ibarra": 0 };
export const careOf = (name: string) => (name in CARE_OF ? CARE[CARE_OF[name]] : null);

export type Person = { spot: number; name: string; health: string[]; note: string; first: boolean; you?: boolean };

// Vive solo en memoria: lo que se escribe en el registro no se guarda.
let me: { name: string; health: string[]; note: string } | null = null;
export const rememberMe = (person: typeof me) => {
  me = person;
};

export const hash = (text: string) => [...text].reduce((sum, letter) => (sum * 31 + letter.charCodeAt(0)) >>> 0, 7);

export function roster(item: DemoClass, mySpot: number | undefined, myName: string): Person[] {
  const offset = hash(item.key) % NAMES.length;
  const people: Person[] = ROWS.flat()
    .filter((spot) => item.taken.includes(spot) && spot !== mySpot)
    .map((spot, index) => {
      const name = NAMES[(offset + index) % NAMES.length];
      const care = careOf(name);
      return {
        spot,
        name,
        health: care?.health ?? [],
        note: care?.note ?? "",
        first: index === 4,
      };
    });
  if (mySpot) {
    const health = me?.health.filter((item) => item !== "Ninguna") ?? [];
    people.push({ spot: mySpot, name: me?.name || myName || "Tú", health, note: me?.note ?? "", first: true, you: true });
  }
  return people.sort((a, b) => a.spot - b.spot);
}
