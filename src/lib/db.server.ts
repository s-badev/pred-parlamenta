import { neon } from "@neondatabase/serverless";

/** null значи „няма настроена база“: тогава всичко остава на устройството. */
export function database() {
  const url = process.env.DATABASE_URL;
  return url ? neon(url) : null;
}

/** Грешката от драйвера остава в лога на сървъра и не стига до браузъра. */
export async function guard<T>(query: Promise<T>): Promise<T> {
  try {
    return await query;
  } catch (error) {
    console.error("Neon:", error instanceof Error ? error.message : error);
    throw new Error("Базата не отговаря");
  }
}
