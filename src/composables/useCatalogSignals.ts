import { ref } from 'vue';
import { CatalogSignalType, UserCatalogSignal } from '../types';
import { AprioriRule } from '../lib/apriori';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

const catalogSignals = ref<UserCatalogSignal[]>([]);
const globalAprioriRules = ref<AprioriRule[]>([]);
let activeUserId: string | null = null;
let generation = 0;
let lastFingerprint = '';
let lastTime = 0;
const MAX = 150;
try { if (typeof window !== 'undefined') window.localStorage.removeItem('temuusaha_catalog_signals_v1'); } catch {}

export function useCatalogSignals() {
  async function refreshConfirmedPurchases() {
    const uid = activeUserId, gen = generation;
    if (!uid || !supabase || !isSupabaseConfigured) return;
    const { data, error } = await supabase.rpc('get_my_confirmed_purchase_signals');
    if (!error && gen === generation && uid === activeUserId) {
      catalogSignals.value = [...(data || []).filter((s: UserCatalogSignal) => s.user_id === uid && s.signal_type === 'purchase'), ...catalogSignals.value.filter(s => s.signal_type !== 'purchase')];
    }
  }
  async function loadUserCatalogSignals(uid: string | null) {
    const gen = ++generation;
    activeUserId = uid; catalogSignals.value = []; lastFingerprint = ''; lastTime = 0;
    if (!uid || !isSupabaseConfigured || !supabase) return catalogSignals.value;
    try {
      const { data, error } = await supabase.from('user_catalog_signals').select('id,user_id,signal_type,item_id,keyword,category,created_at').eq('user_id',uid).neq('signal_type','purchase').order('created_at',{ascending:false}).limit(MAX);
      if (gen !== generation) return catalogSignals.value;
      if (!error) {
        const merged = new Map<string, UserCatalogSignal>();
        for (const row of [...(data || []) as UserCatalogSignal[], ...catalogSignals.value]) if (row.user_id === uid && row.signal_type !== 'purchase') merged.set(row.id,row);
        catalogSignals.value = [...merged.values()].sort((a,b)=>b.created_at.localeCompare(a.created_at)).slice(0,MAX);
      }
      await refreshConfirmedPurchases();
    } catch (err) { console.warn('Riwayat katalog belum dapat dimuat.',err); }
    return catalogSignals.value;
  }
  async function loadGlobalAprioriRules() {
    if (!isSupabaseConfigured || !supabase) return;
    const { data, error } = await supabase.rpc('get_global_apriori_rules');
    if (!error) globalAprioriRules.value = (data || []).map((r: any) => ({antecedent:r.antecedent, consequent:r.consequent, support:Number(r.support),confidence:Number(r.confidence),lift:Number(r.lift),pairCount:Number(r.pair_count)}));
  }
  async function recordCatalogSignal(payload: { signal_type: Exclude<CatalogSignalType,'purchase'>; item_id?: string | null; keyword?: string | null; category?: string | null }) {
    if (!['view','search','inquiry','intent'].includes(payload.signal_type)) return;
    const uid = activeUserId, gen = generation;
    const item = payload.item_id?.trim() || null, keyword = payload.keyword?.trim().slice(0,160)||null, category = payload.category?.trim().slice(0,100)||null;
    if (!item && !keyword && !category) return;
    const finger = JSON.stringify([payload.signal_type,item,keyword,category]), now=Date.now();
    if (finger === lastFingerprint && now-lastTime<5000) return;
    lastFingerprint=finger; lastTime=now;
    const entry: UserCatalogSignal = {id:typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(now)+Math.random(),user_id:uid||undefined,signal_type:payload.signal_type,item_id:item,keyword,category,created_at:new Date(now).toISOString()};
    catalogSignals.value=[...catalogSignals.value.filter(s=>s.signal_type==='purchase'),entry,...catalogSignals.value.filter(s=>s.signal_type!=='purchase').slice(0,MAX-1)];
    if (!uid || !supabase || !isSupabaseConfigured) return;
    try {
      const dbItem = item && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(item) ? item : null;
      if (!dbItem && !keyword && !category) return;
      const { data,error }=await supabase.from('user_catalog_signals').insert({user_id:uid,signal_type:entry.signal_type,item_id:dbItem,keyword,category}).select('id,user_id,signal_type,item_id,keyword,category,created_at').single();
      if (!error && data && gen===generation) catalogSignals.value=catalogSignals.value.map(s=>s.id===entry.id?data as UserCatalogSignal:s);
    } catch (err) { console.warn('Sinyal katalog belum tersimpan.',err); }
  }
  return { catalogSignals,globalAprioriRules,loadUserCatalogSignals,refreshConfirmedPurchases,loadGlobalAprioriRules,recordCatalogSignal };
}
