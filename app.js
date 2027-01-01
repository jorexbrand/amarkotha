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
const rate = t => Number(me?.[t + '_rate'] ?? cfg?.[t + '_rate']) * (1 - (me?.discount || 0) / 100);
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
let latestNotice = 0, popped = false;
const seenId = () => { try { return +localStorage.getItem('seenNotice') || 0; } catch { return 0; } };
let camps0 = [], lists = [], myVoices = [], vmode = 'audio';
function setVoice(m) {
  vmode = m;
  $('#audioBox').classList.toggle('hidden', m !== 'audio');
  $('#aiBox').classList.toggle('hidden', m !== 'ai');
  $$('[data-vmode]').forEach(x => x.classList.toggle('on', x.dataset.vmode === m));
  if (m === 'ai') $('#voiceSel').value = ''; else $('#voice').elements.message.value = '';
}
const voiceButtons = v => (v.path ? `<button type="button" class="alt text-sm" data-play="${esc(v.path)}">শুনুন</button>` : '') + (me.role === 'admin' || (v.user_id === me.id && v.status !== 'approved') ? `<button type="button" class="btn red text-sm" data-vdel="${v.id}">মুছুন</button>` : '');
function drawVoices() {
  const chosen = $('#voiceSel').value, open = cfg.voices.split(',').map(v => v.trim()).filter(Boolean);
  $('#voiceSel').innerHTML = '<option value="">ভয়েস বাছুন</option>' + myVoices.filter(v => v.status === 'approved').map(v => `<option value="${esc(v.name)}">${v.demo ? 'ডেমো: ' : ''}${esc(v.title)}</option>`).join('') + open.map(v => `<option>${esc(v)}</option>`).join('');
  $('#voiceSel').value = chosen;
  const tag = { approved: ['অনুমোদিত', 'bg-emerald-100 text-emerald-800'], pending: ['অপেক্ষমাণ', 'bg-amber-100 text-amber-900'], rejected: ['বাতিল', 'bg-red-100 text-red-800'] };
  $('#voiceList').innerHTML = myVoices.slice(0, 20).map(v => { const [t, c] = tag[v.status] || tag.pending; return `<div class="border rounded-2xl p-3 mb-2"><div class="flex justify-between items-center gap-2"><b class="truncate">${v.demo ? 'ডেমো: ' : ''}${esc(v.title)}</b><span class="text-xs rounded-full px-3 py-1 ${c}">${t}</span></div><div class="flex gap-2 mt-2">${voiceButtons(v)}</div></div>`; }).join('') + (myVoices.some(v => v.status === 'pending') ? '<button type="button" class="alt w-full" id="voiceCheck">অনুমোদন হয়েছে কি না দেখুন</button>' : '');
}
async function voiceApi(body) {
  const { data: { session } } = await db.auth.getSession();
  const r = await fetch('/api/broadcast', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token }, body: JSON.stringify(body) });
  const out = await r.json(); toast(out.message); return r.ok;
}
const good = x => ['answered', 'delivered', 'sent'].includes(x.status);
const label = { delivered: 'পৌঁছেছে', sent: 'পাঠানো হয়েছে', cancelled: 'বাতিল', answered: 'ধরেছেন', not_answered: 'ধরেননি', busy: 'ব্যস্ত', rejected: 'কেটে দিয়েছেন', failed: 'যায়নি', pending: 'অপেক্ষমাণ', unknown: 'অজানা', submitted: 'চলছে', completed: 'সম্পন্ন', refunded: 'টাকা ফেরত', review: 'যাচাই চলছে', processing: 'প্রক্রিয়াধীন' };
function renderReport() {
  $('#report').innerHTML = '<h2>ক্যাম্পেইন রিপোর্ট</h2><button class="alt mb-3" data-csv="mine">CSV ডাউনলোড</button>' + (camps0.map(c => {
    const r = c.results || [], ans = r.filter(good), v = c.type === 'voice', secs = ans.reduce((s, x) => s + (+x.duration || 0), 0);
    const stat = (t, v) => `<div class="rounded-xl bg-slate-50 p-2 text-center"><b class="block text-lg">${v}</b><span class="text-xs">${t}</span></div>`;
    return `<div class="border rounded-2xl p-3 mb-3"><div class="flex justify-between gap-2"><b>${c.type === 'voice' ? 'ভয়েস কল' : 'SMS'} · ${day(c.created_at)}</b><span class="text-sm">${label[c.status] || c.status}</span></div>
    <p class="text-sm text-slate-500 break-words my-1">${esc(myVoices.find(x => x.name === c.message)?.title || c.message)}</p>
    <div class="grid grid-cols-3 gap-2 my-2">${stat('মোট নম্বর', c.total)}${stat('খরচ', taka(c.status === 'refunded' ? 0 : c.cost - (c.refunded || 0)))}${stat('ফেরত', taka(c.status === 'refunded' ? c.cost : c.refunded || 0))}${r.length ? stat(v ? 'ধরেছেন' : 'গেছে', ans.length) + stat(v ? 'ধরেননি' : 'যায়নি', r.length - ans.length) + (v ? stat('গড় শোনা (সেকেন্ড)', ans.length ? Math.round(secs / ans.length) : 0) : '') : ''}</div>
    ${r.length ? `<details class="mb-2"><summary class="cursor-pointer text-indigo-700">বিস্তারিত দেখুন</summary>${table(v ? ['নম্বর', 'ফল', 'সেকেন্ড'] : ['নম্বর', 'ফল'], r.map(x => [esc(x.phoneNumber), !v && x.status === 'rejected' ? 'বাতিল' : label[x.status] || esc(x.status), ...(v ? [+x.duration || 0] : [])]))}</details>` : ''}
    <div class="flex flex-wrap gap-2">${c.status === 'submitted' ? `<button class="btn" data-sync="${c.id}">রিপোর্ট আপডেট</button>` : ''}${r.length > ans.length ? `<button class="btn green" data-again="${c.id}">${v ? 'না ধরা নম্বরে আবার কল' : 'যাদের যায়নি তাদের আবার পাঠান'}</button>` : ''}${c.numbers ? `<button class="alt" data-reuse="${c.id}">এই তালিকায় আবার পাঠান</button>` : ''}</div></div>`;
  }).join('') || '<p>এখনো কোনো ক্যাম্পেইন নেই।</p>');
}
async function sync(id) {
  const { data: { session } } = await db.auth.getSession();
  const r = await fetch('/api/broadcast', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token }, body: JSON.stringify({ action: 'sync', id }) });
  return (await r.json()).message;
}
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
  if (cfg.headline) $('#headline').innerHTML = esc(cfg.headline).replace('আমার কথা', NAME);
  if (cfg.support) { }
  if (!me) return show('landing');
  show('dash');
  $('#who').innerHTML = `<span>${esc(me.name || me.email)}</span>${me.kyc === 'verified' ? badge : ''}${me.discount > 0 ? `<span class="text-xs rounded-full bg-amber-300 px-2 py-0.5">${+me.discount}% ছাড়</span>` : ''}`;
  $('#bal').textContent = taka(me.balance);
  $('#menuName').textContent = me.name || me.email; $('#menuBal').textContent = taka(me.balance);
  $('#vr').textContent = taka(rate('voice'));
  $('#sr').textContent = taka(rate('sms'));
  setPay();
  $('#kycState').textContent = me.kyc;
  $('#voiceSel').innerHTML = '<option value="">AI Voice (নিচে লিখুন)</option>' + cfg.voices.split(',').map(v => v.trim()).filter(Boolean).map(v => `<option>${esc(v)}</option>`).join('');
  $$('.send').forEach(preview);
  const mine = q => db.from(q).select('*').eq('user_id', me.id).order('id', { ascending: false }).limit(100);
  $('#payList').innerHTML = table(['তারিখ', 'TrxID', 'টাকা', 'Status'], ok(await mine('payments')).map(p => [day(p.created_at), esc(p.trx_id), taka(p.amount), p.status]));
  myVoices = (await db.from('voices').select('*').or(`user_id.eq.${me.id},demo.eq.true`).order('id', { ascending: false })).data?.filter(v => !v.deleted) || [];
  drawVoices();
  const newest = (await db.from('notices').select('id').order('id', { ascending: false }).limit(20)).data || [];
  const unread = newest.filter(n => n.id > seenId()).length;
  $('#bellCount').textContent = unread > 9 ? '9+' : unread;
  $('#bellCount').classList.toggle('hidden', !unread);
  latestNotice = newest[0]?.id || 0;
  if (unread && !popped) { popped = true; openNotices(); }
  camps0 = ok(await mine('campaigns'));
  renderReport();
  lists = ok(await db.from('contacts').select('*').order('id'));
  $$('.list').forEach(s => s.innerHTML = '<option value="">সেভ করা তালিকা</option>' + lists.map(l => `<option value="${l.id}">${esc(l.name)}</option>`).join(''));
  const camps = ok(await mine('campaigns')).filter(c => c.status !== 'refunded');
  const sum = (t, k) => camps.filter(c => !t || c.type === t).reduce((s, c) => s + Number(c[k]), 0);
  $('#ovStats').innerHTML = [['কল (নম্বর)', sum('voice', 'total')], ['SMS (নম্বর)', sum('sms', 'total')], ['মোট খরচ', taka(sum('', 'cost'))], ['ক্যাম্পেইন', camps.length]].map(x => `<div class="card">${x[0]}<div class="text-2xl font-bold">${x[1]}</div></div>`).join('') + '<p class="col-span-2 text-sm text-slate-500">সাম্প্রতিক সর্বোচ্চ ১০০টি ক্যাম্পেইনের হিসাব</p>';
  $('#notices').innerHTML = '<h2>নোটিফিকেশন</h2>' + table(['তারিখ', 'বার্তা'], ok(await db.from('notices').select('*').order('id', { ascending: false }).limit(20)).map(n => [day(n.created_at), esc(n.body)]));
  if (me.role === 'admin') { $('#adminTab').classList.remove('hidden'); await loadAdmin(); }
  else { $('#admin')?.remove(); $('#adminTab')?.remove(); }
}

