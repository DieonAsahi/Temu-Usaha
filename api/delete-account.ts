import { createClient } from '@supabase/supabase-js';

export const config = {
  runtime: 'edge'
};

function json(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' }
  });
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405);
  }

  const supabaseUrl = process.env.SUPABASE_URL || '';
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  if (!supabaseUrl || !serviceRoleKey) {
    return json({ error: 'Konfigurasi server belum lengkap.' }, 500);
  }

  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    return json({ error: 'Sesi tidak valid. Silakan masuk ulang.' }, 401);
  }

  let body: { confirmation?: string } = {};
  try {
    body = (await req.json()) as { confirmation?: string };
  } catch {
    return json({ error: 'Payload tidak valid.' }, 400);
  }

  if ((body.confirmation || '').trim() !== 'HAPUS') {
    return json({ error: 'Ketik HAPUS untuk mengonfirmasi penghapusan akun.' }, 400);
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false }
  });

  const { data: userData, error: userErr } = await adminClient.auth.getUser(token);
  const user = userData?.user;
  if (userErr || !user) {
    return json({ error: 'Sesi sudah kedaluwarsa. Silakan masuk ulang.' }, 401);
  }

  try {
    // 0. Akun admin tidak dihapus dari aplikasi: Log Audit (admin_actions) mengunci admin_id
    //    dengan ON DELETE RESTRICT agar jejak moderasi tidak hilang.
    const { data: ownProfile, error: profileErr } = await adminClient
      .from('profiles')
      .select('peran_sistem')
      .eq('id', user.id)
      .maybeSingle();
    if (profileErr) {
      console.error('[delete-account] profileErr:', {
        code: profileErr.code,
        message: profileErr.message,
        details: profileErr.details,
        hint: profileErr.hint
      });
      return json({ error: 'Gagal memeriksa jenis akun.' }, 500);
    }
    if (ownProfile?.peran_sistem === 'admin') {
      return json(
        { error: 'Akun admin tidak bisa dihapus dari aplikasi karena terikat dengan Log Audit. Hubungi pengelola platform untuk mencabut akses admin.' },
        403
      );
    }

    // 1. Cek komunitas yang dipimpin user
    const { data: ledCommunities, error: commErr } = await adminClient
      .from('community_groups')
      .select('id, name')
      .eq('leader_id', user.id);

    if (commErr) {
      console.error('[delete-account] commErr:', {
        code: commErr.code,
        message: commErr.message,
        details: commErr.details,
        hint: commErr.hint
      });
      return json({ error: 'Gagal memeriksa status keanggotaan komunitas.' }, 500);
    }

    const blockingCommunities: Array<{ id: string; name: string; memberCount: number }> = [];
    const emptyCommunityIds: string[] = [];

    for (const comm of ledCommunities || []) {
      const { count, error: memberCountErr } = await adminClient
        .from('community_members')
        .select('id', { count: 'exact', head: true })
        .eq('community_id', comm.id)
        .eq('status', 'approved')
        .neq('user_id', user.id);

      if (memberCountErr) {
        console.error('[delete-account] memberCountErr:', {
          code: memberCountErr.code,
          message: memberCountErr.message,
          details: memberCountErr.details,
          hint: memberCountErr.hint
        });
        return json({ error: 'Gagal memeriksa status keanggotaan komunitas.' }, 500);
      }

      const otherCount = count || 0;
      if (otherCount > 0) {
        blockingCommunities.push({
          id: comm.id,
          name: comm.name,
          memberCount: otherCount + 1
        });
      } else {
        emptyCommunityIds.push(comm.id);
      }
    }

    if (blockingCommunities.length > 0) {
      return json(
        {
          error: 'Kamu masih menjadi Ketua di komunitas yang memiliki anggota aktif lain.',
          blockingCommunities
        },
        409
      );
    }

    // 2. Hapus komunitas kosong yang dipimpin user agar tidak melanggar FK
    if (emptyCommunityIds.length > 0) {
      await adminClient.from('community_members').delete().in('community_id', emptyCommunityIds);
      await adminClient.from('community_groups').delete().in('id', emptyCommunityIds);
    }

    // 2.5. Bersihkan relasi FK tanpa ON DELETE CASCADE / SET NULL
    // Kolom aduan_oleh dan last_proposed_by ada di tabel deals.
    const { error: aduanErr } = await adminClient.from('deals').update({ aduan_oleh: null }).eq('aduan_oleh', user.id);
    if (aduanErr) {
      console.error('[delete-account] aduanErr:', { code: aduanErr.code, message: aduanErr.message });
      return json({ error: 'Gagal membersihkan data aduan terkait akun.' }, 500);
    }
    const { error: propErr } = await adminClient.from('deals').update({ last_proposed_by: null }).eq('last_proposed_by', user.id);
    if (propErr) {
      console.error('[delete-account] propErr:', { code: propErr.code, message: propErr.message });
      return json({ error: 'Gagal membersihkan data negosiasi terkait akun.' }, 500);
    }

    // 3. Best-effort cleanup storage files milik user di bucket live catalog-images.
    // Catatan: report-evidence TIDAK dihapus karena reports.reporter_id memakai ON DELETE SET NULL
    // dan laporan terbuka/tinjauan masih dapat merujuk bukti tersebut.
    for (const prefix of [`listings/${user.id}`, `showcase/${user.id}`]) {
      try {
        let offset = 0;
        const limit = 100;
        while (true) {
          const { data: files, error: listErr } = await adminClient.storage
            .from('catalog-images')
            .list(prefix, { limit, offset });
          if (listErr || !files || files.length === 0) break;
          const paths = files.map((f) => `${prefix}/${f.name}`);
          await adminClient.storage.from('catalog-images').remove(paths);
          if (files.length < limit) break;
          offset += limit;
        }
      } catch {
        // Abaikan kegagalan cleanup storage best-effort
      }
    }

    // 4. Hapus user dari auth.users (cascade ke profiles & tabel berelasi)
    const { error: deleteErr } = await adminClient.auth.admin.deleteUser(user.id);
    if (deleteErr) {
      console.error('[delete-account] deleteErr:', {
        code: (deleteErr as { code?: string }).code,
        message: deleteErr.message
      });
      return json({ error: 'Gagal menghapus akun secara permanen. Silakan coba lagi.' }, 500);
    }

    return json({ deleted: true }, 200);
  } catch (err) {
    console.error('[delete-account] unexpected error:', err instanceof Error ? err.message : String(err));
    return json({ error: 'Terjadi kesalahan saat menghapus akun.' }, 500);
  }
}
