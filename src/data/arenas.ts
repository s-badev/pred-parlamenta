import type { Arena, ArenaId } from "@/types/character";

/** Всяка арена е една широка картина отзад и под отпред, в еднакви размери. */
function stage(id: ArenaId, back: string, floor: string) {
  return {
    // Колкото най-далечния ред на пода, за да не се плъзга сградата по него.
    layers: [
      { src: `/arenas/${id}/${back}`, speed: 0.69, rect: { x: -1327, y: -134, w: 2654, h: 540 } },
    ],
    floor: { src: `/arenas/${id}/${floor}`, x: -1360, y: 404, w: 2720, h: 300 },
    floorY: 520,
    bounds: { left: -520, right: 520 },
  };
}

export const pavetata: Arena = {
  id: "pavetata",
  name: "Жълтите павета",
  timerLabel: "Рунд {n}",
  ...stage("pavetata", "fasada.webp", "pod.webp"),
  features: [{ kind: "slippery", x: 150, w: 210, friction: 0.12 }],
  // Светкавиците са при репортерите от двете страни на площада.
  decor: [{ kind: "flashes", layer: 0, spots: [-540, -505, 515, 560], y: 348 }],
};

export const plenarna: Arena = {
  id: "plenarna",
  name: "Пленарната зала",
  timerLabel: "До почивката",
  ...stage("plenarna", "fon.webp", "pod.webp"),
  features: [],
  decor: [],
};

export const studio: Arena = {
  id: "studio",
  name: "Сутрешното студио",
  timerLabel: "Рунд {n}",
  ...stage("studio", "fon.webp", "pod.webp"),
  features: [
    {
      kind: "ticker",
      lines: [
        "ИЗВЪНРЕДНО: кворумът е забелязан в района на бюфета",
        "Депутат обеща да не обещава повече. Анализаторите са скептични",
        "Дупка на столичен булевард получи постоянен адрес",
        "Оставки днес: нула. Искания за оставка: рекорд",
        "Коалиция без споразумение се разпадна успешно и в срок",
        "Синоптиците: слаб до умерен компромат в следобедните часове",
        "Заседанието започна навреме. Започва проверка как се е случило",
        "Магистралата е почти готова. Уточнява се кое „почти“",
      ],
    },
  ],
  decor: [],
};

export const arenas: readonly Arena[] = [pavetata, plenarna, studio];

export const getArena = (id: ArenaId): Arena => arenas.find((arena) => arena.id === id) ?? pavetata;