async function loadAdmin() {
  for (const k of ['voice_rate', 'sms_rate', 'voices', 'refund_unanswered', 'demo_text', 'bkash_number', 'nagad_number', 'min_amount', 'pay_note', 'support', 'headline', 'voice_on', 'sms_on']) $('#rates')[k].value = cfg[k];
  const users = ok(await db.from('profiles').select('*').order('created_at', { ascending: false }));
  const email = Object.fromEntries(users.map(u => [u.id, esc(u.email)]));
  const pays = ok(await db.from('payments').select('*').eq('status', 'pending').order('id'));
  $('#aPay').innerHTML = table(['User', 'Method', 'TrxID', 'টাকা', ''], pays.map(p => [email[p.user_id], esc(p.method), esc(p.trx_id), taka(p.amount),
    `<button class="btn" data-pay="${p.id}" data-ok="1">Approve</button> <button class="alt" data-pay="${p.id}" data-ok="">Reject</button>`]));
  const today = t => new Date(t).toDateString() === new Date().toDateString();
  const paid = ok(await db.from('payments').select('*').eq('status', 'approved'));
  const sent = ok(await db.from('campaigns').select('*')).filter(c => c.status !== 'refunded');
  const total = (rows, k) => taka(rows.reduce((s, r) => s + Number(r[k]), 0));
  const owed = users.filter(u => u.role !== 'admin').reduce((s, u) => s + Number(u.balance), 0);
  const day0 = paid.filter(p => today(p.created_at)), sale0 = sent.filter(c => today(c.created_at));
  const payRows = l => table(['ইউজার', 'টাকা', 'TrxID', 'তারিখ'], l.map(p => [email[p.user_id], taka(p.amount), esc(p.trx_id), day(p.created_at)]));
  const campRows = l => table(['ইউজার', 'ধরন', 'নম্বর', 'খরচ', 'তারিখ'], l.slice(-100).reverse().map(c => [email[c.user_id], c.type, c.total, taka(c.cost), day(c.created_at)]));
  const cards = [['ইউজার', users.length, 'from-indigo-500 to-indigo-700', () => openSec(2)],
    ['ইউজারদের ব্যালেন্স', taka(owed), 'from-emerald-500 to-emerald-700', () => table(['ইউজার', 'ব্যালেন্স'], [...users].sort((x, y) => y.balance - x.balance).map(u => [esc(u.name || u.email), taka(u.balance)]))],
    ['পেন্ডিং রিচার্জ', pays.length, 'from-amber-500 to-orange-600', () => openSec(1)],
    ['আজকের রিচার্জ', total(day0, 'amount'), 'from-sky-500 to-blue-700', () => payRows(day0)],
    ['আজকের বিক্রি', total(sale0, 'cost'), 'from-fuchsia-500 to-purple-700', () => campRows(sale0)],
    ['মোট বিক্রি', total(sent, 'cost'), 'from-rose-500 to-red-700', () => campRows(sent)]];
  $('#stats').className = 'grid grid-cols-2 md:grid-cols-3 gap-3';
  $('#stats').innerHTML = '<div id="awaj" class="col-span-full"></div>' + cards.map((c, i) => `<button type="button" data-stat="${i}" class="text-left rounded-2xl p-4 text-white bg-gradient-to-br ${c[2]} shadow-lg active:scale-95 transition"><span class="block text-sm opacity-90 pointer-events-none">${c[0]}</span><b class="block text-2xl my-1 pointer-events-none">${c[1]}</b><span class="text-xs opacity-80 pointer-events-none">বিস্তারিত দেখুন ›</span></button>`).join('') + '<div id="statView" class="col-span-full card hidden overflow-x-auto"></div><button type="button" class="alt col-span-full" data-csv="users">ইউজার তালিকা ডাউনলোড</button><button type="button" class="alt col-span-full" data-csv="camps">ক্যাম্পেইন ডাউনলোড</button>';
  $$('[data-stat]').forEach(btn => btn.onclick = () => {
    const card = cards[btn.dataset.stat], html = card[3](), view = $('#statView');
    if (!html) return;
    view.innerHTML = `<h2>${card[0]}</h2>${html}`; view.classList.remove('hidden'); view.scrollIntoView?.({ behavior: 'smooth' });
  });
  showAwaj(owed);
  const all = (await db.from('voices').select('*').order('id', { ascending: false })).data?.filter(v => !v.deleted) || [];
  const vs = { approved: 'অনুমোদিত', pending: 'অপেক্ষমাণ', rejected: 'বাতিল' };
  $('#aVoice').innerHTML = '<button type="button" class="btn mb-3" id="voiceCheck">অনুমোদনের অবস্থা আপডেট</button>' + table(['ইউজার', 'নাম', 'অবস্থা', 'তারিখ', ''], all.map(v => [email[v.user_id], esc(v.title), vs[v.status] || esc(v.status), day(v.created_at), voiceButtons(v) + (v.user_id === me.id && v.status === 'approved' ? `<button type="button" class="alt text-sm" data-demo="${v.id}" data-on="${v.demo ? '' : 1}">${v.demo ? 'ডেমো বন্ধ' : 'ডেমো চালু'}</button>` : '')]));
  const inp = (c, v, ph) => `<input class="${c} border rounded p-1 w-24" type="number" step="0.01" value="${v ?? ''}" placeholder="${ph}">`;
  $('#aUsers').innerHTML = table(['ইউজার', 'ব্যালেন্স', '± টাকা', 'স্পেশাল ভয়েস রেট', 'স্পেশাল SMS রেট', 'ছাড় %', 'প্রতিষ্ঠান / NID', 'KYC', ''], users.map(u => [`<span>${esc(u.name)} ${u.kyc === 'verified' ? badge : ''}<br>${esc(u.phone)}<br>${email[u.id]}</span>`, taka(u.balance), inp('add', '', '0'), inp('v', u.voice_rate, 'global'), inp('s', u.sms_rate, 'global'), inp('disc', u.discount || '', '0'), `${esc(u.org_name)}<br>${esc(u.nid)}`,
    `<select class="k border rounded p-1">${['none', 'pending', 'verified', 'rejected'].map(k => `<option ${k === u.kyc ? 'selected' : ''}>${k}</option>`).join('')}</select>`, `<button type="button" class="alt" data-profile="${u.id}">প্রোফাইল</button> <button class="btn" data-user="${u.id}">Save</button> <button class="alt" data-block="${u.id}" data-to="${u.blocked ? '' : 1}">${u.blocked ? 'Unblock' : 'Block'}</button>` + (u.role === 'admin' ? '' : ` <button class="btn red" data-del="${u.id}">মুছুন</button>`)]));
  const camps = ok(await db.from('campaigns').select('*').order('id', { ascending: false }).limit(100));
  const missed = camps.flatMap(c => (c.results || []).filter(x => !good(x)).map(x => [email[c.user_id], esc(x.phoneNumber), label[x.status] || esc(x.status), day(c.created_at)]));
  $('#aCamp').innerHTML = `<button class="btn mb-3" data-syncall>সব রিপোর্ট আপডেট</button><h2>যেসব নম্বরে কল বা SMS যায়নি</h2>` + table(['User', 'নম্বর', 'ফল', 'তারিখ'], missed.slice(0, 200)) + '<h2 class="mt-5">সব ক্যাম্পেইন</h2>' + table(['User', 'ধরন', 'খরচ', 'Status', 'Ref', ''], camps.map(c => [email[c.user_id], c.type, taka(c.cost), c.status, esc(c.ref), c.status === 'refunded' ? '' : (c.status === 'submitted' ? `<button class="alt" data-check="${c.id}">Check</button> ` : '') + `<button class="alt" data-refund="${c.id}">Refund</button>`]));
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
  form.querySelector('.numfile').onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    const found = numbers((await file.text()).replace(/[\t ]+/g, ','));
    e.target.value = '';
    if (!found.length) return toast('এই ফাইলে কোনো সঠিক মোবাইল নম্বর নেই');
    form.elements.numbers.value = found.join(', '); preview(form); toast(`${found.length}টি নম্বর আনা হয়েছে`);
  };
  form.onsubmit = async e => {
    e.preventDefault();
    const list = numbers(form.numbers.value), btn = e.submitter;
    if (form.id === 'voice' && vmode === 'audio' && !form.elements.voice.value) return toast('আগে একটি অনুমোদিত ভয়েস বাছুন');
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
    ok(await db.rpc('set_discount', { p_user: d.user, p_disc: +val('.disc') || 0 }));
  } else if (d.block) {
    ok(await db.rpc('set_block', { p_user: d.block, p_block: !!d.to }));
  } else if (d.refund) {
    if (!confirm('মেইন সার্ভার-এ যাচাই করেছেন? Refund করবেন?')) return;
    ok(await db.rpc('refund_campaign', { p_id: +d.refund }));
  } else if (d.check) {
    const { data: { session } } = await db.auth.getSession();
    const r = await fetch('/api/broadcast', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token }, body: JSON.stringify({ action: 'sync', id: +d.check }) });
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
$('#rates').append($('#aVoice').closest('.card'));
$('#aVoice').insertAdjacentHTML('beforebegin', '<div class="rounded-2xl bg-emerald-50 p-3 mb-3"><b>নতুন ডেমো ভয়েস আপলোড</b><input id="demoVFile" type="file" accept="audio/*" class="in mt-2"><input id="demoVName" maxlength="60" placeholder="ভয়েসের নাম" class="in"><button type="button" id="demoVSend" class="btn green">আপলোড করুন</button></div>');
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

