import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp } from "lucide-react";
import type { KeyboardEvent, PointerEvent, ReactNode } from "react";

import type { Control, Game } from "@/game";

type Press = (control: Control, down: boolean) => void;

/** Едни и същи аркадни бутони за мишка, пръст и клавиатура. */
export function Pads({ game, ready }: { game: Game | null; ready: boolean }) {
  const press: Press = (control, down) => {
    if (down) game?.input.press(control, "screen");
    else game?.input.release(control, "screen");
  };
  return (
    <>
      <div className="pad pad-move" role="group" aria-label="Движение">
        <Key control="left" hint="A" label="Наляво" press={press}>
          <ArrowLeft aria-hidden="true" />
        </Key>
        <Key control="right" hint="D" label="Надясно" press={press}>
          <ArrowRight aria-hidden="true" />
        </Key>
        <Key control="jump" hint="W" label="Скок" press={press}>
          <ArrowUp aria-hidden="true" />
        </Key>
        <Key control="down" hint="C" label="Клек" press={press}>
          <ArrowDown aria-hidden="true" />
        </Key>
      </div>
      <div className="pad pad-act" role="group" aria-label="Удари">
        <Key control="punch" hint="J" press={press}>
          Удар
        </Key>
        <Key control="kick" hint="K" press={press}>
          Ритник
        </Key>
        <Key control="block" hint="S" press={press}>
          Блок
        </Key>
        <Key control="special" hint="L" press={press} ready={ready}>
          Спец
        </Key>
      </div>
    </>
  );
}

function Key({
  control,
  hint,
  label,
  ready = false,
  press,
  children,
}: {
  control: Control;
  hint: string;
  label?: string;
  ready?: boolean;
  press: Press;
  children: ReactNode;
}) {
  const hold = (event: PointerEvent<HTMLButtonElement>) => {
    // Бутонът остава натиснат, дори пръстът да се плъзне извън него.
    event.currentTarget.setPointerCapture(event.pointerId);
    press(control, true);
  };
  const byKey = (down: boolean) => (event: KeyboardEvent) => {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (!event.repeat) press(control, down);
  };
  return (
    <button
      type="button"
      className="key"
      aria-label={label}
      data-ready={ready}
      onPointerDown={hold}
      onPointerUp={() => press(control, false)}
      onPointerCancel={() => press(control, false)}
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={byKey(true)}
      onKeyUp={byKey(false)}
      onBlur={() => press(control, false)}
    >
      {children}
      <small aria-hidden="true">{hint}</small>
    </button>
  );
}
