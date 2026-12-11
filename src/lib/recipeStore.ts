/**
 * Rincian bahan per batch (HPP multi-bahan, Blueprint v2.4 Migrasi 15: tabel batch_recipe_items).
 * Sumber utama adalah Supabase; salinan di perangkat dipakai sebagai cache dan cadangan
 * bila jaringan atau layanan belum tersedia. Cache bersifat reaktif agar tampilan ikut berubah.
 */
import { ref } from 'vue';
import type { RecipeItem } from './cashbook';
import { isSupabaseConfigured, supabase } from './supabase';

export interface StoredRecipe {
  items: RecipeItem[];
  packagingOps: number;
}

interface RecipeRow {
  cashbook_entry_id: string | null;
  material_name: string;
  used_qty: number | string;
  unit_cost: number | string;
  packaging_cost: number | string;
  units_produced: number | string;
  created_at?: string;
}

const KEY = (entryId: string) => `temuusaha:batch-recipe:${entryId}`;
const cache = ref<Record<string, StoredRecipe>>({});

/** Satuan disimpan di nama bahan, misalnya "Tepung terigu (kg)", karena tabel tidak punya kolom satuan. */
function encodeName(item: RecipeItem) {
  const name = item.name.trim();
  return item.unit.trim() ? `${name} (${item.unit.trim()})` : name;
}

function decodeName(value: string): { name: string; unit: string } {
  const match = /^(.*\S)\s*\(([^()]+)\)$/.exec(value.trim());
  return match ? { name: match[1], unit: match[2] } : { name: value.trim(), unit: '' };
}

function writeLocal(entryId: string, recipe: StoredRecipe | null) {
  try {
    if (recipe) localStorage.setItem(KEY(entryId), JSON.stringify(recipe));
    else localStorage.removeItem(KEY(entryId));
  } catch {
    /* penyimpanan perangkat penuh atau diblokir */
  }
}

function readLocal(entryId: string): StoredRecipe | null {
  try {
    const raw = localStorage.getItem(KEY(entryId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredRecipe;
    return Array.isArray(parsed.items) ? parsed : null;
  } catch {
    return null;
  }
}

export function loadRecipe(entryId: string): StoredRecipe | null {
  return cache.value[entryId] ?? readLocal(entryId);
}

/** Ambil semua resep batch milik pengguna dari Supabase lalu isi cache. */
export async function syncRecipes(userId: string): Promise<void> {
  if (!isSupabaseConfigured || !supabase) return;
  const { data, error } = await supabase
    .from('batch_recipe_items')
    .select('cashbook_entry_id, material_name, used_qty, unit_cost, packaging_cost, units_produced, created_at')
    .eq('user_id', userId)
    .not('cashbook_entry_id', 'is', null)
    .order('created_at', { ascending: true });
  if (error || !data) return;
  const grouped: Record<string, StoredRecipe> = {};
  for (const row of data as RecipeRow[]) {
    if (!row.cashbook_entry_id) continue;
    const recipe = (grouped[row.cashbook_entry_id] ||= { items: [], packagingOps: 0 });
    const { name, unit } = decodeName(row.material_name);
    recipe.items.push({ name, unit, qty: Number(row.used_qty) || 0, unitCost: Number(row.unit_cost) || 0 });
    recipe.packagingOps = Math.max(recipe.packagingOps, Number(row.packaging_cost) || 0);
  }
  cache.value = { ...cache.value, ...grouped };
  Object.entries(grouped).forEach(([entryId, recipe]) => writeLocal(entryId, recipe));
}

/**
 * Simpan resep sebuah entri batch: ganti seluruh baris lama dengan yang baru.
 * Biaya kemasan & operasional dan unit produksi ditulis sama di setiap baris.
 */
export async function saveRecipe(userId: string, entryId: string, recipe: StoredRecipe, unitsProduced: number): Promise<void> {
  cache.value = { ...cache.value, [entryId]: recipe };
  writeLocal(entryId, recipe);
  if (!isSupabaseConfigured || !supabase) return;
  const { error: deleteError } = await supabase
    .from('batch_recipe_items')
    .delete()
    .eq('user_id', userId)
    .eq('cashbook_entry_id', entryId);
  if (deleteError) throw new Error('Rincian bahan batch belum tersimpan ke server.');
  const rows = recipe.items
    .filter((item) => item.name.trim() && Number(item.qty) > 0)
    .map((item) => ({
      user_id: userId,
      cashbook_entry_id: entryId,
      material_name: encodeName(item),
      used_qty: Number(item.qty),
      unit_cost: Math.max(0, Number(item.unitCost) || 0),
      packaging_cost: Math.max(0, Number(recipe.packagingOps) || 0),
      units_produced: Math.max(1, Number(unitsProduced) || 1)
    }));
  if (!rows.length) return;
  const { error } = await supabase.from('batch_recipe_items').insert(rows);
  if (error) throw new Error('Rincian bahan batch belum tersimpan ke server.');
}

/** Hapus resep sebelum entri kasnya dihapus, agar tidak ada baris yatim di server. */
export async function removeRecipe(userId: string, entryId: string): Promise<void> {
  const next = { ...cache.value };
  delete next[entryId];
  cache.value = next;
  writeLocal(entryId, null);
  if (!isSupabaseConfigured || !supabase) return;
  await supabase.from('batch_recipe_items').delete().eq('user_id', userId).eq('cashbook_entry_id', entryId);
}
