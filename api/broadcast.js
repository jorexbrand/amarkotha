import { createClient } from '@supabase/supabase-js';

const AWAJ = 'https://api.awajdigital.com/api';

export default async function handler(req, res) {
  const reply = (code, message) => res.status(code).json({ message });
  if (req.method !== 'POST') return reply(405, 'Method not allowed');
  const env = process.env;
  const db = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

  const token = (req.headers.authorization || '').replace('Bearer ', '');
  const { data: { user } } = await db.auth.getUser(token);
  if (!user) return reply(401, 'আবার Login করুন');

  if (req.body?.action === 'check') {
    const { data: me } = await db.from('profiles').select('role').eq('id', user.id).single();
    if (me?.role !== 'admin') return reply(403, 'অনুমতি নেই');
    const { data: c } = await db.from('campaigns').select('*').eq('id', req.body.id).single();
    if (c?.status !== 'submitted' || !c.payload) return reply(400, 'যাচাই করা যাবে না');
    // একই request_id আবার পাঠালে নতুন কল হয় না; rejected হলে 422 আসে
    const r = await fetch(AWAJ + '/broadcasts/direct-tts', { method: 'POST', body: JSON.stringify(c.payload),
      headers: { Authorization: `Bearer ${env.AWAJ_API_KEY}`, Accept: 'application/json', 'Content-Type': 'application/json' } });
    const out = await r.json().catch(() => ({}));
    if (r.status === 422 && JSON.stringify(out).includes('"rejection"')) {
      await db.rpc('refund_campaign', { p_id: c.id });
      return reply(200, 'লেখাটি rejected, টাকা ফেরত দেওয়া হয়েছে');
    }
    return reply(200, r.status === 202 ? 'AwajDigital অনুরোধটি গ্রহণ করেছে' : `নিশ্চিত নয় (${r.status}), dashboard দেখুন`);
  }

  const { type, numbers, message = '', voice = '', requestId } = req.body || {};
  if (!['voice', 'sms'].includes(type) || typeof message !== 'string' || typeof voice !== 'string') return reply(400, 'ভুল রিকোয়েস্ট');
  if (!/^[0-9a-f-]{36}$/i.test(requestId)) return reply(400, 'ভুল request ID');
  if (!Array.isArray(numbers) || !numbers.length || numbers.length > 999 || new Set(numbers).size !== numbers.length || !numbers.every(n => /^01[3-9]\d{8}$/.test(n))) return reply(400, 'নম্বর তালিকা সঠিক নয়');

  const { data: profile } = await db.from('profiles').select('kyc, blocked').eq('id', user.id).single();
  if (profile?.blocked) return reply(403, 'আপনার অ্যাকাউন্ট বন্ধ আছে');
  const { data: flags } = await db.from('settings').select('voice_on, sms_on').single();
  if (!flags?.[type + '_on']) return reply(503, 'এই সার্ভিস আপাতত বন্ধ');
  if (profile?.kyc !== 'verified') return reply(403, 'ক্যাম্পেইন পাঠাতে আগে KYC verify করুন');

  let parts = 1;
  if (type === 'sms') {
    const gsm = /^[\n\r -_a-~]*$/.test(message);
    const len = gsm ? message.length + (message.match(/[\^{}\\\[\]~|]/g) || []).length : message.length;
    if (!message.trim() || len > (gsm ? 750 : 500)) return reply(400, 'মেসেজ খালি বা অনেক বড়');
    parts = len <= (gsm ? 160 : 70) ? 1 : Math.ceil(len / (gsm ? 153 : 67));
  } else if (voice) {
    const { data: s } = await db.from('settings').select('voices').single();
    if (!s.voices.split(',').map(v => v.trim()).includes(voice)) return reply(400, 'এই Voice অনুমোদিত নয়');
  } else if (!message.trim() || message.length > 300) return reply(400, '১–৩০০ অক্ষরের লেখা দিন');

  // আগে balance কাটা হয় (row lock সহ), ব্যর্থ হলে ফেরত
  const { data: id, error } = await db.rpc('start_campaign', { p_user: user.id, p_req: requestId, p_type: type, p_total: numbers.length, p_parts: parts, p_message: voice || message });
  if (error) return reply(402, error.message.includes('insufficient') ? 'পর্যাপ্ত balance নেই' : 'ক্যাম্পেইন শুরু করা যায়নি');

  let path, body;
  const headers = { Authorization: `Bearer ${env.AWAJ_API_KEY}`, Accept: 'application/json', 'Content-Type': 'application/json' };
  if (type === 'sms') {
    path = '/v1/sms/batches';
    headers['Idempotency-Key'] = requestId;
    body = { from: env.AWAJ_SMS_SENDER, to: numbers, body: message };
  } else {
    path = voice ? '/broadcasts' : '/broadcasts/direct-tts';
    body = { request_id: requestId, sender: env.AWAJ_SENDER, phone_numbers: numbers,
      ...(voice ? { voice } : { texts: [message], voice: 'female', language_code: 'bn-BD' }) };
  }

  if (path === '/broadcasts/direct-tts') await db.from('campaigns').update({ payload: body }).eq('id', id);
  const mark = (status, ref) => db.from('campaigns').update({ status, ref }).eq('id', id);
  try {
    const r = await fetch(AWAJ + path, { method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(8000) });
    const out = await r.json().catch(() => ({}));
    if (r.ok && out.success !== false) {
      await mark('submitted', String(out.data?.request_id || out.broadcast?.id || requestId));
      return reply(200, 'ক্যাম্পেইন জমা হয়েছে');
    }
    console.error('Awaj', r.status, out);
    if (r.status < 500) {
      await db.rpc('refund_campaign', { p_id: id });
      return reply(502, 'পাঠানো যায়নি, টাকা ফেরত দেওয়া হয়েছে');
    }
  } catch (e) { console.error(e); }
  // ফলাফল অনিশ্চিত: auto refund নয়, admin যাচাই করবে
  await mark('review', requestId);
  return reply(502, 'ফলাফল অনিশ্চিত। আবার পাঠাবেন না, সাপোর্টে জানান।');
}
