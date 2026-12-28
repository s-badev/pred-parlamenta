import { z } from "zod";

import { categoryIds } from "../categories";
import { politicians } from "../politicians";

const heroIds = politicians.map(({ id }) => id) as [string, ...string[]];

/** Границите пазят балончетата и картичките от прекалено дълъг текст. */
export const contentSchema = z
  .object({
    questions: z.array(
      z.object({
        id: z.string().regex(/^[a-z0-9-]{2,40}$/),
        category: z.enum(categoryIds),
        text: z.string().min(5).max(200),
        sort: z.number().int(),
      }),
    ),
    answers: z.array(
      z.object({
        id: z.number().int().positive(),
        questionId: z.string(),
        heroId: z.enum(heroIds),
        variant: z.number().int().min(1).max(9),
        reply: z.string().min(1).max(700),
        quote: z.string().min(1).max(160),
      }),
    ),
  })
  .superRefine(({ questions, answers }, ctx) => {
    const known = new Set(questions.map(({ id }) => id));
    const seen = new Set<string>();
    for (const { id, questionId, heroId, variant } of answers) {
      const key = `${questionId}/${heroId}/${variant}`;
      if (!known.has(questionId))
        ctx.addIssue({ code: "custom", message: `Отговор ${id}: няма въпрос ${questionId}` });
      if (seen.has(key)) ctx.addIssue({ code: "custom", message: `Повторен отговор: ${key}` });
      seen.add(key);
    }
  });
