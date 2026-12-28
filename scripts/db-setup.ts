import { readFileSync } from "node:fs";

import { neon } from "@neondatabase/serverless";

// bun чете .env сам. Низът за връзка никога не се печата.
const url = process.env.DATABASE_URL;
if (!url) {
  console.error("Липсва DATABASE_URL. Сложи го в .env, виж .env.example.");
  process.exit(1);
}

const statements = readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8")
  .replace(/--.*$/gm, "")
  .split(/;\s*$/m)
  .map((statement) => statement.trim())
  .filter(Boolean);

try {
  const sql = neon(url);
  await sql.transaction(statements.map((statement) => sql.query(statement)));
  console.log("Готово: таблиците за гласове и резултати са в Neon.");
} catch (error) {
  console.error("Не стана:", error instanceof Error ? error.message.replaceAll(url, "***") : error);
  process.exit(1);
}
