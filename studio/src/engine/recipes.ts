export type RecipeFamily = 'gr3' | 'gr4' | 'gr4Monochrome';
export type RecipeLook = { kind: 'kept' } | { kind: 'off' } | { kind: 'effect'; code: number; adjustments: number[]; keepColor: number };
export interface StudioRecipe {
  name: string;
  family: RecipeFamily;
  look: RecipeLook;
  grain: { level: number; size: number } | null;
  grainStyle: number | null;
  glow: { bloom: number; halation: number; halationColor: number | null } | null;
  border: { style: number; color: number | null } | null;
  whiteBalance: { mode: number; shiftBa: number; shiftGm: number; kelvin: number } | null;
  corrections: (number | null)[];
  exposure: { compensation: number | null; isoLimit: number | null; metering: 'multi' | 'center' | 'spot' | 'highlight' | null; nd: 'off' | 'on' | 'auto' | null };
  enabled: boolean;
  hidden: boolean;
  number: number;
  id: number;
}

export const RECIPE_STORAGE_KEY = 'gr-studio.recipes.v1';

export function effectCode(id: string): number {
  let hash = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(id)) {
    hash ^= byte;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash & 0x7fff;
}

export function newRecipeId(taken: ReadonlySet<number>): number {
  const values = new Uint32Array(1);
  for (;;) {
    crypto.getRandomValues(values);
    const id = values[0]! & 0x1fffffff;
    if (id > 0 && id < 2 ** 29 - 1 && !taken.has(id)) return id;
  }
}

export function emptyRecipe(family: RecipeFamily, taken: ReadonlySet<number>): StudioRecipe {
  return {
    name: 'New Recipe', family, look: { kind: 'kept' }, grain: null, grainStyle: null,
    glow: null, border: null, whiteBalance: null, corrections: [null, null, null, null],
    exposure: { compensation: null, isoLimit: null, metering: null, nd: null },
    enabled: taken.size < 40, hidden: false, number: 0, id: newRecipeId(taken),
  };
}

export function loadRecipes(): StudioRecipe[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(RECIPE_STORAGE_KEY) ?? '[]');
    return Array.isArray(value) ? value.filter((item): item is StudioRecipe => typeof item?.name === 'string' && ['gr3', 'gr4', 'gr4Monochrome'].includes(item.family)).slice(0, 64) : [];
  } catch { return []; }
}

export function saveRecipes(recipes: StudioRecipe[]): void {
  localStorage.setItem(RECIPE_STORAGE_KEY, JSON.stringify(recipes));
}
