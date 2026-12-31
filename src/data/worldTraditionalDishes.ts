import { TRADITIONAL_DISHES_AFRICA_ASIA, TraditionalDishEntry } from './traditionalDishesAfricaAsia';
import { TRADITIONAL_DISHES_REST_OF_WORLD } from './traditionalDishesRestOfWorld';

export type { TraditionalDishEntry };

export const WORLD_TRADITIONAL_DISHES: Record<string, TraditionalDishEntry[]> = {
  ...TRADITIONAL_DISHES_AFRICA_ASIA,
  ...TRADITIONAL_DISHES_REST_OF_WORLD,
};

export function getTraditionalDishesForCountry(countryCode: string): TraditionalDishEntry[] {
  return WORLD_TRADITIONAL_DISHES[countryCode.toUpperCase()] ?? [];
}

export function getTotalTraditionalDishCount(): number {
  return Object.values(WORLD_TRADITIONAL_DISHES).reduce((sum, list) => sum + list.length, 0);
}

export function getCountriesWithFivePlusDishesCount(): number {
  return Object.values(WORLD_TRADITIONAL_DISHES).filter((list) => list.length >= 5).length;
}