// রিপোর্ট, আবার কল ও নম্বর তালিকা
const openForm = (type, list, message) => {
  $$('.tab').forEach(t => t.classList.toggle('hidden', t.id !== type));
  const form = $('#' + type);
  form.elements.numbers.value = list.join(', ');
  const saved = type === 'voice' && [...$('#voiceSel').options].some(o => o.value === message);
  if (type === 'voice') { setVoice(saved ? 'audio' : 'ai'); $('#voiceSel').value = saved ? message : ''; }
  form.elements.message.value = saved ? '' : message || '';
  preview(form); form.scrollIntoView();
};
document.addEventListener('click', async e => {
  const d = e.target.dataset;
  if (d.sync) { e.target.disabled = true; toast(await sync(+d.sync)); await load(); }
  if (e.target.hasAttribute('data-syncall')) {
    e.target.disabled = true;
    const open = ok(await db.from('campaigns').select('id').eq('status', 'submitted').limit(30));
    for (const c of open) await sync(c.id);
    toast(`${open.length}টি যাচাই হয়েছে`); await load();
  }
  if (d.again || d.reuse) {
    const c = camps0.find(x => x.id == (d.again || d.reuse));
    const list = d.again ? c.results.filter(x => !good(x)).map(x => x.phoneNumber) : c.numbers;
    openForm(c.type, numbers(list.join(',')), c.message);
  }
  if (e.target.hasAttribute('data-save')) {
    const form = e.target.closest('form'), list = numbers(form.elements.numbers.value);
    if (!list.length) return toast('আগে নম্বর দিন');
    const name = prompt('তালিকার নাম');
    if (name) { ok(await db.from('contacts').insert({ name, numbers: list.join(',') })); toast('তালিকা সেভ হয়েছে'); await load(); }
  }
  // রিপোর্ট খুললে চলমান কল নিজে থেকে যাচাই হয়
  if (d.tab === 'report') {
    const open = camps0.filter(c => c.status === 'submitted').slice(0, 3);
    for (const c of open) await sync(c.id).catch(() => {});
    if (open.length) await load();
  }
});
$$('.list').forEach(s => s.onchange = () => {
  const l = lists.find(x => x.id == s.value), form = s.closest('form');
  if (l) { form.elements.numbers.value = l.numbers; preview(form); }
});

