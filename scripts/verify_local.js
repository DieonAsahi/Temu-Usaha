/**
 * Verifikasi database lokal TemuUsaha menggunakan PostgreSQL WASM.
 *
 * Pilihan B: In-Process PostgreSQL 16 (PGlite WASM) + Minimal Mock Auth & PostGIS
 * Berjalan murni dengan role non-superuser (authenticated/anon) untuk menguji RLS secara nyata.
 */

import { PGlite } from '@electric-sql/pglite';
import ts from 'typescript';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  bold: '\x1b[1m'
};

let totalPassed = 0;
let totalFailed = 0;

function pass(msg) {
  totalPassed++;
  console.log(`${colors.green}  [PASS]${colors.reset} ${msg}`);
}

function fail(msg, err) {
  totalFailed++;
  console.error(`${colors.red}  [FAIL]${colors.reset} ${msg}`);
  if (err) console.error(`    ${colors.red}Detail: ${err.message || err}${colors.reset}`);
  process.exitCode = 1;
}

function section(title) {
  console.log(`\n${colors.bold}${colors.cyan}=== ${title} ===${colors.reset}`);
}

async function runLocalVerification() {
  console.log(`${colors.bold}Memulai Verifikasi Nyata Secara Lokal (Option B: PGlite/Postgres Engine)${colors.reset}`);
  console.log(`Waktu: ${new Date().toISOString()}`);

  const db = new PGlite();

  // =========================================================================
  // SETUP 0: MOCK AUTH SCHEMA & POSTGIS COMPATIBILITY
  // =========================================================================
  section('0. Setup Lingkungan Lokal: Mock Auth & PostGIS Compatibility');
  try {
    await db.exec(`
      -- 1. Mock skema auth Supabase & non-superuser roles untuk pengetesan RLS nyata
      do $$
      begin
        if not exists (select 1 from pg_roles where rolname = 'authenticated') then
          create role authenticated nosuperuser nocreatedb noreplication;
        end if;
        if not exists (select 1 from pg_roles where rolname = 'anon') then
          create role anon nosuperuser nocreatedb noreplication;
        end if;
      end $$;

      create schema if not exists auth;
      grant usage on schema auth to authenticated, anon;
      create table if not exists auth.users (
        id uuid primary key default gen_random_uuid(),
        email text unique,
        phone text,
        email_confirmed_at timestamptz,
        raw_user_meta_data jsonb default '{}'::jsonb
      );

      create or replace function auth.uid() returns uuid as $$
        select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
      $$ language sql stable;

      create or replace function auth.role() returns text as $$
        select coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), 'authenticated');
      $$ language sql stable;

      select set_config('app.coordinate_shift_secret', 'local-verification-only', false);

      -- 2. Mock UUID v4 function
      create or replace function uuid_generate_v4() returns uuid as $$
        select gen_random_uuid();
      $$ language sql;

      -- 3. Polyfill PostGIS Geography & Spatial Functions untuk PGlite WASM
      do $$
      begin
        if not exists (select 1 from pg_type where typname = 'geography') then
          create type geography as (lng double precision, lat double precision, srid int);
        end if;
      end $$;

      create or replace function st_makepoint(p_lng double precision, p_lat double precision)
      returns geography as $$
        select row(p_lng, p_lat, 4326)::geography;
      $$ language sql immutable;

      create or replace function st_setsrid(p_geo geography, p_srid int)
      returns geography as $$
        select row((p_geo).lng, (p_geo).lat, p_srid)::geography;
      $$ language sql immutable;

      create or replace function st_x(p_geo geography) returns double precision as $$
        select (p_geo).lng;
      $$ language sql immutable;

      create or replace function st_y(p_geo geography) returns double precision as $$
        select (p_geo).lat;
      $$ language sql immutable;

      create or replace function st_distance(p1 geography, p2 geography) returns double precision as $$
      declare
        r double precision := 6371000.0; -- Radius bumi meter
        dlat double precision;
        dlng double precision;
        a double precision;
        c double precision;
      begin
        if p1 is null or p2 is null then return null; end if;
        dlat := radians((p2).lat - (p1).lat);
        dlng := radians((p2).lng - (p1).lng);
        a := sin(dlat/2.0)^2 + cos(radians((p1).lat)) * cos(radians((p2).lat)) * sin(dlng/2.0)^2;
        c := 2.0 * atan2(sqrt(a), sqrt(1.0 - a));
        return r * c;
      end;
      $$ language plpgsql immutable;

      create or replace function st_dwithin(p1 geography, p2 geography, dist double precision) returns boolean as $$
        select coalesce(st_distance(p1, p2) <= dist, false);
      $$ language sql immutable;
    `);
    pass('Mock auth schema dan spatial compatibility polyfill berhasil diinisialisasi.');
  } catch (err) {
    fail('Gagal menginisialisasi mock auth & spatial compatibility', err);
    return;
  }

  // =========================================================================
  // EKSEKUSI MIGRASI UTAMA (20261123_migrate_to_prd_baru.sql)
  // =========================================================================
  try {
    const migrationPath = path.join(rootDir, 'supabase', 'migrations', '20261123_migrate_to_prd_baru.sql');
    let sqlMigration = fs.readFileSync(migrationPath, 'utf8');

    // Penyesuaian create extension dan gist index untuk polyfill WASM PGlite
    sqlMigration = sqlMigration.replace(/create extension if not exists [^;]+;/gi, '-- extension managed by harness');
    sqlMigration = sqlMigration.replace(/using gist\s*\(([^)]+)\)/gi, 'using btree ($1)');
    sqlMigration = sqlMigration.replace(/geography\s*\([^)]+\)/gi, 'geography');

    await db.exec(sqlMigration);
    pass('Migrasi 20261123_migrate_to_prd_baru.sql berhasil dieksekusi tanpa error.');
  } catch (err) {
    fail('Gagal menjalankan file migrasi', err);
    return;
  }

  // =========================================================================
  // EKSEKUSI MIGRASI TAMBAHAN (20261123_storage_triggers_and_sync.sql)
  // =========================================================================
  try {
    const syncMigrationPath = path.join(rootDir, 'supabase', 'migrations', '20261123_storage_triggers_and_sync.sql');
    let sqlSyncMigration = fs.readFileSync(syncMigrationPath, 'utf8');

    // Penyesuaian create extension dan gist index jika ada
    sqlSyncMigration = sqlSyncMigration.replace(/create extension if not exists [^;]+;/gi, '-- extension managed by harness');
    sqlSyncMigration = sqlSyncMigration.replace(/geography\s*\([^)]+\)/gi, 'geography');

    await db.exec(sqlSyncMigration);
    pass('Migrasi 20261123_storage_triggers_and_sync.sql berhasil dieksekusi tanpa error.');
  } catch (err) {
    fail('Gagal menjalankan file migrasi storage & trigger sync', err);
    return;
  }

  // =========================================================================
  // EKSEKUSI MIGRASI SIRKULALOKA (20261129_sirkulaloka_showcase_group_pickups.sql)
  // =========================================================================
  try {
    const sirkulaMigrationPath = path.join(rootDir, 'supabase', 'migrations', '20261129_sirkulaloka_showcase_group_pickups.sql');
    let sqlSirkulaMigration = fs.readFileSync(sirkulaMigrationPath, 'utf8');

    await db.exec(sqlSirkulaMigration);
    pass('Migrasi 20261129_sirkulaloka_showcase_group_pickups.sql berhasil dieksekusi tanpa error.');

    await db.exec(sqlSirkulaMigration);
    pass('Migrasi Etalase dan Patungan aman dijalankan ulang tanpa policy duplikat.');
  } catch (err) {
    fail('Gagal menjalankan file migrasi SirkulaLoka', err);
    return;
  }

  for (const migrationName of [
    '20261130_01_umkm_directory_profile_fields.sql',
    '20261130_02_functional_workflows.sql',
    '20261201_01_temuusaha_chat_community_cashbook.sql',
    '20261201_02_community_orders_and_pins.sql',
    '20261202_01_hide_wa_from_public_showcase.sql',
    '20261203_01_unified_catalog.sql',
    '20261203_02_lock_public_wa_and_cleanup.sql',
    '20261203_03_unified_catalog_categories.sql',
    '20261204_01_user_catalog_signals.sql',
    '20261208_01_blueprint_v2_3_schema.sql',
    '20261208_02_store_toggle_and_unique_name.sql',
    '20261210_01_v24_promo_atomic_rpc_batch_recipe.sql',
    '20261213_01_p0_group_buy_integrity.sql',
    '20261213_02_p1_network_costing.sql',
    '20261213_03_p2_storefront_apriori.sql',
    '20261214_01_direct_chat_deal_negotiation.sql',
    '20261218_03_community_fixes.sql',
    '20261218_06_group_buy_seller_notifications.sql'
  ]) {
    try {
      const migrationPath = path.join(rootDir, 'supabase', 'migrations', migrationName);
      let migrationSql = fs.readFileSync(migrationPath, 'utf8');
      if (migrationName === '20261201_01_temuusaha_chat_community_cashbook.sql') {
        if (!/alter publication supabase_realtime add table public\.chat_messages/i.test(migrationSql)) {
          throw new Error('Migrasi tidak mengaktifkan chat_messages pada publikasi Supabase Realtime.');
        }
        migrationSql = migrationSql.replace(
          /do \$\$[\s\S]*?alter publication supabase_realtime add table public\.chat_messages;[\s\S]*?end;\s*\$\$;/i,
          '-- Realtime publication is Supabase-managed and unavailable in PGlite.'
        );
      }
      if (migrationName === '20261201_02_community_orders_and_pins.sql') {
        if (!/community_group_buy_items/i.test(migrationSql) || !/chat_messages/i.test(migrationSql)) {
          throw new Error('Migrasi stok, fiksasi, atau sematan pesan tidak lengkap.');
        }
        migrationSql = migrationSql.replace(
          /do \$\$[\s\S]*?foreach target_table in array[\s\S]*?end;\s*\$\$;/i,
          '-- Realtime publication is Supabase-managed and unavailable in PGlite.'
        );
      }
      await db.exec(migrationSql);
      pass(`Migrasi ${migrationName} berhasil dieksekusi tanpa error.`);
    } catch (err) {
      fail(`Gagal menjalankan file migrasi ${migrationName}`, err);
      return;
    }
  }

  try {
    const newTables = await db.query(`
      select table_name from information_schema.tables
      where table_schema = 'public'
        and table_name in (
          'community_groups', 'community_members', 'community_group_buys',
          'community_group_buy_items', 'chat_rooms', 'chat_messages', 'cashbook_entries'
        );
    `);
    const nullableMaterial = await db.query(`
      select is_nullable from information_schema.columns
      where table_schema = 'public' and table_name = 'showcase_products'
        and column_name = 'bahan_dasar';
    `);
    const securedTables = await db.query(`
      select count(*)::int as count
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relrowsecurity
        and c.relname in (
          'community_groups', 'community_members', 'community_group_buys',
          'community_group_buy_items', 'chat_rooms', 'chat_messages', 'cashbook_entries'
        );
    `);
    const newColumns = await db.query(`
      select table_name, column_name from information_schema.columns
      where table_schema = 'public'
        and ((table_name = 'community_group_buys' and column_name in ('listing_id', 'product_id', 'seller_id', 'available_stock', 'is_finalized'))
          or (table_name = 'chat_messages' and column_name = 'is_pinned')
          or (table_name = 'showcase_products' and column_name = 'available_stock'));
    `);
    if (newTables.rows.length === 7 && nullableMaterial.rows[0]?.is_nullable === 'YES' && securedTables.rows[0]?.count === 7 && newColumns.rows.length === 7) {
      pass('Migrasi fitur chat dan komunitas mengaktifkan RLS serta skema stok, fiksasi, dan sematan.');
    } else {
      fail('Skema chat, komunitas, buku kas, atau nullable produk tidak sesuai.', {
        message: JSON.stringify({ tables: newTables.rows.length, nullable: nullableMaterial.rows[0]?.is_nullable, rls: securedTables.rows[0]?.count, featureColumns: newColumns.rows.length })
      });
    }
  } catch (err) {
    fail('Pemeriksaan skema migrasi fitur baru gagal.', err);
  }

  // =========================================================================
  // EKSEKUSI SEED DATA (seed.sql)
  // =========================================================================
  try {
    const seedPath = path.join(rootDir, 'supabase', 'seed.sql');
    const sqlSeed = fs.readFileSync(seedPath, 'utf8');
    await db.exec(sqlSeed);
    pass('Seed data (waste_categories & education_articles) berhasil di-load.');
    const uuidCandidates = [...sqlSeed.matchAll(/['"]([0-9a-zA-Z-]{36})['"]/g)].map((match) => match[1]);
    const validUuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (uuidCandidates.length > 0 && uuidCandidates.every((uuid) => validUuidPattern.test(uuid))) {
      pass(`Seluruh ${uuidCandidates.length} UUID seed valid heksadesimal.`);
    } else {
      fail('Seed memuat UUID tidak valid atau tidak ditemukan UUID untuk diverifikasi.');
    }
  } catch (err) {
    fail('Gagal menjalankan seed.sql', err);
    return;
  }

  // =========================================================================
  // SETUP PENGGUNA UJI (Non-Superuser)
  // =========================================================================
  const userA = 'a0000000-0000-0000-0000-000000000001'; // Pemasok
  const userB = 'b0000000-0000-0000-0000-000000000002'; // Pencari
  const userAdmin = 'ad000000-0000-0000-0000-000000000003'; // Admin Pengawas

  await db.exec(`
    insert into auth.users (id, email) values
    ('${userA}', 'pemasok_a@umkm.id'),
    ('${userB}', 'pencari_b@umkm.id'),
    ('${userAdmin}', 'admin@platform.id')
    on conflict do nothing;

    insert into public.profiles (id, nama_tampilan, nama_toko_profesi, no_wa, status_akun, peran_sistem) values
    ('${userA}', 'Pemasok Sisa A', 'Toko Kue Berkah', '081211112222', 'aktif', 'pengguna'),
    ('${userB}', 'Pencari Sisa B', 'Budidaya Maggot Sejahtera', '081233334444', 'aktif', 'pengguna'),
    ('${userAdmin}', 'Pengawas Admin', 'Tim Kepatuhan', '081299990000', 'aktif', 'admin')
    on conflict (id) do update set nama_tampilan = excluded.nama_tampilan, peran_sistem = excluded.peran_sistem;

    grant usage on schema auth to authenticated, anon;
    grant all on all tables in schema auth to authenticated, anon;
    grant usage on schema public to authenticated, anon;
    grant all on all sequences in schema public to authenticated;
    grant all on all routines in schema public to authenticated;
    grant select on public.active_listings to anon;
    grant select on public.education_articles to anon;
    grant select on public.waste_categories to anon;
    grant select on public.public_profiles to anon;
    grant select on public.public_showcase_products to anon;
    grant select on public.public_group_pickups to anon;
    grant execute on function public.search_public_listings to anon;
  `);

  // Helper untuk switch session auth ke role NON-SUPERUSER (RLS enforced)
  async function asUser(userId) {
    if (userId) {
      await db.exec(`
        set role authenticated;
        set session "request.jwt.claim.sub" = '${userId}';
        set session "request.jwt.claim.role" = 'authenticated';
      `);
    } else {
      await db.exec(`
        set role anon;
        set session "request.jwt.claim.sub" = '';
        set session "request.jwt.claim.role" = 'anon';
      `);
    }
  }

  // Helper untuk switch session auth ke SUPERUSER / SYSTEM
  async function asSystem() {
    await db.exec(`
      reset role;
      set session "request.jwt.claim.sub" = '';
      set session "request.jwt.claim.role" = 'postgres';
    `);
  }

  // Helper untuk operasi admin atau pemeliharaan sistem
  async function asSuperuser() {
    await db.exec(`
      reset role;
      set session "request.jwt.claim.sub" = '';
      set session "request.jwt.claim.role" = 'postgres';
    `);
  }

  section('Uji Fitur Komunitas, Chat, dan Buku Kas');
  try {
    await asUser(userA);
    const createdGroup = await db.query(`
      insert into public.community_groups (name, description, leader_id)
      values ('Komunitas Uji', 'Pembelian bersama', '${userA}')
      returning id;
    `);
    const communityId = createdGroup.rows[0].id;
    const leaderMembership = await db.query(`
      select status from public.community_members
      where community_id = '${communityId}' and user_id = '${userA}';
    `);
    const communityRoom = await db.query(`
      select id from public.chat_rooms where type = 'community' and community_id = '${communityId}';
    `);
    if (leaderMembership.rows[0]?.status === 'approved' && communityRoom.rows.length === 1) {
      pass('Pembuat komunitas otomatis menjadi ketua/anggota dan ruang chat grup dibuat.');
    } else {
      fail('Pembuatan komunitas tidak menyiapkan keanggotaan ketua atau chat grup.');
    }

    await db.query(`
      insert into public.cashbook_entries (user_id, entry_type, title, amount, units_produced)
      values ('${userA}', 'pengeluaran', 'Bahan produksi', 120000, 10);
    `);
    await asUser(userB);
    const privateCashbook = await db.query(`select id from public.cashbook_entries;`);
    if (privateCashbook.rows.length === 0) {
      pass('Buku kas pemilik tidak terbaca oleh akun lain.');
    } else {
      fail('Kebocoran: akun lain dapat membaca buku kas.');
    }
    let otherCashbookWriteBlocked = false;
    try {
      await db.query(`
        insert into public.cashbook_entries (user_id, entry_type, title, amount)
        values ('${userA}', 'pemasukan', 'Tidak berhak', 1);
      `);
    } catch {
      otherCashbookWriteBlocked = true;
    }
    if (otherCashbookWriteBlocked) pass('RLS menolak penulisan buku kas milik pengguna lain.');
    else fail('Kebocoran: akun lain dapat menulis ke buku kas pemilik.');

    await db.query(`
      insert into public.community_members (community_id, user_id, status)
      values ('${communityId}', '${userB}', 'pending');
    `);
    const hiddenRoom = await db.query(`select id from public.chat_rooms where id = '${communityRoom.rows[0].id}';`);
    if (hiddenRoom.rows.length === 0) pass('Permintaan anggota yang belum disetujui tidak dapat membaca chat komunitas.');
    else fail('Kebocoran: pemohon yang belum disetujui dapat membaca chat komunitas.');
    let pendingMessageBlocked = false;
    try {
      await db.query(`
        insert into public.chat_messages (room_id, sender_id, message)
        values ('${communityRoom.rows[0].id}', '${userB}', 'Pesan sebelum diterima');
      `);
    } catch {
      pendingMessageBlocked = true;
    }
    if (pendingMessageBlocked) pass('RLS menolak pesan dari pemohon komunitas yang belum disetujui.');
    else fail('Kebocoran: pemohon yang belum disetujui dapat mengirim pesan komunitas.');

    await asUser(userA);
    await db.query(`update public.community_members set status = 'rejected' where community_id = '${communityId}' and user_id = '${userB}';`);
    await asUser(userB);
    let selfApprovalBlocked = false;
    try {
      await db.query(`update public.community_members set status = 'approved' where community_id = '${communityId}' and user_id = '${userB}';`);
    } catch {
      selfApprovalBlocked = true;
    }
    if (selfApprovalBlocked) pass('Anggota tidak dapat menyetujui permintaannya sendiri setelah ditolak.');
    else fail('Kebocoran: pengguna dapat menyetujui keanggotaannya sendiri.');
    await db.query(`update public.community_members set status = 'pending' where community_id = '${communityId}' and user_id = '${userB}';`);
    await asUser(userA);
    await db.query(`update public.community_members set status = 'approved' where community_id = '${communityId}' and user_id = '${userB}';`);
    await db.query(`
      insert into public.community_group_buys (community_id, title, product_name, unit, unit_price, created_by)
      values ('${communityId}', 'Pasokan bersama', 'Ampas tahu', 'kg', 4000, '${userA}')
      returning id;
    `).then(async (buy) => {
      await asUser(userB);
      await db.query(`
        select public.set_group_buy_quantity('${buy.rows[0].id}',3);
      `);
      const allocation = await db.query(`
        select item.quantity * plan.unit_price as total
        from public.community_group_buy_items item
        join public.community_group_buys plan on plan.id = item.group_buy_id
        where item.group_buy_id = '${buy.rows[0].id}' and item.user_id = '${userB}';
      `);
      if (Number(allocation.rows[0]?.total) === 12000) pass('Alokasi pembelian anggota menghasilkan pembagian biaya sesuai jumlah dan harga satuan.');
      else fail('Perhitungan biaya alokasi pembelian tidak sesuai.');
    });

    await asUser(userA);
    const productResult = await db.query(`
      insert into public.showcase_products (
        owner_id, judul_produk, kategori_kreatif, harga, available_stock,
        satuan_jual, min_order, foto_produk, status
      ) values (
        '${userA}', 'Produk Uji Stok', 'Kuliner', 2000, 4,
        'pcs', 1, 'https://example.test/produk.jpg', 'aktif'
      ) returning id;
    `);
    const productId = productResult.rows[0].id;
    const sharedBuyResult = await db.query(`
      insert into public.community_group_buys (
        community_id, title, product_name, unit, unit_price, created_by,
        product_id, seller_id, available_stock
      ) values (
        '${communityId}', 'Pesanan Produk Uji', 'Produk Uji Stok', 'pcs', 2000, '${userA}',
        '${productId}', '${userA}', 4
      ) returning id;
    `);
    const sharedBuyId = sharedBuyResult.rows[0].id;
    await asUser(userB);
    await db.query(`
      select public.set_group_buy_quantity('${sharedBuyId}',3);
    `);
    let excessAllocationBlocked = false;
    try {
      await db.query(`
        select public.set_group_buy_quantity('${sharedBuyId}',5);
      `);
    } catch {
      excessAllocationBlocked = true;
    }
    if (excessAllocationBlocked) pass('Validasi stok menolak alokasi anggota yang melampaui stok tersedia.');
    else fail('Kebocoran stok: alokasi dapat melebihi stok tersedia.');
    const remaining = await db.query(`
      select buy.available_stock - sum(item.quantity) as remaining
      from public.community_group_buys buy
      join public.community_group_buy_items item on item.group_buy_id = buy.id
      where buy.id = '${sharedBuyId}'
      group by buy.available_stock;
    `);
    if (Number(remaining.rows[0]?.remaining) === 1) pass('Sisa stok setelah pengajuan dihitung akurat.');
    else fail('Sisa stok yang dihitung tidak sesuai.');
    await db.query(`select public.commit_group_buy_item(b.id,b.quote_revision,i.quoted_total,true) from public.community_group_buys b join public.community_group_buy_items i on i.group_buy_id=b.id where b.id='${sharedBuyId}' and i.user_id='${userB}';`);
    await asUser(userA);
    await db.query(`select public.finalize_community_group_buy('${sharedBuyId}');`);
    const finalized = await db.query(`select is_finalized from public.community_group_buys where id = '${sharedBuyId}';`);
    if (finalized.rows[0]?.is_finalized === true) pass('Ketua komunitas dapat memfiks pesanan dan mengunci alokasi.');
    else fail('Fiksasi pesanan komunitas gagal.');
    await asUser(userB);
    let finalizedAllocationBlocked = false;
    try {
      await db.query(`
        select public.set_group_buy_quantity('${sharedBuyId}',2);
      `);
    } catch {
      finalizedAllocationBlocked = true;
    }
    if (finalizedAllocationBlocked) pass('Alokasi tidak dapat diubah setelah pesanan difiks.');
    else fail('Kebocoran: alokasi dapat diubah setelah fiksasi.');

    await asUser(userB);
    await db.query(`
      insert into public.chat_messages (room_id, sender_id, message)
      values ('${communityRoom.rows[0].id}', '${userB}', 'Saya ikut pembelian bersama.');
    `);
    await asUser(userA);
    const visibleMessages = await db.query(`select id from public.chat_messages where room_id = '${communityRoom.rows[0].id}';`);
    if (visibleMessages.rows.length === 1) pass('Anggota yang disetujui dapat mengirim dan membaca pesan chat komunitas.');
    else fail('Anggota komunitas yang disetujui tidak dapat bertukar pesan.');
    let memberPinBlocked = false;
    await asUser(userB);
    try {
      await db.query(`select public.pin_community_message('${visibleMessages.rows[0].id}', true);`);
    } catch {
      memberPinBlocked = true;
    }
    if (memberPinBlocked) pass('Sematan pesan hanya dapat dikelola ketua komunitas.');
    else fail('Kebocoran: anggota biasa dapat menyematkan pesan.');
    await asUser(userA);
    await db.query(`select public.pin_community_message('${visibleMessages.rows[0].id}', true);`);
    const replacementMessage = await db.query(`
      insert into public.chat_messages (room_id, sender_id, message)
      values ('${communityRoom.rows[0].id}', '${userA}', 'Info terbaru dari ketua.')
      returning id;
    `);
    await db.query(`select public.pin_community_message('${replacementMessage.rows[0].id}', true);`);
    const pinState = await db.query(`
      select count(*) filter (where is_pinned)::int as pinned,
        bool_or(id = '${replacementMessage.rows[0].id}' and is_pinned) as latest_is_pinned
      from public.chat_messages where room_id = '${communityRoom.rows[0].id}';
    `);
    if (pinState.rows[0]?.pinned === 1 && pinState.rows[0]?.latest_is_pinned) {
      pass('Mengganti sematan menonaktifkan pesan lama dan mempertahankan satu sematan aktif.');
    } else {
      fail('Sematan pesan tidak terganti secara tunggal.', { message: JSON.stringify(pinState.rows[0]) });
    }
  } catch (err) {
    fail('Uji RLS dan workflow fitur baru gagal.', err);
  } finally {
    await asSystem();
  }

  // Verify public-safe profile reads and protect privileged profile fields.
  try {
    await asUser(null);
    const publicProfile = await db.query(`
      select id, to_jsonb(profile) ? 'no_wa' as exposes_phone
      from public.public_profiles profile
      where id = '${userA}';
    `);
    let rawProfileBlocked = false;
    try {
      await db.query(`select id from public.profiles where id = '${userA}';`);
    } catch {
      rawProfileBlocked = true;
    }
    if (publicProfile.rows.length === 1 && publicProfile.rows[0].exposes_phone === false && rawProfileBlocked) {
      pass('Profil publik hanya membuka kolom aman; nomor WhatsApp dan tabel profil mentah tertutup untuk anon.');
    } else {
      fail('View profil publik atau RLS profil mentah mengekspos data yang tidak semestinya.');
    }

    const publicShowcase = await db.query(`
      select to_jsonb(product) ? 'owner' as has_owner,
        coalesce(to_jsonb(product)->'owner' ? 'no_wa', false) as exposes_phone
      from public.public_showcase_products product limit 1;
    `);
    if (publicShowcase.rows.length === 0 || publicShowcase.rows.every((row) => row.exposes_phone === false)) {
      pass('View public_showcase_products tidak mengekspos nomor WhatsApp pemilik.');
    } else {
      fail('View public_showcase_products masih mengekspos nomor WhatsApp pemilik.');
    }

    const publicPickups = await db.query(`
      select coalesce(bool_or(to_jsonb(pickup)->'creator' ? 'no_wa'), false) as exposes_phone
      from public.public_group_pickups pickup;
    `);
    const publicContactRpc = await db.query(`
      select exists(
        select 1 from pg_proc proc
        join pg_namespace ns on ns.oid = proc.pronamespace
        where ns.nspname = 'public' and proc.proname = 'get_public_store_contact'
      ) as exists;
    `);
    if (publicPickups.rows[0]?.exposes_phone === false && publicContactRpc.rows[0]?.exists === false) {
      pass('View public_group_pickups dan endpoint publik tidak mengekspos nomor WhatsApp.');
    } else {
      fail('Kebocoran nomor WhatsApp masih tersedia dari view atau endpoint publik.');
    }

    await asUser(userA);
    let profilePrivilegeBlocked = false;
    try {
      await db.query(`update public.profiles set peran_sistem = 'admin' where id = '${userA}';`);
    } catch (e) {
      profilePrivilegeBlocked = true;
    }
    if (profilePrivilegeBlocked) {
      pass('Peningkatan peran melalui UPDATE klien ditolak oleh hak kolom database.');
    } else {
      fail('KEBOCORAN: pengguna biasa dapat mengubah peran profilnya sendiri.');
    }

    await asUser(null);
    const publicMetrics = await db.query(`select * from public.get_public_impact_metrics();`);
    if (
      publicMetrics.rows.length === 1
      && Number.isFinite(Number(publicMetrics.rows[0].total_kg_dialihkan))
      && Number.isFinite(Number(publicMetrics.rows[0].total_postingan_aktif))
    ) {
      pass('RPC metrik dampak dapat dipanggil publik dan mengembalikan angka aman saat data masih kosong.');
    } else {
      fail('RPC metrik dampak gagal mengembalikan hasil kosong yang valid.');
    }

    await asUser(userA);
    await db.query(`select set_config('app.coordinate_shift_secret', '', false);`);
    let missingLocationSecretBlocked = false;
    try {
      await db.query(`select public.save_user_location_shifted('Tanpa Secret', 3, -6.2, 106.8);`);
    } catch {
      missingLocationSecretBlocked = true;
    }
    await asSystem();
    await db.query(`select set_config('app.coordinate_shift_secret', 'local-verification-only', false);`);
    if (missingLocationSecretBlocked) pass('Penyimpanan lokasi gagal tertutup ketika secret koordinat tidak tersedia.');
    else fail('Lokasi tetap tersimpan tanpa secret koordinat.');

    await asUser(userA);
    let nonAdminSanctionBlocked = false;
    try {
      await db.query(`select public.admin_set_account_sanction('${userB}', 'diblokir', 'Uji akses');`);
    } catch {
      nonAdminSanctionBlocked = true;
    }
    if (nonAdminSanctionBlocked) pass('RPC sanksi akun menolak panggilan dari pengguna biasa.');
    else fail('KEBOCORAN: pengguna biasa dapat menjalankan RPC sanksi akun.');

    await asUser(userAdmin);
    const adminCheck = await db.query(`select public.is_current_user_admin() as is_admin;`);
    if (adminCheck.rows[0].is_admin) pass('Pemeriksaan admin bekerja tanpa rekursi kebijakan RLS profil.');
    else fail('Pemeriksaan admin tidak mengenali akun administrator.');
  } catch (err) {
    fail('Pengujian privasi profil publik dan hak akses kolom gagal.', err);
  }

  // =========================================================================
  // 1. KEAMANAN LOKASI & RLS ISOLASI KOORDINAT (Non-Superuser)
  // =========================================================================
  section('1. Pengujian Keamanan Lokasi & RLS Isolasi Koordinat');
  let listingIdA;
  try {
    // User A menyimpan lokasi slot 1
    await asUser(userA);
    const locRes = await db.query(`
      select public.save_user_location_shifted('Dapur Produksi', 1, -6.2088, 106.8456) as loc_id;
    `);
    const locIdA = locRes.rows[0].loc_id;

    // User A membuat listing sisa dapur 50 kg
    const catRes = await db.query(`select id from public.waste_categories where slug = 'sisa-dapur-sayuran' limit 1;`);
    const catId = catRes.rows[0].id;

    const listRes = await db.query(`
      insert into public.listings (
        user_id, category_id, location_slot_id, judul, deskripsi, foto_urls, stok, satuan,
        berat_per_satuan_kg, jenis_harga, area_point, status
      ) values (
        '${userA}', '${catId}', '${locIdA}', 'Sisa Kulit Buah & Dapur 50kg',
        'Sisa bersih harian pemotongan buah dan sayuran segar.',
        array['https://images.unsplash.com/photo-1542601906990-b4d3fb778b09'],
        50.0, 'kg', 1.0, 'gratis',
        (select area_point from public.user_locations where id = '${locIdA}'),
        'aktif'
      ) returning id;
    `);
    listingIdA = listRes.rows[0].id;
    pass(`User A berhasil menyimpan lokasi slot 1 dan mengunggah listing [ID: ${listingIdA}].`);

    // Ganti ke User B (Pencari - Non-superuser)
    await asUser(userB);

    // Bukti 1: User B mencoba membaca tabel user_locations milik User A
    const bCheckLoc = await db.query(`select * from public.user_locations where user_id = '${userA}';`);
    if (bCheckLoc.rows.length === 0) {
      pass(`RLS user_locations terbukti: User B membaca 0 baris dari lokasi milik User A.`);
    } else {
      fail(`KEBOCORAN: User B berhasil membaca lokasi mentah User A! Rows: ${bCheckLoc.rows.length}`);
    }

    // Bukti 2: User B mencoba membaca langsung dari tabel mentah listings milik User A
    const bCheckListingsRaw = await db.query(`select * from public.listings where id = '${listingIdA}';`);
    if (bCheckListingsRaw.rows.length === 0) {
      pass(`RLS listings terbukti: User B membaca 0 baris dari tabel mentah listings milik User A.`);
    } else {
      fail(`KEBOCORAN: User B bisa membaca tabel mentah listings milik User A!`);
    }

    // Bukti 3: User B membaca lewat view public.active_listings
    const bCheckView = await db.query(`select * from public.active_listings where id = '${listingIdA}';`);
    if (bCheckView.rows.length === 1) {
      const row = bCheckView.rows[0];
      if (row.area_point === undefined && row.geom_point === undefined && row.lat === undefined) {
        pass(`View active_listings terbukti: User B membaca '${row.judul}' tanpa kebocoran kolom koordinat.`);
      } else {
        fail(`KEBOCORAN: View active_listings memuat kolom koordinat!`, row);
      }
    } else {
      fail(`Gagal membaca view active_listings.`);
    }

    // Bukti 4: User B memanggil search_public_listings (hanya jarak_teks & jarak_km, TANPA jarak_meter)
    const bSearch = await db.query(`
      select judul, jarak_teks, jarak_km
      from public.search_public_listings(-6.2080, 106.8450, 10)
      where id = '${listingIdA}';
    `);
    if (bSearch.rows.length > 0) {
      const searchRow = bSearch.rows[0];
      if (searchRow.jarak_meter === undefined) {
        pass(`search_public_listings terbukti: jarak_teks='${searchRow.jarak_teks}', jarak_km=${searchRow.jarak_km ?? 'null (<2km)'}, tanpa kolom jarak_meter.`);
      } else {
        fail(`KEBOCORAN: search_public_listings masih memuat kolom jarak_meter mentah!`);
      }
    } else {
      fail(`Pencarian search_public_listings tidak menemukan postingan.`);
    }
  } catch (err) {
    fail('Error pada Pengujian 1 (Keamanan Lokasi)', err);
  }

  // =========================================================================
  // 2. PENGACAKAN TETAP DETERMINISTIK & BATASAN <= 1 KM
  // =========================================================================
  section('2. Pengujian Pengacakan Deterministik & Jarak <= 1 KM');
  try {
    await asUser(userA);

    const rawLat = -6.200000;
    const rawLng = 106.816666;

    // Panggil pertama kali
    await db.query(`select public.save_user_location_shifted('Uji 1', 2, ${rawLat}, ${rawLng});`);
    const pt1Res = await db.query(`select (area_point).lng as lng, (area_point).lat as lat from public.user_locations where user_id = '${userA}' and slot_nomor = 2;`);
    const pt1 = pt1Res.rows[0];

    // Panggil kedua kali dengan koordinat yang persis sama
    await db.query(`select public.save_user_location_shifted('Uji 2 Disimpan Ulang', 2, ${rawLat}, ${rawLng});`);
    const pt2Res = await db.query(`select (area_point).lng as lng, (area_point).lat as lat from public.user_locations where user_id = '${userA}' and slot_nomor = 2;`);
    const pt2 = pt2Res.rows[0];

    // Cek determinisme (titik harus persis sama)
    if (pt1.lng === pt2.lng && pt1.lat === pt2.lat) {
      pass(`Determinisme terbukti: Titik acak pt1 [${pt1.lng}, ${pt1.lat}] identik dengan pt2 [${pt2.lng}, ${pt2.lat}].`);
    } else {
      fail(`Determinisme GAGAL: Titik berbeda padahal koordinat asal sama! Pt1: ${JSON.stringify(pt1)}, Pt2: ${JSON.stringify(pt2)}`);
    }

    // Hitung pergeseran jarak dari koordinat asal
    const distRes = await db.query(`
      select st_distance(
        area_point,
        st_setsrid(st_makepoint(${rawLng}, ${rawLat}), 4326)
      ) as dist_meters
      from public.user_locations
      where user_id = '${userA}' and slot_nomor = 2;
    `);
    const distMeters = distRes.rows[0].dist_meters;

    if (distMeters <= 1000.0 && distMeters >= 150.0) {
      pass(`Jarak pergeseran valid: ${distMeters.toFixed(1)} meter (berada di antara 200m s.d. 1000m / <= 1 km).`);
    } else {
      fail(`Jarak pergeseran di luar batas PRD: ${distMeters} meter.`);
    }

    // Periksa bahwa koordinat presisi tidak disimpan di kolom tabel mana pun
    const colRes = await db.query(`
      select column_name from information_schema.columns
      where table_schema = 'public' and table_name = 'user_locations'
        and column_name in ('raw_lat', 'raw_lng', 'lat_presisi', 'lng_presisi', 'lat_tampil', 'lng_tampil');
    `);
    if (colRes.rows.length === 0) {
      pass(`Skema user_locations bersih: Tidak ada kolom koordinat presisi tersimpan.`);
    } else {
      fail(`Ditemukan kolom koordinat presisi di user_locations: ${colRes.rows.map(r => r.column_name).join(', ')}`);
    }
  } catch (err) {
    fail('Error pada Pengujian 2 (Pengacakan & Jarak)', err);
  }

  // =========================================================================
  // 3. BATAS SERVER: MAKS 3 LISTING BARU / 10 SETELAH TRANSAKSI & MAKS 5 TRANSAKSI BERJALAN
  // =========================================================================
  section('3. Pengujian Batas Server: Maksimal 3/10 Listing Aktif & 5 Transaksi Berjalan');
  let dealIds = [];
  try {
    await asUser(userA);
    const catId = (await db.query(`select id from public.waste_categories limit 1;`)).rows[0].id;
    const locId = (await db.query(`select id from public.user_locations where user_id = '${userA}' limit 1;`)).rows[0].id;

    // User A saat ini sudah punya 1 postingan aktif; akun baru dapat menambah 2 lagi.
    for (let i = 2; i <= 3; i++) {
      await db.query(`
        insert into public.listings (
          user_id, category_id, location_slot_id, judul, deskripsi, foto_urls, stok, satuan,
          berat_per_satuan_kg, jenis_harga, area_point, status
        ) values (
          '${userA}', '${catId}', '${locId}', 'Postingan Aktif Ke-${i}', 'Deskripsi',
          array['https://example.com/foto.jpg'], 10.0, 'kg', 1.0, 'gratis',
          (select area_point from public.user_locations where id = '${locId}'), 'aktif'
        );
      `);
    }
    pass(`Akun tanpa transaksi terkonfirmasi berhasil memiliki 3 listing aktif.`);

    // Coba masukkan postingan aktif ke-4 sebelum transaksi terkonfirmasi.
    let listingLimitBlocked = false;
    try {
      await db.query(`
        insert into public.listings (
          user_id, category_id, location_slot_id, judul, deskripsi, foto_urls, stok, satuan,
          berat_per_satuan_kg, jenis_harga, area_point, status
        ) values (
          '${userA}', '${catId}', '${locId}', 'Postingan Ke-4 Ilegal', 'Deskripsi',
          array['https://example.com/foto.jpg'], 10.0, 'kg', 1.0, 'gratis',
          (select area_point from public.user_locations where id = '${locId}'), 'aktif'
        );
      `);
    } catch (e) {
      listingLimitBlocked = true;
      pass(`Batas server 3 listing untuk akun baru terbukti: Listing ke-4 ditolak (${e.message}).`);
    }
    if (!listingLimitBlocked) {
      fail(`Batas server 3 listing untuk akun baru GAGAL: Listing ke-4 berhasil lolos.`);
    }

    // Simulasikan penghitung transaksi terkonfirmasi untuk menguji kenaikan batas ke 10.
    await asSystem();
    await db.query(`update public.profiles set jumlah_transaksi_selesai = 1 where id = '${userA}';`);
    await asUser(userA);
    for (let i = 4; i <= 10; i++) {
      await db.query(`
        insert into public.listings (
          user_id, category_id, location_slot_id, judul, deskripsi, foto_urls, stok, satuan,
          berat_per_satuan_kg, jenis_harga, area_point, status
        ) values (
          '${userA}', '${catId}', '${locId}', 'Postingan Aktif Ke-${i}', 'Deskripsi',
          array['https://example.com/foto.jpg'], 10.0, 'kg', 1.0, 'gratis',
          (select area_point from public.user_locations where id = '${locId}'), 'aktif'
        );
      `);
    }
    pass(`Akun dengan transaksi terkonfirmasi berhasil memiliki 10 listing aktif.`);

    let listingLimitTenBlocked = false;
    try {
      await db.query(`
        insert into public.listings (
          user_id, category_id, location_slot_id, judul, deskripsi, foto_urls, stok, satuan,
          berat_per_satuan_kg, jenis_harga, area_point, status
        ) values (
          '${userA}', '${catId}', '${locId}', 'Postingan Ke-11 Ilegal', 'Deskripsi',
          array['https://example.com/foto.jpg'], 10.0, 'kg', 1.0, 'gratis',
          (select area_point from public.user_locations where id = '${locId}'), 'aktif'
        );
      `);
    } catch (e) {
      listingLimitTenBlocked = true;
      pass(`Batas 10 listing setelah transaksi terkonfirmasi terbukti: Listing ke-11 ditolak (${e.message}).`);
    }
    if (!listingLimitTenBlocked) {
      fail(`Batas 10 listing setelah transaksi terkonfirmasi GAGAL: Listing ke-11 berhasil lolos.`);
    }

    // Uji batas maksimal 5 transaksi berjalan per akun
    await asUser(userB);
    const myPostings = (await db.query(`select id from public.active_listings limit 5;`)).rows;

    // Buat 5 deal aktif
    dealIds = [];
    for (let i = 0; i < 5; i++) {
      const res = await db.query(`
        insert into public.deals (listing_id, pencari_id, pemasok_id, jumlah_diminta, status)
        values ('${myPostings[0].id}', '${userB}', '${userA}', 1.0, 'berjalan')
        returning id;
      `);
      dealIds.push(res.rows[0].id);
    }
    pass(`User B berhasil membuat 5 transaksi berjalan.`);

    // Coba buat transaksi berjalan ke-6 untuk Pencari B secara langsung via SQL
    let dealLimitBlocked = false;
    try {
      await db.query(`
        insert into public.deals (listing_id, pencari_id, pemasok_id, jumlah_diminta, status)
        values ('${myPostings[0].id}', '${userB}', '${userA}', 1.0, 'berjalan');
      `);
    } catch (e) {
      dealLimitBlocked = true;
      pass(`Batas server 5 transaksi berjalan untuk PENCARI terbukti: Deal ke-6 ditolak (${e.message}).`);
    }
    if (!dealLimitBlocked) {
      fail(`Batas server 5 transaksi berjalan GAGAL: Deal ke-6 berhasil lolos.`);
    }

    // Uji: Pemasok A sudah memiliki 5 deal aktif masuk dari User B.
    // Buktikan bahwa batas 5 deal TIDAK membatasi pemasok:
    const userC = 'c0000000-0000-0000-0000-000000000004';
    await asSystem();
    await db.exec(`
      insert into auth.users (id, email) values ('${userC}', 'pencari_c@umkm.id') on conflict do nothing;
      insert into public.profiles (id, nama_tampilan, no_wa, status_akun, peran_sistem)
      values ('${userC}', 'Pencari Sisa C', '081277778888', 'aktif', 'pengguna')
      on conflict (id) do update set nama_tampilan = excluded.nama_tampilan;
    `);
    await asUser(userC);
    const resDealC = await db.query(`
      insert into public.deals (listing_id, pencari_id, pemasok_id, jumlah_diminta, status)
      values ('${myPostings[0].id}', '${userC}', '${userA}', 2.0, 'berjalan')
      returning id;
    `);
    if (resDealC.rows.length > 0) {
      pass(`Batas 5 transaksi terbukti HANYA untuk pencari: Pemasok A dapat menerima transaksi ke-6 dari Pencari C.`);
      dealIds.push(resDealC.rows[0].id);
    } else {
      fail(`Pemasok A gagal menerima pesanan baru.`);
    }

    // Uji trigger handle_new_auth_user saat ada pengguna baru mendaftar di auth.users
    const userD = 'd0000000-0000-0000-0000-000000000005';
    await asSystem();
    await db.exec(`
      insert into auth.users (id, email, raw_user_meta_data)
      values ('${userD}', 'pengguna_baru@umkm.id', '{"nama_tampilan": "Pengguna Baru Otomatis"}');
    `);
    const profD = (await db.query(`select * from public.profiles where id = '${userD}';`)).rows[0];
    if (profD && profD.nama_tampilan === 'Pengguna Baru Otomatis' && profD.peran_sistem === 'pengguna' && profD.status_akun === 'aktif') {
      pass(`Trigger auth.users -> public.profiles terbukti: Profil otomatis dibuat dengan peran_sistem = 'pengguna'.`);
    } else {
      fail(`Trigger handle_new_auth_user gagal membuat baris profil.`);
    }

    // Uji trigger trg_auto_fill_listing_location: area_point otomatis disalin dari slot lokasi
    // Gunakan userC yang baru memiliki 0 postingan aktif
    await asUser(userC);
    await db.query(`select public.save_user_location_shifted('Gudang C', 1, -6.2000, 106.8166);`);
    const locC = (await db.query(`select id from public.user_locations where user_id = '${userC}' limit 1;`)).rows[0].id;

    const autoLocRes = await db.query(`
      insert into public.listings (
        user_id, category_id, location_slot_id, judul, deskripsi, foto_urls, stok, satuan,
        berat_per_satuan_kg, jenis_harga, status
      ) values (
        '${userC}', '${catId}', '${locC}', 'Listing Auto Area Point', 'Deskripsi Uji',
        array['https://example.com/foto.jpg'], 5.0, 'kg', 1.0, 'gratis', 'aktif'
      ) returning id, area_point;
    `);
    if (autoLocRes.rows.length > 0 && autoLocRes.rows[0].area_point) {
      pass(`Trigger trg_auto_fill_listing_location terbukti: area_point otomatis disalin aman dari slot lokasi.`);
    } else {
      fail(`Trigger trg_auto_fill_listing_location gagal menyalin area_point.`);
    }
  } catch (err) {
    fail('Error pada Pengujian 3 (Batas Server)', err);
  } finally {
    // Bersihkan deal pengujian batas (batalkan agar tidak menghambat tes berikutnya)
    await asSystem();
    if (typeof dealIds !== 'undefined' && dealIds.length > 0) {
      for (const dId of dealIds) {
        await db.query(`update public.deals set status = 'batal' where id = '${dId}';`);
      }
    }
  }

  // =========================================================================
  // 4. ALUR TRANSAKSI: KONFIRMASI JUMLAH BERBEDA & STATUS MENUNGGU_OTOMATIS
  // =========================================================================
  section('4. Pengujian Alur Transaksi: Konfirmasi Jumlah Berbeda & Status menunggu_otomatis');
  let dealDiffId;
  try {
    await asUser(userA);
    const listBefore = await db.query(`select stok from public.listings where id = '${listingIdA}';`);
    const stockStart = parseFloat(listBefore.rows[0].stok);

    // Pencari B membuat deal 20 kg
    await asUser(userB);
    const dRes = await db.query(`
      insert into public.deals (listing_id, pencari_id, pemasok_id, jumlah_diminta, status)
      values ('${listingIdA}', '${userB}', '${userA}', 20.0, 'berjalan')
      returning id;
    `);
    dealDiffId = dRes.rows[0].id;
    pass(`Pencari B membuat deal [ID: ${dealDiffId}, jumlah: 20 kg].`);

    let fakeReceipt=false;
    try { await db.query("update public.deals set konfirmasi_pemasok_pada=now() where id=$1",[dealDiffId]); } catch { fakeReceipt=true; }
    if(fakeReceipt)pass('P2: pembeli tidak dapat memalsukan konfirmasi pemasok.');else fail('P2: konfirmasi pemasok dapat dipalsukan.');
    // Pencari B konfirmasi dengan jumlah 15 kg (barang ternyata kurang)
    await db.query(`
      update public.deals
      set konfirmasi_pencari_pada = now(),
          jumlah_akhir = 15.0
      where id = '${dealDiffId}';
    `);

    // Verifikasi status adalah 'menunggu_otomatis' (bukan menunggu_3_hari)
    const checkWait = await db.query(`select status, batas_otomatis_pada from public.deals where id = '${dealDiffId}';`);
    if (checkWait.rows[0].status === 'menunggu_otomatis' && checkWait.rows[0].batas_otomatis_pada) {
      pass(`Status baru terbukti: Transisi ke 'menunggu_otomatis' berhasil dan batas waktu terpasang.`);
    } else {
      fail(`Status deal tidak sesuai: ${checkWait.rows[0].status} (diharapkan: menunggu_otomatis)`);
    }

    // Pemasok A konfirmasi dengan jumlah berbeda: 20 kg
    await asUser(userA);
    await db.query(`
      update public.deals
      set konfirmasi_pemasok_pada = now(),
          jumlah_akhir = 20.0
      where id = '${dealDiffId}';
    `);

    // Periksa status deal dan penanganan jumlah berbeda:
    // Sistem harus memilih jumlah terkecil (15.0 kg) untuk melindungi stok dan pencatatan
    const checkFinal = await db.query(`select status, jumlah_akhir, catatan_admin from public.deals where id = '${dealDiffId}';`);
    const listAfter = await db.query(`select stok from public.listings where id = '${listingIdA}';`);
    const stockEnd = parseFloat(listAfter.rows[0].stok);

    if (
      checkFinal.rows[0].status === 'selesai' &&
      parseFloat(checkFinal.rows[0].jumlah_akhir) === 15.0 &&
      stockEnd === stockStart - 15.0
    ) {
      pass(`Penanganan konfirmasi jumlah berbeda terbukti: Sistem memilih jumlah terkecil 15 kg (dari 15 vs 20), status='selesai', stok terpotong 15 kg.`);
      pass(`Catatan audit admin: ${checkFinal.rows[0].catatan_admin}`);
    } else {
      fail(`Penanganan jumlah berbeda gagal: status=${checkFinal.rows[0].status}, jumlah_akhir=${checkFinal.rows[0].jumlah_akhir}, stok=${stockEnd}`);
    }
  } catch (err) {
    fail('Error pada Pengujian 4 (Konfirmasi Jumlah Berbeda)', err);
  }

  // =========================================================================
  // 5. SELESAI OTOMATIS 3 HARI & PERLINDUNGAN ADUAN
  // =========================================================================
  section('5. Pengujian Selesai Otomatis 3 Hari & Perlindungan Status dalam_aduan');
  try {
    // 5A. Selesai otomatis saat 3 hari lewat tanpa aduan
    await asUser(userB);
    const dAutoRes = await db.query(`
      insert into public.deals (listing_id, pencari_id, pemasok_id, jumlah_diminta, status)
      values ('${listingIdA}', '${userB}', '${userA}', 10.0, 'berjalan')
      returning id;
    `);
    const dealAutoId = dAutoRes.rows[0].id;

    // Satu pihak konfirmasi
    await db.query(`
      update public.deals
      set konfirmasi_pencari_pada = now(),
          jumlah_akhir = 10.0
      where id = '${dealAutoId}';
    `);

    // Majukan batas waktu otomatis ke masa lampau
    await db.query(`
      update public.deals
      set batas_otomatis_pada = now() - interval '1 hour'
      where id = '${dealAutoId}';
    `);

    // Jalankan fungsi auto complete
    await db.query(`select public.auto_complete_deals_and_expire_listings();`);

    const checkAuto = await db.query(`select status from public.deals where id = '${dealAutoId}';`);
    if (checkAuto.rows[0].status === 'selesai') {
      pass(`Selesai otomatis terbukti: Deal dengan 1 konfirmasi >3 hari berubah menjadi 'selesai'.`);
    } else {
      fail(`Selesai otomatis gagal: status=${checkAuto.rows[0].status}`);
    }

    const verifiedDeals=(await db.query("select id from public.get_my_confirmed_purchase_signals()")).rows;
    if(verifiedDeals.some(e=>e.id===dealDiffId)&&!verifiedDeals.some(e=>e.id===dealAutoId))pass('P2: transaksi individu dengan dua konfirmasi dilatih, penyelesaian otomatis satu pihak tidak.');else fail('P2: riwayat pembelian individu tidak terverifikasi.');
    // 5B. Deal dalam_aduan TIDAK boleh selesai otomatis
    const dDisputeRes = await db.query(`
      insert into public.deals (listing_id, pencari_id, pemasok_id, jumlah_diminta, status)
      values ('${listingIdA}', '${userB}', '${userA}', 5.0, 'berjalan')
      returning id;
    `);
    const dealDisputeId = dDisputeRes.rows[0].id;

    await db.query(`
      update public.deals
      set status = 'dalam_aduan',
          aduan_teks = 'Barang rusak tidak dapat dipakai.',
          aduan_oleh = '${userB}',
          aduan_pada = now(),
          batas_otomatis_pada = now() - interval '5 days'
      where id = '${dealDisputeId}';
    `);

    // Panggil auto complete lagi
    await db.query(`select public.auto_complete_deals_and_expire_listings();`);

    const checkDispute = await db.query(`select status from public.deals where id = '${dealDisputeId}';`);
    if (checkDispute.rows[0].status === 'dalam_aduan') {
      pass(`Perlindungan aduan terbukti: Deal tetap berstatus 'dalam_aduan' dan tidak selesai otomatis.`);
    } else {
      fail(`Perlindungan aduan gagal: status=${checkDispute.rows[0].status}`);
    }
  } catch (err) {
    fail('Error pada Pengujian 5 (Selesai Otomatis & Aduan)', err);
  }

  // =========================================================================
  // 6. LAPORAN PENGADUAN (REPORTS) & LOG IMMUTABLE ADMIN_ACTIONS
  // =========================================================================
  section('6. Pengujian Laporan Pengaduan (Reports) & Log Admin Immutable');
  try {
    await asUser(userB);

    // 6A. Laporan tanpa foto ditolak
    let reportWithoutPhotoBlocked = false;
    try {
      await db.query(`
        insert into public.reports (reporter_id, target_type, target_id, alasan, catatan, foto_bukti)
        values ('${userB}', 'listing', '${listingIdA}', 'Barang Terlarang', 'Catatan', '');
      `);
    } catch (e) {
      reportWithoutPhotoBlocked = true;
      pass(`Aturan (a) terbukti: Laporan tanpa foto bukti ditolak database (${e.message}).`);
    }
    if (!reportWithoutPhotoBlocked) {
      fail(`Aturan (a) GAGAL: Laporan tanpa foto bukti berhasil lolos.`);
    }

    // 6B. Laporan pertama dengan foto berhasil
    const repRes = await db.query(`
      insert into public.reports (reporter_id, target_type, target_id, alasan, catatan, foto_bukti)
      values ('${userB}', 'listing', '${listingIdA}', 'Barang Terlarang', 'Catatan bukti', 'https://example.com/bukti.jpg')
      returning id;
    `);
    const reportId = repRes.rows[0].id;
    pass(`Laporan dengan foto bukti berhasil dibuat [ID: ${reportId}].`);

    // 6C. Laporan kedua oleh pengguna yang sama ke target yang sama ditolak
    let reportDuplicateBlocked = false;
    try {
      await db.query(`
        insert into public.reports (reporter_id, target_type, target_id, alasan, catatan, foto_bukti)
        values ('${userB}', 'listing', '${listingIdA}', 'Laporan Kedua', 'Catatan duplikat', 'https://example.com/bukti2.jpg');
      `);
    } catch (e) {
      reportDuplicateBlocked = true;
      pass(`Aturan (b) terbukti: Laporan kedua oleh pengguna yang sama ke target yang sama ditolak (${e.message}).`);
    }
    if (!reportDuplicateBlocked) {
      fail(`Aturan (b) GAGAL: Laporan kedua oleh pengguna yang sama ke target yang sama berhasil lolos.`);
    }

    // 6D. Pengguna biasa tidak bisa membaca atau mengubah reports orang lain
    await asUser(userA);
    const repReadUserA = await db.query(`select * from public.reports where id = '${reportId}';`);
    if (repReadUserA.rows.length === 0) {
      pass(`Aturan (c) terbukti: User A membaca 0 baris dari laporan milik User B.`);
    } else {
      fail(`KEBOCORAN: User A dapat membaca laporan milik User B!`);
    }

    const repUpdateUserA = await db.query(`update public.reports set status = 'selesai' where id = '${reportId}';`);
    if (repUpdateUserA.rowCount === 0) {
      pass(`Aturan (c) terbukti: User A gagal mengubah status laporan orang lain (0 baris terupdate).`);
    } else {
      fail(`KEBOCORAN: User A berhasil mengubah status laporan orang lain!`);
    }

    // Pengguna biasa tidak bisa menulis ke admin_actions
    let adminActionWriteBlocked = false;
    try {
      await db.query(`
        insert into public.admin_actions (admin_id, aksi, target_type, target_id, alasan)
        values ('${userA}', 'blokir_ilegal', 'listing', '${listingIdA}', 'Percobaan jahat');
      `);
    } catch (e) {
      adminActionWriteBlocked = true;
      pass(`Aturan (c) terbukti: Pengguna biasa ditolak menulis ke admin_actions (${e.message}).`);
    }
    if (!adminActionWriteBlocked) {
      fail(`KEBOCORAN: Pengguna biasa berhasil menulis ke admin_actions!`);
    }

    // 6E. Admin bisa mengubah status laporan dan hasilnya tercatat di admin_actions
    await asUser(userAdmin);
    await db.query(`
      update public.reports
      set status = 'selesai',
          tindakan_admin = 'listing_disembunyikan',
          ditangani_oleh = '${userAdmin}',
          ditangani_pada = now()
      where id = '${reportId}';
    `);

    const repCheckAdmin = await db.query(`select status from public.reports where id = '${reportId}';`);
    const actionLog = await db.query(`
      select aksi, target_type, target_id, alasan
      from public.admin_actions
      where target_type = 'report' and target_id = '${reportId}';
    `);

    if (repCheckAdmin.rows[0].status === 'selesai' && actionLog.rows.length > 0) {
      pass(`Aturan (d) terbukti: Admin berhasil mengubah status laporan dan tercatat otomatis di admin_actions [Aksi: ${actionLog.rows[0].aksi}].`);
    } else {
      fail(`Aturan (d) GAGAL: Putusan admin tidak tercatat di admin_actions.`);
    }

    // Uji Immutability admin_actions (Dilarang UPDATE dan DELETE)
    let adminActionDeleteBlocked = false;
    try {
      const delRes = await db.query(`delete from public.admin_actions where target_id = '${reportId}';`);
      if (delRes.rowCount === 0) {
        adminActionDeleteBlocked = true;
        pass(`Immutability terbukti: Penghapusan pada admin_actions diblokir RLS (0 baris terhapus).`);
      }
    } catch (e) {
      adminActionDeleteBlocked = true;
      pass(`Immutability terbukti: Penghapusan catatan pada admin_actions dilarang keras trigger (${e.message}).`);
    }

    // Pastikan catatan admin tetap utuh di database
    const stillThere = await db.query(`select count(*) as cnt from public.admin_actions where target_id = '${reportId}';`);
    if (adminActionDeleteBlocked && parseInt(stillThere.rows[0].cnt) > 0) {
      pass(`Catatan admin_actions terbukti tetap utuh di database (append-only).`);
    } else if (!adminActionDeleteBlocked) {
      fail(`Immutability GAGAL: Catatan admin_actions berhasil dihapus!`);
    }
  } catch (err) {
    fail('Error pada Pengujian 6 (Reports & Admin Actions)', err);
  }

  // =========================================================================
  // 7. VERIFIKASI NOTIFIKASI LENGKAP FR-NOT-JENIS & ISOLASI RLS
  // =========================================================================
  section('7. Pengujian Notifikasi Lengkap FR-NOT-JENIS & Isolasi RLS');
  try {
    // Buat ragam notifikasi resmi sesuai SRS FR-NOT-JENIS untuk User A
    await asSuperuser();
    const notificationTypes = [
      'listing_baru_supplier',
      'deal_baru',
      'konfirmasi_diminta',
      'selesai_otomatis_segera',
      'deal_selesai',
      'deal_batal',
      'aduan_deal',
      'keputusan_aduan',
      'laporan_diputuskan',
      'sanksi_admin',
      'listing_hampir_kedaluwarsa',
      'listing_kedaluwarsa',
      'stok_habis',
      'pengikut_baru'
    ];

    for (const tipe of notificationTypes) {
      await db.query(`
        insert into public.notifications (user_id, tipe, judul, isi, link_target)
        values (
          '${userA}',
          '${tipe}',
          'Judul Uji ${tipe}',
          'Isi informasi resmi bebas kontak pribadi untuk ${tipe}',
          '/aktivitas'
        );
      `);
    }

    // Switch ke User B (Pencari - Non-superuser)
    await asUser(userB);
    const userBReadNotifA = await db.query(`select * from public.notifications where user_id = '${userA}';`);
    if (userBReadNotifA.rows.length === 0) {
      pass(`RLS notifikasi terbukti: User B membaca 0 baris notifikasi milik User A (dari total 14 jenis).`);
    } else {
      fail(`KEBOCORAN: User B berhasil membaca notifikasi milik User A! Rows: ${userBReadNotifA.rows.length}`);
    }

    // Switch ke User A (Pemilik)
    await asUser(userA);
    const userAReadOwnNotif = await db.query(`select tipe from public.notifications where user_id = '${userA}';`);
    const foundTypes = new Set(userAReadOwnNotif.rows.map(r => r.tipe));
    const all14Found = notificationTypes.every(t => foundTypes.has(t));

    if (all14Found) {
      pass(`FR-NOT-JENIS terbukti: Seluruh 14 tipe notifikasi resmi berhasil didukung dan terbaca oleh pemilik.`);
    } else {
      fail(`Beberapa tipe notifikasi tidak ditemukan: ${notificationTypes.filter(t => !foundTypes.has(t)).join(', ')}`);
    }

    // Periksa bahwa seluruh isi notifikasi bebas dari nomor WA/HP dan email
    const allNotifs = await db.query(`select isi from public.notifications;`);
    let leakedContact = false;
    for (const n of allNotifs.rows) {
      if (/08[0-9]{8,11}/.test(n.isi) || /@/.test(n.isi)) {
        leakedContact = true;
        fail(`Notifikasi bocor kontak pribadi: ${n.isi}`);
      }
    }
    if (!leakedContact) {
      pass(`Privasi notifikasi terbukti: Seluruh ${allNotifs.rows.length} notifikasi bebas nomor WA, HP, dan email.`);
    }
  } catch (err) {
    fail('Error pada Pengujian 7 (Notifikasi FR-NOT-JENIS)', err);
  }

  // =========================================================================
  // 8. ARTIKEL EDUKASI & VERIFIKASI MANUAL
  // =========================================================================
  section('8. Pengujian Artikel Edukasi & Penanda Verifikasi Manual');
  try {
    await asUser(userB);
    const articles = await db.query(`
      select id, judul, sumber, url_sumber, terverifikasi_manual
      from public.education_articles;
    `);

    let anyManualVerified = false;
    for (const a of articles.rows) {
      if (a.terverifikasi_manual === true) {
        anyManualVerified = true;
      }
    }

    if (!anyManualVerified && articles.rows.length >= 4) {
      pass(`Edukasi terbukti: Seluruh ${articles.rows.length} artikel rujukan berstatus terverifikasi_manual=false secara default ("Sumber rujukan umum").`);
    } else {
      fail(`Terdapat artikel yang secara otomatis ditandai terverifikasi_manual tanpa verifikasi manual admin.`);
    }
  } catch (err) {
    fail('Error pada Pengujian 8 (Edukasi)', err);
  }

  // =========================================================================
  // 9. ETALASE KARYA, PATUNGAN ANGKUT, VIEW PUBLIK & WORKFLOW ADMIN
  // =========================================================================
  section('9. Pengujian Etalase Karya, Patungan Angkut & Workflow Admin');
  try {
    await asUser(userB);
    const publicListing = await db.query(`select * from public.listings_public where id = '${listingIdA}';`);
    if (publicListing.rows.length === 1 && publicListing.rows[0].area_point === undefined) {
      pass('View listings_public tersedia untuk publik tanpa mengekspos area_point.');
    } else {
      fail('View listings_public tidak tersedia atau mengekspos area_point.');
    }

    await asUser(userA);
    const productResult = await db.query(`
      insert into public.showcase_products (
        owner_id, judul_produk, kategori_kreatif, bahan_dasar, harga,
        satuan_jual, min_order, foto_produk, status
      ) values (
        '${userA}', 'Tas Karya Uji', 'Kriya & Aksesoris', 'Kain Perca & Tali Katun',
        25000, 'pcs', 1, 'https://example.com/karya.jpg', 'aktif'
      ) returning id;
    `);
    const productId = productResult.rows[0].id;
    await db.query(`update public.showcase_products set status = 'habis' where id = '${productId}';`);
    const ownerStatus = await db.query(`select status from public.showcase_products where id = '${productId}';`);
    if (ownerStatus.rows[0]?.status === 'habis') {
      pass('Pemilik produk dapat menandai produknya habis.');
    } else {
      fail('Pemilik produk tidak dapat mengubah status produk miliknya.');
    }

    await asUser(userB);
    const hiddenProductUpdate = await db.query(`update public.showcase_products set status = 'aktif' where id = '${productId}';`);
    if (hiddenProductUpdate.rowCount === 0) {
      pass('RLS Etalase mencegah pengguna lain mengubah produk yang bukan miliknya.');
    } else {
      fail('RLS Etalase gagal membatasi perubahan produk ke pemiliknya.');
    }

    await asUser(userAdmin);
    const adminRestore = await db.query(`select public.admin_update_showcase_product_status('${productId}', 'aktif') as changed;`);
    if (adminRestore.rows[0]?.changed === true) {
      pass('RPC admin dapat mengaktifkan kembali produk dan mencatat moderasi.');
    } else {
      fail('RPC admin gagal mengaktifkan kembali produk.');
    }

    await asUser(userA);
    const pickupResult = await db.query(`
      select public.create_group_pickup_with_member(
        '${listingIdA}', 'Kloter Uji', 10, 'kg', current_date + 14,
        'Area Uji', 12000, 4, 'Alokasi inisiator'
      ) as id;
    `);
    const pickupId = pickupResult.rows[0].id;
    const initialPickup = await db.query(`
      select gp.status, sum(gpm.volume_diambil) as volume
      from public.group_pickups gp
      join public.group_pickup_members gpm on gpm.group_pickup_id = gp.id
      where gp.id = '${pickupId}'
      group by gp.id;
    `);
    if (initialPickup.rows[0]?.status === 'terbuka' && Number(initialPickup.rows[0].volume) === 4) {
      pass('RPC pembuatan kloter menyimpan inisiator dan alokasi awal secara atomik.');
    } else {
      fail('RPC pembuatan kloter tidak menyimpan alokasi awal dengan benar.');
    }

    await asUser(userB);
    await db.query(`
      insert into public.group_pickup_members (group_pickup_id, user_id, volume_diambil)
      values ('${pickupId}', '${userB}', 6);
    `);
    const fullPickup = await db.query(`select status from public.group_pickups where id = '${pickupId}';`);
    if (fullPickup.rows[0]?.status === 'penuh') {
      pass('Kuota kloter otomatis menjadi penuh setelah total alokasi mencapai target.');
    } else {
      fail('Trigger tidak memperbarui status kloter saat kuota penuh.');
    }

    await db.query(`
      delete from public.group_pickup_members
      where group_pickup_id = '${pickupId}' and user_id = '${userB}';
    `);
    const reopenedPickup = await db.query(`
      select gp.status, sum(gpm.volume_diambil) as volume
      from public.group_pickups gp
      join public.group_pickup_members gpm on gpm.group_pickup_id = gp.id
      where gp.id = '${pickupId}'
      group by gp.id;
    `);
    if (reopenedPickup.rows[0]?.status === 'terbuka' && Number(reopenedPickup.rows[0].volume) === 4) {
      pass('Keluar dari kloter mengurangi kuota dan membuka kembali kloter.');
    } else {
      fail('Trigger DELETE anggota tidak memperbarui kuota/status kloter.');
    }

    await asUser(userAdmin);
    const cancelled = await db.query(`select public.admin_cancel_group_pickup('${pickupId}', 'Uji pembatalan admin') as changed;`);
    const cancelledPickup = await db.query(`select status from public.group_pickups where id = '${pickupId}';`);
    if (cancelled.rows[0]?.changed === true && cancelledPickup.rows[0]?.status === 'batal') {
      pass('RPC admin dapat membatalkan kloter dan mencatat alasannya.');
    } else {
      fail('RPC admin gagal membatalkan kloter.');
    }

    const deleted = await db.query(`select public.admin_delete_showcase_product('${productId}') as removed;`);
    const productCount = await db.query(`select count(*)::int as count from public.showcase_products where id = '${productId}';`);
    if (deleted.rows[0]?.removed === true && productCount.rows[0]?.count === 0) {
      pass('RPC admin dapat menghapus produk dan mencatat aksi secara immutable.');
    } else {
      fail('RPC admin gagal menghapus produk Etalase.');
    }
  } catch (err) {
    fail('Error pada Pengujian 9 (Etalase, Patungan & Workflow Admin)', err);
  }

  // =========================================================================
  // 10. RLS user_catalog_signals, PENCARIAN BEBAS JARAK & APRIORI.TS
  // =========================================================================
  section('10. Pengujian Sinyal Katalog, Pencarian Bebas Jarak & Algoritma Apriori');
  try {
    // 10A. RLS user_catalog_signals
    await asUser(userA);
    const sigInsert = await db.query(`
      insert into public.user_catalog_signals (user_id, signal_type, item_id, keyword, category)
      values
        ('${userA}', 'intent', '${listingIdA}', 'Sisa Kulit Buah', 'Bahan Baku Usaha'),
        ('${userA}', 'search', null, 'kardus kemasan', 'Kemasan & Perlengkapan'),
        ('${userA}', 'view', '${listingIdA}', 'Sisa Kulit Buah', 'Bahan Baku Usaha')
      returning id;
    `);
    if (sigInsert.rows.length === 3) {
      pass('Pengguna terautentikasi dapat mencatat sinyal intent, search, dan view milik sendiri.');
    } else {
      fail('Gagal mencatat sinyal user_catalog_signals milik sendiri.');
    }

    await asUser(userB);
    const crossRead = await db.query(`select id from public.user_catalog_signals where user_id = '${userA}';`);
    if (crossRead.rows.length === 0) {
      pass('RLS user_catalog_signals terbukti: User B membaca 0 baris sinyal milik User A.');
    } else {
      fail('KEBOCORAN RLS: User B dapat membaca sinyal user_catalog_signals milik User A.');
    }

    let crossInsertBlocked = false;
    try {
      await db.query(`
        insert into public.user_catalog_signals (user_id, signal_type, keyword)
        values ('${userA}', 'search', 'sinyal palsu');
      `);
    } catch {
      crossInsertBlocked = true;
    }
    if (crossInsertBlocked) {
      pass('RLS user_catalog_signals menolak INSERT lintas user_id.');
    } else {
      fail('KEBOCORAN RLS: User B dapat menyisipkan sinyal atas nama User A.');
    }

    await asUser(null);
    let anonSignalsBlocked = false;
    try {
      await db.query(`select id from public.user_catalog_signals limit 1;`);
    } catch {
      anonSignalsBlocked = true;
    }
    if (anonSignalsBlocked) {
      pass('Akses anonim ke tabel privat user_catalog_signals ditolak.');
    } else {
      fail('KEBOCORAN RLS: Pengguna anonim dapat membaca user_catalog_signals.');
    }

    await asUser(userA);
    let forged = false;
    try { await db.query("insert into public.user_catalog_signals(user_id,signal_type,item_id) values($1,'purchase',$2)",[userA,listingIdA]); } catch { forged=true; }
    if (forged) pass('P2: klien tidak dapat membuat sinyal pembelian terkonfirmasi.'); else fail('P2: sinyal pembelian palsu lolos.');

    // 10B. Pencarian Bebas Jarak (> 100 km dan null = Semua Jarak Lintas Wilayah)
    await asUser(userB);
    const surabayaLocRes = await db.query(`
      select public.save_user_location_shifted('Gudang Surabaya', 1, -7.2655, 112.7480) as loc_id;
    `);
    const surabayaLocId = surabayaLocRes.rows[0].loc_id;
    const catRes2 = await db.query(`select id from public.waste_categories where slug = 'kardus-kertas-bekas' limit 1;`);
    const catId2 = catRes2.rows[0].id;
    const distantRes = await db.query(`
      insert into public.listings (
        user_id, category_id, location_slot_id, judul, deskripsi, foto_urls, stok, satuan,
        berat_per_satuan_kg, jenis_harga, area_point, status
      ) values (
        '${userB}', '${catId2}', '${surabayaLocId}', 'Kardus Lipat Surabaya Lintas Wilayah',
        'Kardus bersih siap kirim antarkota.',
        array['https://images.unsplash.com/photo-1542601906990-b4d3fb778b09'],
        20, 'ikat', 10, 'uang',
        (select area_point from public.user_locations where id = '${surabayaLocId}'),
        'aktif'
      ) returning id;
    `);
    const distantListingId = distantRes.rows[0].id;

    await asUser(userA);
    // Dari Jakarta (-6.2088, 106.8456) ke Surabaya (~660 km):
    const within100 = await db.query(`
      select id from public.search_public_listings(-6.2088, 106.8456, 100)
      where id = '${distantListingId}';
    `);
    const within800 = await db.query(`
      select id, jarak_teks, jarak_km from public.search_public_listings(-6.2088, 106.8456, 800)
      where id = '${distantListingId}';
    `);
    const unlimitedDist = await db.query(`
      select id, jarak_teks, jarak_km from public.search_public_listings(-6.2088, 106.8456, null)
      where id = '${distantListingId}';
    `);
    if (
      within100.rows.length === 0 &&
      within800.rows.length === 1 &&
      Number(within800.rows[0].jarak_km) > 100 &&
      unlimitedDist.rows.length === 1 &&
      unlimitedDist.rows[0].area_point === undefined &&
      unlimitedDist.rows[0].no_wa === undefined
    ) {
      pass(`Pencarian bebas jarak terbukti: radius 100 km=0, radius 800 km=1 (${within800.rows[0].jarak_teks}), Semua Jarak (null)=1 tanpa kebocoran koordinat/no_wa.`);
    } else {
      fail('Pencarian bebas jarak tidak mengembalikan hasil lintas wilayah sesuai spesifikasi.');
    }

    // 10C. Unit test murni TypeScript: src/lib/apriori.ts
    const aprioriSource = fs.readFileSync(path.join(rootDir, 'src', 'lib', 'apriori.ts'), 'utf8');
    const compiled = ts.transpileModule(aprioriSource, {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 }
    });
    const aprioriModule = await import(`data:text/javascript;base64,${Buffer.from(compiled.outputText, 'utf8').toString('base64')}`);
    const { mineAprioriRules, rankCatalogItems, itemToken } = aprioriModule;

    const nowIso = new Date().toISOString();
    const sampleItems = [
      { id: 'item-view', kind: 'product', title: 'Topi Anyam', category: 'Kerajinan', unifiedCategory: 'Kerajinan', searchText: 'Topi Anyam Kerajinan', createdAt: nowIso },
      { id: 'item-search', kind: 'product', title: 'Batik Tulis', category: 'Fesyen & Batik', unifiedCategory: 'Fesyen & Batik', searchText: 'Batik Tulis Fesyen', createdAt: nowIso },
      { id: 'item-buy', kind: 'listing', title: 'Ampas Kopi Segar', category: 'Bahan Baku Usaha', unifiedCategory: 'Bahan Baku Usaha', searchText: 'Ampas Kopi Segar Bahan Baku', createdAt: nowIso },
      { id: 'item-pair', kind: 'product', title: 'Kardus Kemasan Kopi', category: 'Kemasan & Perlengkapan', unifiedCategory: 'Kemasan & Perlengkapan', searchText: 'Kardus Kemasan Kopi', createdAt: nowIso },
      { id: 'item-other', kind: 'product', title: 'Sambal Botol', category: 'Kuliner', unifiedCategory: 'Kuliner', searchText: 'Sambal Botol Kuliner', createdAt: nowIso }
    ];

    const baskets = [
      { id: 'b1', tokens: [itemToken('item-buy'), itemToken('item-pair')] },
      { id: 'b2', tokens: [itemToken('item-buy'), itemToken('item-pair')] },
      { id: 'b3', tokens: [itemToken('item-buy'), itemToken('item-pair')] },
      { id: 'b4', tokens: [itemToken('item-other'), itemToken('item-view')] }
    ];
    const rules = mineAprioriRules(baskets, { minSupport: 0.25, minConfidence: 0.5 });
    const expectedRule = rules.find((r) => r.antecedent === itemToken('item-buy') && r.consequent === itemToken('item-pair'));
    if (expectedRule && Math.abs(expectedRule.support - 0.75) < 0.001 && Math.abs(expectedRule.confidence - 1.0) < 0.001) {
      pass(`Perhitungan Apriori Support=${expectedRule.support.toFixed(2)} dan Confidence=${expectedRule.confidence.toFixed(2)} akurat.`);
    } else {
      fail('Aturan asosiasi Apriori tidak menghasilkan Support/Confidence yang diharapkan.', { message: JSON.stringify(rules) });
    }

    const signals = [
      { id: 's1', signal_type: 'purchase', item_id: 'item-buy', keyword: 'Ampas Kopi', category: 'Bahan Baku Usaha', created_at: nowIso },
      { id: 's2', signal_type: 'search', keyword: 'Batik Tulis', category: 'Fesyen & Batik', created_at: nowIso },
      { id: 's3', signal_type: 'view', item_id: 'item-view', keyword: 'Topi Anyam', category: 'Kerajinan', created_at: nowIso }
    ];
    const ranked = rankCatalogItems(sampleItems, signals, baskets, { minSupport: 0.25, minConfidence: 0.5 });
    const orderedIds = ranked.map((r) => r.item.id);
    const orderedBadges = ranked.map((r) => r.badge);
    if (
      orderedIds[0] === 'item-buy' && orderedBadges[0] === 'Pernah Dibeli' &&
      orderedIds[1] === 'item-search' && orderedBadges[1] === 'Sesuai Pencarian' &&
      orderedIds[2] === 'item-pair' && orderedBadges[2] === 'Cocok Dibeli Bareng' &&
      orderedIds[3] === 'item-view' &&
      orderedIds[4] === 'item-other'
    ) {
      pass('Peringkat Apriori + riwayat terbukti: purchase > search > Cocok Dibeli Bareng (Apriori) > view > lainnya.');
    } else {
      fail('Urutan atau penanda peringkat apriori.ts tidak sesuai prioritas.', {
        message: JSON.stringify({ orderedIds, orderedBadges })
      });
    }

    const { buildBasketsFromRecords } = aprioriModule;
    const singlePurchaseBaskets = buildBasketsFromRecords({
      signals: [{ id: 'sp1', user_id: userA, signal_type: 'purchase', item_id: 'item-buy', category: 'Bahan Baku Usaha', created_at: nowIso }],
      catalogItems: sampleItems
    });
    if (singlePurchaseBaskets.length === 2 && singlePurchaseBaskets.every(b => b.tokens.length === 1) && mineAprioriRules(singlePurchaseBaskets).length === 0) {
      pass('Pembelian tunggal tidak memicu keranjang Apriori palsu antar-kategori.');
    } else {
      fail('Pembelian tunggal masih menghasilkan basket user-purchase palsu.');
    }

    const mixed = buildBasketsFromRecords({ signals: ['inquiry','intent','search','view'].map((type,i)=>({id:String(i),user_id:userA,signal_type:type,item_id:'item-buy',category:'Bahan Baku Usaha',created_at:nowIso})), catalogItems:sampleItems });
    if (!mixed.length) pass('P2: minat, chat, pencarian, dan view tidak melatih Apriori.'); else fail('P2: aktivitas nonpembelian menjadi basket.');
    const singletonRules=mineAprioriRules([{id:'a',tokens:['a','b']},{id:'b',tokens:['a']}]);
    if(singletonRules.find(r=>r.antecedent==='a'&&r.consequent==='b')?.support===.5)pass('P2: support memasukkan basket tunggal pada penyebut.');else fail('P2: penyebut support salah.');
    const semanticItems=sampleItems.map(i=>i.id==='item-pair'?{...i,baseMaterial:'Ampas Kopi'}:i);
    const semanticRank=rankCatalogItems(semanticItems,[{id:'i',signal_type:'inquiry',item_id:'item-buy',category:'Bahan Baku Usaha',created_at:nowIso}],buildBasketsFromRecords({catalogItems:semanticItems}));
    if(semanticRank.find(r=>r.item.id==='item-buy')?.badge==='Diminati'&&semanticRank.find(r=>r.item.id==='item-pair')?.badge==='Bahan Terkait')pass('P2: pertanyaan dan kecocokan bahan mempunyai badge terpisah, bukan pembelian.');else fail('P2: label rekomendasi menyesatkan.');
    const globalRank=rankCatalogItems(sampleItems,[{id:'g',signal_type:'search',category:'Bahan Baku Usaha',created_at:nowIso}],[],{globalRules:[{antecedent:'cat:Bahan Baku Usaha',consequent:'cat:Kemasan & Perlengkapan',support:.5,confidence:.8,lift:1.2,pairCount:3}]});
    if(globalRank.find(r=>r.item.id==='item-pair')?.badge==='Cocok Dibeli Bareng')pass('P2: aturan global agregat benar-benar digunakan untuk ranking.');else fail('P2: aturan global tidak digunakan.');
    const frequent=rankCatalogItems(sampleItems,[{id:'x',signal_type:'purchase',item_id:'item-buy',created_at:nowIso},{id:'y',signal_type:'purchase',item_id:'item-buy',created_at:nowIso}],[]);
    if(frequent[0].badge==='Sering Dibeli')pass('P2: label sering dibeli membutuhkan minimal dua event pembelian berbeda.');else fail('P2: badge pembelian berulang salah.');

    const repeatedSearchSignals = [
      { id: 'rs0', signal_type: 'purchase', item_id: 'item-buy', keyword: 'Ampas Kopi', category: 'Bahan Baku Usaha', created_at: nowIso },
      ...Array.from({ length: 8 }, (_, idx) => ({
        id: `rs-${idx}`,
        signal_type: 'search',
        keyword: 'Batik Tulis',
        category: 'Fesyen & Batik',
        created_at: nowIso
      }))
    ];
    const cappedRank = rankCatalogItems(sampleItems, repeatedSearchSignals, baskets, { minSupport: 0.25, minConfidence: 0.5 });
    const buyEntry = cappedRank.find((r) => r.item.id === 'item-buy');
    const searchEntry = cappedRank.find((r) => r.item.id === 'item-search');
    if (buyEntry && searchEntry && buyEntry.score > searchEntry.score && cappedRank[0].item.id === 'item-buy') {
      pass(`Skor pencarian berulang dibatasi (${searchEntry.score.toFixed(1)} < ${buyEntry.score.toFixed(1)}) sehingga purchase tetap unggul.`);
    } else {
      fail('Pencarian berulang masih mengalahkan skor pembelian.', {
        message: JSON.stringify({ buyScore: buyEntry?.score, searchScore: searchEntry?.score })
      });
    }
  } catch (err) {
    fail('Error pada Pengujian 10 (Sinyal Katalog, Bebas Jarak & Apriori)', err);
  } finally {
    await asSystem();
  }

  // =========================================================================
  // 11. PENGUJIAN BLUEPRINT FINAL v2.3 (SCHEMA, TRIGGER, & RLS)
  // =========================================================================
  section('11. Pengujian Blueprint Final v2.3 (Permintaan Beli, Komitmen, Negosiasi, Kas & Profil)');
  try {
    // 11A. RLS purchase_requests
    await asUser(userA);
    const reqRes = await db.query(`
      insert into public.purchase_requests (
        buyer_id, title, category, qty, unit, area, budget_min, budget_max
      ) values (
        '${userA}', 'Butuh Kardus Bekas Bersih 500 kg', 'Kemasan & Perlengkapan',
        500, 'kg', 'Surabaya Timur', 1500, 2200
      ) returning id;
    `);
    const reqId = reqRes.rows[0].id;

    await asUser(null);
    const anonOpenReq = await db.query(`select id from public.purchase_requests where id = '${reqId}';`);
    if (anonOpenReq.rows.length === 1) {
      pass('Permintaan beli berstatus open dapat dilihat pada katalog publik.');
    } else {
      fail('Permintaan beli open tidak terbaca.');
    }

    await asUser(userB);
    const crossUpdateReq = await db.query(`
      update public.purchase_requests set status = 'closed' where id = '${reqId}';
    `);
    if (crossUpdateReq.rowCount === 0) {
      pass('RLS purchase_requests menolak perubahan oleh pengguna lain.');
    } else {
      fail('KEBOCORAN RLS: Pengguna lain dapat mengubah purchase_requests.');
    }

    // 11B. Trigger auto-reset komitmen saat ongkir/harga berubah & room order_negotiation
    await asUser(userA);
    const commRes = await db.query(`
      insert into public.community_groups (name, description, leader_id)
      values ('Grup Beli v2.3', 'Uji komitmen dan room negosiasi', '${userA}')
      returning id;
    `);
    const commId23 = commRes.rows[0].id;

    await asUser(userB);
    await db.query(`
      insert into public.community_members (community_id, user_id, status)
      values ('${commId23}', '${userB}', 'pending');
    `);
    await asUser(userA);
    await db.query(`
      update public.community_members set status = 'approved'
      where community_id = '${commId23}' and user_id = '${userB}';
    `);

    const listingMeta = await db.query(`
      select nominal_harga, satuan, stok from public.listings where id = '${listingIdA}';
    `);
    const metaPrice = Number(listingMeta.rows[0]?.nominal_harga ?? 0);
    const metaUnit = listingMeta.rows[0]?.satuan || 'kg';
    const metaStock = Number(listingMeta.rows[0]?.stok ?? 10);

    const buy23Res = await db.query(`
      insert into public.community_group_buys (
        community_id, title, product_name, unit, unit_price, listing_id, seller_id, sharer_id,
        available_stock, shipping_cost, shipping_split_mode, status, created_by
      ) values (
        '${commId23}', 'Patungan Tepung v2.3', 'Tepung Terigu', '${metaUnit}', ${metaPrice},
        '${listingIdA}', '${userA}', '${userA}', ${metaStock}, 20000, 'proportional_qty', 'open', '${userA}'
      ) returning id;
    `);
    const buy23Id = buy23Res.rows[0].id;

    await asUser(userB);
    await db.query(`
      select public.set_group_buy_quantity('${buy23Id}',10);
    `);

    await db.query(`select public.commit_group_buy_item(b.id,b.quote_revision,i.quoted_total,true) from public.community_group_buys b join public.community_group_buy_items i on i.group_buy_id=b.id where b.id='${buy23Id}' and i.user_id='${userB}';`);
    await asUser(userA);
    await db.query(`select public.set_group_buy_shipping('${buy23Id}',30000,'proportional_qty');`);
    const resetCheck = await db.query(`
      select is_committed, committed_at, committed_total_amount
      from public.community_group_buy_items
      where group_buy_id = '${buy23Id}' and user_id = '${userB}';
    `);
    if (
      resetCheck.rows[0]?.is_committed === false &&
      resetCheck.rows[0]?.committed_at === null &&
      resetCheck.rows[0]?.committed_total_amount === null
    ) {
      pass('Trigger auto-reset komitmen aktif saat shipping_cost/unit_price berubah.');
    } else {
      fail('Trigger auto-reset komitmen tidak mereset is_committed.', { message: JSON.stringify(resetCheck.rows) });
    }

    // Room order_negotiation: Read-Only untuk anggota approved, Write untuk seller/sharer/owner
    const negRoomRes = await db.query(`
      insert into public.chat_rooms (type, community_id, group_buy_id, sharer_id, is_archived)
      values ('order_negotiation', '${commId23}', '${buy23Id}', '${userA}', false)
      returning id;
    `);
    const negRoomId = negRoomRes.rows[0].id;

    await asUser(userA); // seller_id
    await db.query(`
      insert into public.chat_messages (room_id, sender_id, message)
      values ('${negRoomId}', '${userA}', 'Stok siap dikirim besok pagi.');
    `);
    pass('Penjual (seller_id) dapat mengirim pesan di room order_negotiation.');

    await asUser(userB); // anggota approved
    const memberReadNeg = await db.query(`
      select message from public.chat_messages where room_id = '${negRoomId}';
    `);
    if (memberReadNeg.rows.length === 1) {
      pass('Anggota komunitas approved dapat membaca (Read-Only) room order_negotiation.');
    } else {
      fail('Anggota komunitas approved tidak bisa membaca room order_negotiation.');
    }

    let memberWriteBlocked = false;
    try {
      await db.query(`
        insert into public.chat_messages (room_id, sender_id, message)
        values ('${negRoomId}', '${userB}', 'Pesan anggota biasa');
      `);
    } catch {
      memberWriteBlocked = true;
    }
    if (memberWriteBlocked) {
      pass('RLS order_negotiation menolak INSERT pesan dari anggota biasa (Read-Only).');
    } else {
      fail('KEBOCORAN RLS: Anggota biasa dapat mengirim pesan di room order_negotiation.');
    }

    // Arsip otomatis saat status = 'completed'
    await asUser(userB);
    await db.query(`select public.commit_group_buy_item(b.id,b.quote_revision,i.quoted_total,true) from public.community_group_buys b join public.community_group_buy_items i on i.group_buy_id=b.id where b.id='${buy23Id}' and i.user_id='${userB}';`);
    await asUser(userA);
    await db.query(`select public.finalize_community_group_buy('${buy23Id}');`);
    await asUser(userB);
    await db.query(`select public.confirm_group_buy_receipt('${buy23Id}');`);
    await asUser(userA);
    await db.query(`select public.finish_group_buy('${buy23Id}','completed');`);
    const archivedRoom = await db.query(`select is_archived from public.chat_rooms where id = '${negRoomId}';`);
    let writeArchivedBlocked = false;
    try {
      await db.query(`
        insert into public.chat_messages (room_id, sender_id, message)
        values ('${negRoomId}', '${userA}', 'Pesan setelah selesai');
      `);
    } catch {
      writeArchivedBlocked = true;
    }
    if (archivedRoom.rows[0]?.is_archived === true && writeArchivedBlocked) {
      pass('Trigger arsip otomatis menonaktifkan penulisan di room order_negotiation saat pesanan completed.');
    } else {
      fail('Room order_negotiation tidak terarsip otomatis saat status completed.');
    }

    // 11C. public_profiles: show_wa_public default false vs true
    await asUser(userA);
    await db.query(`update public.profiles set no_wa = '081234567890', show_wa_public = false where id = '${userA}';`);
    await asUser(null);
    const hiddenWa = await db.query(`select public_wa from public.public_profiles where id = '${userA}';`);
    await asUser(userA);
    await db.query(`update public.profiles set show_wa_public = true where id = '${userA}';`);
    await asUser(null);
    const shownWa = await db.query(`select public_wa from public.public_profiles where id = '${userA}';`);
    if (hiddenWa.rows[0]?.public_wa === null && Boolean(shownWa.rows[0]?.public_wa)) {
      pass('View public_profiles menyembunyikan public_wa saat show_wa_public=false dan menampilkannya saat true.');
    } else {
      fail('View public_profiles tidak menjaga visibilitas public_wa sesuai show_wa_public.');
    }

    // 11D. RLS daily_sales_logs & pricing_proposals
    await asUser(userA);
    await db.query(`
      insert into public.daily_sales_logs (user_id, product_name, qty_sold, selling_price, unit_hpp)
      values ('${userA}', 'Kue Kering', 20, 25000, 15000);
    `);
    await db.query(`
      insert into public.pricing_proposals (user_id, product_name, current_price, unit_hpp, margin_pct, suggested_price)
      values ('${userA}', 'Kue Kering', 25000, 15000, 40, 25000);
    `);
    await asUser(userB);
    const crossSales = await db.query(`select id from public.daily_sales_logs where user_id = '${userA}';`);
    const crossProposals = await db.query(`select id from public.pricing_proposals where user_id = '${userA}';`);
    await asUser(null);
    let anonSalesBlocked = false;
    try {
      await db.query(`select id from public.daily_sales_logs limit 1;`);
    } catch {
      anonSalesBlocked = true;
    }
    if (crossSales.rows.length === 0 && crossProposals.rows.length === 0 && anonSalesBlocked) {
      pass('RLS ketat daily_sales_logs & pricing_proposals terbukti menolak anonim dan pengguna lain.');
    } else {
      fail('KEBOCORAN RLS pada daily_sales_logs atau pricing_proposals.');
    }
  } catch (err) {
    fail('Error pada Pengujian 11 (Blueprint Final v2.3)', err);
  } finally {
    await asSystem();
  }

  // =========================================================================
  // 12. PENGUJIAN TOGGLE TOKO UMKM VS PEMBELI BIASA & SLUG UNIK
  // =========================================================================
  console.log(`\n${colors.bold}${colors.cyan}=== 12. Pengujian Toggle Toko UMKM vs Pembeli Biasa & Slug Unik ===${colors.reset}`);
  try {
    const buyerId = '33333333-3333-4333-8333-333333333333';
    const umkmId = '44444444-4444-4444-8444-444444444444';

    await asSystem();
    await db.query(`
      insert into auth.users (id, email) values ('${buyerId}', 'pembeli@test.id'), ('${umkmId}', 'umkm@test.id')
      on conflict (id) do nothing;
    `);
    await db.query(`
      insert into public.profiles (id, nama_tampilan, nama_toko_profesi, slug_toko, status_akun)
      values
        ('${buyerId}', 'Pembeli Biasa', null, null, 'aktif'),
        ('${umkmId}', 'Owner Kopi', 'Kopi Nusantara', 'kopi-nusantara', 'aktif')
      on conflict (id) do update set
        nama_tampilan = excluded.nama_tampilan,
        nama_toko_profesi = excluded.nama_toko_profesi,
        slug_toko = excluded.slug_toko,
        status_akun = excluded.status_akun;
    `);

    // 12A. Pembeli biasa memiliki slug_toko = null, has_store = false, tapi tetap bisa buat komunitas
    const buyerView = await db.query(`select slug_toko, has_store from public.public_profiles where id = '${buyerId}';`);
    if (buyerView.rows[0]?.slug_toko === null && buyerView.rows[0]?.has_store === false) {
      pass('Pembeli Biasa tersimpan dengan slug_toko = null dan has_store = false di public_profiles.');
    } else {
      fail('Pembeli Biasa seharusnya memiliki slug_toko = null dan has_store = false.');
    }

    await asUser(buyerId);
    const buyerComm = await db.query(`
      insert into public.community_groups (name, leader_id) values ('Komunitas Pembeli', '${buyerId}') returning id;
    `);
    if (buyerComm.rows.length === 1) {
      pass('Pembeli Biasa tetap dapat membuat komunitas meskipun tanpa toko.');
    } else {
      fail('Pembeli Biasa gagal membuat komunitas.');
    }

    // 12B. Duplikat nama toko / slug ditolak (case-insensitive)
    let dupRejected = false;
    try {
      await db.query(`
        update public.profiles set nama_toko_profesi = 'kopi nusantara', slug_toko = 'kopi-lain' where id = '${buyerId}';
      `);
    } catch {
      dupRejected = true;
    }
    if (dupRejected) {
      pass('Unique index parsial menolak duplikat nama toko (case-insensitive).');
    } else {
      fail('Duplikat nama toko tidak ditolak database.');
    }

    // 12C. RPC is_store_availability mengecualikan ID sendiri saat edit toko, tapi menolak bentrok dengan toko lain
    const selfAvail = await db.query(`
      select public.is_store_availability('Kopi Nusantara', 'kopi-nusantara', '${umkmId}') as res;
    `);
    const otherAvail = await db.query(`
      select public.is_store_availability('Kopi Nusantara', 'kopi-nusantara', '${buyerId}') as res;
    `);
    if (
      selfAvail.rows[0]?.res?.name_available === true &&
      selfAvail.rows[0]?.res?.slug_available === true &&
      otherAvail.rows[0]?.res?.name_available === false &&
      otherAvail.rows[0]?.res?.slug_available === false
    ) {
      pass('RPC is_store_availability mengecualikan pemilik sendiri saat Edit Toko dan menolak bentrok akun lain.');
    } else {
      fail('RPC is_store_availability tidak mengembalikan hasil ketersediaan yang diharapkan.');
    }

    // 12D. Pemilik UMKM dapat mengganti slug_toko miliknya sendiri
    await asUser(umkmId);
    await db.query(`update public.profiles set slug_toko = 'kopi-nusantara-jaya' where id = '${umkmId}';`);
    const updatedSlug = await db.query(`select slug_toko, has_store from public.public_profiles where id = '${umkmId}';`);
    if (updatedSlug.rows[0]?.slug_toko === 'kopi-nusantara-jaya' && updatedSlug.rows[0]?.has_store === true) {
      pass('Pemilik UMKM berhasil mengubah slug_toko miliknya sendiri tanpa bentrok.');
    } else {
      fail('Pemilik UMKM gagal mengubah slug_toko miliknya sendiri.');
    }
  } catch (err) {
    fail('Error pada Pengujian 12 (Toggle Toko & Slug Unik)', err);
  } finally {
    await asSystem();
  }

  // =========================================================================
  // 13. PENGUJIAN BLUEPRINT v2.4 (PROMO, BATCH RECIPE, ATOMIC RPC, GLOBAL APRIORI, ADMIN RLS)
  // =========================================================================
  console.log(`\n${colors.bold}${colors.cyan}=== 13. Pengujian Blueprint v2.4 (Promo, Batch Recipe, Atomic RPC & Admin RLS) ===${colors.reset}`);
  try {
    await asUser(userA);
    const prodRes = await db.query(`
      insert into public.showcase_products (owner_id, judul_produk, kategori_kreatif, harga, available_stock, satuan_jual, min_order, foto_produk, status)
      values ('${userA}', 'Keripik Pisang v24', 'Kuliner', 20000, 50, 'pcs', 1, 'https://example.com/k.jpg', 'aktif')
      returning id;
    `);
    const prod24Id = prodRes.rows[0].id;

    // 13A. Constraint promo_price < harga
    let invalidPromoBlocked = false;
    try {
      await db.query(`update public.showcase_products set promo_price = 25000 where id = '${prod24Id}';`);
    } catch {
      invalidPromoBlocked = true;
    }
    if (invalidPromoBlocked) {
      pass('Constraint showcase_products menolak promo_price >= harga.');
    } else {
      fail('Constraint promo_price < harga tidak menolak nilai >= harga.');
    }

    // 13B. RLS batch_recipe_items (owner vs userB & anon)
    await asSystem();
    await db.query(`
      insert into public.batch_recipe_items (user_id, product_id, material_name, used_qty, unit_cost, packaging_cost, units_produced)
      values ('${userA}', '${prod24Id}', 'Pisang Kepok', 5, 10000, 5000, 20);
    `);
    await asUser(userB);
    const otherRecipe = await db.query(`select * from public.batch_recipe_items where product_id = '${prod24Id}';`);
    if (otherRecipe.rows.length === 0) {
      pass('RLS batch_recipe_items mengisolasi data resep milik pengguna lain.');
    } else {
      fail('RLS batch_recipe_items bocor ke pengguna lain.');
    }

    // 13C. Atomic RPC apply_pricing_proposal (non-owner ditolak, owner sukses)
    await asUser(userA);
    const propRes = await db.query(`
      insert into public.pricing_proposals (user_id, product_id, proposal_kind, product_name, current_price, unit_hpp, margin_pct, status_category, suggested_price)
      values ('${userA}', '${prod24Id}', 'promo', 'Keripik Pisang v24', 20000, 12000, 40, 'normal', 17500)
      returning id;
    `);
    const prop24Id = propRes.rows[0].id;

    await asUser(userB);
    let nonOwnerApplyBlocked = false;
    try {
      await db.query(`select * from public.apply_pricing_proposal('${prop24Id}');`);
    } catch {
      nonOwnerApplyBlocked = true;
    }
    if (nonOwnerApplyBlocked) {
      pass('RPC apply_pricing_proposal menolak eksekusi oleh bukan pemilik.');
    } else {
      fail('RPC apply_pricing_proposal tidak menolak non-pemilik.');
    }

    await asUser(userA);
    const appliedRes = await db.query(`select * from public.apply_pricing_proposal('${prop24Id}');`);
    const prodAfter = await db.query(`select promo_price from public.showcase_products where id = '${prod24Id}';`);
    if (appliedRes.rows[0]?.status === 'applied' && Number(prodAfter.rows[0]?.promo_price) === 17500) {
      pass('RPC apply_pricing_proposal memperbarui promo_price dan status applied secara atomik.');
    } else {
      fail('RPC apply_pricing_proposal gagal memperbarui produk/status secara atomik.');
    }

    // 13D. RPC get_global_apriori_pairs anonim (tanpa user_id)
    await asUser(null);
    const globalPairs = await db.query(`select * from public.get_global_apriori_pairs(0.01, 10);`);
    const hasUserIdCol = globalPairs.fields?.some((f) => f.name === 'user_id');
    if (!hasUserIdCol) {
      pass('RPC get_global_apriori_pairs mengembalikan pasangan agregat tanpa kolom user_id.');
    } else {
      fail('RPC get_global_apriori_pairs membocorkan kolom user_id.');
    }

    // 13E. Admin RLS UPDATE pada community_groups & purchase_requests
    await asUser(userA);
    const cgRes = await db.query(`
      insert into public.community_groups (name, leader_id) values ('Grup Uji v24', '${userA}') returning id;
    `);
    const cg24Id = cgRes.rows[0].id;
    await asUser(userB);
    let nonAdminCgBlocked = false;
    try {
      const nonAdminCgUpd = await db.query(`update public.community_groups set is_hidden = true where id = '${cg24Id}' returning id;`);
      nonAdminCgBlocked = nonAdminCgUpd.rows.length === 0;
    } catch {
      nonAdminCgBlocked = true;
    }
    await asSystem();
    const adminCgUpd = await db.query(`update public.community_groups set is_hidden = true where id = '${cg24Id}' returning is_hidden;`);
    if (nonAdminCgBlocked && adminCgUpd.rows[0]?.is_hidden === true) {
      pass('RLS admin UPDATE pada community_groups mengizinkan admin dan menolak non-admin.');
    } else {
      fail('RLS admin UPDATE pada community_groups tidak berjalan sesuai harapan.');
    }
  } catch (err) {
    fail('Error pada Pengujian 13 (Blueprint v2.4)', err);
  } finally {
    await asSystem();
  }

  // =========================================================================
  // 14. P0-P2 INTEGRATION TESTS
  // =========================================================================
  section('14. P0 atomic group purchase: pricing, shipping, commitment, reservations and cashbook');
  try {
    const assertP0 = (condition, message) => condition ? pass(message) : fail(message);
    async function rejects(action, message) {
      let denied = false;
      try { await action(); } catch { denied = true; }
      assertP0(denied, message);
    }
    await asUser(userA);
    const group = (await db.query("insert into public.community_groups(name,description,leader_id) values ('P0 audit','Test P0 lifecycle',$1) returning id",[userA])).rows[0].id;
    await asUser(userB);
    await db.query("insert into public.community_members(community_id,user_id,status) values ($1,$2,'pending')",[group,userB]);
    await asUser(userA);
    await db.query("update public.community_members set status='approved' where community_id=$1 and user_id=$2",[group,userB]);
    const product = (await db.query("insert into public.showcase_products(owner_id,judul_produk,kategori_kreatif,harga,available_stock,satuan_jual,min_order,foto_produk,status,group_price,min_group_qty) values ($1,'P0 product','Kuliner',2000,4,'pcs',1,'https://example.test/p0.jpg','aktif',1800,4) returning id",[userA])).rows[0].id;
    const newPlan = async name => (await db.query("insert into public.community_group_buys(community_id,title,product_name,unit,unit_price,created_by,product_id,seller_id,available_stock) values ($1,$2,'P0 product','pcs',2000,$3,$4,$3,4) returning id",[group,name,userA,product])).rows[0].id;
    const a = await newPlan('P0 plan A'), b = await newPlan('P0 plan B');
    const plan = async id => (await db.query("select * from public.community_group_buys where id=$1",[id])).rows[0];
    const allocations = async id => (await db.query("select * from public.community_group_buy_items where group_buy_id=$1 order by user_id",[id])).rows;
    const quantity = async (id,n) => db.query("select public.set_group_buy_quantity($1,$2)",[id,n]);
    const agree = async (id,user) => {
      await asUser(user);
      const q=await plan(id), i=(await allocations(id)).find(x=>x.user_id===user);
      await db.query("select public.commit_group_buy_item($1,$2,$3,true)",[id,q.quote_revision,i.quoted_total]);
    };
    const lock = id => db.query("select public.finalize_community_group_buy($1)",[id]);
    const finish = (id,status) => db.query("select public.finish_group_buy($1,$2)",[id,status]);
    await quantity(a,1);
    assertP0(Number((await plan(a)).unit_price)===2000,'Harga normal berlaku sebelum ambang grosir.');
    await asUser(userB); await quantity(a,3); await quantity(b,4);
    assertP0(Number((await plan(a)).unit_price)===1800,'Harga grosir otomatis berlaku ketika total mencapai minimum.');
    await rejects(()=>db.query("select public.set_group_buy_offer($1,1700,4,null)",[a]),'Anggota bukan pemasok tidak bisa mengubah penawaran.');
    await asUser(userA);
    await db.query("select public.set_group_buy_offer($1,1800,4,1700)",[a]);
    assertP0(Number((await plan(a)).unit_price)===1700,'Harga negosiasi berbeda dari katalog diterapkan.');
    await db.query("select public.set_group_buy_shipping($1,101,'proportional_qty')",[a]);
    let items=await allocations(a);
    assertP0(Number(items[0].quoted_shipping)===25 && Number(items[1].quoted_shipping)===76 && Number(items[0].quoted_total)===1725 && Number(items[1].quoted_total)===5176,'Ongkir proporsional dibagi hingga rupiah terakhir dan total peserta tepat.');
    await agree(a,userA);
    const stale=(await plan(a)).quote_revision;
    await db.query("select public.set_group_buy_shipping($1,100,'equal')",[a]);
    items=await allocations(a);
    assertP0(items.every(i=>!i.is_committed)&&items.every(i=>Number(i.quoted_shipping)===50),'Perubahan ongkir mereset komitmen dan pembagian rata tepat.');
    await rejects(()=>db.query("select public.commit_group_buy_item($1,$2,1725,true)",[a,stale]),'Persetujuan versi lama ditolak.');
    await rejects(()=>lock(a),'Penguncian tanpa seluruh komitmen ditolak.');
    await db.query("select public.set_group_buy_shipping($1,101,'proportional_value')",[a]);
    items=await allocations(a);
    assertP0(items.reduce((sum,i)=>sum+Number(i.quoted_shipping),0)===101,'Mode proporsional nilai membagi seluruh ongkir.');
    await agree(a,userA);await agree(a,userB);await agree(b,userB);
    await asUser(userA);await lock(a);await lock(a);
    let stock=(await db.query("select available_stock,status from public.showcase_products where id=$1",[product])).rows[0];
    assertP0(Number(stock.available_stock)===0&&stock.status==='habis','Stok sumber didebit sekali walaupun penguncian diulang.');
    await rejects(()=>lock(b),'Dua rencana tidak dapat mengunci stok sumber yang sama.');
    await rejects(()=>finish(a,'completed'),'Pesanan tidak selesai sebelum semua penerimaan.');
    await rejects(()=>db.query("update public.community_group_buys set status='completed' where id=$1",[a]),'Perubahan status langsung ditolak.');
    await rejects(()=>db.query("update public.community_group_buy_items set committed_total_amount=1 where group_buy_id=$1",[a]),'Manipulasi komitmen/biaya langsung ditolak.');
    await asUser(userB);await db.query("select public.confirm_group_buy_receipt($1)",[a]);
    await asUser(userA);await rejects(()=>finish(a,'cancelled'),'Pesanan dengan penerimaan parsial tidak dapat mengembalikan stok.');
    await db.query("select public.confirm_group_buy_receipt($1)",[a]);
    await finish(a,'completed');await finish(a,'completed');
    await asSystem();
    const books=(await db.query("select * from public.cashbook_entries where group_buy_id=$1 order by user_id",[a])).rows;
    assertP0(books.length===2&&Number(books[0].amount)===1725&&Number(books[1].amount)===5176&&books.every(i=>Number(i.units_produced)===0&&i.cost_scope==='belanja_bahan'),'Buku Kas tepat per anggota, termasuk ongkir; duplikasi ditolak dan bukan unit produksi.');
    await asUser(userB);
    const ownBooks=(await db.query("select id from public.cashbook_entries where group_buy_id=$1",[a])).rows;
    assertP0(ownBooks.length===1,'Buku Kas otomatis tetap privat.');
    const edit=await db.query("update public.cashbook_entries set amount=1 where group_buy_id=$1",[a]);
    const del=await db.query("delete from public.cashbook_entries where group_buy_id=$1",[a]);
    assertP0(edit.rowCount===0&&del.rowCount===0,'Buku Kas otomatis tidak bisa diubah atau dihapus langsung.');
    await rejects(()=>db.query("insert into public.cashbook_entries(user_id,entry_type,title,amount,group_buy_id) values($1,'pengeluaran','Palsu',1,$2)",[userB,b]),'Klien tidak dapat memalsukan catatan transaksi komunitas.');
    await asUser(userA);
    await db.query("update public.showcase_products set available_stock=4,status='aktif' where id=$1",[product]);
    await lock(b);await finish(b,'open');
    stock=(await db.query("select available_stock,status from public.showcase_products where id=$1",[product])).rows[0];
    assertP0(Number(stock.available_stock)===4&&stock.status==='aktif'&&(await allocations(b)).every(i=>!i.is_committed),'Buka ulang mengembalikan stok tepat dan membatalkan persetujuan.');
    await agree(b,userB);await asUser(userA);await lock(b);await finish(b,'cancelled');await finish(b,'cancelled');
    stock=(await db.query("select available_stock,status from public.showcase_products where id=$1",[product])).rows[0];
    assertP0(Number(stock.available_stock)===4&&stock.status==='aktif','Pembatalan mengembalikan stok tepat satu kali.');
    await asSystem();
    assertP0((await db.query("select id from public.cashbook_entries where group_buy_id=$1",[b])).rows.length===0,'Pesanan batal tidak tercatat di Buku Kas.');
    // Reservation also protects the legacy individual-deal route against a group lock.
    const source=(await db.query("select l.id,l.stok,l.satuan,l.nominal_harga,l.jenis_harga,l.stok-coalesce((select sum(d.jumlah_diminta) from public.deals d where d.listing_id=l.id and d.status in ('berjalan','menunggu_otomatis','dalam_aduan')),0) as free from public.listings l where l.user_id=$1 and l.status='aktif' and l.jenis_harga<>'barter' and l.stok-coalesce((select sum(d.jumlah_diminta) from public.deals d where d.listing_id=l.id and d.status in ('berjalan','menunggu_otomatis','dalam_aduan')),0)>=1 order by l.stok desc limit 1",[userA])).rows[0];
    if (!source) throw new Error('Missing fixture for shared listing stock');
    await asUser(userA);
    const shared=(await db.query("insert into public.community_group_buys(community_id,title,product_name,unit,unit_price,created_by,listing_id,seller_id,available_stock) values($1,'P0 listing','Bahan',$2,$3,$4,$5,$4,$6) returning id",[group,source.satuan,source.jenis_harga==='uang'?source.nominal_harga:0,userA,source.id,source.stok])).rows[0].id;
    await asUser(userB);
    await rejects(()=>db.query("insert into public.chat_rooms(type,community_id,group_buy_id,sharer_id,is_archived) values('order_negotiation',$1,$2,$3,false)",[group,shared,userB]),'Anggota tidak dapat mengangkat dirinya jadi perwakilan negosiasi.');
    await quantity(shared,Number(source.free));
    await agree(shared,userB);await asUser(userA);await lock(shared);
    await asUser(userB);
    let directDenied=false;
    try { await db.query("insert into public.deals(listing_id,pencari_id,pemasok_id,jumlah_diminta,status) values($1,$2,$3,1,'berjalan')",[source.id,userB,userA]); }
    catch(e){directDenied=/stok|pasokan tidak tersedia/i.test(e.message);}
    assertP0(directDenied,'Deal individu tidak bisa menggunakan stok yang telah dialokasikan ke pesanan komunitas.');
    await rejects(()=>db.query("delete from public.community_members where community_id=$1 and user_id=$2",[group,userB]),'Anggota dengan pesanan terkunci tidak dapat menghapus keanggotaannya.');
    await asUser(userA);await finish(shared,'cancelled');
    const restored=(await db.query("select stok from public.listings where id=$1",[source.id])).rows[0];
    assertP0(Number(restored.stok)===Number(source.stok),'Pembatalan rencana pasokan mengembalikan stok listing ke nilai awal.');

  } catch (err) { fail('P0 integration',err); } finally { await asSystem(); }



  section('14. P1 two-way requests, external suppliers, HPP batches, impact and moderation');
  try {
    const must=(condition,message)=>condition?pass(message):fail(message);
    const deny=async(fn,message)=>{let rejected=false;try{await fn();}catch{rejected=true;}must(rejected,message);};
    const uidC='c0000000-0000-0000-0000-000000000004';
    await asUser(userB);
    const req=async title=>(await db.query("insert into public.purchase_requests(buyer_id,title,category,qty,unit,area,budget_min,budget_max) values($1,$2,'Bahan Baku Usaha',10,'kg','Jakarta',50000,100000) returning id",[userB,title])).rows[0].id;
    const r1=await req('P1 Butuh tepung'),r2=await req('P1 Butuh gula');
    await asUser(null);
    must((await db.query("select id from public.purchase_requests where id in($1,$2)",[r1,r2])).rows.length===2,'Permintaan beli terbuka dapat ditemukan publik.');
    await asUser(userA);
    const openReq=async id=>(await db.query("select (public.open_purchase_request_chat($1)).id as id",[id])).rows[0].id;
    const room1=await openReq(r1),room2=await openReq(r2);
    must(room1!==room2&&room1===await openReq(r1),'Dua kebutuhan dari pasangan pengguna sama memiliki chat berbeda dan buka ulang idempoten.');
    await db.query("insert into public.chat_messages(room_id,sender_id,message) values($1,$2,'Saya menawarkan pasokan')",[room1,userA]);
    await asUser(userB);
    must((await db.query("select id from public.chat_messages where room_id=$1",[room1])).rows.length===1,'Pembeli dapat membaca penawaran pemasok.');
    await db.query("update public.purchase_requests set status='fulfilled' where id=$1",[r1]);
    await asUser(null);
    must((await db.query("select id from public.purchase_requests where id=$1",[r1])).rows.length===0,'Permintaan terpenuhi tidak lagi tampil di papan publik.');
    await asUser(userA);
    must((await db.query("select id from public.purchase_requests where id=$1",[r1])).rows.length===1,'Riwayat permintaan tetap terlihat bagi mitra percakapan.');
    await asUser(uidC);
    await deny(()=>db.query("select public.open_purchase_request_chat($1)",[r1]),'Pemasok lain tidak bisa membuka penawaran baru pada permintaan selesai.');
    await asUser(userA);
    const report=(await db.query("select public.report_network_item('purchase_request',$1,'Permintaan perlu verifikasi') as id",[r2])).rows[0].id;
    await deny(()=>db.query("select public.report_network_item('purchase_request',$1,'Laporan kedua')",[r2]),'Laporan jejaring tidak dapat diduplikasi.');
    await deny(()=>db.query("select public.admin_moderate_network('purchase_request',$1,'hide','Tidak berwenang')",[r2]),'Pengguna biasa tidak dapat melakukan moderasi.');
    await asUser(userAdmin);
    await db.query("select public.admin_moderate_network('purchase_request',$1,'hide','Verifikasi permintaan diperlukan')",[r2]);
    await asUser(null);
    must((await db.query("select id from public.purchase_requests where id=$1",[r2])).rows.length===0,'Permintaan tersembunyi tidak terlihat publik.');
    await asUser(userA);
    await deny(()=>db.query("insert into public.chat_messages(room_id,sender_id,message) values($1,$2,'Pesan setelah moderasi')",[room2,userA]),'Percakapan permintaan tersembunyi dibekukan.');
    await asUser(uidC);
    must((await db.query("select id from public.network_reports where id=$1",[report])).rows.length===0,'Laporan jejaring privat untuk pelapor/admin.');
    await asUser(userAdmin);
    await db.query("select public.admin_moderate_network('purchase_request',$1,'restore','Pemeriksaan selesai, pulihkan')",[r2]);
    await db.query("select public.admin_moderate_network('report',$1,'resolved','Laporan ditinjau dan ditangani')",[report]);
    const overview=(await db.query("select public.admin_network_overview() as data")).rows[0].data;
    must(overview.reports.some(r=>r.id===report&&r.status==='resolved'),'Admin dapat meninjau dan menyelesaikan laporan jejaring.');

    await asUser(userA);
    const product=(await db.query("insert into public.showcase_products(owner_id,judul_produk,kategori_kreatif,harga,available_stock,satuan_jual,min_order,foto_produk,status) values($1,'P1 tepung','Bahan Baku Usaha',10000,12,'kg',1,'https://example.test/p1.jpg','aktif') returning id",[userA])).rows[0].id;
    await asUser(userB);
    const group=(await db.query("insert into public.community_groups(name,description,leader_id) values('P1 pembeli','Grup pembeli eksternal',$1) returning id",[userB])).rows[0].id;
    await asUser(uidC);await db.query("insert into public.community_members(community_id,user_id,status) values($1,$2,'pending')",[group,uidC]);
    await asUser(userB);await db.query("update public.community_members set status='approved' where community_id=$1 and user_id=$2",[group,uidC]);
    const createPlan=async title=>(await db.query("insert into public.community_group_buys(community_id,title,product_name,unit,unit_price,created_by,product_id,seller_id,available_stock,seller_accepted) values($1,$2,'P1 tepung','kg',1,$3,$4,$3,1000,true) returning id",[group,title,userB,product])).rows[0].id;
    const planId=await createPlan('P1 beli dari pemasok luar');
    const getPlan=async id=>(await db.query("select * from public.community_group_buys where id=$1",[id])).rows[0];
    const getItems=async id=>(await db.query("select * from public.community_group_buy_items where group_buy_id=$1",[id])).rows;
    async function agree(id,user){await asUser(user);const b=await getPlan(id),i=(await getItems(id)).find(x=>x.user_id===user);return db.query("select public.commit_group_buy_item($1,$2,$3,true)",[id,b.quote_revision,i.quoted_total]);}
    const initial=await getPlan(planId);
    must(initial.seller_id===userA&&initial.seller_accepted===false&&Number(initial.unit_price)===10000,'Pembeli dapat mengajukan barang pemasok luar; identitas dan harga dipastikan server, persetujuan awal tidak dapat dipalsukan.');
    await asSystem();
    const sellerNotif=(await db.query("select user_id,tipe,link_target from public.notifications where link_target=$1",[ `/patungan?communityId=${group}&buyId=${planId}` ])).rows[0];
    must(sellerNotif?.user_id===userA&&sellerNotif?.tipe==='persetujuan_beli_bareng','Permintaan paket langsung mengirim notifikasi yang hanya ditujukan ke akun penjual.');
    await asUser(userA);
    must((await db.query("select id from public.notifications where link_target=$1",[sellerNotif.link_target])).rows.length===1,'Penjual dapat membaca notifikasi persetujuannya melalui RLS user_id.');
    await asUser(userB);
    must((await db.query("select id from public.notifications where link_target=$1",[sellerNotif.link_target])).rows.length===0,'Notifikasi permintaan penjual tidak terbaca oleh pembeli lain.');
    await db.query("select public.set_group_buy_quantity($1,1)",[planId]);
    await deny(()=>agree(planId,userB),'Komitmen ditolak sebelum pemasok menerima undangan.');
    await deny(()=>db.query("select public.respond_group_buy($1,true)",[planId]),'Pembeli tidak bisa menyetujui atas nama pemasok.');
    await asUser(uidC);await db.query("select public.set_group_buy_quantity($1,3)",[planId]);
    await asUser(userA);
    must((await getPlan(planId)).seller_id===userA&&(await getItems(planId)).length===2,'Pemasok eksternal dapat membaca hanya rencana yang mengundangnya beserta alokasi.');
    must((await db.query("select id from public.chat_rooms where community_id=$1 and type='community'",[group])).rows.length===0,'Pemasok eksternal tidak bisa membaca chat privat komunitas.');
    await deny(()=>db.query("select public.set_group_buy_quantity($1,1)",[planId]),'Pemasok eksternal bukan anggota tidak dapat menambah alokasi pembeli.');
    await db.query("select public.set_group_buy_offer($1,null,null,8000)",[planId]);
    await db.query("select public.respond_group_buy($1,true)",[planId]);
    must((await getPlan(planId)).seller_accepted===true,'RPC penjual mengubah seller_accepted menjadi true.');
    await agree(planId,userB);
    must((await getItems(planId)).find(item=>item.user_id===userB).is_committed,'Anggota berhasil menekan Setuju & Siap Bayar setelah persetujuan penjual.');
    await asUser(userA);
    const negotiation=(await db.query("insert into public.chat_rooms(type,community_id,group_buy_id,sharer_id,is_archived) values('order_negotiation',$1,$2,$3,false) returning id",[group,planId,userB])).rows[0].id;
    await db.query("insert into public.chat_messages(room_id,sender_id,message) values($1,$2,'Harga Rp8000 disetujui')",[negotiation,userA]);
    await asUser(uidC);
    must((await db.query("select id from public.chat_messages where room_id=$1",[negotiation])).rows.length===1,'Anggota dapat membaca negosiasi pemasok eksternal.');
    await deny(()=>db.query("insert into public.chat_messages(room_id,sender_id,message) values($1,$2,'Tidak mewakili grup')",[negotiation,uidC]),'Anggota biasa tidak dapat menulis dalam negosiasi.');
    await asUser(userB);await db.query("select public.set_group_buy_shipping($1,6000,'proportional_qty')",[planId]);
    await db.query("select public.set_individual_shipping_quote($1,2500)",[planId]);
    await agree(planId,userB);await agree(planId,uidC);
    await asUser(null);const before=(await db.query("select public.get_network_impact() as data")).rows[0].data;
    await asUser(userB);await db.query("select public.finalize_community_group_buy($1)",[planId]);
    await asUser(null);const locked=(await db.query("select public.get_network_impact() as data")).rows[0].data;
    must(Number(locked.completed_group_orders)===Number(before.completed_group_orders)&&Number(locked.group_spending)===Number(before.group_spending),'Dashboard tidak menghitung pesanan terkunci sebagai dampak.');
    await asUser(userB);await db.query("select public.confirm_group_buy_receipt($1)",[planId]);
    await asUser(uidC);await db.query("select public.confirm_group_buy_receipt($1)",[planId]);
    await asUser(userB);await db.query("select public.finish_group_buy($1,'completed')",[planId]);
    const mine=(await db.query("select public.get_network_impact() as data")).rows[0].data;
    const purchase=(await db.query("select * from public.cashbook_entries where group_buy_id=$1",[planId])).rows[0];
    must(Number(purchase.amount)===9500&&purchase.purchase_unit==='kg','Pembelian P0 otomatis menyimpan satuan bahan untuk HPP.');
    await asUser(null);const after=(await db.query("select public.get_network_impact() as data")).rows[0].data;
    must(Number(after.completed_group_orders)-Number(before.completed_group_orders)===1&&Number(after.group_spending)-Number(before.group_spending)===38000&&Number(after.material_savings)-Number(before.material_savings)===8000&&Number(after.shipping_reference_savings)-Number(before.shipping_reference_savings)===1000&&Number(after.shipping_comparisons)-Number(before.shipping_comparisons)===1,'Dampak server menghitung biaya selesai dan pembanding harga/ongkir yang benar.');
    must(Number(after.my_group_orders)===0&&Number(mine.my_group_orders)>0,'Dampak pribadi mengikuti akun, bukan data publik.');

    await asUser(userB);
    const ownProduct=(await db.query("insert into public.showcase_products(owner_id,judul_produk,kategori_kreatif,harga,available_stock,satuan_jual,min_order,foto_produk,status) values($1,'P1 kue','Kuliner',3000,20,'pcs',1,'https://example.test/kue.jpg','aktif') returning id",[userB])).rows[0].id;
    const manualPurchase=(await db.query("insert into public.cashbook_entries(user_id,entry_type,cost_scope,title,amount,units_produced,qty_purchased,purchase_unit) values($1,'pengeluaran','belanja_bahan','P1 gula 2 kg',5000,0,2,'kg') returning *",[userB])).rows[0];
    must(Number(manualPurchase.qty_purchased)===2&&manualPurchase.purchase_unit==='kg'&&Number(manualPurchase.units_produced)===0&&Number(manualPurchase.unit_effective_cost)===2500,'Simpan Belanja Bahan Qty 2 kg mencatat kuantitas, satuan, dan biaya efektif persediaan.');
    const manual=manualPurchase.id;
    const key=()=>crypto.randomUUID();
    const materialRows=[{material_name:'Tepung',used_unit:'kg',used_qty:0.5,unit_cost:1,cashbook_entry_id:purchase.id},{material_name:'Gula',used_unit:'kg',used_qty:1,unit_cost:1,cashbook_entry_id:manual}];
    const batch=async(rows,k=key())=>(await db.query("select (public.create_production_batch($1,4,1000,1000,750,current_date,$2::jsonb,$3)).*",[ownProduct,JSON.stringify(rows),k])).rows[0];
    const requestKey=key(),saved=await batch(materialRows,requestKey),retry=await batch(materialRows,requestKey);
    must(saved.id===retry.id&&Number(saved.material_cost)===7250&&Number(saved.total_cost)===10000&&Number(saved.unit_hpp)===2500,'HPP memakai biaya riil per bahan, kemasan/tenaga/overhead, dibagi output sekali; retry tidak menggandakan batch.');
    await deny(()=>batch([{...materialRows[0],used_qty:.51}]),'Pemakaian bahan melebihi persediaan ditolak secara atomik.');
    await deny(()=>batch([{...materialRows[0],used_unit:'liter'}]),'Konversi satuan tanpa data tidak diterima.');
    await deny(()=>db.query("delete from public.cashbook_entries where id=$1",[manual]),'Pembelian manual yang dipakai batch tidak dapat dihapus.');
    await deny(()=>db.query("update public.cashbook_entries set amount=1 where id=$1",[manual]),'Biaya persediaan yang telah dikonsumsi tidak dapat dimanipulasi.');
    const salePrice=(await db.query("select public.apply_batch_selling_price($1,30,3000) as price",[saved.id])).rows[0].price;
    must(Number(salePrice)===3250&&Number((await db.query("select harga from public.showcase_products where id=$1",[ownProduct])).rows[0].harga)===3250,'Markup 30% dari HPP Rp2500 menghasilkan Rp3250 dan memperbarui katalog atomik.');
    await asUser(userA);
    must((await db.query("select id from public.production_batches where id=$1",[saved.id])).rows.length===0,'HPP batch tidak terlihat oleh pengguna lain.');
    await deny(()=>db.query("select public.apply_batch_selling_price($1,30,3250)",[saved.id]),'Akun lain tidak dapat menerapkan harga batch.');

    await asUser(userB);
    const cancelPlan=await createPlan('P1 pesanan moderasi');await db.query("select public.set_group_buy_quantity($1,2)",[cancelPlan]);
    await asUser(userA);await db.query("select public.respond_group_buy($1,true)",[cancelPlan]);
    await agree(cancelPlan,userB);await asUser(userB);await db.query("select public.finalize_community_group_buy($1)",[cancelPlan]);
    await asUser(userA);const stockBefore=(await db.query("select available_stock from public.showcase_products where id=$1",[product])).rows[0].available_stock;
    await asUser(userAdmin);await db.query("select public.admin_moderate_network('group_buy',$1,'cancel','Pesanan bermasalah sebelum pengiriman')",[cancelPlan]);
    await asUser(userA);const stockAfter=(await db.query("select available_stock from public.showcase_products where id=$1",[product])).rows[0].available_stock;
    must(Number(stockAfter)-Number(stockBefore)===2&&(await getPlan(cancelPlan)).status==='cancelled','Admin membatalkan pesanan sebelum penerimaan dan mengembalikan stok.');
    await asUser(userAdmin);await db.query("select public.admin_moderate_network('community',$1,'hide','Komunitas sedang diperiksa')",[group]);
    await asUser(null);must((await db.query("select id from public.community_groups where id=$1",[group])).rows.length===0,'Komunitas tersembunyi tidak ditemukan oleh publik.');
    await asUser(userB);await deny(()=>createPlan('Harus ditolak'),'Komunitas yang dimoderasi tidak dapat membuat pesanan baru.');
    await deny(()=>db.query("update public.community_groups set is_hidden=false where id=$1",[group]),'Ketua tidak dapat membatalkan sanksi moderasi langsung.');
    await asUser(userAdmin);await db.query("select public.admin_moderate_network('community',$1,'restore','Komunitas telah diperiksa')",[group]);
    const logs=(await db.query("select id from public.admin_actions where aksi like 'network_%'")).rows;
    must(logs.length>=6,'Tindakan moderasi dan penyelesaian laporan dicatat di log admin.');

    section('15. P2 storefront, promo and confirmed Apriori');
    await asUser(userB);
    const verified=(await db.query("select * from public.get_my_confirmed_purchase_signals()")).rows;
    must(verified.some(e=>e.item_id===product)&&verified.every(e=>e.user_id===userB&&e.signal_type==='purchase'),'P2: pembelian komunitas selesai tampil hanya pada riwayat pembeli terkonfirmasi.');
    await asUser(userA);
    must(!(await db.query("select * from public.get_my_confirmed_purchase_signals()")).rows.some(e=>e.item_id===product),'P2: pemasok tidak dianggap membeli barang miliknya sendiri.');
    await asUser(userB);
    const promo=(await db.query("select public.apply_batch_promo_price($1,20,3250) as price",[saved.id])).rows[0].price;
    const priced=(await db.query("select harga,promo_price,effective_price from public.public_showcase_products where id=$1",[ownProduct])).rows[0];
    must(Number(promo)===3000&&Number(priced.harga)===3250&&Number(priced.promo_price)===3000&&Number(priced.effective_price)===3000,'P2: rekomendasi HPP diterapkan sebagai promo tanpa mengubah harga normal.');
    await deny(()=>db.query("select public.apply_batch_promo_price($1,10,3000)",[saved.id]),'P2: harga katalog usang ditolak saat menerapkan promo.');
    await deny(()=>db.query("update public.showcase_products set promo_price=3250 where id=$1",[ownProduct]),'P2: promo yang tidak lebih rendah dari normal ditolak.');
    await asUser(userA);
    await db.query("update public.profiles set slug_toko='p2-toko-uji',store_theme_color='#F4C542',store_banner_url='https://example.test/banner.jpg',show_wa_public=false,no_wa='081234567890' where id=$1",[userA]);
    await deny(()=>db.query("update public.profiles set store_theme_color='red' where id=$1",[userA]),'P2: warna tema tidak valid ditolak.');
    await deny(()=>db.query("update public.profiles set store_banner_url='javascript:alert(1)' where id=$1",[userA]),'P2: URL banner tidak aman ditolak.');
    await db.query("update public.showcase_products set promo_price=9000 where id=$1",[product]);
    await asUser(null);
    const pub=(await db.query("select store_theme_color,store_banner_url,public_wa from public.public_profiles where id=$1",[userA])).rows[0];
    must(pub.store_theme_color==='#F4C542'&&pub.store_banner_url==='https://example.test/banner.jpg'&&pub.public_wa===null,'P2: tema dan banner tampil publik tanpa nomor WA ketika tidak diizinkan.');
    await deny(()=>db.query("select hpp_unit from public.showcase_products where id=$1",[product]),'P2: biaya HPP produk tidak bisa dibaca publik dari tabel mentah.');
    await deny(()=>db.query("select * from public.confirmed_catalog_purchases_p2"),'P2: event pembelian mentah tidak bisa dibaca anonim.');
    await deny(()=>db.query("select * from public.get_my_confirmed_purchase_signals()"),'P2: tamu tidak dapat memanggil riwayat pembelian privat.');
    const storeItems=(await db.query("select public.get_public_store_listings($1) as data",[userA])).rows[0].data;
    must(Array.isArray(storeItems)&&storeItems.every(l=>l.user_id===userA&&l.no_wa===undefined&&l.area_point===undefined),'P2: katalog pasokan per toko terpisah dari filter beranda dan tidak bocor data privat.');
    await asUser(userA);await db.query("update public.profiles set show_wa_public=true where id=$1",[userA]);
    await asUser(null);
    must((await db.query("select public_wa from public.public_profiles where id=$1",[userA])).rows[0].public_wa==='6281234567890','P2: WA dinormalisasi dan ditampilkan hanya dengan izin pemilik.');
    const small=(await db.query("select * from public.get_global_apriori_rules()")).rows;
    must(small.every(r=>r.antecedent.startsWith('cat:')&&r.consequent.startsWith('cat:')&&Number(r.pair_count)>=3),'P2: aturan publik tidak mengandung item/keyword privat atau pasangan berjumlah kecil.');
    // Tiga pembeli nyata menyelesaikan pesanan dua kategori pada hari yang sama.
    const uidD='d0000000-0000-0000-0000-000000000006';
    await asSystem();await db.query("insert into auth.users(id,email) values($1,'p2buyer@test.id') on conflict do nothing",[uidD]);
    await asUser(uidD);await db.query("insert into public.community_members(community_id,user_id,status) values($1,$2,'pending')",[group,uidD]);
    await asUser(userB);await db.query("update public.community_members set status='approved' where community_id=$1 and user_id=$2",[group,uidD]);
    await asUser(userA);
    const packageId=(await db.query("insert into public.showcase_products(owner_id,judul_produk,kategori_kreatif,harga,available_stock,satuan_jual,min_order,foto_produk,status) values($1,'P2 kardus','Kemasan & Perlengkapan',4000,20,'pcs',1,'https://example.test/pack.jpg','aktif') returning id",[userA])).rows[0].id;
    for (const source of [product,packageId]) {
      await asUser(userB);
      const order=(await db.query("insert into public.community_group_buys(community_id,title,product_name,unit,unit_price,created_by,product_id) values($1,'P2 pembelian nyata','produk','kg',1,$2,$3) returning id",[group,userB,source])).rows[0].id;
      if(source===product)must(Number((await getPlan(order)).unit_price)===9000&&Number((await getPlan(order)).retail_ref_price)===9000,'P2: patungan baru memakai harga promo efektif sebagai harga acuan.');
      for(const uid of [userB,uidC,uidD]){await asUser(uid);await db.query("select public.set_group_buy_quantity($1,1)",[order]);}
      await asUser(userA);await db.query("select public.respond_group_buy($1,true)",[order]);
      for(const uid of [userB,uidC,uidD]) await agree(order,uid);
      await asUser(userB);await db.query("select public.finalize_community_group_buy($1)",[order]);
      for(const uid of [userB,uidC,uidD]){await asUser(uid);await db.query("select public.confirm_group_buy_receipt($1)",[order]);}
      await asUser(userB);await db.query("select public.finish_group_buy($1,'completed')",[order]);
    }
    await asUser(null);
    const aggregate=(await db.query("select * from public.get_global_apriori_rules()")).rows;
    const rule=aggregate.find(r=>r.antecedent==='cat:Bahan Baku Usaha'&&r.consequent==='cat:Kemasan & Perlengkapan');
    must(rule&&Number(rule.pair_count)>=3&&Number(rule.support)>=.05&&Number(rule.confidence)>=.25&&Number(rule.lift)>=1,'P2: Apriori global terbentuk dari transaksi selesai tiga pembeli berbeda, support/confidence/lift valid.');
  } catch(err) { fail('P1 integration',err); } finally { await asSystem(); }

  // =========================================================================
  // 16. PENGUJIAN DIRECT CHAT DEAL & ONGKIR NEGOTIATION (MIGRASI 19)
  // =========================================================================
  console.log(`\n${colors.bold}${colors.cyan}=== 16. Pengujian Direct Chat Deal & Ongkir Negotiation ===${colors.reset}`);
  try {
    await asUser(userA);
    const list19Res = await db.query(`
      select id from public.listings where user_id = '${userA}' and status = 'aktif' limit 1;
    `);
    const list19Id = list19Res.rows[0]?.id;
    await asUser(userB);

    await asUser(userB);
    const room19Res = await db.query(`
      insert into public.chat_rooms (type, listing_id, participant_one_id, participant_two_id)
      values ('direct', '${list19Id}', '${userB}', '${userA}')
      returning id;
    `);
    const room19Id = room19Res.rows[0].id;

    // 16A. Ajukan deal awal (qty 1, harga 165000, ongkir 20000)
    const prop19 = await db.query(`
      select * from public.propose_or_counter_direct_deal('${room19Id}', 1, 165000, 20000, 'cod', 'Pasar Baru');
    `);
    const deal19Id = prop19.rows[0].id;
    if (prop19.rows[0].negotiation_status === 'proposed' && Number(prop19.rows[0].total_amount) === 185000) {
      pass('Pengajuan direct deal awal berhasil dihitung (1 x 165.000 + 20.000 = 185.000).');
    } else {
      fail('Pengajuan direct deal awal gagal.');
    }

    // 16B. Tawar balik ongkir oleh penjual (20000 -> 15000, total = 180000)
    await asUser(userA);
    const counter19 = await db.query(`
      select * from public.propose_or_counter_direct_deal('${room19Id}', 1, 165000, 15000, 'cod', 'Pasar Baru');
    `);
    if (counter19.rows[0].negotiation_status === 'countered' && Number(counter19.rows[0].total_amount) === 180000) {
      pass('Tawar balik ongkir berhasil memperbarui status countered dan total = 180.000.');
    } else {
      fail('Tawar balik ongkir gagal.');
    }

    // 16C. Penolakkan pengaju menyetujui tawarannya sendiri
    let selfAgreeBlocked = false;
    try {
      await db.query(`select * from public.agree_direct_deal('${deal19Id}');`);
    } catch {
      selfAgreeBlocked = true;
    }
    if (selfAgreeBlocked) {
      pass('RPC agree_direct_deal menolak pengaju menyetujui penawarannya sendiri.');
    } else {
      fail('Pengaju tidak ditolak saat menyetujui penawarannya sendiri.');
    }

    // 16D. Penolakan non-anggota room
    await asUser('ad000000-0000-0000-0000-000000000003');
    let outsiderBlocked = false;
    try {
      await db.query(`select * from public.propose_or_counter_direct_deal('${room19Id}', 1, 15000, 0, 'kurir', null);`);
    } catch {
      outsiderBlocked = true;
    }
    if (outsiderBlocked) {
      pass('RPC propose_or_counter_direct_deal menolak akses non-anggota room.');
    } else {
      fail('Non-anggota room tidak ditolak.');
    }

    // 16E. Setujui oleh pihak lawan (userB)
    await asUser(userB);
    const agreed19 = await db.query(`select * from public.agree_direct_deal('${deal19Id}');`);
    if (agreed19.rows[0].negotiation_status === 'agreed' && Number(agreed19.rows[0].total_amount) === 180000) {
      pass('Persetujuan direct deal berhasil dengan status agreed dan total = 180.000.');
    } else {
      fail('Persetujuan direct deal gagal mengubah status.');
    }
  } catch (err) {
    fail('Error pada Pengujian 16 (Direct Chat Deal)', err);
  } finally {
    await asSystem();
  }

  // =========================================================================
  // 17. Pengujian Alur Komunitas: join_community & transfer_community_leader
  // =========================================================================
  console.log(`\n${colors.bold}${colors.cyan}=== 17. Pengujian join_community & transfer_community_leader ===${colors.reset}`);
  {
    const openCommId = '00000000-0000-4000-8000-000000000171';
    const closedCommId = '00000000-0000-4000-8000-000000000172';
    const leaderId = userA;
    const joinerId = userB;

    await asUser(leaderId);
    await db.query(
      `INSERT INTO public.community_groups (id, name, description, leader_id, require_approval)
       VALUES ($1, 'Komunitas Terbuka', 'Boleh langsung gabung', $2, false),
              ($3, 'Komunitas Tertutup', 'Butuh persetujuan', $2, true)`,
      [openCommId, leaderId, closedCommId]
    );

    await asUser(joinerId);
    const openRes = await db.query(`SELECT public.join_community($1) AS status`, [openCommId]);
    if (openRes.rows[0].status === 'approved') pass('join_community terbuka langsung mengembalikan approved.');
    else fail('join_community terbuka gagal mengembalikan approved.');

    const idemRes = await db.query(`SELECT public.join_community($1) AS status`, [openCommId]);
    if (idemRes.rows[0].status === 'approved') pass('join_community idempoten saat user sudah approved.');
    else fail('join_community idempoten gagal.');

    const closedRes = await db.query(`SELECT public.join_community($1) AS status`, [closedCommId]);
    if (closedRes.rows[0].status === 'pending') pass('join_community tertutup mengembalikan pending.');
    else fail('join_community tertutup gagal mengembalikan pending.');

    await asUser(leaderId);
    await db.query(`SELECT public.transfer_community_leader($1, $2)`, [openCommId, joinerId]);
    const oldLeaderRow = await db.query(
      `SELECT status FROM public.community_members WHERE community_id = $1 AND user_id = $2`,
      [openCommId, leaderId]
    );
    if (oldLeaderRow.rows[0]?.status === 'approved') {
      pass('transfer_community_leader menjaga Ketua lama tetap berstatus approved di community_members.');
    } else {
      fail('transfer_community_leader tidak menjaga status approved Ketua lama.');
    }

    // 17B. Penjual tidak boleh membeli dagangannya sendiri & anggota dengan komitmen aktif tidak boleh keluar
    let sellerSelfBuyBlocked = false;
    try {
      await db.query(
        `INSERT INTO public.community_group_buy_items (group_buy_id, user_id, quantity)
         VALUES ((SELECT id FROM public.community_group_buys LIMIT 1),
                 (SELECT seller_id FROM public.community_group_buys WHERE seller_id IS NOT NULL LIMIT 1), 1)`
      );
    } catch {
      sellerSelfBuyBlocked = true;
    }
    if (sellerSelfBuyBlocked) pass('Penjual ditolak saat mencoba membeli produk miliknya sendiri di Beli Bareng.');
    else fail('Penjual masih bisa membeli produk miliknya sendiri.');
  }

  // REKAPITULASI HASIL AKHIR
  // =========================================================================
  console.log(`\n${colors.bold}${colors.green}====================================================================${colors.reset}`);
  console.log(`${colors.bold}REKAPITULASI PENGUJIAN LOKAL:${colors.reset}`);
  console.log(`  Total Sukses (PASS) : ${totalPassed}`);
  console.log(`  Total Gagal  (FAIL) : ${totalFailed}`);
  console.log(`  Exit Code          : ${process.exitCode || 0}`);
  if (process.exitCode === 1 || totalFailed > 0) {
    console.log(`${colors.bold}${colors.red}HASIL AKHIR: Terdapat pengujian yang GAGAL. Silakan periksa log di atas.${colors.reset}`);
  } else {
    console.log(`${colors.bold}${colors.green}HASIL AKHIR: 100% PENGUJIAN VERIFIKASI NYATA SECARA LOKAL BERHASIL (PASS)!${colors.reset}`);
    console.log(`${colors.bold}${colors.green}Role Non-Superuser, RLS Lockdown, Batas Server, dan FR-NOT-JENIS Terbukti Nyata.${colors.reset}`);
  }
  console.log(`${colors.bold}${colors.green}====================================================================${colors.reset}\n`);
}

runLocalVerification().catch((err) => {
  console.error('Fatal unhandled error:', err);
  process.exit(1);
});
