import { readItem, writeItem } from "./storage";

const DEVICE_KEY = "parlament_device";
const VOTES_KEY = "parlament_votes";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function newId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  // randomUUID липсва извън https, например при отваряне от телефон в локалната мрежа.
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    return (c === "x" ? r : (r % 4) + 8).toString(16);
  });
}

export function getDeviceId(): string {
  const stored = readItem(DEVICE_KEY);
  if (stored && UUID.test(stored)) return stored;
  const id = newId();
  writeItem(DEVICE_KEY, id);
  return id;
}

/** Гласовете на това устройство: въпрос → политик. */
export function readVotes(): Record<string, string> {
  try {
    const parsed: unknown = JSON.parse(readItem(VOTES_KEY) ?? "{}");
    if (!parsed || typeof parsed !== "object") return {};
    return Object.fromEntries(
      Object.entries(parsed).filter((entry): entry is [string, string] => {
        return typeof entry[1] === "string";
      }),
    );
  } catch {
    return {};
  }
}

export function saveVote(questionId: string, heroId: string): void {
  writeItem(VOTES_KEY, JSON.stringify({ ...readVotes(), [questionId]: heroId }));
}
