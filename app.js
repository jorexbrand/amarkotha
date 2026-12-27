// ===== এই ৩টি বদলান =====
const BRAND = 'আমার কথা | Amar Kotha';
const SUPABASE_URL = 'https://xbgwekqrgripuxidjgvb.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_uVrpWyYZdhc47Rv11CsEEg_astjQhIR'; // service_role key কখনোই এখানে নয়

const db = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
let me = null, cfg = null;
const taka = n => '৳' + Number(n).toFixed(2);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.remove('hidden'); clearTimeout(t.x); t.x = setTimeout(() => t.classList.add('hidden'), 5000); };
const ok = ({ data, error }) => { if (error) { toast(error.message); throw error; } return data; };
const rate = t => Number(me?.[t + '_rate'] ?? cfg?.[t + '_rate']);
const numbers = s => [...new Set(s.split(/[,;\n\r]+/).map(x => x.replace(/[^\d]/g, '').replace(/^880/, '0')).filter(x => /^01[3-9]\d{8}$/.test(x)))];
function parts(text) {
  const gsm = /^[\n\r -_a-~]*$/.test(text);
  const len = gsm ? text.length + (text.match(/[\^{}\\\[\]~|]/g) || []).length : text.length;
  return { len, n: len <= (gsm ? 160 : 70) ? 1 : Math.ceil(len / (gsm ? 153 : 67)) };
}
const table = (head, rows) => rows.length ? `<table class="w-full text-sm text-left whitespace-nowrap"><tr>${head.map(h => `<th class="p-2 border-b">${h}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map((c, i) => `<td class="p-2 border-b" data-l="${head[i]}">${c}</td>`).join('')}</tr>`).join('')}</table>` : '<p class="text-slate-500">এখনো কিছু নেই।</p>';
function setPay() {
  const form = $('#funds'), nums = { bKash: cfg.bkash_number, Nagad: cfg.nagad_number };
  if (!nums[form.elements.method.value]) form.elements.method.value = nums.bKash ? 'bKash' : 'Nagad';
  const m = form.elements.method.value;
  $$('[data-method]').forEach(b => { b.classList.toggle('hidden', !nums[b.dataset.method]); b.classList.toggle('on', b.dataset.method === m); });
  $$('[data-amt]').forEach(b => b.classList.toggle('hidden', +b.dataset.amt < cfg.min_amount));
  $('#payNo').textContent = nums[m] || 'বন্ধ আছে';
  $('#payLabel').textContent = m + ' Send Money নম্বর';
  $('#payBox').style.background = m === 'bKash' ? 'linear-gradient(135deg,#e2136e,#9d0d4c)' : 'linear-gradient(135deg,#f6921e,#c2410c)';
  $('#minBadge').textContent = 'Min ৳' + cfg.min_amount;
  form.elements.amount.min = cfg.min_amount;
  $('#payNote').textContent = cfg.pay_note || '';
}
const badge = '<svg class="w-5 h-5 inline-block text-sky-500" viewBox="0 0 24 24" fill="currentColor" aria-label="Verified"><path d="M12 2l2.4 2.2 3.2-.2.8 3.1 2.7 1.8-1.200 3.1 1.200 3.1-2.700 1.800-.8 3.100-3.200-.2L12 22l-2.400-2.200-3.200.2-.8-3.100-2.700-1.800L4.100 12 2.900 8.900l2.700-1.800.8-3.100 3.200.2z"/><path d="M8 12l3 3 5-6" fill="none" stroke="#fff" stroke-width="2"/></svg>';
const day = d => new Date(d).toLocaleString('en-GB', { timeZone: 'Asia/Dhaka' });

