'use strict';
// معادله‌ی صبح‌ها — step 2 after «چند صبح دیگه؟», a 4-minute interactive film in the same style.
// intro → part 1 → «did the number stay with you?» → part 2 → «how many months would your bucket last?» →
// part 3 → «would you give that hour?» → part 4 → «which voice was loudest?» → part 5 → time pick → form → success.

// ---- where the form goes (set before publishing) ----
// LEAD_API: an endpoint that accepts POST JSON { id, name, mobile, consent, website, summaries, source }.
// Empty = the form shows a polite "not open yet" message instead of sending anything.
const LEAD_API = 'https://nexa-net.app/external-leads/moadele-sobh';
const SOURCE = 'moadele-sobh';

const PARTS = ['media/p1.mp4?v=2', 'media/p2.mp4?v=2', 'media/p3.mp4?v=2', 'media/p4.mp4?v=2', 'media/p5.mp4?v=2'];
// the question shown after each part (the last part leads to the invitation)
const AFTER = ['q1', 'q2', 'q3', 'q4', 'cta'];
const Q1 = ['بله، توی فکرم موند', 'فقط یه حس عجیب بود'];
const Q3 = ['قطعاً می‌دادم', 'بستگی به کارش داشت'];
const Q4 = ['من فروشنده نیستم', 'من وقت ندارم', 'کسی رو نمی‌شناسم'];
const TIMES = ['امروز بعدازظهر', 'فردا عصر', 'یه روز دیگه'];

const $ = (s) => document.querySelector(s);
const vids = [$('#vA'), $('#vB')];
const stage = $('#stage'), shade = $('#shade'), mini = $('#mini');
const loading = $('#loading'), pausedHint = $('#paused'), muteBtn = $('#mute');
let phase = 'intro', part = 0, cur = 0, muted = false, busy = false, consent = true;
const ans = { q1: -1, months: 3, q3: -1, q4: -1, time: -1 };
let requestId = '', requestPayload = '', reference = '';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fa = (s) => String(s).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);
const video = () => vids[cur];
const other = () => vids[1 - cur];
const buzz = (p) => { try { if (!muted && navigator.vibrate) navigator.vibrate(p); } catch (e) { /* not supported */ } };
const prime = (v) => { try { const m = v.muted; v.muted = true; const p = v.play(); if (p && p.then) p.then(() => { v.pause(); v.muted = m; }).catch(() => { v.muted = m; }); } catch (e) { /* ignore */ } };
const goOn = () => { cur = 1 - cur; playPart(part + 1); };

