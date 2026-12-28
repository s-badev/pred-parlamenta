// Само в браузъра: викай от ефекти, обработчици или заявки след хидратация.
const memory = new Map<string, string>();

/** localStorage, който не гърми, когато е забранен; тогава стойността живее до презареждане. */
export function readItem(key: string): string | null {
  try {
    return localStorage.getItem(key) ?? memory.get(key) ?? null;
  } catch {
    return memory.get(key) ?? null;
  }
}

export const readFlag = (key: string): boolean => readItem(key) === "1";
export const writeFlag = (key: string, on: boolean): void => writeItem(key, on ? "1" : "0");

export function writeItem(key: string, value: string): void {
  memory.set(key, value);
  try {
    localStorage.setItem(key, value);
  } catch {
    // остава в паметта
  }
}
