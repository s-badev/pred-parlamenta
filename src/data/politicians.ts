import type { Politician } from "@/types/character";

import { fighters } from "./fighters";

type Seed = Omit<
  Politician,
  "team" | "portrait" | "alt" | "active" | "fighter" | "scene" | "dutyThoughts" | "arena"
> & { looks: string; arena?: false };

/** Всичко, което следва от id-то и коронната реплика, се сглобява на едно място. */
function politician({ looks, arena: fights, ...seed }: Seed): Politician {
  const arena = fights ?? true;
  return {
    ...seed,
    team: "parliament",
    portrait: `/characters/${seed.id}.webp`,
    alt: `${seed.name}, карикатурен политик ${looks}`,
    active: true,
    arena,
    fighter: arena ? (fighters[seed.id] ?? null) : null,
    scene: { figure: `/figures/${seed.id}.webp`, lines: [seed.phrase] },
    dutyThoughts: [seed.phrase],
  };
}

export const politicians: readonly Politician[] = [
  politician({
    id: "pilota",
    name: "Пилота",
    role: "Човекът в пилотската кабина",
    frameColor: "#2B5B84",
    phrase: "Време е за ясна стратегия.",
    specialName: "Свръхзвуков ъперкът",
    looks: "с тъмнозелено пилотско яке и скръстени ръце на авиобаза",
  }),
  politician({
    id: "batse",
    name: "Баце",
    role: "Магистрален майстор",
    frameColor: "#4F5B6B",
    phrase: "Аз като строях магистрали, вие къде бяхте?",
    specialName: "Асфалтов валяк",
    looks: "с кожено яке, ножица и червена лента",
  }),
  politician({
    id: "fenomena",
    name: "Феномена",
    role: "Човекът с телефона",
    frameColor: "#5B2340",
    phrase: "От утре започва новото начало, ясно ли е?",
    specialName: "Тежката дума",
    looks: "едър, с тъмен костюм и телефон в ръка",
  }),
  politician({
    id: "harvardskiya",
    name: "Харвардския",
    role: "Реформатор с кафе",
    frameColor: "#3E8FA3",
    phrase: "Ще го реформираме още тази седмица!",
    specialName: "PowerPoint лазер",
    looks: "със сако без вратовръзка, чаша кафе и лаптоп пред табела HARVARD",
  }),
  politician({
    id: "kokorcho",
    name: "Кокорчо",
    role: "Пазител на таблицата",
    frameColor: "#7A5BA6",
    phrase: "Сметките излизат, просто не ги четете правилно.",
    specialName: "Бюджетен дефицит",
    looks: "с разрошена коса, калкулатор и огромен тефтер с таблици",
  }),
  politician({
    id: "megafona",
    name: "Мегафона",
    role: "Вечният референдум",
    frameColor: "#A8324A",
    phrase: "Свикваме референдум още утре!",
    specialName: "Звукова вълна",
    looks: "с тъмна риза и мегафон",
  }),
  politician({
    id: "dalgiya",
    name: "Дългия",
    role: "Водещият от дивана",
    frameColor: "#6A4C93",
    phrase: "Няма такава държава… пусни рекламите!",
    specialName: "ТВ лъч от дивана",
    looks: "едър и плешив, с тениска с череп, на лилав диван в телевизионно студио",
  }),
  politician({
    id: "chervenata-dama",
    arena: false,
    name: "Червената дама",
    role: "Пазителка на пленума",
    frameColor: "#C93838",
    phrase: "Аз оставка не давам, питайте конгреса!",
    specialName: "Пленумен шамар",
    looks: "с яркочервено сако и дебела папка",
  }),
  politician({
    id: "kapitana",
    name: "Капитана с лодката",
    shortName: "Капитана",
    role: "Адмирал на съдебната реформа",
    frameColor: "#1F7A8C",
    phrase: "Трябва ни съдебна реформа до петък!",
    specialName: "Десант от Росенец",
    looks: "със синя риза, капитанска шапка и книга",
  }),
  politician({
    id: "sokola",
    name: "Сокола",
    role: "Мъдрецът от креслото",
    frameColor: "#5A6B3B",
    phrase: "Властта е порции, колега.",
    specialName: "Порционен баланс",
    looks: "с очила и чаша чай",
  }),
  politician({
    id: "madam-dondukov",
    arena: false,
    name: "Мадам „Дондуков“",
    shortName: "Мадам Д.",
    role: "Институционален тон",
    frameColor: "#4B6FA5",
    phrase: "Нека спазваме институционалния тон.",
    specialName: "Президентско вето",
    looks: "с буйна руса коса и син костюм пред мраморно стълбище",
  }),
  politician({
    id: "akademika",
    name: "Академика",
    role: "Научен подход",
    frameColor: "#2F7D6B",
    phrase: "Нека подходим научно и спокойно.",
    specialName: "Химична реакция",
    looks: "с очила, бяла престилка и тебешир пред черна дъска",
  }),
  politician({
    id: "zhelezniya",
    name: "Железния",
    role: "Пазител на правилника",
    frameColor: "#7D8796",
    phrase: "По процедура, колега, седнете си.",
    specialName: "Процедурен блок",
    looks: "с безупречен костюм пред планински хотел с водопад",
  }),
  politician({
    id: "barikadata",
    arena: false,
    name: "Барикадата",
    role: "Жалби и касови бележки",
    frameColor: "#B8457A",
    phrase: "Идваме с хората пред вратата ви!",
    specialName: "Протестна вълна",
    looks: "с ярко сако и дълга касова бележка",
  }),
  politician({
    id: "fb-boetsa",
    name: "Фейсбук-боеца",
    role: "Политика на живо",
    frameColor: "#3B5FB0",
    phrase: "Пуснах го във Фейсбук, проверявайте!",
    specialName: "Вирусен статус",
    looks: "с тъмносин костюм в телевизионно студио",
  }),
  politician({
    id: "stsenarista",
    name: "Сценариста",
    role: "Сарказъм по сценарий",
    frameColor: "#6B7280",
    phrase: "Тука сте като аматьорски театър!",
    specialName: "Саркастичен скеч",
    looks: "с къдрава прошарена коса, кожено яке, свит сценарий и микрофон",
  }),
  politician({
    id: "voyvodata",
    name: "Войводата",
    role: "1300 години стаж",
    frameColor: "#7A2E2E",
    phrase: "Тука сме от 1300 години, момче!",
    specialName: "Хайдушки шут",
    looks: "набит, с елек с шевица пред голяма стенна карта",
  }),
  politician({
    id: "atakata",
    name: "Атаката",
    role: "Говори с главни букви",
    frameColor: "#374151",
    phrase: "Извинете се, бе! Извинете се!",
    specialName: "Ураган от трибуната",
    looks: "с разрошена бяла коса и мегафон на митинг",
  }),
  politician({
    id: "startap-kmeta",
    name: "Стартъп кмета",
    role: "Градът като приложение",
    frameColor: "#2E8B72",
    phrase: "Работим по устойчив план за София.",
    specialName: "Пътна карта 2030",
    looks: "със зелено сако и разперени ръце пред разкопана заснежена улица",
  }),
  politician({
    id: "sluzhebniya",
    name: "Служебния",
    role: "Тук е временно",
    frameColor: "#52708A",
    phrase: "Аз съм тук временно.",
    specialName: "Служебно решение",
    looks: "с тъмносин костюм зад трибуна на предизборен дебат",
  }),
];

const byId = new Map(politicians.map((hero) => [hero.id, hero]));

export function getPolitician(id: string | undefined): Politician | undefined {
  return id ? byId.get(id) : undefined;
}

/** Името за табелки и тесни места. */
export const shortName = (hero: { name: string; shortName?: string }) =>
  hero.shortName ?? hero.name;
