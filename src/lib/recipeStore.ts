/**
 * Rincian bahan per batch (multi-bahan HPP). Disimpan di perangkat sampai tabel
 * batch_recipe_items (Migrasi 15 di Blueprint v2.4) tersedia di Supabase.
 */
import type { RecipeItem } from './cashbook';

export interface StoredRecipe {
  items: RecipeItem[];
  packagingOps: number;
}

const KEY = (entryId: string) => `temuusaha:batch-recipe:${entryId}`;

export function saveRecipe(entryId: string, recipe: StoredRecipe) {
  try {
    localStorage.setItem(KEY(entryId), JSON.stringify(recipe));
  } catch {
    /* penyimpanan perangkat penuh atau diblokir: rincian bahan tidak disimpan */
  }
}

export function loadRecipe(entryId: string): StoredRecipe | null {
  try {
    const raw = localStorage.getItem(KEY(entryId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredRecipe;
    return Array.isArray(parsed.items) ? parsed : null;
  } catch {
    return null;
  }
}

export function removeRecipe(entryId: string) {
  try {
    localStorage.removeItem(KEY(entryId));
  } catch {
    /* abaikan */
  }
}