// স্ক্রল করলে ধীরে ভেসে ওঠে
if (window.IntersectionObserver) {
  const seen = new IntersectionObserver(list => list.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in-view'); seen.unobserve(x.target); setTimeout(() => x.target.classList.remove('rv', 'in-view'), 900); } }), { threshold: 0.1 });
  $$('#landing section h2, #landing .card, #landing .use, #landing section svg.w-full').forEach(el => { el.classList.add('rv'); seen.observe(el); });
}

async function showAwaj(owed) {
  const box = $('#awaj');
  box.innerHTML = '<div class="rounded-3xl p-5 bg-slate-900 text-white animate-pulse">মেইন সার্ভার ব্যালেন্স লোড হচ্ছে...</div>';
  let out;
  try {
    const { data: { session } } = await db.auth.getSession();
    const r = await fetch('/api/broadcast', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token }, body: JSON.stringify({ action: 'balance' }) });
    out = await r.json();
  } catch { out = { message: 'সংযোগ সমস্যা' }; }
  const has = out.balance !== undefined;
  const low = has && out.balance < owed;
  box.innerHTML = `<div class="relative overflow-hidden rounded-3xl p-5 text-white bg-gradient-to-br from-slate-900 via-indigo-950 to-emerald-900 shadow-xl">
    <div class="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-emerald-400/20"></div>
    <div class="flex justify-between items-center"><span class="text-sm text-slate-300 flex items-center gap-2"><i class="w-2.5 h-2.5 rounded-full ${has ? 'bg-emerald-400 animate-pulse' : 'bg-red-400'}"></i>মেইন সার্ভার ব্যালেন্স</span>
    <button type="button" id="awajAgain" class="relative w-10 h-10 rounded-full bg-white/15 text-xl" aria-label="আবার দেখুন">&#8635;</button></div>
    <b class="block text-4xl my-2 tabular-nums">${has ? taka(out.balance) : '—'}</b>
    <p class="inline-block text-sm rounded-full px-3 py-1 ${!has || low ? 'bg-amber-400 text-slate-900' : 'bg-white/10'}">${has ? (low ? 'ব্যালেন্স কম, মেইন সার্ভারে রিচার্জ করুন' : 'ব্যালেন্স পর্যাপ্ত আছে') : esc(out.message)}</p>
    <p class="text-xs text-slate-300 mt-3">ইউজারদের জমা ব্যালেন্স: ${taka(owed)}</p></div>`;
  $('#awajAgain').onclick = () => showAwaj(owed);
}

