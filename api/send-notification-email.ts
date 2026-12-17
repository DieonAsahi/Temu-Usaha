import type { IncomingMessage, ServerResponse } from 'node:http';
import { createClient } from '@supabase/supabase-js';
import nodemailer from 'nodemailer';

interface VercelRequest extends IncomingMessage {
  body?: unknown;
  query?: Record<string, string | string[]>;
}

interface VercelResponse extends ServerResponse {
  status(code: number): VercelResponse;
  json(body: Record<string, unknown>): VercelResponse;
}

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

function sendJson(res: VercelResponse, statusCode: number, body: Record<string, unknown>) {
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    return res.status(statusCode).json(body);
  }
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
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

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed' });
  }

  const expectedSecret = process.env.NOTIFICATION_WEBHOOK_SECRET || '';
  const rawHeader = req.headers['x-webhook-secret'];
  const providedSecret = Array.isArray(rawHeader) ? (rawHeader[0] || '') : (rawHeader || '');

  if (!expectedSecret || !providedSecret || !constantTimeEqual(providedSecret, expectedSecret)) {
    return sendJson(res, 401, { error: 'Unauthorized' });
  }

  const supabaseUrl = process.env.SUPABASE_URL || '';
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  const smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com';
  const smtpPort = Number(process.env.SMTP_PORT || 465);
  const smtpUser = process.env.SMTP_USER || '';
  const smtpPass = (process.env.SMTP_PASS || '').replace(/\s+/g, '');
  const emailFrom = process.env.EMAIL_FROM || (smtpUser ? `TemuUsaha <${smtpUser}>` : '');
  const appUrl = (process.env.APP_URL || 'https://temuusaha-eta.vercel.app').replace(/\/$/, '');

  if (!supabaseUrl || !serviceRoleKey || !smtpUser || !smtpPass) {
    return sendJson(res, 200, { skipped: true, reason: 'missing_server_config' });
  }

  let payload: Record<string, unknown>;
  try {
    if (typeof req.body === 'string') {
      payload = JSON.parse(req.body) as Record<string, unknown>;
    } else if (req.body && typeof req.body === 'object') {
      payload = req.body as Record<string, unknown>;
    } else {
      return sendJson(res, 400, { error: 'Invalid JSON payload' });
    }
  } catch {
    return sendJson(res, 400, { error: 'Invalid JSON payload' });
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
    return sendJson(res, 200, { skipped: true, reason: 'missing_user_id' });
  }

  if (notifType && !RELEVANT_TYPES.has(notifType) && !notifType.includes('chat') && !notifType.includes('community') && !notifType.includes('order')) {
    return sendJson(res, 200, { skipped: true, reason: 'irrelevant_type' });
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
      return sendJson(res, 200, { skipped: true, reason: 'preference_disabled' });
    }

    const { data: authData, error: authErr } = await adminClient.auth.admin.getUserById(userId);
    const recipientEmail = authData?.user?.email || '';
    if (authErr || !recipientEmail) {
      return sendJson(res, 200, { skipped: true, reason: 'email_unavailable' });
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

    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpPort === 465,
      connectionTimeout: 4000,
      greetingTimeout: 4000,
      socketTimeout: 6000,
      auth: {
        user: smtpUser,
        pass: smtpPass
      }
    });

    const safeSubject = String(title).replace(/[\r\n]+/g, ' ').trim();

    await transporter.sendMail({
      from: emailFrom,
      to: recipientEmail,
      subject: safeSubject,
      text,
      html
    });

    return sendJson(res, 200, { sent: true });
  } catch {
    return sendJson(res, 500, { sent: false, reason: 'internal_error' });
  }
}
