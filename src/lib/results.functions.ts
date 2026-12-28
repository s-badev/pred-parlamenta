import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { DIFFICULTIES } from "@/game/sim/ai";
import { ARENA_IDS } from "@/types/character";

import { insertResult, selectResults } from "./results.server";

const id = z.string().regex(/^[a-z0-9-]{2,40}$/);
const mode = z.enum(["quick", "ladder"]);
const difficulty = z.enum(DIFFICULTIES);

const entry = z
  .object({
    matchId: z.uuid(),
    mode,
    heroId: id,
    opponentId: id,
    arenaId: z.enum(ARENA_IDS),
    difficulty,
    durationMs: z.int().min(5000).max(1_800_000),
    ratingLeft: z.int().min(1).max(100),
    bestCombo: z.int().min(0).max(99),
    score: z.int().min(0).max(1_000_000),
  })
  .refine((value) =>
    value.mode === "quick" ? value.durationMs <= 300_000 : value.durationMs >= 30_000,
  );

export const sendResult = createServerFn({ method: "POST" })
  .validator(z.object({ entry, deviceId: z.uuid() }))
  .handler(({ data }) => insertResult(data.entry, data.deviceId));

/** POST, за да не влиза кодът на устройството в адреса и в логовете. */
export const fetchResults = createServerFn({ method: "POST" })
  .validator(z.object({ mode, difficulty, deviceId: z.uuid() }))
  .handler(({ data }) => selectResults(data, data.deviceId));