function show(view) { ['landing', 'auth', 'dash'].forEach(id => $('#' + id).classList.toggle('hidden', id !== view && !(view === 'auth' && id === 'landing'))); }
function calc() {
  if (!$('#calcN')) return;
  const n = Math.max(0, +$('#calcN').value), p = Math.max(1, +$('#calcP').value);
  $('#calcV').textContent = taka(n * rate('voice'));
  $('#calcS').textContent = taka(n * p * rate('sms'));
}
function preview(form) {
  const n = numbers(form.numbers.value).length, sms = form.id === 'sms';
  const p = sms ? parts(form.message.value) : { n: 1 };
  form.querySelector('.cost').textContent = `সঠিক নম্বর: ${n}` + (sms ? ` | অক্ষর: ${p.len} | পার্ট: ${p.n}` : '') + ` | মোট খরচ: ${taka(n * p.n * rate(sms ? 'sms' : 'voice'))}`;
}

async function load() {
  cfg = ok(await db.from('settings').select('*').single());
  const { data: { session } } = await db.auth.getSession();
  me = session ? ok(await db.from('profiles').select('*').eq('id', session.user.id).single()) : null;
  $('#loginBtn').classList.toggle('hidden', !!me);
  $('#logoutBtn').classList.toggle('hidden', !me);
  calc();
  $('#burger').classList.toggle('hidden', !me); $('#bell').classList.toggle('hidden', !me);
  if (cfg.demo_text) $('#demoText').value = cfg.demo_text;
  if (cfg.headline) $('#headline').textContent = cfg.headline;
  if (cfg.support) { $('#supportNo').textContent = cfg.support; }
  if (!me) return show('landing');
  show('dash');
  $('#who').innerHTML = `<span>${esc(me.name || me.email)}</span>${me.kyc === 'verified' ? badge : ''}`;
  $('#bal').textContent = taka(me.balance);
  $('#vr').textContent = taka(rate('voice'));
  $('#sr').textContent = taka(rate('sms'));
  setPay();
  $('#kycState').textContent = me.kyc;
  $('#voiceSel').innerHTML = '<option value="">AI Voice (নিচে লিখুন)</option>' + cfg.voices.split(',').map(v => v.trim()).filter(Boolean).map(v => `<option>${esc(v)}</option>`).join('');
  $$('.send').forEach(preview);
  const mine = q => db.from(q).select('*').eq('user_id', me.id).order('id', { ascending: false }).limit(100);
  $('#payList').innerHTML = table(['তারিখ', 'TrxID', 'টাকা', 'Status'], ok(await mine('payments')).map(p => [day(p.created_at), esc(p.trx_id), taka(p.amount), p.status]));
  $('#report').innerHTML = '<h2>ক্যাম্পেইন রিপোর্ট</h2><button class="alt mb-3" data-csv="mine">CSV ডাউনলোড</button>' + table(['তারিখ', 'ধরন', 'নম্বর', 'খরচ', 'Status'], ok(await mine('campaigns')).map(c => [day(c.created_at), c.type, c.total, taka(c.cost), c.status]));
  const camps = ok(await mine('campaigns')).filter(c => c.status !== 'refunded');
  const sum = (t, k) => camps.filter(c => !t || c.type === t).reduce((s, c) => s + Number(c[k]), 0);
  $('#ovStats').innerHTML = [['কল (নম্বর)', sum('voice', 'total')], ['SMS (নম্বর)', sum('sms', 'total')], ['মোট খরচ', taka(sum('', 'cost'))], ['ক্যাম্পেইন', camps.length]].map(x => `<div class="card">${x[0]}<div class="text-2xl font-bold">${x[1]}</div></div>`).join('') + '<p class="col-span-2 text-sm text-slate-500">সাম্প্রতিক সর্বোচ্চ ১০০টি ক্যাম্পেইনের হিসাব</p>';
  $('#notices').innerHTML = '<h2>নোটিফিকেশন</h2>' + table(['তারিখ', 'বার্তা'], ok(await db.from('notices').select('*').order('id', { ascending: false }).limit(20)).map(n => [day(n.created_at), esc(n.body)]));
  if (me.role === 'admin') { $('#adminTab').classList.remove('hidden'); await loadAdmin(); }
  else { $('#admin')?.remove(); $('#adminTab')?.remove(); }
}

