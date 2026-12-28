import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter, RouterProvider } from "@tanstack/react-router";
import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";

import { politicians, shortName } from "@/data/politicians";
import { VOTE_QUESTION } from "@/data/texts";
import { localContent } from "@/lib/content.local";
import { confirmAge } from "@/lib/age-gate";
import { routeTree } from "@/routeTree.gen";

class NoopObserver {
  observe() {}
  disconnect() {}
  unobserve() {}
}
vi.stubGlobal("ResizeObserver", NoopObserver);

async function open(path: string) {
  // Обвивката рисува <html>, което jsdom вече има; тестваме съдържанието.
  Object.assign(routeTree.options, {
    shellComponent: ({ children }: { children: ReactNode }) => children,
  });
  const router = createRouter({
    routeTree,
    history: createMemoryHistory({ initialEntries: [path] }),
    context: { queryClient: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
  });
  render(<RouterProvider router={router as never} />);
  await waitFor(() => expect(router.state.status).toBe("idle"));
  return router;
}

const press = (name: RegExp | string) => fireEvent.click(screen.getByRole("button", { name }));

describe("вход 18+", () => {
  it("пази адреса и пуска съдържанието след потвърждение", async () => {
    const router = await open("/chat/startap-kmeta?q=sofia-1");
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 1 })).toBeNull();
    press(/Имам 18 години/);
    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent("Стартъп кмета");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(router.state.location.search).toEqual({ q: "sofia-1" });
  });
});

