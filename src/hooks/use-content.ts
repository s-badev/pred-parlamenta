import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { content } from "@/lib/content";
import { castVote, getLeaderboard, getVoteTotals } from "@/lib/votes";

const staleTime = 5 * 60 * 1000;

export const useQuestions = () =>
  useQuery({
    queryKey: ["questions"],
    queryFn: async () => (await content()).getQuestions(),
    staleTime,
  });

/** Кой политик на кой въпрос има отговор. */
export const useCoverage = () =>
  useQuery({
    queryKey: ["coverage"],
    queryFn: async () => (await content()).getCoverage(),
    staleTime,
  });

export const useAnswers = (questionId: string | undefined) =>
  useQuery({
    queryKey: ["answers", questionId],
    queryFn: async () => (await content()).getAnswers(questionId ?? ""),
    enabled: Boolean(questionId),
    staleTime,
  });

export const useVoteTotals = (questionId: string, enabled: boolean) =>
  useQuery({
    queryKey: ["votes", questionId],
    queryFn: () => getVoteTotals(questionId),
    enabled,
  });

export const useLeaderboard = () =>
  useQuery({
    queryKey: ["leaderboard"],
    queryFn: getLeaderboard,
  });

export function useCastVote(questionId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (heroId: string) => castVote(questionId, heroId),
    onSuccess: () =>
      Promise.all([
        client.invalidateQueries({ queryKey: ["votes", questionId] }),
        client.invalidateQueries({ queryKey: ["leaderboard"] }),
      ]),
  });
}
