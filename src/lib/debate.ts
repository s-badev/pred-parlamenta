/** Трите трибуни и редът, в който са заети: четвърти избор сменя най-рано избрания. */
export interface Seats {
  slots: readonly (string | null)[];
  order: readonly number[];
}

export const SEATS = 3;

export function seatsFrom(ids: readonly string[]): Seats {
  const unique = [...new Set(ids)].slice(0, SEATS);
  return {
    slots: Array.from({ length: SEATS }, (_, seat) => unique[seat] ?? null),
    order: unique.map((_, seat) => seat),
  };
}

export function toggleSeat({ slots, order }: Seats, id: string): Seats {
  const next = [...slots];
  const taken = next.indexOf(id);
  if (taken >= 0) {
    next[taken] = null;
    return { slots: next, order: order.filter((seat) => seat !== taken) };
  }
  const free = next.indexOf(null);
  const seat = free >= 0 ? free : (order[0] ?? 0);
  next[seat] = id;
  return { slots: next, order: [...order.filter((other) => other !== seat), seat] };
}

export const seated = ({ slots }: Seats) => slots.filter((id): id is string => id !== null);
