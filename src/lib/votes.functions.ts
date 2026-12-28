import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { insertVote, selectLeaderboard, selectTotals } from "./votes.server";

const id = z.string().regex(/^[a-z0-9-]{2,40}$/);

/** Единственият път от браузъра до базата. Кодът вътре се изпълнява само на сървъра. */
export const sendVote = createServerFn({ method: "POST" })
  .validator(z.object({ questionId: id, heroId: id, deviceId: z.uuid() }))
  .handler(({ data }) => insertVote(data));

export const fetchTotals = createServerFn({ method: "GET" })
  .validator(z.object({ questionId: id }))
  .handler(({ data }) => selectTotals(data.questionId));

export const fetchLeaderboard = createServerFn({ method: "GET" }).handler(() =>
  selectLeaderboard(),
);
