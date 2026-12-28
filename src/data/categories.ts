import {
  Building2,
  Coins,
  Euro,
  Flame,
  Handshake,
  Landmark,
  Megaphone,
  Route,
  Scale,
  Tv,
} from "lucide-react";

export const categories = [
  { id: "pensii", label: "Пенсии и заплати", icon: Coins },
  { id: "magistrali", label: "Магистрали и ремонти", icon: Route },
  { id: "evro", label: "Еврото и цените", icon: Euro },
  { id: "tok", label: "Ток и парно", icon: Flame },
  { id: "koalicii", label: "Коалиции и избори", icon: Handshake },
  { id: "obeshtania", label: "Обещания", icon: Megaphone },
  { id: "sadebna", label: "Съдебна реформа", icon: Scale },
  { id: "sofia", label: "София и плочките", icon: Building2 },
  { id: "byudzhet", label: "Бюджет и данъци", icon: Landmark },
  { id: "blok", label: "Сутрешен блок", icon: Tv },
] as const;

export type CategoryId = (typeof categories)[number]["id"];
export const categoryIds = categories.map(({ id }) => id) as [CategoryId, ...CategoryId[]];