async function loadAdmin() {
  for (const k of ['voice_rate', 'sms_rate', 'voices', 'demo_text', 'bkash_number', 'nagad_number', 'min_amount', 'pay_note', 'support', 'headline', 'voice_on', 'sms_on']) $('#rates')[k].value = cfg[k];
  const users = ok(await db.from('profiles').select('*').order('created_at', { ascending: false }));
  const email = Object.fromEntries(users.map(u => [u.id, esc(u.email)]));
  const pays = ok(await db.from('payments').select('*').eq('status', 'pending').order('id'));
  $('#aPay').innerHTML = table(['User', 'Method', 'TrxID', 'টাকা', ''], pays.map(p => [email[p.user_id], esc(p.method), esc(p.trx_id), taka(p.amount),
    `<button class="btn" data-pay="${p.id}" data-ok="1">Approve</button> <button class="alt" data-pay="${p.id}" data-ok="">Reject</button>`]));
  $('#stats').innerHTML = [['ইউজার', users.length], ['ইউজারদের মোট ব্যালেন্স', taka(users.reduce((s, u) => s + Number(u.balance), 0))], ['পেন্ডিং রিচার্জ', pays.length]].map(x => `<div class="card">${x[0]}<div class="text-2xl font-bold">${x[1]}</div></div>`).join('');
  const today = t => new Date(t).toDateString() === new Date().toDateString();
  const paid = ok(await db.from('payments').select('*').eq('status', 'approved'));
  const sent = ok(await db.from('campaigns').select('*')).filter(c => c.status !== 'refunded');
  const total = (rows, k) => taka(rows.reduce((s, r) => s + Number(r[k]), 0));
  $('#stats').insertAdjacentHTML('beforeend', [['আজকের রিচার্জ', total(paid.filter(p => today(p.created_at)), 'amount')], ['আজকের বিক্রি', total(sent.filter(c => today(c.created_at)), 'cost')], ['মোট বিক্রি', total(sent, 'cost')]].map(x => `<div class="card">${x[0]}<div class="text-xl font-bold">${x[1]}</div></div>`).join('') + '<button class="alt col-span-3" data-csv="users">ইউজার তালিকা ডাউনলোড</button><button class="alt col-span-3" data-csv="camps">ক্যাম্পেইন ডাউনলোড</button>');
  const inp = (c, v, ph) => `<input class="${c} border rounded p-1 w-24" type="number" step="0.01" value="${v ?? ''}" placeholder="${ph}">`;
  $('#aUsers').innerHTML = table(['Email', 'Balance', '± টাকা', 'Voice rate', 'SMS rate', 'প্রতিষ্ঠান / NID', 'KYC', ''], users.map(u => [`<span>${esc(u.name)} ${u.kyc === 'verified' ? badge : ''}<br>${esc(u.phone)}<br>${email[u.id]}</span>`, taka(u.balance), inp('add', '', '0'), inp('v', u.voice_rate, 'global'), inp('s', u.sms_rate, 'global'), `${esc(u.org_name)}<br>${esc(u.nid)}`,
    `<select class="k border rounded p-1">${['none', 'pending', 'verified', 'rejected'].map(k => `<option ${k === u.kyc ? 'selected' : ''}>${k}</option>`).join('')}</select>`, `<button class="btn" data-user="${u.id}">Save</button> <button class="alt" data-block="${u.id}" data-to="${u.blocked ? '' : 1}">${u.blocked ? 'Unblock' : 'Block'}</button>`]));
  const camps = ok(await db.from('campaigns').select('*').order('id', { ascending: false }).limit(100));
  $('#aCamp').innerHTML = table(['User', 'ধরন', 'খরচ', 'Status', 'Ref', ''], camps.map(c => [email[c.user_id], c.type, taka(c.cost), c.status, esc(c.ref), c.status === 'refunded' ? '' : (c.type === 'voice' && c.status === 'submitted' && c.payload ? `<button class="alt" data-check="${c.id}">Check</button> ` : '') + `<button class="alt" data-refund="${c.id}">Refund</button>`]));
}


