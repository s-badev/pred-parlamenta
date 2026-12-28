// Чисти правила за избор. Данните и случайността идват отвън, за да се тестват лесно.
type Random = () => number;

export function pickRandom<T>(items: readonly T[], random: Random = Math.random): T | null {
  if (items.length === 0) return null;
  return items[Math.min(items.length - 1, Math.floor(random() * items.length))] ?? null;
}

/** Случаен елемент, без да се повтаря последният, когато има друг. */
export function pickOther<T>(
  items: readonly T[],
  last: T | null | undefined,
  random: Random = Math.random,
): T | null {
  const fresh = items.filter((item) => item !== last);
  return pickRandom(fresh.length > 0 ? fresh : items, random);
}

/** До `count` различни елемента в случаен ред. */
export function pickSome<T>(items: readonly T[], count: number, random: Random = Math.random): T[] {
  const pool = [...items];
  const picked: T[] = [];
  while (picked.length < count && pool.length > 0) {
    const index = Math.min(pool.length - 1, Math.floor(random() * pool.length));
    picked.push(...pool.splice(index, 1));
  }
  return picked;
}

export function pickVariant<T extends { heroId: string }>(
  answers: readonly T[],
  heroId: string,
  random: Random = Math.random,
): T | null {
  return pickRandom(
    answers.filter((answer) => answer.heroId === heroId),
    random,
  );
}

/** Въпрос → политиците, които имат отговор на него. */
export type Coverage = Readonly<Record<string, readonly string[]>>;

/** „Зарчето“: само двойки, за които има написан отговор. */
export function rollDice(
  coverage: Coverage,
  random: Random = Math.random,
): { questionId: string; heroId: string } | null {
  const questionId = pickRandom(
    Object.keys(coverage).filter((id) => (coverage[id]?.length ?? 0) > 0),
    random,
  );
  const heroId = questionId ? pickRandom(coverage[questionId] ?? [], random) : null;
  return questionId && heroId ? { questionId, heroId } : null;
}
