export type ReservationStatus = "pending" | "confirmed" | "cancelled" | "completed";

const transitions: Readonly<Record<ReservationStatus, readonly ReservationStatus[]>> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["completed", "cancelled"],
  cancelled: [],
  completed: [],
};

export function canTransitionReservation(
  current: unknown,
  next: unknown,
): current is ReservationStatus {
  if (typeof current !== "string" || typeof next !== "string") return false;
  return Object.prototype.hasOwnProperty.call(transitions, current) &&
    transitions[current as ReservationStatus].includes(next as ReservationStatus);
}
