// В адреса пътуват само id-та, никога написан от посетителя текст.
const ID = /^[a-z0-9-]{2,40}$/;
const id = (value: unknown) => (typeof value === "string" && ID.test(value) ? value : undefined);

export interface QuestionSearch {
  q?: string;
}
export interface DebateSearch extends QuestionSearch {
  /** Избраните за трибуните, разделени със запетая. */
  h?: string;
}
export interface HomeSearch {
  c?: string;
}
export interface ChatSearch extends QuestionSearch {
  a?: number;
}
export interface ShareSearch extends ChatSearch {
  hero?: string;
}
export interface ArenaSearch {
  opponent?: string;
}

type Raw = Record<string, unknown>;

export function questionSearch(raw: Raw): QuestionSearch {
  const q = id(raw["q"]);
  return q ? { q } : {};
}

export function debateSearch(raw: Raw): DebateSearch {
  const h = String(raw["h"] ?? "")
    .split(",")
    .filter((part) => ID.test(part))
    .slice(0, 3)
    .join(",");
  return h ? { ...questionSearch(raw), h } : questionSearch(raw);
}

export function homeSearch(raw: Raw): HomeSearch {
  const c = id(raw["c"]);
  return c ? { c } : {};
}

export function chatSearch(raw: Raw): ChatSearch {
  const base = questionSearch(raw);
  const a = Number(raw["a"]);
  return base.q && Number.isInteger(a) && a > 0 ? { ...base, a } : base;
}

export function shareSearch(raw: Raw): ShareSearch {
  const hero = id(raw["hero"]);
  return hero ? { ...chatSearch(raw), hero } : chatSearch(raw);
}

export function arenaSearch(raw: Raw): ArenaSearch {
  const opponent = id(raw["opponent"]);
  return opponent ? { opponent } : {};
}
