import { createClient } from '@supabase/supabase-js';

export const config = {
  runtime: 'edge'
};

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function json(body: Record<string, unknown>, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8' }
  });
}

const RELEVANT_TYPES = new Set([
  'chat',
  'message',
  'new_message',
  'community_join_request',
  'community_invite',
  'group_buy',
  'order_update',
  'purchase_request',
  'undangan_komunitas',
  'deal_baru',
  'konfirmasi_diminta',
  'deal_selesai',
  'pengikut_baru'
]);

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return json({ error: 'Method not allowed' }, 405);
  }

  const expectedSecret = process.env.NOTIFICATION_WEBHOOK_SECRET || '';
  const providedSecret = req.headers.get('x-webhook-secret') || '';
  if (!expectedSecret || !providedSecret || !constantTimeEqual(providedSecret, expectedSecret)) {
    return json({ error: 'Unauthorized' }, 401);
  }

  const supabaseUrl = process.env.SUPABASE_URL || '';
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  const resendApiKey = process.env.RESEND_API_KEY || '';
  const emailFrom = process.env.EMAIL_FROM || 'TemuUsaha <no-reply@temuusaha.id>';
  const appUrl = (process.env.APP_URL || 'https://temuusaha-eta.vercel.app').replace(/\/$/, '');

  if (!supabaseUrl || !serviceRoleKey || !resendApiKey) {
    return json({ skipped: true, reason: 'missing_server_config' }, 200);
  }

  let payload: Record<string, unknown>;
  try {
    payload = (await req.json()) as Record<string, unknown>;
  } catch {
    return json({ error: 'Invalid JSON payload' }, 400);
  }

  const record = (payload.record && typeof payload.record === 'object' ? payload.record : payload) as Record<string, unknown>;
  const userId = typeof record.user_id === 'string' ? record.user_id.trim() : '';
  const rawType = typeof record.tipe === 'string' ? record.tipe : typeof record.type === 'string' ? record.type : 'activity';
  const notifType = rawType.trim().toLowerCase();
  const rawTitle = typeof record.judul === 'string' ? record.judul : typeof record.title === 'string' ? record.title : '';
  const title = rawTitle.trim() ? rawTitle.trim() : 'Aktivitas baru di TemuUsaha';
  const rawBody = typeof record.isi === 'string' ? record.isi : typeof record.body === 'string' ? record.body : typeof record.message === 'string' ? record.message : '';
  const bodyText = rawBody.trim() ? rawBody.trim() : 'Ada pembaruan baru untuk akun TemuUsaha kamu.';

  if (!userId) {
    return json({ skipped: true, reason: 'missing_user_id' }, 200);
  }

  if (notifType && !RELEVANT_TYPES.has(notifType) && !notifType.includes('chat') && !notifType.includes('community') && !notifType.includes('order')) {
    return json({ skipped: true, reason: 'irrelevant_type' }, 200);
  }

  try {
    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    });

    const { data: profile } = await adminClient
      .from('profiles')
      .select('email_notifications_enabled')
      .eq('id', userId)
      .maybeSingle();

    if (!profile || profile.email_notifications_enabled !== true) {
      return json({ skipped: true, reason: 'preference_disabled' }, 200);
    }

    const { data: authData, error: authErr } = await adminClient.auth.admin.getUserById(userId);
    const recipientEmail = authData?.user?.email || '';
    if (authErr || !recipientEmail) {
      return json({ skipped: true, reason: 'email_unavailable' }, 200);
    }

    const safeTitle = escapeHtml(title);
    const safeBody = escapeHtml(bodyText);
    const safeUrl = escapeHtml(appUrl);

    const html = `<!doctype html>
<html lang="id">
<body style="margin:0;padding:24px;background:#EEF2F1;font-family:Arial,sans-serif;color:#0F2A24;">
  <div style="max-width:520px;margin:0 auto;background:#FFFFFF;border:1px solid #D7E0DD;border-radius:16px;padding:24px;">
    <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.05em;color:#065F46;text-transform:uppercase;">TemuUsaha</p>
    <h1 style="margin:0 0 12px;font-size:20px;line-height:28px;color:#0F2A24;">${safeTitle}</h1>
    <p style="margin:0 0 24px;font-size:14px;line-height:22px;color:#4B5F59;">${safeBody}</p>
    <a href="${safeUrl}" style="display:inline-block;background:#065F46;color:#FFFFFF;text-decoration:none;font-size:14px;font-weight:600;padding:12px 20px;border-radius:10px;">Buka TemuUsaha</a>
  </div>
</body>
</html>`;

    const text = `${title}\n\n${bodyText}\n\nBuka TemuUsaha: ${appUrl}`;

    const resendResp = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: emailFrom,
        to: [recipientEmail],
        subject: title,
        html,
        text
      })
    });

    if (!resendResp.ok) {
      return json({ sent: false, reason: 'email_provider_error' }, 502);
    }

    return json({ sent: true }, 200);
  } catch {
    return json({ sent: false, reason: 'internal_error' }, 500);
  }
}