// ---------- screens ----------
function render() {
  shade.classList.toggle('on', !['intro', 'play'].includes(phase));
  mini.classList.toggle('hidden', !(phase === 'play' && part >= 3));
  stage.classList.toggle('top', phase === 'form');
  $('#screen').classList.toggle('is-intro', phase === 'intro');
  muteBtn.classList.toggle('hidden', ['intro', 'form', 'success'].includes(phase));
  pausedHint.classList.add('hidden');
  if (phase === 'intro') {
    stage.innerHTML = `<div class="panel">
      <span class="eyebrow">قسمت دوم · بعد از «چند صبح دیگه؟»</span>
      <h1>معادله‌ی <b>صبح‌ها</b></h1>
      <p>یه حساب ساده، یه داستان، و جواب سه تا سؤالی که احتمالاً تو سرته. چهار دقیقه. صدای گوشی‌ات رو روشن کن.</p>
      <button class="primary" id="start" type="button">▶ ادامه‌ی ماجرا</button></div>`;
    $('#start').onclick = start;
  } else if (phase === 'q1') {
    stage.innerHTML = `<div class="panel"><span class="eyebrow">یه سؤال کوتاه</span>
      <h1>بعد از ویدیوی قبلی،<br>به <b>عددِ صبح‌هات</b> فکر کردی؟</h1>
      <div class="choices">${Q1.map((q, i) => `<button class="choice" data-i="${i}" type="button">${q}</button>`).join('')}</div>
      <div class="reply" id="reply"></div></div>`;
    stage.querySelectorAll('.choice').forEach((b) => (b.onclick = () => pickOne('q1', +b.dataset.i, 'هر دوش طبیعیه. بیا ببینیم چرا…')));
  } else if (phase === 'q2') {
    stage.innerHTML = `<div class="panel"><span class="eyebrow">سطلِ تو</span>
      <h1>اگه از فردا سر کار نری،<br>ذخیره‌ی سطلت <b>چند ماه</b> زندگی‌ت رو می‌چرخونه؟</h1>
      <div class="count"><b id="mN">${fa(ans.months)}</b><span>ماه</span></div>
      <input id="range" type="range" min="0" max="24" step="1" value="${ans.months}" aria-label="ماه">
      <button class="primary" id="go" type="button">همینه</button>
      <div class="verdict" id="out"></div></div>`;
    const r = $('#range');
    const upd = () => { ans.months = +r.value; $('#mN').textContent = fa(ans.months); r.style.setProperty('--p', `${100 - (ans.months / 24) * 100}%`); };
    r.oninput = () => { upd(); buzz(6); }; upd();
    $('#go').onclick = () => {
      $('#go').disabled = true; r.disabled = true; prime(other()); buzz([30, 60, 30]);
      $('#out').innerHTML = `<b>${ans.months ? `<i>${fa(ans.months)} ماه</i>، بعدش سطل خالیه.` : 'یعنی از همون ماهِ اول، سطل خالیه.'}</b><span>توقفِ زمان = توقفِ سطل</span>`;
      setTimeout(() => { if (phase === 'q2') goOn(); }, 3200);
    };
  } else if (phase === 'q3') {
    stage.innerHTML = `<div class="panel"><span class="eyebrow">فقط فرض کن…</span>
      <h1>اگه چنین قراردادی واقعی بود،<br>روزی <b>یه ساعتت</b> رو می‌دادی؟</h1>
      <div class="choices">${Q3.map((q, i) => `<button class="choice" data-i="${i}" type="button">${q}</button>`).join('')}</div>
      <div class="reply" id="reply"></div></div>`;
    stage.querySelectorAll('.choice').forEach((b) => (b.onclick = () => pickOne('q3', +b.dataset.i, +b.dataset.i ? 'حق داری. «کارش» دقیقاً همون چیزیه که باید ببینی.' : 'پس وقتش رو داشتی.')));
  } else if (phase === 'q4') {
    stage.innerHTML = `<div class="panel"><span class="eyebrow">راستش رو بگو</span>
      <h1>کدوم صدا تو سرت<br><b>بلندتر</b> بود؟</h1>
      <div class="cards three">${Q4.map((q, i) => `<button class="card" data-i="${i}" type="button">«${q}»</button>`).join('')}</div>
      <div class="reply" id="reply"></div></div>`;
    stage.querySelectorAll('.card').forEach((b) => (b.onclick = () => pickOne('q4', +b.dataset.i, 'همین رو تو گفت‌وگو رک بپرس.', '.card')));
  } else if (phase === 'cta') {
    stage.innerHTML = `<div class="panel"><span class="eyebrow">یه گپِ شفاف · بدون هیچ تعهدی</span>
      <h1>کِی برای یه گپِ<br><b>بیست دقیقه‌ای</b> وقتت آزادتره؟</h1>
      <div class="choices times">${TIMES.map((q, i) => `<button class="choice${ans.time === i ? ' picked' : ''}" data-i="${i}" type="button">${q}</button>`).join('')}</div>
      <button class="primary" id="yes" type="button" ${ans.time < 0 ? 'disabled' : ''}>برام بنویس، هماهنگ کنیم ←</button>
      <button class="ghost" id="share" type="button">برای کسی بفرستم که صبح‌هاش رو می‌شمره</button>
      <button class="ghost" id="again" type="button">دوباره از اول ببینم</button>
      <span class="note">درآمد تضمینی نیست · نتیجه به یادگیری و کار خودت بستگی داره</span></div>`;
    stage.querySelectorAll('.choice').forEach((b) => (b.onclick = () => {
      ans.time = +b.dataset.i; buzz(20);
      stage.querySelectorAll('.choice').forEach((x) => x.classList.toggle('picked', x === b));
      $('#yes').disabled = false;
    }));
    $('#yes').onclick = () => { phase = 'form'; render(); };
    $('#share').onclick = share;
    $('#again').onclick = restart;
  } else if (phase === 'form') {
    stage.innerHTML = `<form class="panel form" id="lead" novalidate>
      <div class="top-row"><span class="eyebrow">یک قدم تا گفت‌وگو · ${esc(TIMES[ans.time] || '')}</span><button type="button" class="link" id="back">بازگشت</button></div>
      <h1>اسمت و شماره‌ی موبایلت رو بنویس.</h1>
      <div class="trust"><span>بدون هزینه</span><span>بدون تعهد</span><span>فقط برای همین تماس</span></div>
      <label for="name">نام و نام خانوادگی</label>
      <input id="name" name="name" type="text" required minlength="2" maxlength="80" autocomplete="name" placeholder="نام تو">
      <label for="mobile">شماره موبایل</label>
      <input id="mobile" name="mobile" type="tel" inputmode="tel" autocomplete="tel" maxlength="18" required placeholder="0912 345 6789">
      <div class="trap" aria-hidden="true"><input id="website" tabindex="-1" autocomplete="off"></div>
      <p class="consent"><span>با زدن دکمه‌ی ثبت: موافقم از نام و شماره‌ام فقط برای هماهنگی همین گفت‌وگو استفاده شود.</span></p>
      <div class="err" id="err" role="alert"></div>
      <button class="primary" id="submit" type="submit" ${consent ? '' : 'disabled'}>ثبت درخواست گفت‌وگو</button>
      <span class="note">ثبت درخواست، تعهد به خرید یا همکاری نیست.</span></form>`;
    $('#back').onclick = () => { phase = 'cta'; render(); };
    $('#lead').onsubmit = submitForm;
    ['#name', '#mobile'].forEach((q) => $(q).addEventListener('focus', (e) => setTimeout(() => e.target.scrollIntoView({ block: 'center', behavior: 'smooth' }), 300)));
  } else if (phase === 'success') {
    stage.innerHTML = `<div class="panel success"><div class="mark">✓</div><h1>درخواستت ثبت شد.</h1>
      <p>ممنون از اعتمادت. برای ${esc(TIMES[ans.time] || 'زمانی که گفتی')} باهات هماهنگ می‌کنیم.</p>
      <span class="ref">کد پیگیری: <b dir="ltr">${esc(fa(reference))}</b></span></div>`;
  } else {
    stage.innerHTML = '';
  }
}

