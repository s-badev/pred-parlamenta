import type { Coverage } from "./pick";

export interface Question {
  id: string;
  category: string;
  text: string;
  sort: number;
}

export interface Answer {
  id: number;
  questionId: string;
  heroId: string;
  variant: number;
  reply: string;
  quote: string;
}

export interface ContentSource {
  getQuestions(): Promise<Question[]>;
  getAnswers(questionId: string): Promise<Answer[]>;
  getCoverage(): Promise<Coverage>;
}

/** Въпросите и отговорите са в JSON, не в база. Отделен файл, за да не тежат на първото зареждане. */
export const content = (): Promise<ContentSource> =>
  import("./content.local").then((module) => module.localContent);
