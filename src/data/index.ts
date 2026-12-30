import rawItems from "./saja-60.json";
import type { SajaItem } from "../types";

export const items = rawItems as SajaItem[];
export const byId = (id: number) => items.find((item) => item.id === id);
export const packNames = [
  "마음·태도",
  "친구·관계",
  "공부·노력",
  "동물·자연",
  "주의·지혜",
];
