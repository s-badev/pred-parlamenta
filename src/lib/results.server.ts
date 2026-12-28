import { fighters } from "@/data/fighters";

import { database, guard } from "./db.server";
import type { BoardQuery, BoardRow, ResultEntry } from "./results";

/** Толкова мача на час от едно устройство са повече от достатъчно за истински играч. */
const HOURLY_LIMIT = 40;

export async function insertResult(entry: ResultEntry, deviceId: string): Promise<boolean> {
  const { heroId, opponentId } = entry;
  if (!(heroId in fighters) || !(opponentId in fighters) || heroId === opponentId)
    throw new Error("Невалиден резултат");

  const sql = database();
  if (!sql) return false;
  const recent = await guard(sql`
    select count(*) as total from match_results
    where device_id = ${deviceId} and created_at > now() - interval '1 hour'`);
  if (Number(recent[0]?.["total"]) >= HOURLY_LIMIT) return false;
  await guard(sql`
    insert into match_results (match_id, device_id, mode, hero_id, opponent_id, arena_id,
      difficulty, duration_ms, rating_left, best_combo, score)
    values (${entry.matchId}, ${deviceId}, ${entry.mode}, ${heroId}, ${opponentId},
      ${entry.arenaId}, ${entry.difficulty}, ${entry.durationMs}, ${entry.ratingLeft},
      ${entry.bestCombo}, ${entry.score})
    on conflict (match_id) do nothing`);
  return true;
}

export async function selectResults(
  { mode, difficulty }: BoardQuery,
  deviceId: string,
): Promise<BoardRow[] | null> {
  const sql = database();
  if (!sql) return null;
  const rows = await guard(sql`
    select match_id, hero_id, opponent_id, duration_ms, score, device_id = ${deviceId} as mine
    from match_results
    where mode = ${mode} and difficulty = ${difficulty}
    order by duration_ms, created_at
    limit 10`);
  return rows.map((row) => ({
    matchId: String(row["match_id"]),
    heroId: String(row["hero_id"]),
    opponentId: String(row["opponent_id"]),
    durationMs: Number(row["duration_ms"]),
    score: Number(row["score"]),
    mine: row["mine"] === true,
  }));
}