let mode = 'in';
function openAuth(m) {
  mode = m;
  $('#upOnly').classList.toggle('hidden', m !== 'up');
  $$('#upOnly input').forEach(i => i.required = m === 'up');
  $$('[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
  $('#authGo').textContent = m === 'up' ? 'অ্যাকাউন্ট খুলুন' : 'লগইন করুন';
  $('#forgot').classList.toggle('hidden', m === 'up');
  show('auth');
}
$('#loginBtn').onclick = () => openAuth('in');
$$('[data-mode]').forEach(b => b.onclick = () => openAuth(b.dataset.mode));
$('#waClose').onclick = () => ['#waBtn', '#waBox', '#waClose'].forEach(s => $(s).remove());
$$('[data-start]').forEach(b => b.onclick = () => me ? show('dash') : openAuth(b.dataset.start || 'up'));
$('#logoutBtn').onclick = async () => { await db.auth.signOut(); location.reload(); };
$('#copyBtn').onclick = () => navigator.clipboard.writeText($('#payNo').textContent).then(() => toast('নম্বর কপি হয়েছে'));
$('#authForm').onsubmit = async e => {
  e.preventDefault();
  const f = e.target.elements, cred = { email: f.email.value.trim(), password: f.password.value };
  const say = { 'Invalid login credentials': 'ইমেইল বা পাসওয়ার্ড ভুল', 'User already registered': 'এই ইমেইলে অ্যাকাউন্ট আছে, লগইন করুন' };
  $('#authGo').disabled = true;
  const res = mode === 'up'
    ? await db.auth.signUp({ ...cred, options: { data: { name: f.fullname.value.trim(), phone: f.phone.value } } })
    : await db.auth.signInWithPassword(cred);
  $('#authGo').disabled = false;
  if (res.error) return toast(say[res.error.message] || res.error.message);
  if (mode === 'up' && !res.data?.session) return toast('ইমেইলে আসা লিংকে চাপ দিয়ে confirm করুন');
  await load();
};
$('#forgot').onclick = async () => {
  const email = $('#authForm').email.value;
  if (!email) return toast('আগে Email লিখুন');
  ok(await db.auth.resetPasswordForEmail(email, { redirectTo: location.origin }));
  toast('পাসওয়ার্ড রিসেট লিংক ইমেইলে পাঠানো হয়েছে');
};
db.auth.onAuthStateChange(async event => {
  if (event !== 'PASSWORD_RECOVERY') return;
  const password = prompt('নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)');
  if (password) setTimeout(async () => { ok(await db.auth.updateUser({ password })); toast('পাসওয়ার্ড বদলেছে'); });
});
const slides = [['অর্ডার কনফার্মেশন', 'ভয়েস কল ও SMS-এ কাস্টমারকে অর্ডার নিশ্চিত করুন', 'templates', 'টেমপ্লেট দেখুন', 'from-slate-900 to-emerald-900'],
  ['ফাস্ট রিচার্জ', 'মাত্র ২০৳ থেকে bKash বা Nagad-এ রিচার্জ', 'funds', 'Add ব্যালেন্স', 'from-indigo-950 to-violet-800'],
  ['বাল্ক SMS', 'বাংলা ও English মেসেজ একসাথে অনেক নম্বরে', 'sms', 'SMS পাঠান', 'from-slate-900 to-sky-900']];
let slide = 0;
const art = ["<circle class=\"wave\" cx=\"60\" cy=\"60\" r=\"44\" fill=\"none\" stroke=\"#6ee7b7\" stroke-width=\"2\"/><g class=\"float\"><rect x=\"40\" y=\"22\" width=\"40\" height=\"76\" rx=\"9\" fill=\"#fff\"/><rect x=\"45\" y=\"31\" width=\"30\" height=\"54\" rx=\"3\" fill=\"#312e81\"/><circle cx=\"60\" cy=\"58\" r=\"10\" fill=\"#10b981\"/></g>", "<g class=\"float\"><rect x=\"18\" y=\"42\" width=\"84\" height=\"56\" rx=\"10\" fill=\"#fff\"/><path d=\"M28 42l52-18 8 18z\" fill=\"#a5b4fc\"/><rect x=\"70\" y=\"60\" width=\"32\" height=\"20\" rx=\"6\" fill=\"#4f46e5\"/><circle cx=\"34\" cy=\"24\" r=\"13\" fill=\"#fbbf24\"/></g>", "<g class=\"float\"><rect x=\"10\" y=\"24\" width=\"72\" height=\"42\" rx=\"12\" fill=\"#fff\"/><path d=\"M22 64v14l16-14z\" fill=\"#fff\"/><path d=\"M24 40h44M24 50h30\" stroke=\"#4f46e5\" stroke-width=\"5\" stroke-linecap=\"round\"/><rect x=\"50\" y=\"72\" width=\"60\" height=\"30\" rx=\"10\" fill=\"#10b981\"/></g>"];
const drawSlides = () => { const [t, s, tab, cta, bg] = slides[slide];
  $$('.slider').forEach(el => el.innerHTML = `<div class="pop rounded-3xl bg-gradient-to-br ${bg} text-white p-5 shadow-xl overflow-hidden"><div class="flex items-center gap-3 min-h-[8rem]"><div class="flex-1"><span class="text-xs rounded-full bg-amber-400 text-slate-900 font-bold px-3 py-1">${t}</span><h3 class="text-lg md:text-2xl font-bold mt-3">${s}</h3></div><svg viewBox="0 0 120 120" class="w-28 md:w-44 shrink-0" aria-hidden="true">${art[slide]}</svg></div><div class="flex gap-2 items-center justify-between mt-3"><button class="btn gold text-sm" data-tab="${tab}">${cta}</button><span class="flex gap-1">${slides.map((_, i) => `<i class="h-1.5 rounded-full ${i === slide ? 'w-6 bg-amber-400' : 'w-1.5 bg-white/40'}"></i>`).join('')}</span><span class="flex gap-2"><button class="rounded-full bg-white/15 w-9 h-9" data-slide="-1" aria-label="আগের">‹</button><button class="rounded-full bg-white/15 w-9 h-9" data-slide="1" aria-label="পরের">›</button></span></div></div>`); };
drawSlides();
setInterval(() => { slide = (slide + 1) % slides.length; drawSlides(); }, 6000);
const texts = ['প্রিয় গ্রাহক, আপনার অর্ডারটি কনফার্ম করতে আমাদের কল বা মেসেজ করুন।', 'আপনার পার্সেল আজ ডেলিভারি হবে। ফোন খোলা রাখুন।', 'আমাদের নতুন অফার চলছে। বিস্তারিত জানতে যোগাযোগ করুন।'];
$('#templates').innerHTML = '<h2>মার্কেটিং টেমপ্লেট</h2>' + texts.map((t, i) => `<div class="border rounded-2xl p-3 mb-3"><p class="mb-3">${t}</p><button class="alt" data-tpl="${i}">SMS-এ ব্যবহার করুন</button></div>`).join('');
document.addEventListener('click', e => {
  const d = e.target.dataset;
  if (e.target.id === 'burger') $('#menu').classList.toggle('open');
  if (e.target.id === 'closeAuth') show('landing');
  if (d.tab) { if (!me) return show('auth'); $('#menu').classList.remove('open'); $$('#menu [data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === d.tab)); $$('.tab').forEach(t => t.classList.toggle('hidden', t.id !== d.tab)); }
  if (d.slide) { slide = (slide + +d.slide + slides.length) % slides.length; drawSlides(); }
  if (d.method) { $('#funds').elements.method.value = d.method; $$('[data-method]').forEach(b => b.classList.toggle('on', b === e.target)); setPay(); }
  if (d.amt) $('#funds').elements.amount.value = d.amt;
  if (d.tpl) { $('#sms').elements.message.value = texts[d.tpl]; $$('.tab').forEach(t => t.classList.toggle('hidden', t.id !== 'sms')); preview($('#sms')); }
});
$('#speak').onclick = () => {
  if (!window.speechSynthesis) return toast('এই ব্রাউজারে ভয়েস ডেমো চলে না');
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance($('#demoText').value); u.lang = 'bn-BD';
  speechSynthesis.speak(u);
};
$('#noticeForm')?.addEventListener('submit', async e => {
  e.preventDefault();
  ok(await db.from('notices').insert({ body: e.target.body.value.trim() }));
  e.target.reset(); toast('পাঠানো হয়েছে'); await load();
});
$('#funds').onsubmit = async e => {
  if (+e.target.amount.value < cfg.min_amount) return e.preventDefault(), toast(`সর্বনিম্ন ${cfg.min_amount} টাকা`);
  e.preventDefault();
  const f = Object.fromEntries(new FormData(e.target));
  ok(await db.from('payments').insert({ method: f.method, trx_id: f.trx_id.trim().toUpperCase(), amount: +f.amount }));
  e.target.reset(); toast('রিকোয়েস্ট জমা হয়েছে'); await load();
};
$('#kyc').onsubmit = async e => {
  e.preventDefault();
  ok(await db.rpc('submit_kyc', { p_org: e.target.org.value, p_nid: e.target.nid.value }));
  toast('KYC জমা হয়েছে'); await load();
};
$$('.send').forEach(form => {
  form.oninput = () => preview(form);
  form.querySelector('[type=file]').onchange = async e => { if (e.target.files[0]) form.numbers.value = await e.target.files[0].text(); preview(form); };
  form.onsubmit = async e => {
    e.preventDefault();
    const list = numbers(form.numbers.value), btn = e.submitter;
    if (!list.length || list.length > 999) return toast('১ থেকে ৯৯৯টি সঠিক নম্বর দিন');
    if (!confirm(form.querySelector('.cost').textContent + '\nপাঠাবেন?')) return;
    btn.disabled = true;
    try {
      const { data: { session } } = await db.auth.getSession();
      const r = await fetch('/api/broadcast', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
        body: JSON.stringify({ type: form.id, numbers: list, message: form.message.value.trim(), voice: form.voice?.value || '', requestId: crypto.randomUUID() }) });
      const out = await r.json();
      toast(out.message); if (r.ok) form.reset();
      await load();
    } catch { toast('সংযোগ সমস্যা। আবার পাঠানোর আগে Report দেখুন।'); }
    finally { btn.disabled = false; }
  };
});
$('#rates').onsubmit = async e => {
  e.preventDefault();
  ok(await db.from('settings').update(Object.fromEntries(new FormData(e.target))).eq('id', 1));
  toast('Saved'); await load();
};
document.addEventListener('click', async e => {
  const d = e.target.dataset;
  if (d.tab) return $$('.tab').forEach(t => t.classList.toggle('hidden', t.id !== d.tab));
  if (d.pay) ok(await db.rpc('review_payment', { p_id: +d.pay, p_ok: !!d.ok }));
  else if (d.user) {
    const row = e.target.closest('tr'), val = c => row.querySelector(c).value;
    if (+val('.add') && !confirm(`Balance ${val('.add')} টাকা পরিবর্তন করবেন?`)) return;
    ok(await db.rpc('admin_user', { p_user: d.user, p_add: +val('.add') || 0, p_voice: +val('.v') || null, p_sms: +val('.s') || null, p_kyc: val('.k') }));
  } else if (d.block) {
    ok(await db.rpc('set_block', { p_user: d.block, p_block: !!d.to }));
  } else if (d.refund) {
    if (!confirm('AwajDigital-এ যাচাই করেছেন? Refund করবেন?')) return;
    ok(await db.rpc('refund_campaign', { p_id: +d.refund }));
  } else if (d.check) {
    const { data: { session } } = await db.auth.getSession();
    const r = await fetch('/api/broadcast', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token }, body: JSON.stringify({ action: 'check', id: +d.check }) });
    toast((await r.json()).message); return load();
  } else return;
  toast('Done'); await load();
});
load();

