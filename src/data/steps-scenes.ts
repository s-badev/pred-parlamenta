/**
 * Начални сцени: един фон + четирима политици. Петте състава покриват всичките 20.
 * Фигурите са отделни файлове, а не вградени във фона, за да се виждат и четиримата на телефон.
 */
export interface StepsScene {
  id: string;
  background: string;
  /** Отляво надясно. Първите двама гледат надясно, другите се обръщат огледално. */
  cast: readonly [string, string, string, string];
  /** Табелите в публиката. Показват се само когато се събират цели. */
  signs: readonly [string, string];
}

const background = "/scenes/stalbi.webp";

export const stepsScenes: readonly StepsScene[] = [
  {
    id: "stalbi-1",
    background,
    cast: ["kokorcho", "pilota", "zhelezniya", "sluzhebniya"],
    signs: ["Стига почивки", "Кой ще плати?"],
  },
  {
    id: "stalbi-2",
    background,
    cast: ["chervenata-dama", "batse", "dalgiya", "startap-kmeta"],
    signs: ["Плочката мърда", "Има ли кворум?"],
  },
  {
    id: "stalbi-3",
    background,
    cast: ["megafona", "fenomena", "madam-dondukov", "akademika"],
    signs: ["Кой ще плати?", "Стига почивки"],
  },
  {
    id: "stalbi-4",
    background,
    cast: ["barikadata", "voyvodata", "harvardskiya", "atakata"],
    signs: ["Има ли кворум?", "Плочката мърда"],
  },
  {
    id: "stalbi-5",
    background,
    cast: ["sokola", "fb-boetsa", "kapitana", "stsenarista"],
    signs: ["Стига почивки", "Има ли кворум?"],
  },
];
