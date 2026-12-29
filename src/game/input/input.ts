import { idleControls, type Control, type Controls } from "../core/types";

/**
 * Физически клавиши (event.code), не букви: при българска подредба клавишът J дава „й“ и с
 * event.key ударите биха спрели.
 */
export const KEY_MAP: Readonly<Record<string, Control>> = {
  KeyA: "left",
  ArrowLeft: "left",
  KeyD: "right",
  ArrowRight: "right",
  KeyW: "jump",
  ArrowUp: "jump",
  KeyS: "block",
  ArrowDown: "down",
  KeyC: "down",
  KeyJ: "punch",
  KeyK: "kick",
  KeyL: "special",
};

/** Държи натиснатото от клавиатура и екран заедно; два източника за един бутон не си пречат. */
export function createInput() {
  const held = new Map<Control, Set<string>>();
  /** Кратко докосване между две стъпки пак се брои. */
  const tapped = new Set<Control>();

  const press = (control: Control, source: string) => {
    const sources = held.get(control) ?? new Set();
    sources.add(source);
    held.set(control, sources);
    tapped.add(control);
  };
  const release = (control: Control, source: string) => {
    held.get(control)?.delete(source);
  };
  const clear = () => {
    held.clear();
    tapped.clear();
  };

  return {
    press,
    release,
    clear,
    read(): Controls {
      const controls = idleControls();
      for (const [control, sources] of held) if (sources.size > 0) controls[control] = true;
      for (const control of tapped) controls[control] = true;
      tapped.clear();
      return controls;
    },
  };
}
export type Input = ReturnType<typeof createInput>;

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement && target.closest("input, textarea, select, [contenteditable]");

/** Слуша клавиатурата, само докато `enabled` връща true: иначе стрелките пак скролват. */
export function listenKeyboard(
  input: Input,
  enabled: () => boolean,
  onPause: () => void,
): () => void {
  const down = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey || isTyping(event.target)) return;
    if (event.code === "Escape" || event.code === "KeyP") {
      if (!event.repeat) onPause();
      return;
    }
    const control = KEY_MAP[event.code];
    if (!control || !enabled()) return;
    event.preventDefault();
    if (!event.repeat) input.press(control, event.code);
  };
  const up = (event: KeyboardEvent) => {
    const control = KEY_MAP[event.code];
    if (control) input.release(control, event.code);
  };
  window.addEventListener("keydown", down);
  window.addEventListener("keyup", up);
  window.addEventListener("blur", input.clear);
  return () => {
    window.removeEventListener("keydown", down);
    window.removeEventListener("keyup", up);
    window.removeEventListener("blur", input.clear);
  };
}
