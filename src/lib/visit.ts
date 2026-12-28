import { politicians } from "@/data/politicians";
import { stepsScenes, type StepsScene } from "@/data/steps-scenes";
import type { Politician } from "@/types/character";

import { pickOther, pickRandom } from "./pick";
import { readItem, writeItem } from "./storage";

const SCENE_KEY = "parlament_last_scene";
const DUTY_KEY = "parlament_last_duty";

let scene: StepsScene | null = null;
let duty: { hero: Politician; thought: string } | null = null;

/** Нов състав при всяко презареждане; остава същият, докато ходиш между страниците. */
export function sceneForVisit(): StepsScene | null {
  if (scene) return scene;
  const last = readItem(SCENE_KEY);
  scene = pickOther(
    stepsScenes,
    stepsScenes.find(({ id }) => id === last),
  );
  if (scene) writeItem(SCENE_KEY, scene.id);
  return scene;
}

export function dutyForVisit() {
  return duty ?? nextDuty();
}

export function nextDuty() {
  const last = readItem(DUTY_KEY);
  const pool = politicians.filter(({ active }) => active);
  const hero = pickOther(
    pool,
    pool.find(({ id }) => id === last),
  );
  if (!hero) return null;
  duty = { hero, thought: pickRandom(hero.dutyThoughts) ?? hero.phrase };
  writeItem(DUTY_KEY, hero.id);
  return duty;
}