$('#waBtn').onclick = () => { $('#waBox').classList.toggle('hidden'); if (me) $('#waBox').elements.who.value ||= me.org_name || me.email; };
$('#waBox').onsubmit = e => {
  e.preventDefault();
  const f = e.target.elements;
  const text = `নাম: ${f.who.value}${me ? '\nঅ্যাকাউন্ট: ' + me.email : ''}\n\n${f.msg.value}`;
  window.open(`https://wa.me/${(cfg?.support || '8801954611659').replace(/\D/g, '')}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
};
const sections = [['stats', 'হোম'], ['aPay', 'পেমেন্ট'], ['aUsers', 'ইউজার'], ['aCamp', 'ক্যাম্পেইন'], ['rates', 'সেটিংস'], ['noticeForm', 'নোটিশ']]
  .map(([id, label]) => ({ label, el: id.startsWith('a') ? $('#' + id).closest('.card') : $('#' + id) }));
const bar = document.createElement('div'); bar.className = 'grid grid-cols-3 gap-3';
const search = document.createElement('input'); search.className = 'in'; search.placeholder = 'ইমেইল বা নাম দিয়ে ইউজার খুঁজুন';
$('#aUsers').before(search);
search.oninput = () => $$('#aUsers tr').slice(1).forEach(r => r.style.display = r.textContent.toLowerCase().includes(search.value.toLowerCase()) ? '' : 'none');
const openSec = i => { sections.forEach((s, j) => s.el.classList.toggle('hidden', i !== j)); [...bar.children].forEach((b, j) => b.classList.toggle('on', i === j)); };
sections.forEach((s, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'alt'; b.textContent = s.label; b.onclick = () => openSec(i); bar.append(b); });
$('#admin').prepend(bar); openSec(0);

// ডেমো ভয়েস: এডমিনের অডিও থাকলে সেটি, না থাকলে ডিভাইসের কণ্ঠ
let player;
$('#speak').onclick = () => {
  if (player && !player.paused) return player.pause();
  speechSynthesis?.cancel();
  if (cfg?.demo_audio) { player = new Audio(cfg.demo_audio); return player.play(); }
  if (!window.speechSynthesis) return toast('এই ব্রাউজারে ভয়েস ডেমো চলে না');
  const u = new SpeechSynthesisUtterance($('#demoText').value); u.lang = 'bn-BD'; speechSynthesis.speak(u);
};
const setAudio = async url => { ok(await db.from('settings').update({ demo_audio: url }).eq('id', 1)); toast('Saved'); await load(); };
if ($('#demoUp')) {
  const up = $('#demoUp'), del = $('#demoDel'), pick = $('#demoFile');
  up.onclick = async () => {
    const file = pick.files[0];
    if (!file || file.size > 3145728) return toast('৩ MB-এর মধ্যে একটি অডিও বাছুন');
    const path = `${Date.now()}.${file.name.split('.').pop().replace(/\W/g, '')}`;
    ok(await db.storage.from('demo').upload(path, file));
    await setAudio(db.storage.from('demo').getPublicUrl(path).data.publicUrl);
  };
  del.onclick = () => setAudio('');
}
const csv = (name, rows) => {
  if (!rows.length) return toast('কোনো তথ্য নেই');
  const cell = v => `"${String(v ?? '').replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const text = [Object.keys(rows[0]), ...rows.map(Object.values)].map(r => r.map(cell).join(',')).join('\n');
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob(['\ufeff' + text], { type: 'text/csv' })), download: name + '.csv' });
  link.click(); URL.revokeObjectURL(link.href);
};
document.addEventListener('click', async e => {
  const d = e.target.dataset;
  if (d.use) {
    if (!me) return openAuth('up');
    $$('.tab').forEach(t => t.classList.toggle('hidden', t.id !== d.use));
    show('dash'); const form = $('#' + d.use); form.elements.message.value = d.text; preview(form); form.scrollIntoView();
  }
  if (d.csv === 'mine') csv('report', ok(await db.from('campaigns').select('created_at,type,total,cost,status').eq('user_id', me.id).order('id', { ascending: false })));
  if (d.csv === 'users') csv('users', ok(await db.from('profiles').select('name,phone,email,balance,kyc')));
  if (d.csv === 'camps') csv('campaigns', ok(await db.from('campaigns').select('created_at,type,total,cost,status,message').order('id', { ascending: false })));
});
