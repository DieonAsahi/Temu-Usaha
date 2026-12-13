import { supabase } from '../lib/supabase';
import { mapSafeErrorMessage } from '../lib/safeError';
import type { ChatRoom, PurchaseRequest, PurchaseRequestStatus, ShowcaseProduct, UnifiedCatalogCategory, CashbookEntry } from '../types';

export const todayJakarta = () => {const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Jakarta',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()); return ['year','month','day'].map(t=>parts.find(p=>p.type===t)?.value).join('-');};
function client() { if (!supabase) throw new Error('Supabase belum dikonfigurasi.'); return supabase; }
function check(error: any, fallback: string) {
  if (error) throw new Error(error.code === 'P0001' ? String(error.message) : mapSafeErrorMessage(error, fallback));
}
export async function p1Rpc<T>(name: string, params: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await client().rpc(name, params);
  check(error, 'Permintaan belum dapat diproses. Silakan muat ulang.');
  return data as T;
}
export interface RequestDraft {
  title: string; category: UnifiedCatalogCategory; qty: number; unit: string; area: string;
  budget_min: number | null; budget_max: number | null; deadline: string | null; notes: string;
}
export async function loadRequests(userId?: string) {
  const db=client();
  const publicResult=await db.from('purchase_requests').select('*').eq('status','open').eq('is_hidden',false)
    .or('deadline.is.null,deadline.gte.'+todayJakarta()).order('created_at',{ascending:false}).limit(200);
  check(publicResult.error,'Permintaan beli gagal dimuat.');
  let own: PurchaseRequest[]=[];
  if(userId) {
    const result=await db.from('purchase_requests').select('*').eq('buyer_id',userId).order('created_at',{ascending:false}).limit(200);
    check(result.error,'Permintaan Anda gagal dimuat.');own=(result.data||[]) as PurchaseRequest[];
  }
  return {publicRequests:(publicResult.data||[]) as PurchaseRequest[],own};
}
export async function saveRequest(userId:string,draft:RequestDraft,id?:string) {
  const db=client(), payload={...draft,title:draft.title.trim(),unit:draft.unit.trim(),area:draft.area.trim(),notes:draft.notes.trim()};
  const query=id?db.from('purchase_requests').update(payload).eq('id',id).eq('buyer_id',userId).eq('status','open')
    :db.from('purchase_requests').insert({...payload,buyer_id:userId});
  const {error}=await query.select('id').single();check(error,'Permintaan gagal disimpan. Periksa data dan hak akses.');
}
export async function setRequestStatus(userId:string,id:string,status:PurchaseRequestStatus) {
  const {error}=await client().from('purchase_requests').update({status}).eq('id',id).eq('buyer_id',userId).select('id').single();
  check(error,'Status permintaan tidak dapat diperbarui.');
}
export async function openRequestChat(id:string){const result=await p1Rpc<ChatRoom|ChatRoom[]>('open_purchase_request_chat',{p_request_id:id});const room=Array.isArray(result)?result[0]:result;if(!room?.id)throw Error('Chat tidak ditemukan.');return room;}

export interface ProductionBatch {
 id:string;user_id:string;product_id:string|null;product_name:string;units_produced:number;
 material_cost:number;packaging_cost:number;labor_cost:number;overhead_cost:number;total_cost:number;unit_hpp:number;produced_on:string;created_at:string;
}
export interface MaterialLine {material_name:string;used_unit:string;used_qty:number;unit_cost:number;cashbook_entry_id:string|null}
export interface SavedMaterial extends MaterialLine {id:string;batch_id:string|null}
export type OwnedProduct=Pick<ShowcaseProduct,'id'|'judul_produk'|'harga'|'promo_price'|'satuan_jual'|'status'>;
export type InventoryPurchase=Pick<CashbookEntry,'id'|'title'|'amount'|'qty_purchased'|'unit_effective_cost'> & {purchase_unit?:string|null};
export async function loadCosting(userId:string) {
  const db=client();
  const [p,b,m,c]=await Promise.all([
    db.from('showcase_products').select('id,judul_produk,harga,promo_price,satuan_jual,status').eq('owner_id',userId).order('judul_produk'),
    db.from('production_batches').select('*').eq('user_id',userId).order('produced_on',{ascending:false}).order('created_at',{ascending:false}).order('id',{ascending:false}),
    db.from('batch_recipe_items').select('id,batch_id,material_name,used_unit,used_qty,unit_cost,cashbook_entry_id').eq('user_id',userId),
    db.from('cashbook_entries').select('id,title,amount,qty_purchased,unit_effective_cost,purchase_unit').eq('user_id',userId).eq('cost_scope','belanja_bahan').gt('qty_purchased',0)
  ]);
  for(const result of [p,b,m,c])check(result.error,'Data HPP dan persediaan belum dapat dimuat.');
  return {products:(p.data||[]) as OwnedProduct[],batches:(b.data||[]) as ProductionBatch[],materials:(m.data||[]) as SavedMaterial[],purchases:(c.data||[]) as InventoryPurchase[]};
}
export async function saveBatch(payload:{product_id:string;units:number;packaging:number;labor:number;overhead:number;date:string;materials:MaterialLine[];request_key:string}) {
 const result=await p1Rpc<ProductionBatch|ProductionBatch[]>('create_production_batch',{p_product_id:payload.product_id,p_units:payload.units,p_packaging:payload.packaging,p_labor:payload.labor,p_overhead:payload.overhead,p_date:payload.date,p_materials:payload.materials,p_request_key:payload.request_key});
 const batch=Array.isArray(result)?result[0]:result;if(!batch?.id)throw Error('Batch belum dapat dimuat.');return batch;
}
export async function applyBatchPrice(id:string,markup:number,currentPrice:number) {
 return p1Rpc<number>('apply_batch_selling_price',{p_batch_id:id,p_markup:markup,p_expected_price:currentPrice});
}
export async function applyBatchPromoPrice(id:string,markup:number,currentPrice:number) { return p1Rpc<number>('apply_batch_promo_price',{p_batch_id:id,p_markup:markup,p_expected_price:currentPrice}); }
export type NetworkKind='community'|'purchase_request'|'group_buy';
export function submitNetworkReport(kind:NetworkKind,id:string,reason:string){return p1Rpc<string>('report_network_item',{p_kind:kind,p_id:id,p_reason:reason});}
export interface NetworkTarget {id:string;name?:string;title?:string;description?:string;status?:string;is_hidden:boolean;any_received?:boolean}
export interface NetworkReport {id:string;target_kind:NetworkKind;target_id:string;target_title:string;reason:string;status:'open'|'resolved'|'dismissed';action_note?:string;created_at:string}
export interface NetworkOverview {communities:NetworkTarget[];requests:NetworkTarget[];orders:NetworkTarget[];reports:NetworkReport[]}
export function loadNetworkAdmin(){return p1Rpc<NetworkOverview>('admin_network_overview');}
export function moderateNetwork(kind:NetworkKind|'report',id:string,action:string,reason:string){return p1Rpc<void>('admin_moderate_network',{p_kind:kind,p_id:id,p_action:action,p_reason:reason});}
export type ImpactMetric = 'active_umkm'|'active_communities'|'active_catalog'|'completed_group_orders'|'completed_direct_deals'|'fulfilled_requests'|'open_requests'|'purchase_participants'|'group_spending'|'material_savings'|'material_comparisons'|'material_comparison_members'|'shipping_paid'|'shipping_reference_savings'|'shipping_comparisons'|'repeat_buyers'|'my_group_orders'|'my_spending'|'my_direct_deals';
export function loadNetworkImpact(){return p1Rpc<Record<ImpactMetric,number>>('get_network_impact');}

