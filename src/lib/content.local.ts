import seed from "@/data/seed/content.json";
import { contentSchema } from "@/data/seed/schema";

import type { ContentSource } from "./content";

const { questions, answers } = contentSchema.parse(seed);

export const localContent: ContentSource = {
  getQuestions: async () => [...questions].sort((a, b) => a.sort - b.sort),
  getAnswers: async (questionId) => answers.filter((a) => a.questionId === questionId),
  getCoverage: async () =>
    Object.fromEntries(
      questions.map(({ id }) => [
        id,
        [...new Set(answers.filter((a) => a.questionId === id).map((a) => a.heroId))],
      ]),
    ),
};
