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

  if (req.body?.action === 'balance') {
    const { data: me } = await db.from('profiles').select('role').eq('id', user.id).single();
    if (me?.role !== 'admin') return reply(403, 'অনুমতি নেই');
    try {
      const r = await fetch(AWAJ + '/balance', { headers: { Authorization: `Bearer ${env.AWAJ_API_KEY}`, Accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
      const out = await r.json();
      if (!r.ok || !Number.isFinite(Number(out.balance))) throw new Error(`Awaj balance ${r.status}`);
      return res.status(200).json({ balance: Number(out.balance) });
    } catch (e) { console.error(e); return reply(502, 'মেইন সার্ভার ব্যালেন্স আনা যায়নি, API key দেখুন'); }
  }
  if (req.body?.action === 'delete') {
    const { data: me } = await db.from('profiles').select('role').eq('id', user.id).single();
    const { data: target } = await db.from('profiles').select('role').eq('id', req.body.id).single();
    if (me?.role !== 'admin' || !target || target.role === 'admin') return reply(403, 'মোছা যাবে না');
    for (const table of ['balance_log', 'payments', 'campaigns']) {
      const { error } = await db.from(table).delete().eq('user_id', req.body.id);
      if (error) return reply(500, 'মোছা যায়নি');
    }
    const { error } = await db.auth.admin.deleteUser(req.body.id);
    if (error) { console.error(error); return reply(500, 'মোছা যায়নি'); }
    return reply(200, 'ইউজার মুছে ফেলা হয়েছে');
  }
  if (req.body?.action === 'voice-upload' || req.body?.action === 'voice-refresh') {
    const { data: me } = await db.from('profiles').select('role, blocked').eq('id', user.id).single();
    if (!me || me.blocked) return reply(403, 'আপনার অ্যাকাউন্ট বন্ধ আছে');
    const headers = { Authorization: `Bearer ${env.AWAJ_API_KEY}`, Accept: 'application/json' };
    try {
      if (req.body.action === 'voice-refresh') {
        const r = await fetch(AWAJ + '/voices', { headers, signal: AbortSignal.timeout(8000) });
        const out = await r.json();
        if (!r.ok) throw new Error(`Awaj voices ${r.status}`);
        let q = db.from('voices').select('*').eq('status', 'pending');
        if (me.role !== 'admin') q = q.eq('user_id', user.id);
        const { data: mine } = await q;
        for (const v of mine || []) {
          const found = out.voices.find(x => x.name.toLowerCase() === v.name.toLowerCase());
          if (found && found.status !== v.status) await db.from('voices').update({ status: found.status }).eq('id', v.id);
        }
        return reply(200, 'ভয়েসের অবস্থা দেখা হয়েছে');
      }
      const title = String(req.body.title || '').trim().slice(0, 60);
      const ext = String(req.body.ext || '').toLowerCase();
      const audio = Buffer.from(String(req.body.file || ''), 'base64');
      if (!title || !['mp3', 'wav', 'ogg', 'm4a', 'aac', 'webm', 'flac'].includes(ext) || !audio.length || audio.length > 3145728) return reply(400, 'নাম ও ৩ MB-এর মধ্যে একটি অডিও দিন');
      const { count, error: tableError } = await db.from('voices').select('id', { count: 'exact', head: true }).eq('user_id', user.id).gte('created_at', new Date(Date.now() - 86400000).toISOString());
      if (tableError) throw tableError;
      if (count >= 10 && me.role !== 'admin') return reply(429, 'দিনে ১০টির বেশি অডিও আপলোড করা যাবে না');
      const name = `ak_${user.id.slice(0, 8)}_${Date.now()}`;
      const form = new FormData();
      form.append('name', name);
      form.append('audio', new Blob([audio]), `${name}.${ext}`);
      const r = await fetch(AWAJ + '/voices/upload', { method: 'POST', headers, body: form, signal: AbortSignal.timeout(9000) });
      if (!r.ok) { console.error('Awaj upload', r.status, await r.text()); return reply(502, 'অডিও আপলোড হয়নি'); }
      const path = `${user.id}/${name}.${ext}`;
      const saved = await db.storage.from('user-voices').upload(path, audio, { contentType: `audio/${ext === 'mp3' ? 'mpeg' : ext === 'm4a' ? 'mp4' : ext}` });
      const { error } = await db.from('voices').insert({ user_id: user.id, name, title, path: saved.error ? null : path });
      if (error) throw error;
      return reply(200, 'আপলোড হয়েছে, অনুমোদন হলে কল পাঠাতে পারবেন');
    } catch (e) { console.error(e); return reply(502, 'অডিওর কাজটি করা যায়নি'); }
  }
  if (req.body?.action === 'sync') {
    const { data: me } = await db.from('profiles').select('role').eq('id', user.id).single();
    const { data: c } = await db.from('campaigns').select('*').eq('id', req.body.id).single();
    if (!c || (c.user_id !== user.id && me?.role !== 'admin')) return reply(403, 'অনুমতি নেই');
    if (c.status !== 'submitted') return reply(200, 'আপডেট করার কিছু নেই');
    const get = async path => {
      const r = await fetch(AWAJ + path, { headers: { Authorization: `Bearer ${env.AWAJ_API_KEY}`, Accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
      if (!r.ok) throw new Error(`Awaj ${r.status} ${path}`);
      return r.json();
    };
    try {
      if (c.type === 'sms') {
        if (!/^sms[br]_[a-z0-9]+$/i.test(c.ref || '')) return reply(200, 'এই ক্যাম্পেইনের রিপোর্ট পাওয়া যাবে না');
        const all = [];
        let out, page = 1;
        do { out = await get(`/v1/sms/requests/${c.ref}?per_page=500&page=${page++}`); all.push(...out.data.messages); } while (out.meta.has_more && page <= 3);
        const s = out.data.summary;
        if (s.scheduled + s.queued + s.sending > 0) return reply(200, 'SMS পাঠানো চলছে, কিছুক্ষণ পরে দেখুন');
        const results = all.map(m => ({ phoneNumber: m.to, status: m.status, refunded: m.refunded }));
        const { data: back, error } = await db.rpc('settle_campaign', { p_id: c.id, p_results: results });
        if (error) throw error;
        return reply(200, back > 0 ? `রিপোর্ট এসেছে, ৳${back} ফেরত দেওয়া হয়েছে` : 'রিপোর্ট আপডেট হয়েছে');
      }
      let bid = c.broadcast_id || (c.payload ? null : c.ref);
      if (!bid && c.payload) {
        const s = await get(`/broadcasts/direct-tts/${c.payload.request_id}/status`);
        if (s.status === 'rejected' || s.status === 'failed') {
          await db.rpc('refund_campaign', { p_id: c.id });
          return reply(200, 'কল যায়নি, পুরো টাকা ফেরত দেওয়া হয়েছে');
        }
        if (!s.broadcast_id) return reply(200, 'কল প্রস্তুত হচ্ছে, কিছুক্ষণ পরে দেখুন');
        bid = String(s.broadcast_id);
        await db.from('campaigns').update({ broadcast_id: bid }).eq('id', c.id);
      }
      if (!/^\d+$/.test(bid)) return reply(200, 'এই ক্যাম্পেইনের রিপোর্ট পাওয়া যাবে না');
      const out = await get(`/broadcasts/${bid}/result`);
      if (!out.isComplete) return reply(200, 'কল চলছে, কিছুক্ষণ পরে দেখুন');
      const { data: back, error } = await db.rpc('settle_campaign', { p_id: c.id, p_results: out.results });
      if (error) throw error;
      return reply(200, back > 0 ? `রিপোর্ট এসেছে, ৳${back} ফেরত দেওয়া হয়েছে` : 'রিপোর্ট আপডেট হয়েছে');
    } catch (e) { console.error(e); return reply(502, 'রিপোর্ট আনা যায়নি'); }
  }

  const { type, numbers, message = '', voice = '', requestId } = req.body || {};
  if (!['voice', 'sms'].includes(type) || typeof message !== 'string' || typeof voice !== 'string') return reply(400, 'ভুল রিকোয়েস্ট');
  if (!/^[0-9a-f-]{36}$/i.test(requestId)) return reply(400, 'ভুল request ID');
  if (!Array.isArray(numbers) || !numbers.length || numbers.length > 999 || new Set(numbers).size !== numbers.length || !numbers.every(n => /^01[3-9]\d{8}$/.test(n))) return reply(400, 'নম্বর তালিকা সঠিক নয়');

  const { data: profile } = await db.from('profiles').select('kyc, blocked').eq('id', user.id).single();
  if (profile?.blocked) return reply(403, 'আপনার অ্যাকাউন্ট বন্ধ আছে');
  const { data: flags } = await db.from('settings').select('voice_on, sms_on').single();
  if (!flags?.[type + '_on']) return reply(503, 'এই সার্ভিস আপাতত বন্ধ');

  let parts = 1;
  if (type === 'sms') {
    const gsm = /^[\n\r -_a-~]*$/.test(message);
    const len = gsm ? message.length + (message.match(/[\^{}\\\[\]~|]/g) || []).length : message.length;
    if (!message.trim() || len > (gsm ? 750 : 500)) return reply(400, 'মেসেজ খালি বা অনেক বড়');
    parts = len <= (gsm ? 160 : 70) ? 1 : Math.ceil(len / (gsm ? 153 : 67));
  } else if (voice) {
    const { data: s } = await db.from('settings').select('voices').single();
    const { data: own } = await db.from('voices').select('id').or(`user_id.eq.${user.id},demo.eq.true`).eq('name', voice).eq('status', 'approved').eq('deleted', false).maybeSingle();
    if (!own && !s.voices.split(',').map(v => v.trim()).includes(voice)) return reply(400, 'এই Voice অনুমোদিত নয়');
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
  await db.from('campaigns').update({ numbers }).eq('id', id);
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
