import { getDeviceId, readVotes, saveVote } from "./device";
import { fetchLeaderboard, fetchTotals, sendVote } from "./votes.functions";

export interface VoteTotal {
  heroId: string;
  total: number;
}

export interface VoteBoard {
  rows: VoteTotal[];
  /** false: няма база и се броят само гласовете от това устройство. */
  shared: boolean;
}

function count(heroIds: readonly string[]): VoteTotal[] {
  const totals = new Map<string, number>();
  for (const id of heroIds) totals.set(id, (totals.get(id) ?? 0) + 1);
  return [...totals]
    .map(([heroId, total]) => ({ heroId, total }))
    .sort((a, b) => b.total - a.total);
}

const board = (rows: VoteTotal[] | null, mine: () => string[]): VoteBoard =>
  rows ? { rows, shared: true } : { rows: count(mine()), shared: false };

/** Един глас на устройство на въпрос; нов глас заменя стария. */
export async function castVote(questionId: string, heroId: string): Promise<void> {
  await sendVote({ data: { questionId, heroId, deviceId: getDeviceId() } });
  saveVote(questionId, heroId);
}

export const getVoteTotals = async (questionId: string): Promise<VoteBoard> =>
  board(await fetchTotals({ data: { questionId } }), () => {
    const mine = readVotes()[questionId];
    return mine ? [mine] : [];
  });

export const getLeaderboard = async (): Promise<VoteBoard> =>
  board(await fetchLeaderboard(), () => Object.values(readVotes()));