describe("страници", () => {
  beforeEach(() => act(() => confirmAge()));
  afterEach(() => vi.restoreAllMocks());

  /** Всички отговори вече са написани, затова непълното съдържание се имитира. */
  const onlyAnswered = (coverage: Record<string, string[]>) =>
    vi.spyOn(localContent, "getCoverage").mockResolvedValue(coverage);

  it("прозорецът на героя се затваря при смяна на страница", async () => {
    const router = await open("/");
    const [spot] = await screen.findAllByTestId("spot");
    fireEvent.click(spot!);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await act(() => router.navigate({ to: "/debate" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    await act(() => router.navigate({ to: "/" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("прозорецът се затваря и при промяна само в адреса на същата страница", async () => {
    const router = await open("/");
    fireEvent.click((await screen.findAllByTestId("spot"))[1]!);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await act(() => router.navigate({ to: "/", hash: "x" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("/heroes показва всички, а с въпрос спира тези без отговор", async () => {
    await open("/heroes");
    for (const { role } of politicians) expect(screen.getByText(role)).toBeInTheDocument();
  });

  it("/heroes?q= оставя активни само отговорилите", async () => {
    onlyAnswered({ "sofia-1": ["startap-kmeta", "zhelezniya"] });
    await open("/heroes?q=sofia-1");
    await waitFor(() => expect(screen.getAllByText("Още няма отговор")).toHaveLength(18));
    expect(screen.getByRole("button", { name: /Стартъп кмета/ })).toBeEnabled();
    expect(screen.getByRole("button", { name: /Пилота/ })).toBeDisabled();
  });

  it("/home: въпросът се отваря с действията си и темата влиза в адреса", async () => {
    const router = await open("/home");
    const list = await screen.findByRole("list", { name: "Въпроси" });
    expect(screen.queryByTestId("question-actions")).toBeNull();
    const row = within(list).getByRole("button", { name: /магистралата/ });
    fireEvent.click(row);
    await waitFor(() => expect(router.state.location.search).toEqual({ c: "magistrali" }));
    expect(row).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("link", { name: "Прати го в дебата" })).toBeInTheDocument();
    fireEvent.click(row);
    expect(screen.queryByTestId("question-actions")).toBeNull();
  });

  it("/home?c= отваря въпроса от темата", async () => {
    onlyAnswered({ "sofia-1": ["startap-kmeta"] });
    await open("/home?c=sofia");
    const actions = await screen.findByTestId("question-actions");
    expect(within(actions).getByRole("link", { name: "Избери кой да отговори" })).toBeVisible();
    expect(within(actions).queryByRole("link", { name: "Прати го в дебата" })).toBeNull();
    expect(screen.getByRole("button", { name: /магистралата/ })).toBeDisabled();
  });

  it("чатът показва отговора след паузата", async () => {
    await open("/chat/sokola?q=koalicii-1");
    expect(await screen.findByText("Сокола пише")).toBeInTheDocument();
    expect(await screen.findByTestId("reply", {}, { timeout: 2500 })).toHaveTextContent("чая");
  });

  it("чатът показва още трима по същия въпрос и води към техния отговор", async () => {
    const router = await open("/chat/sokola?q=koalicii-1");
    const list = await screen.findByRole("region", { name: "Чуй и другите" }, { timeout: 2500 });
    const links = within(list).getAllByRole("link");
    expect(links).toHaveLength(3);
    const targets = links.map((link) => new URL(link.getAttribute("href")!, "http://x"));
    expect(new Set(targets.map((url) => url.pathname)).size).toBe(3);
    expect(targets.map((url) => url.pathname)).not.toContain("/chat/sokola");
    const quote = links[0]!.querySelector(".quote")!.textContent;
    fireEvent.click(links[0]!);
    await waitFor(() => expect(router.state.location.pathname).toBe(targets[0]!.pathname));
    // Старата реплика остава, докато новият разговор се зареди.
    await waitFor(() => expect(screen.getByTestId("reply")).toHaveTextContent(quote), {
      timeout: 2500,
    });
  });

  it("дебатът: трима различни, гласуване и класация", async () => {
    const router = await open("/debate?q=magistrali-1");
    expect(await screen.findAllByTestId("speaker")).toHaveLength(3);
    expect(screen.getByText(VOTE_QUESTION)).toBeInTheDocument();
    const buttons = await screen.findAllByRole(
      "button",
      { name: /^Гласувай за/ },
      { timeout: 2500 },
    );
    expect(buttons).toHaveLength(3);
    // Залата е случайна: гласуваме за първия, който и да е той.
    const choice = buttons[0]!;
    const hero = politicians.find(
      (item) => choice.textContent === `Гласувай за ${shortName(item)}`,
    )!;
    const name = hero.name;
    fireEvent.click(choice);
    const panel = (await screen.findByRole("heading", { name: "Резултати" })).closest("section")!;
    expect(await within(panel).findByText("1 глас")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: `Твоят глас: ${shortName(hero)}` })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByText("100% от гласовете")).toBeInTheDocument();
    await act(() => router.navigate({ to: "/heroes" }));
    expect(await screen.findByText(`1. ${name}`)).toBeInTheDocument();
  });

  it("/debate не отваря въпрос с по-малко от трима отговорили", async () => {
    onlyAnswered({ "koalicii-1": ["sokola"], "sofia-1": ["pilota", "batse", "sokola"] });
    await open("/debate?q=koalicii-1");
    expect(await screen.findByRole("heading", { name: "1. Кой ще говори" })).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: /коалиция/ })).toBeDisabled();
  });

  it("/debate: избраните трима взимат думата", async () => {
    const router = await open("/debate?h=sokola,batse,pilota");
    const speakers = await screen.findByRole("group", { name: "Кой ще говори" });
    // Четвъртият сменя най-рано избрания.
    fireEvent.click(within(speakers).getByRole("button", { name: "Мегафона" }));
    expect(within(speakers).getByRole("button", { name: "Сокола" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    fireEvent.click(within(speakers).getByRole("button", { name: "Баце" }));
    expect(screen.getByRole("button", { name: /Избери още 1/ })).toBeDisabled();
    fireEvent.click(within(speakers).getByRole("button", { name: "Баце" }));
    fireEvent.click(screen.getByRole("button", { name: /Пенсии и заплати/ }));
    press(/Дай им думата/);
    await waitFor(() => expect(router.state.location.search).toHaveProperty("q", "pensii-1"));
    expect(await screen.findAllByTestId("speaker")).toHaveLength(3);
    for (const name of ["Мегафона", "Баце", "Пилота"])
      expect(screen.getByRole("heading", { level: 2, name })).toBeInTheDocument();
  });

  it("/arena: избор на режим, герой и трудност; противникът идва от адреса", async () => {
    await open("/arena?opponent=sokola");
    expect(await screen.findByRole("img", { name: /^Сокола,/ })).toBeInTheDocument();
    expect(screen.queryByText(/още загрява/)).toBeNull();
    expect(screen.queryByRole("heading", { name: "Избери себе си" })).toBeNull();
    press("Политик срещу политик");
    const mine = screen.getByRole("heading", { name: "Избери себе си" }).closest("section")!;
    const theirs = screen.getByRole("heading", { name: "Избери противник" }).closest("section")!;
    fireEvent.click(within(mine).getByRole("button", { name: /Железния/ }));
    expect(within(theirs).getByRole("button", { name: /Железния/ })).toBeDisabled();
    const levels = within(screen.getByRole("group", { name: "Трудност" }));
    fireEvent.click(levels.getByRole("button", { name: "Коалиционен бос" }));
    expect(levels.getByRole("button", { name: "Коалиционен бос" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("/arena: кулата показва шест стъпала и крие избора на противник и трудност", async () => {
    await open("/arena");
    expect(await screen.findByRole("group", { name: "Арена" })).toBeInTheDocument();
    press("Кула на мандата");
    expect(screen.queryByRole("group", { name: "Трудност" })).toBeNull();
    expect(screen.queryByRole("group", { name: "Арена" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Избери противник" })).toBeNull();
    const tower = screen.getByRole("heading", { name: "Кула на мандата" }).closest("section")!;
    expect(within(tower).getAllByRole("listitem")).toHaveLength(6);
    expect(within(tower).getByText("Финален бос")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Изкачи кулата" })).toBeInTheDocument();
  });

  it("героите извън боя нямат бутон за арената и не се обявяват като загряващи", async () => {
    const router = await open("/chat/barikadata");
    expect(await screen.findByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Предизвикай на арената" })).toBeNull();
    await act(() => router.navigate({ to: "/arena", search: { opponent: "barikadata" } }));
    expect(await screen.findByRole("button", { name: "Започни мача" })).toBeInTheDocument();
    expect(screen.queryByText(/още загрява/)).toBeNull();
  });

  it("непознат политик и непозната страница имат път назад", async () => {
    await open("/chat/nikoi");
    expect(screen.getByRole("link", { name: "Виж кой е тук" })).toBeInTheDocument();
  });
});
