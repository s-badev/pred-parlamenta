import { shortName } from "@/data/politicians";
import type { HudState } from "@/game";
import type { Character } from "@/types/character";

const ROUNDS = [0, 1] as const;

export function Hud({
  hud,
  heroes,
  timerLabel,
}: {
  hud: HudState;
  heroes: readonly [Character, Character];
  timerLabel: string;
}) {
  return (
    <div className="hud">
      <Corner hero={heroes[0]} hud={hud} side={0} />
      <div className="clock" role="timer" aria-label={`Остават ${hud.seconds} секунди`}>
        <b>{hud.seconds}</b>
        <span>{timerLabel.replace("{n}", String(hud.round))}</span>
      </div>
      <Corner hero={heroes[1]} hud={hud} side={1} />
    </div>
  );
}

function Corner({ hero, hud, side }: { hero: Character; hud: HudState; side: 0 | 1 }) {
  const hp = hud.hp[side];
  const meter = hud.meter[side];
  const wins = hud.wins[side];
  const full = meter >= 100;
  return (
    <div className="side" data-side={side}>
      <img className="face" src={hero.portrait} alt="" width={900} height={900} />
      <div className="in">
        <div className="top">
          <span className="who">{shortName(hero)}</span>
          <span className="pips" role="img" aria-label={`Спечелени рундове: ${wins}`}>
            {ROUNDS.map((round) => (
              <i key={round} data-won={wins > round} />
            ))}
          </span>
          <span className="tabular-nums">{hp}%</span>
        </div>
        <Meter label={`Рейтинг на ${hero.name}`} value={hp} className={hp <= 30 ? "low" : ""} />
        <div className="lab">
          <span>Скандал</span>
          <span className={full ? "full-lab" : undefined}>{full ? "Готов" : `${meter}%`}</span>
        </div>
        <Meter
          label={`Скандал на ${hero.name}`}
          value={meter}
          className={full ? "scan full" : "scan"}
        />
      </div>
    </div>
  );
}

function Meter({ label, value, className }: { label: string; value: number; className: string }) {
  const style = { transform: `scaleX(${value / 100})` };
  return (
    <div
      className={`meter ${className}`}
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
    >
      <u style={style} />
      <b style={style} />
    </div>
  );
}
