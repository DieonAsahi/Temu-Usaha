import { ref } from 'vue';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { mapSafeErrorMessage } from '../lib/safeError';

export interface AdminReportRow {
  id: string;
  reporter_id: string;
  reporter_name: string;
  target_type: string;
  target_id: string;
  target_title: string;
  /** Baris kedua kolom Konten (Figma): nama toko pemilik barang, jumlah anggota komunitas, atau tautan toko. */
  target_subtitle?: string;
  alasan: string;
  keterangan: string;
  foto_bukti: string;
  status: 'menunggu' | 'ditinjau' | 'selesai';
  dibuat_pada: string;
}

export interface AdminAuditRow {
  id: string;
  admin_id: string;
  admin_nama: string;
  aksi: string;
  target_type: string;
  target_id: string;
  alasan: string;
  waktu: string;
}

export interface AdminPlatformSummary {
  pengguna: number;
  komunitasAktif: number;
  itemKatalog: number;
  tokoAktif: number;
  tindakan30Hari: number;
}

export type ModerationActionChoice = 'abaikan' | 'peringatkan' | 'sembunyikan' | 'tangguhkan';

export function useAdminPanel() {
  const isLoading = ref(false);
  const isSubmitting = ref(false);
  const reports = ref<AdminReportRow[]>([]);
  const auditLogs = ref<AdminAuditRow[]>([]);
  const summary = ref<AdminPlatformSummary>({
    pengguna: 0,
    komunitasAktif: 0,
    itemKatalog: 0,
    tokoAktif: 0,
    tindakan30Hari: 0
  });

  async function loadDashboardData() {
    if (!isSupabaseConfigured || !supabase) return;
    isLoading.value = true;
    try {
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

      const [
        usersRes,
        commRes,
        catalogRes,
        storesRes,
        actions30Res,
        reportsRes,
        auditRes
      ] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('community_groups').select('id', { count: 'exact', head: true }),
        supabase.from('showcase_products').select('id', { count: 'exact', head: true }),
        supabase.from('public_profiles').select('id', { count: 'exact', head: true }).eq('has_store', true),
        supabase.from('admin_actions').select('id', { count: 'exact', head: true }).gte('waktu', thirtyDaysAgo),
        supabase.from('reports').select('*').order('dibuat_pada', { ascending: false }).limit(100),
        supabase.from('admin_actions').select('*').order('waktu', { ascending: false }).limit(100)
      ]);

      summary.value = {
        pengguna: usersRes.count || 0,
        komunitasAktif: commRes.count || 0,
        itemKatalog: catalogRes.count || 0,
        tokoAktif: storesRes.count || 0,
        tindakan30Hari: actions30Res.count || 0
      };

      if (reportsRes.error) {
        throw new Error(mapSafeErrorMessage(reportsRes.error, 'Gagal memuat antrean laporan.'));
      }
      if (auditRes.error) {
        throw new Error(mapSafeErrorMessage(auditRes.error, 'Gagal memuat log audit admin.'));
      }

      const rawReports = (reportsRes.data || []) as Array<Record<string, unknown>>;
      const rawAudits = (auditRes.data || []) as Array<Record<string, unknown>>;

      const userIds = Array.from(
        new Set([
          ...rawReports.map((r) => String(r.reporter_id || '')),
          ...rawAudits.map((a) => String(a.admin_id || ''))
        ].filter(Boolean))
      );

      const profileMap = new Map<string, string>();
      if (userIds.length > 0) {
        const { data: profData } = await supabase
          .from('public_profiles')
          .select('id, nama_tampilan, nama_toko_profesi')
          .in('id', userIds);
        for (const p of (profData || []) as Array<{ id: string; nama_tampilan?: string; nama_toko_profesi?: string }>) {
          profileMap.set(p.id, p.nama_tampilan || p.nama_toko_profesi || 'Pengguna');
        }
      }

      reports.value = rawReports.map((r) => {
        const rawStatus = String(r.status || 'menunggu').toLowerCase();
        const status: AdminReportRow['status'] =
          rawStatus === 'selesai' ? 'selesai' : rawStatus === 'ditinjau' ? 'ditinjau' : 'menunggu';
        const reporterId = String(r.reporter_id || '');
        return {
          id: String(r.id || ''),
          reporter_id: reporterId,
          reporter_name: profileMap.get(reporterId) || 'Pelapor',
          target_type: String(r.target_type || 'barang'),
          target_id: String(r.target_id || ''),
          target_title: String(r.target_title || r.target_type || 'Konten'),
          alasan: String(r.alasan || '-'),
          keterangan: String(r.keterangan || r.alasan || ''),
          foto_bukti: String(r.foto_bukti || ''),
          status,
          dibuat_pada: String(r.dibuat_pada || new Date().toISOString())
        };
      });

      await attachTargetSubtitles(reports.value);

      auditLogs.value = rawAudits.map((a) => {
        const adminId = String(a.admin_id || '');
        return {
          id: String(a.id || ''),
          admin_id: adminId,
          admin_nama: String(a.admin_nama || profileMap.get(adminId) || 'Admin'),
          aksi: String(a.aksi || ''),
          target_type: String(a.target_type || ''),
          target_id: String(a.target_id || ''),
          alasan: String(a.alasan || ''),
          waktu: String(a.waktu || new Date().toISOString())
        };
      });
    } finally {
      isLoading.value = false;
    }
  }

  /**
   * Lengkapi baris kedua tiap laporan seperti di Figma Dasbor Moderasi.
   * Bersifat best effort: kalau satu kueri ditolak RLS, baris tetap menampilkan nama pelapor.
   */
  async function attachTargetSubtitles(rows: AdminReportRow[]) {
    if (!supabase || !rows.length) return;
    const db = supabase;
    const idsOf = (types: string[]) =>
      Array.from(new Set(rows.filter((r) => types.includes(r.target_type.toLowerCase()) && r.target_id).map((r) => r.target_id)));
    const productIds = idsOf(['barang', 'produk', 'showcase_product', 'product']);
    const storeIds = idsOf(['toko', 'profile']);
    const groupIds = idsOf(['komunitas', 'community']);
    const subtitles = new Map<string, string>();

    try {
      const productOwner = new Map<string, string>();
      if (productIds.length) {
        const { data } = await db.from('showcase_products').select('id, owner_id').in('id', productIds);
        for (const p of (data || []) as Array<{ id: string; owner_id?: string }>) {
          if (p.owner_id) productOwner.set(p.id, p.owner_id);
        }
      }
      const profileIds = Array.from(new Set([...storeIds, ...productOwner.values()]));
      const profiles = new Map<string, { nama_toko_profesi?: string; nama_tampilan?: string; slug_toko?: string }>();
      if (profileIds.length) {
        const { data } = await db.from('public_profiles').select('id, nama_tampilan, nama_toko_profesi, slug_toko').in('id', profileIds);
        for (const p of (data || []) as Array<{ id: string; nama_tampilan?: string; nama_toko_profesi?: string; slug_toko?: string }>) {
          profiles.set(p.id, p);
        }
      }
      productOwner.forEach((ownerId, productId) => {
        const owner = profiles.get(ownerId);
        const name = owner?.nama_toko_profesi || owner?.nama_tampilan;
        if (name) subtitles.set(`p:${productId}`, name);
      });
      const host = typeof window !== 'undefined' ? window.location.host : 'temuusaha.id';
      storeIds.forEach((id) => {
        const slug = profiles.get(id)?.slug_toko;
        if (slug) subtitles.set(`s:${id}`, `${host}/toko/${slug}`);
      });
      if (groupIds.length) {
        const { data } = await db.from('community_members').select('community_id').eq('status', 'approved').in('community_id', groupIds);
        const counts = new Map<string, number>();
        for (const m of (data || []) as Array<{ community_id: string }>) counts.set(m.community_id, (counts.get(m.community_id) || 0) + 1);
        groupIds.forEach((id) => subtitles.set(`c:${id}`, `${counts.get(id) || 0} anggota`));
      }
    } catch {
      // Abaikan: subjudul hanya pelengkap tampilan.
    }

    for (const r of rows) {
      const t = r.target_type.toLowerCase();
      const key = productIds.includes(r.target_id) && ['barang', 'produk', 'showcase_product', 'product'].includes(t)
        ? `p:${r.target_id}`
        : ['toko', 'profile'].includes(t) ? `s:${r.target_id}` : `c:${r.target_id}`;
      r.target_subtitle = subtitles.get(key);
    }
  }

  async function getSignedEvidenceUrl(storagePath: string): Promise<string> {
    if (!storagePath) {
      throw new Error('Berkas bukti tidak tersedia.');
    }
    if (storagePath.startsWith('http://') || storagePath.startsWith('https://')) {
      return storagePath;
    }
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Layanan penyimpanan privat belum tersedia.');
    }
    const { data, error } = await supabase.storage
      .from('report-evidence')
      .createSignedUrl(storagePath, 300);
    if (error || !data?.signedUrl) {
      throw new Error(mapSafeErrorMessage(error, 'Gagal membuat tautan bukti privat (5 menit).'));
    }
    return data.signedUrl;
  }

  async function resolveTargetOwnerId(report: AdminReportRow): Promise<string | null> {
    if (!supabase) return null;
    const tType = report.target_type.toLowerCase();
    if (tType === 'toko' || tType === 'profile') {
      return report.target_id || null;
    }
    if (tType === 'barang' || tType === 'produk' || tType === 'showcase_product') {
      const { data } = await supabase
        .from('showcase_products')
        .select('owner_id')
        .eq('id', report.target_id)
        .maybeSingle();
      return (data as { owner_id?: string } | null)?.owner_id || null;
    }
    if (tType === 'listing') {
      const { data } = await supabase
        .from('listings')
        .select('user_id')
        .eq('id', report.target_id)
        .maybeSingle();
      return (data as { user_id?: string } | null)?.user_id || null;
    }
    return null;
  }

  async function applyReportDecision(payload: {
    adminId: string;
    report: AdminReportRow;
    action: ModerationActionChoice;
    notes: string;
  }) {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error('Layanan moderasi belum tersedia.');
    }
    const cleanNotes = payload.notes.trim();
    if (!cleanNotes) {
      throw new Error('Catatan internal wajib diisi.');
    }

    isSubmitting.value = true;
    try {
      const actionMap: Record<ModerationActionChoice, string> = {
        abaikan: 'putusan_laporan_abaikan',
        peringatkan: 'putusan_laporan_peringatkan',
        sembunyikan: 'putusan_laporan_sembunyikan_konten',
        tangguhkan: 'putusan_laporan_tangguhkan_akun'
      };

      const targetType = payload.report.target_type.toLowerCase();

      if (payload.action === 'sembunyikan') {
        if (targetType === 'barang' || targetType === 'produk' || targetType === 'showcase_product') {
          const { error: hideErr } = await supabase.rpc('admin_update_showcase_product_status', {
            p_product_id: payload.report.target_id,
            p_status: 'disembunyikan'
          });
          if (hideErr) {
            throw new Error(mapSafeErrorMessage(hideErr, 'Gagal menyembunyikan produk etalase.'));
          }
        } else if (targetType === 'listing') {
          const { error: listErr } = await supabase
            .from('listings')
            .update({ status: 'disembunyikan' })
            .eq('id', payload.report.target_id);
          if (listErr) {
            throw new Error(mapSafeErrorMessage(listErr, 'Gagal menyembunyikan listing.'));
          }
        } else if (targetType === 'komunitas' || targetType === 'community_group') {
          const { error: cgErr } = await supabase.rpc('admin_moderate_community_group', {
            p_group_id: payload.report.target_id,
            p_hide: true,
            p_reason: cleanNotes
          });
          if (cgErr) {
            throw new Error(mapSafeErrorMessage(cgErr, 'Gagal menyembunyikan komunitas.'));
          }
        } else if (targetType === 'permintaan_beli' || targetType === 'purchase_request') {
          const { error: prErr } = await supabase
            .from('purchase_requests')
            .update({ status: 'closed' })
            .eq('id', payload.report.target_id);
          if (prErr) {
            throw new Error(mapSafeErrorMessage(prErr, 'Gagal menutup permintaan beli.'));
          }
        }
      } else if (payload.action === 'tangguhkan' || payload.action === 'peringatkan') {
        const ownerId = await resolveTargetOwnerId(payload.report);
        if (ownerId) {
          const { error: sancErr } = await supabase.rpc('admin_set_account_sanction', {
            p_profile_id: ownerId,
            p_status: payload.action === 'tangguhkan' ? 'ditangguhkan' : 'peringatan',
            p_reason: cleanNotes
          });
          if (sancErr) {
            throw new Error(mapSafeErrorMessage(sancErr, 'Gagal menerapkan sanksi akun.'));
          }
        }
      }

      const { error: repErr } = await supabase
        .from('reports')
        .update({ status: 'selesai' })
        .eq('id', payload.report.id);

      if (repErr) {
        throw new Error(mapSafeErrorMessage(repErr, 'Gagal memperbarui status laporan.'));
      }

      const { error: auditErr } = await supabase.from('admin_actions').insert({
        admin_id: payload.adminId,
        aksi: actionMap[payload.action],
        target_type: payload.report.target_type,
        target_id: payload.report.target_id,
        alasan: cleanNotes
      });

      if (auditErr) {
        throw new Error(mapSafeErrorMessage(auditErr, 'Gagal mencatat log audit admin.'));
      }

      await loadDashboardData();
    } finally {
      isSubmitting.value = false;
    }
  }

  return {
    isLoading,
    isSubmitting,
    reports,
    auditLogs,
    summary,
    loadDashboardData,
    getSignedEvidenceUrl,
    applyReportDecision
  };
}
