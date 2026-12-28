import { localContent } from "./content.local";
import { database, guard } from "./db.server";
import type { VoteTotal } from "./votes";

const toTotals = (rows: Record<string, unknown>[]): VoteTotal[] =>
  rows.map(({ hero_id, total }) => ({ heroId: String(hero_id), total: Number(total) }));

export async function insertVote(vote: {
  questionId: string;
  heroId: string;
  deviceId: string;
}): Promise<boolean> {
  const { questionId, heroId, deviceId } = vote;
  const coverage = await localContent.getCoverage();
  if (!coverage[questionId]?.includes(heroId)) throw new Error("Невалиден глас");

  const sql = database();
  if (!sql) return false;
  await guard(sql`
    insert into votes (question_id, hero_id, device_id)
    values (${questionId}, ${heroId}, ${deviceId})
    on conflict (question_id, device_id)
    do update set hero_id = excluded.hero_id, created_at = now()`);
  return true;
}

export async function selectTotals(questionId: string): Promise<VoteTotal[] | null> {
  const sql = database();
  if (!sql) return null;
  return toTotals(
    await guard(sql`
      select hero_id, count(*) as total from votes
      where question_id = ${questionId}
      group by hero_id order by total desc, hero_id`),
  );
}

export async function selectLeaderboard(): Promise<VoteTotal[] | null> {
  const sql = database();
  if (!sql) return null;
  return toTotals(
    await guard(sql`
      select hero_id, count(*) as total from votes
      group by hero_id order by total desc, hero_id`),
  );
}