document.addEventListener('click', async e => {
  const id = e.target.dataset.del;
  if (!id) return;
  if (prompt('এই ইউজার, তার ব্যালেন্স ও সব হিসাব স্থায়ীভাবে মুছে যাবে। নিশ্চিত হলে DELETE লিখুন') !== 'DELETE') return;
  const { data: { session } } = await db.auth.getSession();
  const r = await fetch('/api/broadcast', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token }, body: JSON.stringify({ action: 'delete', id }) });
  toast((await r.json()).message); await load();
});


// অডিও আপলোড
$('#audioFile').onchange = e => {
  const file = e.target.files[0];
  if (!file) return;
  if (file.size > 3145728) { e.target.value = ''; return toast('৩ MB-এর ছোট অডিও দিন'); }
  $('#audioPrev').src = URL.createObjectURL(file);
  $('#audioTitle').value = file.name.replace(/\.[^.]+$/, '').slice(0, 60);
  $('#audioNew').classList.remove('hidden');
};
$('#audioSend').onclick = () => {
  const file = $('#audioFile').files[0], title = $('#audioTitle').value.trim(), btn = $('#audioSend');
  if (!file || !title) return toast('অডিও ও নাম দিন');
  btn.disabled = true;
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      if (await voiceApi({ action: 'voice-upload', title, ext: file.name.split('.').pop(), file: reader.result.split(',')[1] })) { $('#audioFile').value = ''; $('#audioNew').classList.add('hidden'); await load(); }
    } catch { toast('সংযোগ সমস্যা, আবার চেষ্টা করুন'); }
    btn.disabled = false;
  };
  reader.readAsDataURL(file);
};
document.addEventListener('click', async e => {
  if (e.target.dataset.vmode) setVoice(e.target.dataset.vmode);
  if (e.target.id === 'voiceCheck') { e.target.disabled = true; await voiceApi({ action: 'voice-refresh' }); await load(); }
});

