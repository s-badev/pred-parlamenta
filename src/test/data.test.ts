import { existsSync } from "node:fs";

import { categories } from "@/data/categories";
import { pavetata } from "@/data/arenas";
import { fighters } from "@/data/fighters";
import { citizen } from "@/data/people";
import { politicians } from "@/data/politicians";
import seed from "@/data/seed/content.json";
import { contentSchema } from "@/data/seed/schema";
import { stepsScenes } from "@/data/steps-scenes";

const ids = politicians.map(({ id }) => id);
const inPublic = (path: string) => existsSync(`public${path}`);

describe("ростер", () => {
  it("има 20 политици и един гражданин с различни id-та", () => {
    expect(politicians).toHaveLength(20);
    expect(new Set([...ids, citizen.id]).size).toBe(21);
  });

  it("Червената дама, Мадам Президент и Барикадата не участват в боя", () => {
    const outside = politicians.filter(({ arena }) => !arena);
    expect(outside.map(({ id }) => id)).toEqual([
      "chervenata-dama",
      "madam-dondukov",
      "barikadata",
    ]);
    for (const { fighter } of outside) expect(fighter).toBeNull();
  });

  it("всеки портрет и всяка фигура съществуват", () => {
    for (const hero of [...politicians, citizen]) expect(inPublic(hero.portrait)).toBe(true);
    for (const hero of politicians) expect(inPublic(hero.scene.figure)).toBe(true);
  });

  it("табелките се събират: кратко име, когато името е над 15 знака", () => {
    for (const hero of politicians)
      expect((hero.shortName ?? hero.name).length).toBeLessThanOrEqual(15);
  });
});

describe("арена", () => {
  it("всеки боец има кадри и е свързан с герой", () => {
    const heroes = [...politicians, citizen];
    for (const [id, { sprite }] of Object.entries(fighters)) {
      expect(sprite && inPublic(sprite.src)).toBe(true);
      expect(heroes.find((hero) => hero.id === id)?.fighter).toBe(fighters[id]);
    }
    expect(citizen.fighter).not.toBeNull();
  });
  it("на арената са всички, без тези с arena: false", () => {
    for (const hero of politicians) expect(hero.fighter !== null, hero.id).toBe(hero.arena);
    expect(Object.keys(fighters)).toHaveLength(18);
  });
  it("слоевете и подът съществуват", () => {
    for (const { src } of [...pavetata.layers, pavetata.floor]) expect(inPublic(src)).toBe(true);
  });
});

describe("начални сцени", () => {
  it("всеки от 20-те политици излиза точно веднъж", () => {
    expect(stepsScenes.flatMap(({ cast }) => cast).sort()).toEqual([...ids].sort());
  });
  it("фоновете съществуват", () => {
    for (const { background } of stepsScenes) expect(inPublic(background)).toBe(true);
  });
});

describe("съдържание", () => {
  it("минава схемата", () => {
    expect(contentSchema.safeParse(seed).error).toBeUndefined();
  });
  it("всяка категория има въпрос", () => {
    const used = new Set(seed.questions.map(({ category }) => category));
    expect(categories.filter(({ id }) => !used.has(id))).toEqual([]);
  });
  it("всеки политик отговаря на всеки въпрос, без повторени реплики", () => {
    expect(seed.answers).toHaveLength(politicians.length * seed.questions.length);
    expect(new Set(seed.answers.map(({ quote }) => quote)).size).toBe(seed.answers.length);
  });
  it("схемата хваща непознат герой, непознат въпрос и повторение", () => {
    const [answer] = seed.answers;
    const broken = (extra: object) =>
      contentSchema.safeParse({ ...seed, answers: [...seed.answers, { ...answer, ...extra }] });
    expect(broken({ id: 9999, heroId: "nikoi" }).success).toBe(false);
    expect(broken({ id: 9999, questionId: "nyama" }).success).toBe(false);
    expect(broken({ id: 9999 }).success).toBe(false);
  });
});
