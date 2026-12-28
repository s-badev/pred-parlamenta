import { getDeviceId, readVotes, saveVote } from "@/lib/device";
import { pickOther, pickSome, pickVariant, rollDice } from "@/lib/pick";
import { arenaSearch, chatSearch, questionSearch, shareSearch } from "@/lib/search";
import { castVote, getLeaderboard, getVoteTotals } from "@/lib/votes";
import { fetchLeaderboard, sendVote } from "@/lib/votes.functions";
import { insertVote } from "@/lib/votes.server";

beforeEach(() => localStorage.clear());

describe("избор", () => {
  it("pickOther никога не повтаря последния, докато има друг", () => {
    for (let i = 0; i < 50; i++) expect(pickOther([1, 2, 3], 2)).not.toBe(2);
    expect(pickOther([1], 1)).toBe(1);
    expect(pickOther([], null)).toBeNull();
  });
  it("pickSome връща различни елементи", () => {
    expect(new Set(pickSome([1, 2, 3, 4, 5], 3)).size).toBe(3);
    expect(pickSome([1, 2], 3)).toHaveLength(2);
    expect(pickSome([1, 2, 3], 1, () => 1)).toEqual([3]);
  });
  it("pickVariant остава при своя герой", () => {
    const answers = [{ heroId: "a" }, { heroId: "b" }];
    expect(pickVariant(answers, "b")).toBe(answers[1]);
    expect(pickVariant(answers, "c")).toBeNull();
  });
  it("зарчето тегли само двойки с написан отговор", () => {
    for (let i = 0; i < 50; i++)
      expect(rollDice({ prazen: [], q: ["a", "b"] })?.questionId).toBe("q");
    expect(rollDice({ prazen: [] })).toBeNull();
  });
});

describe("адрес", () => {
  it("пуска само id-та и цели числа", () => {
    expect(questionSearch({ q: "sofia-1" })).toEqual({ q: "sofia-1" });
    expect(questionSearch({ q: "<script>" })).toEqual({});
    expect(chatSearch({ q: "sofia-1", a: "3" })).toEqual({ q: "sofia-1", a: 3 });
    expect(chatSearch({ q: "sofia-1", a: "-3" })).toEqual({ q: "sofia-1" });
    expect(chatSearch({ a: 3 })).toEqual({});
    expect(shareSearch({ hero: "pilota" })).toEqual({ hero: "pilota" });
    expect(arenaSearch({ opponent: 5 })).toEqual({});
  });
});

describe("устройство и гласове", () => {
  it("пази едно и също id", () => {
    expect(getDeviceId()).toBe(getDeviceId());
  });
  it("нов глас на същия въпрос заменя стария", async () => {
    await castVote("sofia-1", "startap-kmeta");
    await castVote("sofia-1", "zhelezniya");
    await castVote("magistrali-1", "zhelezniya");
    expect(await getVoteTotals("sofia-1")).toEqual({
      rows: [{ heroId: "zhelezniya", total: 1 }],
      shared: false,
    });
    expect((await getLeaderboard()).rows).toEqual([{ heroId: "zhelezniya", total: 2 }]);
  });
  it("не гърми при повредено или забранено хранилище", () => {
    localStorage.setItem("parlament_votes", "{счупено");
    expect(readVotes()).toEqual({});
    const blocked = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(() => saveVote("q", "a")).not.toThrow();
    blocked.mockRestore();
  });
});

describe("гласове през сървъра", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("изпраща id на устройството и показва общите гласове", async () => {
    vi.mocked(sendVote).mockResolvedValueOnce(true);
    vi.mocked(fetchLeaderboard).mockResolvedValueOnce([{ heroId: "batse", total: 7 }]);
    await castVote("sofia-1", "batse");
    expect(sendVote).toHaveBeenCalledWith({
      data: { questionId: "sofia-1", heroId: "batse", deviceId: getDeviceId() },
    });
    expect(await getLeaderboard()).toEqual({ rows: [{ heroId: "batse", total: 7 }], shared: true });
  });
  it("неприет глас не се помни като даден", async () => {
    vi.mocked(sendVote).mockRejectedValueOnce(new Error("Базата не отговаря"));
    await expect(castVote("blok-1", "batse")).rejects.toThrow();
    expect(readVotes()).not.toHaveProperty("blok-1");
  });
  it("сървърът отказва политик или въпрос, които не съществуват", async () => {
    const vote = { questionId: "sofia-1", heroId: "batse", deviceId: getDeviceId() };
    vi.stubEnv("DATABASE_URL", "");
    expect(await insertVote(vote)).toBe(false);
    await expect(insertVote({ ...vote, heroId: "grazhdanina" })).rejects.toThrow("Невалиден глас");
    await expect(insertVote({ ...vote, questionId: "nyama" })).rejects.toThrow("Невалиден глас");
  });
});