let preview0;
document.addEventListener('click', async e => {
  const d = e.target.dataset;
  if (d.play) {
    preview0?.pause();
    preview0 = new Audio();
    const { data, error } = await db.storage.from('user-voices').createSignedUrl(d.play, 600);
    if (error) return toast('অডিও পাওয়া যায়নি');
    preview0.src = data.signedUrl;
    preview0.play().catch(() => toast('আবার চাপুন'));
  }
  if (d.vdel && confirm('অডিওটি মুছবেন?')) { ok(await db.rpc('delete_voice', { p_id: +d.vdel })); toast('মুছে ফেলা হয়েছে'); await load(); }
  if (d.demo) { ok(await db.rpc('set_demo', { p_id: +d.demo, p_on: !!d.on })); toast('Saved'); await load(); }
});
const NAME = '<span class="r">আ</span><span class="g">মার</span> <span class="r">ক</span><span class="g">থা</span>';
const paintName = () => { const t = $('#headline'); t.innerHTML = esc(t.textContent).replace('আমার কথা', NAME); };
paintName();

// ফুটারে ম্যাপ
if ($('#bdmap') && $('#footMap')) {
  const copy = $('#bdmap').cloneNode(true);
  copy.removeAttribute('id'); copy.classList.remove('rv', 'in-view');
  copy.innerHTML = copy.innerHTML.replace(/id="ar/g, 'id="far').replace(/href="#ar/g, 'href="#far');
  $('#footMap').append(copy);
}
document.addEventListener('click', e => {
  if (!e.target.hasAttribute('data-notices')) return;
  try { localStorage.setItem('seenNotice', latestNotice); } catch {}
  $('#bellCount').classList.add('hidden');
});

$('#demoVSend') && ($('#demoVSend').onclick = () => {
  const file = $('#demoVFile').files[0], title = $('#demoVName').value.trim(), btn = $('#demoVSend');
  if (!file || !title || file.size > 3145728) return toast('নাম ও ৩ MB-এর মধ্যে অডিও দিন');
  const reader = new FileReader();
  btn.disabled = true;
  reader.onload = async () => {
    try { if (await voiceApi({ action: 'voice-upload', title, ext: file.name.split('.').pop(), file: reader.result.split(',')[1] })) await load(); }
    catch { toast('সংযোগ সমস্যা'); }
    btn.disabled = false;
  };
  reader.readAsDataURL(file);
});

// পপআপ: নোটিফিকেশন ও প্রোফাইল
const popup = (title, html) => { $('#modalTitle').textContent = title; $('#modalBody').innerHTML = html; $('#modal').classList.remove('hidden'); };
async function openNotices() {
  const list = ok(await db.from('notices').select('*').order('id', { ascending: false }).limit(30));
  popup('নোটিফিকেশন', list.map((n, i) => `<div class="flex gap-3 rounded-2xl p-4 mb-3 ${i ? 'bg-slate-50' : 'bg-emerald-50 border-2 border-emerald-200'}"><span class="shrink-0 grid place-items-center w-10 h-10 rounded-full bg-emerald-600 text-white"><svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 16V10a6 6 0 0 1 12 0v6l2 2H4zM10 21h4"/></svg></span><div><p class="text-base font-medium break-words">${esc(n.body)}</p><p class="text-xs text-slate-500 mt-1">${day(n.created_at)}</p></div></div>`).join('') || '<p class="text-center text-slate-500 py-6">কোনো নোটিফিকেশন নেই</p>');
  try { localStorage.setItem('seenNotice', list[0]?.id || 0); } catch {}
  $('#bellCount').classList.add('hidden');
}
async function openProfile(id) {
  const u = id === 'me' ? me : ok(await db.from('profiles').select('*').eq('id', id).single());
  const camps = ok(await db.from('campaigns').select('*').eq('user_id', u.id).order('id', { ascending: false }).limit(200));
  const rows = camps.flatMap(c => {
    const list = c.results || (c.numbers || []).map(n => ({ phoneNumber: n, status: c.status }));
    const what = esc(myVoices.find(v => v.name === c.message)?.title || c.message);
    return (list.length ? list : [{ phoneNumber: c.total + 'টি নম্বর', status: c.status }]).map(x => [day(c.created_at), c.type === 'voice' ? 'কল' : 'SMS', esc(x.phoneNumber), `<span class="block max-w-[14rem] truncate" title="${what}">${what}</span>`, label[x.status] || esc(x.status)]);
  });
  const spent = camps.filter(c => c.status !== 'refunded').reduce((s, c) => s + c.cost - (c.refunded || 0), 0);
  popup(u.name || u.email, `<p class="flex items-center gap-2 font-bold">${esc(u.name)} ${u.kyc === 'verified' ? badge : ''}</p><p class="text-sm text-slate-600">${esc(u.phone)}<br>${esc(u.email)}</p>
    <div class="grid grid-cols-3 gap-2 my-3 text-center">${[['ব্যালেন্স', taka(u.balance)], ['ক্যাম্পেইন', camps.length], ['মোট খরচ', taka(spent)]].map(x => `<div class="rounded-xl bg-emerald-50 p-2"><span class="text-xs">${x[0]}</span><b class="block">${x[1]}</b></div>`).join('')}</div>
    <h2>পাঠানোর ইতিহাস</h2><input id="histFind" class="in" placeholder="নম্বর, লেখা বা তারিখ দিয়ে খুঁজুন"><div id="hist" class="overflow-x-auto">${table(['তারিখ ও সময়', 'ধরন', 'নম্বর', 'কী পাঠানো হলো', 'ফল'], rows.slice(0, 500))}</div><p class="text-xs text-slate-500 mt-2">সাম্প্রতিক ২০০টি ক্যাম্পেইন থেকে সর্বোচ্চ ৫০০টি সারি</p>`);
  $('#histFind').oninput = e => $$('#hist tr').slice(1).forEach(r => r.classList.toggle('hidden', !r.textContent.toLowerCase().includes(e.target.value.toLowerCase())));
}
document.addEventListener('click', e => {
  if (e.target.hasAttribute('data-notices')) { $('#menu').classList.remove('open'); openNotices(); }
  if (e.target.dataset.profile) { $('#menu').classList.remove('open'); openProfile(e.target.dataset.profile); }
  if (e.target.id === 'modal' || e.target.id === 'modalClose') $('#modal').classList.add('hidden');
  if (e.target.id !== 'burger' && !e.target.closest('#menu')) $('#menu').classList.remove('open');
});

// ডেমো ভয়েস play / pause
const speakBtn = $('#speak'), icons = { play: '<path d="M7 4l13 8-13 8z"/>', pause: '<path d="M7 4h4v16H7zM13 4h4v16h-4z"/>' };
const speakIcon = on => { speakBtn.innerHTML = `<svg class="w-6 h-6 inline-block" viewBox="0 0 24 24" fill="currentColor">${icons[on ? 'pause' : 'play']}</svg>`; speakBtn.setAttribute('aria-label', on ? 'থামান' : 'শুনুন'); };
let demo, talking = false;
speakBtn.onclick = () => {
  if (cfg?.demo_audio) {
    if (!demo || demo.dataset.url !== cfg.demo_audio) { demo = new Audio(cfg.demo_audio); demo.dataset.url = cfg.demo_audio; demo.onplay = () => speakIcon(true); demo.onpause = demo.onended = () => speakIcon(false); }
    return demo.paused ? demo.play().catch(() => toast('অডিও চালানো যায়নি')) : demo.pause();
  }
  if (!window.speechSynthesis) return toast('এই ব্রাউজারে ভয়েস ডেমো চলে না');
  if (talking) { talking = false; speechSynthesis.cancel(); return speakIcon(false); }
  const u = new SpeechSynthesisUtterance($('#demoText').value); u.lang = 'bn-BD'; u.onend = u.onerror = () => { talking = false; speakIcon(false); };
  talking = true; speakIcon(true); speechSynthesis.speak(u);
};
speakIcon(false);