// one tap answers; a short reply shows, then the film goes on
function pickOne(key, i, reply, sel = '.choice') {
  if (ans[key] >= 0) return;
  ans[key] = i;
  stage.querySelectorAll(sel).forEach((b) => b.classList.toggle(+b.dataset.i === i ? 'picked' : 'dim', true));
  $('#reply').textContent = reply;
  buzz([30, 80, 30]);
  prime(other());
  const at = phase;
  setTimeout(() => { if (phase === at) goOn(); }, 2400);
}

// ---------- film ----------
function load(el, i) {
  if (!PARTS[i] || el.dataset.part === String(i)) return;
  el.dataset.part = String(i);
  el.src = PARTS[i];
  el.preload = 'auto';
  el.muted = muted;
  el.load();
}
function playPart(i) {
  part = i;
  const v = video();
  load(v, i);
  const old = vids.find((x) => x !== v);
  v.classList.remove('hidden');
  v.style.zIndex = '2'; old.style.zIndex = '1';
  const hideOld = () => { if (video() === v) old.classList.add('hidden'); };
  if (v.readyState >= 2 && !v.paused) hideOld(); else v.addEventListener('playing', hideOld, { once: true });
  setTimeout(hideOld, 1500);
  phase = 'play';
  render();
  v.play().catch(() => pausedHint.classList.remove('hidden'));
}
function next() { phase = AFTER[part]; render(); if (phase === 'cta') return; }
vids.forEach((v) => {
  v.addEventListener('ended', () => { if (v === video() && phase === 'play') next(); });
  v.addEventListener('timeupdate', () => { if (v === video() && v.currentTime > 2 && part + 1 < PARTS.length) load(other(), part + 1); });
  v.addEventListener('waiting', () => { if (v === video() && phase === 'play') loading.classList.remove('hidden'); });
  v.addEventListener('playing', () => { loading.classList.add('hidden'); pausedHint.classList.add('hidden'); });
  v.addEventListener('error', () => { if (v === video() && phase === 'play') { loading.classList.add('hidden'); toast('بارگذاری ویدئو کامل نشد. دوباره بزن تا ادامه پیدا کند.'); } });
});
$('#screen').addEventListener('click', (e) => {
  if (phase !== 'play' || e.target.closest('button')) return;
  const v = video();
  if (v.paused) { v.play().catch(() => {}); pausedHint.classList.add('hidden'); }
  else { v.pause(); pausedHint.classList.remove('hidden'); }
});
function toast(msg) {
  pausedHint.textContent = msg;
  pausedHint.classList.remove('hidden');
  setTimeout(() => { pausedHint.textContent = '▶ ادامه'; }, 4000);
}

