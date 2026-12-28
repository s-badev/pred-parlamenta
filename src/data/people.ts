import type { Citizen } from "@/types/character";

import { fighters } from "./fighters";

/** „Гражданинът“: играчът в режима гражданин срещу политик. */
export const citizen: Citizen = {
  id: "grazhdanina",
  name: "Гражданинът",
  role: "Плаща, гласува, търпи",
  frameColor: "#2B5B84",
  portrait: "/characters/grazhdanina.webp",
  alt: "Гражданинът, млад мъж с тъмна коса и къса брада, в черен пуловер, със скръстени ръце",
  phrase: "Аз само за справка.",
  active: true,
  specialName: "AI автоматизация",
  fighter: fighters["grazhdanina"] ?? null,
  team: "citizen",
};
