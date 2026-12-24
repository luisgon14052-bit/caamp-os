/** El número exacto solo se enseña cuando quedan estos lugares o menos. */
export const FEW = 5;

export const placesText = (free: number) =>
  free === 0 ? "Llena" : free > FEW ? "Hay lugares" : free === 1 ? "Queda 1 lugar" : `Quedan ${free} lugares`;