// ---------- interactions ----------
function start() {
  // this tap unlocks sound for the whole film
  buzz([40]);
  load(other(), 1);
  prime(other());
  playPart(0);
}
async function share() {
  const data = { title: 'معادله‌ی صبح‌ها', text: 'یه حساب ساده درباره‌ی صبح‌هامون… چهار دقیقه.', url: location.href.split('#')[0] };
  try {
    if (navigator.share) { await navigator.share(data); return; }
    await navigator.clipboard.writeText(data.url);
    $('#share').textContent = 'لینک کپی شد ✓';
  } catch (e) { /* cancelled */ }
}
mini.addEventListener('click', (e) => { e.stopPropagation(); video().pause(); phase = 'cta'; render(); });
function restart() {
  cur = 0; ans.q1 = ans.q3 = ans.q4 = ans.time = -1; ans.months = 3;
  vids.forEach((v) => { v.pause(); v.removeAttribute('src'); delete v.dataset.part; v.load(); });
  load(other(), 1);
  playPart(0);
}
muteBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  muted = !muted;
  vids.forEach((v) => (v.muted = muted));
  muteBtn.textContent = muted ? '🔇' : '🔊';
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && phase === 'play') { video().pause(); pausedHint.classList.remove('hidden'); }
});

// ---------- form ----------
function makeRequestId() {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16)); b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
function normalize(s) {
  return s.replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/\D/g, '').replace(/^0098/, '0').replace(/^98/, '0');
}
async function submitForm(e) {
  e.preventDefault();
  if (busy || !consent) return;
  const err = $('#err'), submit = $('#submit');
  const name = $('#name').value.trim(), mobile = normalize($('#mobile').value);
  if (name.length < 2) { err.textContent = 'نامت رو کامل بنویس.'; $('#name').focus(); return; }
  if (!/^09\d{9}$/.test(mobile)) { err.textContent = 'شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود.'; $('#mobile').focus(); return; }
  if (!LEAD_API) { err.textContent = 'ثبت درخواست هنوز باز نشده؛ لطفاً از طریق کسی که این لینک رو فرستاده پیگیری کن.'; return; }
  busy = true; err.textContent = ''; submit.disabled = true; submit.textContent = 'در حال ثبت…';
  const summaries = [
    { title: 'زمانِ گپ', priority: TIMES[ans.time] || '—' },
    { title: 'ذخیره‌ی سطل', priority: `${fa(ans.months)} ماه` },
  ];
  if (ans.q1 >= 0) summaries.push({ title: 'به عدد صبح‌ها فکر کرد؟', priority: Q1[ans.q1] });
  if (ans.q3 >= 0) summaries.push({ title: 'روزی یه ساعت؟', priority: Q3[ans.q3] });
  if (ans.q4 >= 0) summaries.push({ title: 'بلندترین صدا', priority: Q4[ans.q4] });
  summaries.push(...trailSummaries());
  const payload = JSON.stringify({ name, mobile, consent: true, summaries });
  if (payload !== requestPayload) { requestId = makeRequestId(); requestPayload = payload; }
  const controller = new AbortController(), timer = setTimeout(() => controller.abort(), 15000);
  try {
    let ref = (new URLSearchParams(location.search).get('ref') || '').trim();
    if (ref.length > 64) ref = '';   // the server refuses longer codes; send the answers without one
    const res = await fetch(LEAD_API, {
      method: 'POST', mode: 'cors', credentials: 'omit', headers: { 'Content-Type': 'application/json' }, signal: controller.signal,
      body: JSON.stringify({ id: requestId, name, mobile, consent: true, website: $('#website').value, summaries, source: SOURCE, ...(ref ? { referralCode: ref } : {}) }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) throw new Error(({ invalid: 'نام و شماره موبایل رو یه بار دیگه بررسی کن.', consent_required: 'برای ثبت، تیک موافقت رو بزن.', rate_limited: 'چند بار پشت‌سرهم تلاش شد؛ چند دقیقه دیگه دوباره امتحان کن.' })[data.error] || 'ثبت انجام نشد؛ دوباره تلاش کن.');
    reference = String(data.reference || requestId.slice(0, 8));
    phase = 'success'; render(); buzz([60, 80, 60]);
  } catch (x) {
    err.textContent = x.name === 'AbortError' ? 'ارتباط طول کشید؛ دوباره تلاش کن.' : x instanceof TypeError ? 'ارتباط برقرار نشد؛ دوباره تلاش کن.' : x.message || 'ارتباط برقرار نشد؛ دوباره تلاش کن.';
    submit.disabled = !consent; submit.textContent = 'ثبت درخواست گفت‌وگو';
  } finally { clearTimeout(timer); busy = false; }
}

render();
load(vids[0], 0);

// T203: every button the visitor taps before the form (labels only, never typed text) goes to NEXA with the answers
const TRAIL = [];
document.addEventListener('click', (e) => {
  const el = e.target && e.target.closest ? e.target.closest('button, a, [role="button"]') : null;
  if (!el || el.closest('form')) return;
  const t0 = (el.getAttribute('aria-label') || el.textContent || '').normalize('NFKC').replace(/[<>\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim(); const t = [...t0].slice(0, 30).join('');
  if (!t) return;
  const last = TRAIL[TRAIL.length - 1];
  if (last && last.t === t) last.n += 1; else TRAIL.push({ t, n: 1 });
}, true);
let trailSnap = null;
// up to 4 summaries of ≤160 characters; taken once, so a retry sends the same body
function trailSummaries() {
  if (trailSnap) return trailSnap;
  const parts = []; let cur = '';
  for (const x of TRAIL) {
    const w = x.n > 1 ? x.t + ' ×' + x.n : x.t;
    const next = cur ? cur + '، ' + w : w;
    if ([...next].length <= 160) { cur = next; continue; }
    parts.push(cur); cur = w;
    if (parts.length === 4) { cur = ''; break; }
  }
  if (cur) parts.push(cur);
  trailSnap = parts.map((p, i) => ({ title: 'کلیک‌ها ' + '۱۲۳۴'[i], priority: p }));
  return trailSnap;
}
