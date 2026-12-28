import { createInput, listenKeyboard } from "@/game/input/input";

const key = (type: "keydown" | "keyup", code: string, char: string) => {
  const event = new KeyboardEvent(type, { code, key: char, cancelable: true, bubbles: true });
  window.dispatchEvent(event);
  return event;
};

describe("клавиатура", () => {
  it("работи с българска подредба: гледа клавиша, не буквата", () => {
    const input = createInput();
    const stop = listenKeyboard(input, () => true, vi.fn());
    key("keydown", "KeyJ", "й");
    expect(input.read().punch).toBe(true);
    key("keyup", "KeyJ", "й");
    expect(input.read().punch).toBe(false);
    stop();
  });
  it("стрелките скролват, когато няма бой", () => {
    const input = createInput();
    let fighting = false;
    const stop = listenKeyboard(input, () => fighting, vi.fn());
    expect(key("keydown", "ArrowDown", "ArrowDown").defaultPrevented).toBe(false);
    fighting = true;
    expect(key("keydown", "ArrowDown", "ArrowDown").defaultPrevented).toBe(true);
    stop();
  });
  it("кратко докосване между две стъпки не се губи, а два източника не си пречат", () => {
    const input = createInput();
    input.press("kick", "screen");
    input.release("kick", "screen");
    expect(input.read().kick).toBe(true);
    expect(input.read().kick).toBe(false);
    input.press("left", "KeyA");
    input.press("left", "screen");
    input.release("left", "screen");
    input.read();
    expect(input.read().left).toBe(true);
  });
  it("Esc е пауза", () => {
    const pause = vi.fn();
    const stop = listenKeyboard(createInput(), () => true, pause);
    key("keydown", "Escape", "Escape");
    expect(pause).toHaveBeenCalledTimes(1);
    stop();
  });
});
