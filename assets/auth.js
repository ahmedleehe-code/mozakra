/* مذاكرة — الحساب والتزامن.
   القراءة والتصفح مفتوحين للجميع. الحساب بيتطلب بس لما الطالب يبدأ يذاكر
   (يحل سؤال، يعلّم فصل، يكتب ملاحظة) علشان نحفظ تقدمه ويرجع يكمّل من أي جهاز. */
(() => {
  const CFG = window.MZ_SUPABASE || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const B = window.MZ_BASE || '/';
  if (!CFG.url || !CFG.key || !window.supabase) return;

  const sb = window.supabase.createClient(CFG.url, CFG.key, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  window.MZSB = sb;

  const LS = {
    get(k, d) { try { const v = localStorage.getItem('mz:' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('mz:' + k, JSON.stringify(v)); } catch (e) {} }
  };
  const route = document.body.dataset.route || '';
  const onBookPage = () => (document.body.dataset.route || '').indexOf('/books/') === 0;
  const U = p => B + String(p || '/').replace(/^\/+/, '');
  const abs = p => location.origin + B.replace(/\/$/, '') + p;
  const here = () => location.origin + location.pathname + location.search;

  // ---------- elements ----------
  const sheet = $('#authSheet');
  const gate = $('#studyGate');
  const el = {
    title: $('#authTitle'), sub: $('#authSub'), google: $('#authGoogle'),
    email: $('#authEmail'), pass: $('#authPass'), submit: $('#authSubmit'),
    alt: $('#authAlt'), forgot: $('#authForgot'), msg: $('#authMsg'),
    who: $('#authWho'), whoMail: $('#authMail'), meta: $('#authMeta'), out: $('#authOut'), ownerLink: $('#authOwner'),
    verify: $('#authVerify'), resend: $('#authResend'), close: $('#authClose')
  };
  let mode = 'signin';

  const say = (t, kind = '') => {
    if (!el.msg) return;
    el.msg.textContent = t || '';
    el.msg.hidden = !t;
    el.msg.dataset.kind = kind;
  };
  const busy = on => { if (el.submit) { el.submit.disabled = on; el.submit.classList.toggle('busy', on); } };

  function paint() {
    if (!sheet) return;
    const signedIn = !!state.user;
    // الكلاس بيتحط على البطاقة الداخلية (.sheet) لأن الـ CSS بيقرأ منها
    const card = sheet.querySelector('.sheet') || sheet;
    card.classList.toggle('signed', signedIn);
    sheet.classList.toggle('signed', signedIn);
    // زر «احفظ تقدمك» مالوش لازمة بعد الدخول
    const saveBtn = document.getElementById('saveBtn');
    if (saveBtn) saveBtn.style.display = signedIn ? 'none' : '';
    const acctBtn = document.getElementById('acctBtn');
    if (acctBtn) acctBtn.setAttribute('aria-expanded', 'false');
    if (onBookPage()) document.body.classList.toggle('locked', !signedIn);
    if (signedIn) { sheet.classList.remove('forced'); if (el.close) el.close.hidden = false; }
    if (signedIn) {
      if (el.whoMail) el.whoMail.textContent = state.user.email || '';
      if (el.meta) {
        const prov = (state.user.app_metadata && state.user.app_metadata.provider) === 'google' ? 'جوجل' : 'إيميل';
        let joined = '';
        try { joined = new Date(state.user.created_at).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) {}
        el.meta.textContent = joined ? `${prov} · انضم ${joined}` : prov;
      }
      const unverified = !state.user.email_confirmed_at && state.user.app_metadata?.provider === 'email';
      if (el.verify) el.verify.hidden = !unverified;
      if (el.ownerLink) el.ownerLink.hidden = !state.owner;
      const lbl = document.getElementById('acctLbl'); if (lbl) lbl.textContent = (state.user.email || '').split('@')[0].slice(0, 10) || 'حسابي';
      const dot = document.getElementById('acctDot'); if (dot) dot.classList.add('on');
      return;
    }
    if (el.verify) el.verify.hidden = true;
    if (el.ownerLink) el.ownerLink.hidden = true;
    // الشريحة ترجع لحالتها الافتراضية أول ما الحساب يخرج
    const lbl0 = document.getElementById('acctLbl'); if (lbl0) lbl0.textContent = 'حسابي';
    const dot0 = document.getElementById('acctDot'); if (dot0) dot0.classList.remove('on');
    if (el.whoMail) el.whoMail.textContent = '';
    if (el.meta) el.meta.textContent = '';
    const t = {
      signin: ['ادخل على حسابك', 'سجّل دخولك علشان تكمّل من المكان اللي وقفت عنده.'],
      signup: ['اعمل حساب', 'إيميل وكلمة سر بس. تقدمك هيتحفظ ويبقى معاك على أي موبايل.'],
      reset: ['نسيت كلمة السر', 'اكتب إيميلك وهنبعتلك لينك تعمل بيه كلمة سر جديدة.'],
      newpass: ['كلمة سر جديدة', 'اكتب كلمة السر الجديدة مرتين.']
    }[mode] || ['ادخل على حسابك', ''];
    if (el.title) el.title.textContent = t[0];
    if (el.sub) el.sub.textContent = t[1];
    if (el.pass) el.pass.hidden = mode === 'reset';
    if (el.google) el.google.hidden = mode === 'reset' || mode === 'newpass';
    if (el.forgot) el.forgot.hidden = mode !== 'signin';
    if (el.email) el.email.hidden = mode === 'newpass';
    if (el.submit) el.submit.textContent = mode === 'signup' ? 'اعمل حساب' : mode === 'reset' ? 'ابعت لينك الاستعادة' : mode === 'newpass' ? 'احفظ كلمة السر' : 'دخول';
    if (el.alt) el.alt.textContent = mode === 'signup' ? 'عندك حساب؟ ادخل' : mode === 'reset' ? 'رجوع للدخول' : mode === 'newpass' ? 'بعدين' : 'معندكش حساب؟ اعمل واحد';
    if (el.email) el.email.value = el.email.value || '';
  }

  const state = { user: null, owner: false };

  function open(next) {
    if (!sheet) return;
    if (next) mode = next;
    say('');
    paint();
    sheet.classList.remove('hidden');
    document.body.classList.add('sheet-open');
    const ab = document.getElementById('acctBtn'); if (ab) ab.setAttribute('aria-expanded', 'true');
    const f = mode === 'signup' ? el.email : el.email;
    if (f && !state.user) setTimeout(() => f.focus(), 120);
  }
  function close() {
    if (!sheet) return;
    sheet.classList.add('hidden');
    document.body.classList.remove('sheet-open');
    const b = document.getElementById('acctBtn'); if (b) b.setAttribute('aria-expanded', 'false');
  }

  if (sheet) {
    if (el.close) el.close.addEventListener('click', close);
    sheet.addEventListener('click', e => { if (e.target === sheet && !document.body.classList.contains('locked')) close(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !sheet.classList.contains('hidden') && !document.body.classList.contains('locked')) close(); });
    if (el.alt) el.alt.addEventListener('click', () => { mode = mode === 'signup' ? 'signin' : 'signup'; say(''); paint(); });
    if (el.forgot) el.forgot.addEventListener('click', () => { mode = 'reset'; say(''); paint(); });
  }

  // ---------- owner check ----------
  async function checkOwner() {
    if (!state.user) { state.owner = false; return; }
    try {
      const { data } = await sb.from('owners').select('user_id').eq('user_id', state.user.id).maybeSingle();
      state.owner = !!data;
    } catch (e) { state.owner = false; }
  }

  // ---------- progress sync ----------
  const BOOK_KEYS = ['done', 'quiz', 'notes', 'bm'];
  const localBooks = () => {
    const ids = new Set();
    const done = LS.get('done', {}), quiz = LS.get('quiz', {}), notes = LS.get('notes', {}), bm = LS.get('bm', {});
    Object.keys(done).forEach(k => ids.add(k));
    Object.keys(bm).forEach(k => ids.add(k));
    Object.keys(notes).forEach(k => { const i = k.indexOf('#'); if (i > 0) ids.add(k.slice(0, i)); });
    Object.keys(quiz).forEach(k => { const m = k.match(/^(.*)-\d+-\d+$/); if (m) ids.add(m[1]); });
    return [...ids].filter(Boolean);
  };
  const packBook = id => {
    const done = LS.get('done', {})[id] || [];
    const bm = LS.get('bm', {})[id];
    const quiz = {}, notes = {};
    const q = LS.get('quiz', {}), n = LS.get('notes', {});
    Object.keys(q).forEach(k => { if (k.indexOf(id + '-') === 0) quiz[k] = q[k]; });
    Object.keys(n).forEach(k => { if (k.indexOf(id + '#') === 0) notes[k] = n[k]; });
    return { done, quiz, notes, bm: bm === undefined ? null : bm };
  };
  const packApp = () => ({ year: LS.get('year', null), days: LS.get('days', []), last: LS.get('last', null) });

  function applyMerged(rows) {
    const done = {}, quiz = {}, notes = {}, bm = {};
    let app = null;
    for (const r of rows) {
      if (r.book_id === '_app') { app = r.data || {}; continue; }
      const d = r.data || {};
      if (Array.isArray(d.done) && d.done.length) done[r.book_id] = d.done;
      if (d.quiz && Object.keys(d.quiz).length) Object.assign(quiz, d.quiz);
      if (d.notes && Object.keys(d.notes).length) Object.assign(notes, d.notes);
      if (d.bm) bm[r.book_id] = d.bm;
    }
    // المحلي يفوز في التعارض، والسيرفر يزوّد اللي مش موجود
    const merge = (key, remote, local) => {
      const out = { ...remote };
      Object.keys(local).forEach(k => {
        if (key === 'done') out[k] = [...new Set([...(out[k] || []), ...local[k]])];
        else if (typeof local[k] === 'object' && local[k]) out[k] = { ...(out[k] || {}), ...local[k] };
        else out[k] = local[k];
      });
      return out;
    };
    const ldone = LS.get('done', {}), lquiz = LS.get('quiz', {}), lnotes = LS.get('notes', {}), lbm = LS.get('bm', {});
    LS.set('done', merge('done', done, ldone));
    LS.set('quiz', merge('quiz', quiz, lquiz));
    LS.set('notes', merge('notes', notes, lnotes));
    LS.set('bm', merge('bm', bm, lbm));
    if (app) {
      if (!LS.get('year', null) && app.year) LS.set('year', app.year);
      const days = [...new Set([...(LS.get('days', []) || []), ...((app.days) || [])])].sort().slice(-400);
      if (days.length) LS.set('days', days);
      const l = LS.get('last', null), r = app.last;
      if (r && (!l || String(r.d || '') > String(l.d || ''))) LS.set('last', r);
    }
  }

  let pushT = 0, pulling = false;
  async function pull(showMerge) {
    if (!state.user) return;
    pulling = true;
    try {
      const { data, error } = await sb.from('progress').select('book_id,data').eq('user_id', state.user.id);
      if (error) throw error;
      const rows = data || [];
      const hadLocal = localBooks().length > 0 || LS.get('days', []).length > 0;
      applyMerged(rows);
      await push(true);
      if (showMerge && hadLocal && rows.length) say('تم دمج اللي ذاكرته على الجهاز مع حسابك.', 'ok');
    } catch (e) {
      say('مش قادرين نوصل للسيرفر دلوقتي. تقدمك محفوظ على الجهاز وهنحاول تاني.', 'warn');
    } finally { pulling = false; }
  }

  async function push(now) {
    if (!state.user) return;
    const rows = localBooks().map(id => ({ user_id: state.user.id, book_id: id, data: packBook(id), updated_at: new Date().toISOString() }));
    rows.push({ user_id: state.user.id, book_id: '_app', data: packApp(), updated_at: new Date().toISOString() });
    try {
      const { error } = await sb.from('progress').upsert(rows, { onConflict: 'user_id,book_id' });
      if (error) throw error;
    } catch (e) { /* يتحاول تاني في التغيير اللي بعده */ }
  }
  const schedulePush = () => {
    if (!state.user || pulling) return;
    clearTimeout(pushT);
    pushT = setTimeout(() => push(), 1400);
  };
  window.addEventListener('mz:save', schedulePush);
  window.addEventListener('pagehide', () => { if (state.user) push(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && state.user) push(); });

  // ---------- actions ----------
  if (el.google) el.google.addEventListener('click', async () => {
    say('');
    const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: here() } });
    if (error) say('تسجيل الدخول بجوجل مش شغال دلوقتي. جرّب الإيميل.', 'warn');
  });

  const validEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  async function submit() {
    if (!el.email) return;
    const email = el.email.value.trim();
    const pass = el.pass ? el.pass.value : '';
    if (mode !== 'newpass' && !validEmail(email)) return say('اكتب إيميل صحيح.', 'warn');
    if (mode !== 'reset' && pass.length < 6) return say('كلمة السر لازم 6 حروف أو أرقام على الأقل.', 'warn');
    busy(true); say('');
    try {
      if (mode === 'newpass') {
        const { error } = await sb.auth.updateUser({ password: pass });
        if (error) throw error;
        mode = 'signin'; paint(); say('اتحفظت. ادخل بكلمة السر الجديدة.', 'ok');
        return;
      }
      if (mode === 'signup') {
        const { data, error } = await sb.auth.signUp({ email, password: pass, options: { emailRedirectTo: here() } });
        if (error) throw error;
        if (data.session) { close(); }
        else { mode = 'signin'; paint(); say('بعتنالك لينك تأكيد على بريدك. افتحه علشان الحساب يشتغل، وبعدها ادخل بكلمة السر.', 'ok'); }
      } else if (mode === 'reset') {
        const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: here() });
        if (error) throw error;
        say('لو الإيميل ده متسجل عندنا، هيوصلك لينك تعمل بيه كلمة سر جديدة. بص في السبام كمان.', 'ok');
      } else {
        const { error } = await sb.auth.signInWithPassword({ email, password: pass });
        if (error) throw error;
        close();
      }
    } catch (e) {
      const m = String(e && e.message || '');
      if (/Invalid login credentials/i.test(m)) say('الإيميل أو كلمة السر مش مظبوطين.', 'warn');
      else if (/Email not confirmed/i.test(m)) say('لازم تأكد بريدك الأول من اللينك اللي بعتناه.', 'warn');
      else if (/already registered/i.test(m)) say('الإيميل ده متسجل قبل كده. جرّب تدخل.', 'warn');
      else if (/rate limit|too many/i.test(m)) say('محاولات كتير في وقت قصير. استنى شوية وجرّب تاني.', 'warn');
      else say('حصلت مشكلة. جرّب تاني بعد لحظات.', 'warn');
    } finally { busy(false); }
  }
  if (el.submit) el.submit.addEventListener('click', submit);
  if (el.pass) el.pass.addEventListener('keydown', e => { if (e.key === 'Enter') submit(); });
  if (el.email) el.email.addEventListener('keydown', e => { if (e.key === 'Enter' && mode === 'reset') submit(); });
  if (el.resend) el.resend.addEventListener('click', async () => {
    if (!state.user) return;
    const { error } = await sb.auth.resend({ type: 'signup', email: state.user.email, options: { emailRedirectTo: here() } });
    say(error ? 'مش قادرين نبعت دلوقتي. جرّب بعد شوية.' : 'بعتنالك لينك تأكيد تاني.', error ? 'warn' : 'ok');
  });
  if (el.out) el.out.addEventListener('click', async () => {
    await sb.auth.signOut();
    state.user = null; state.owner = false;
    say('خرجت من حسابك. تقدمك على الجهاز زي ما هو.');
    paint();
  });

  // nav button
  $$('[data-authopen]').forEach(b => b.addEventListener('click', e => {
    if (state.user && b.dataset.authopen !== 'account') { e.preventDefault(); open('signin'); return; }
    open(b.dataset.authopen || 'signin');
  }));

  // ---------- reading needs an account; browsing stays open ----------
  const forceOpen = () => {
    if (!sheet || state.user) return;
    document.body.classList.add('locked');
    mode = 'signup'; paint();
    sheet.classList.add('forced');
    sheet.classList.remove('hidden');
    document.body.classList.add('sheet-open');
    if (el.close) el.close.hidden = true;
  };

  // أي طريق للقراءة (كارت «كمل قراءة»، نتيجة بحث، تاب الكتاب، رابط مباشر أو من التاريخ)
  // بيتقفل على الشيت طالما مفيش حساب — على كل الصفحات مش صفحة المادة بس
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href*="/books/"]');
    if (!a || state.user) return;
    e.preventDefault();
    open('signup');
  }, true);

  // a book page is reading: signed-out visitors get the sheet over the content
  const isBookPage = route.indexOf('/books/') === 0;

  // ---------- content from the database (RLS: no session, no rows) ----------
  const subjOf = id => {
    const D = window.MZ_DATA || { years: [] };
    for (const y of D.years) for (const sb of y.subjects) if (sb.url && sb.url.indexOf('/subjects/' + id) > -1) return sb;
    return { name: '', yearName: '', url: U('/subjects/' + id + '/') };
  };
  async function fetchBook(id) {
    const { data, error } = await sb.from('books').select('data').eq('id', id).maybeSingle();
    if (error || !data) return null;
    return data.data;
  }
  async function renderBook() {
    const host = document.getElementById('readerHost');
    if (!host || !state.user || host.dataset.done) return;
    const d = await fetchBook(host.dataset.book);
    if (!d) {
      host.innerHTML = '<div class="card"><p>مش قادرين نحمّل المذاكرة دلوقتي. جرّب تحديث الصفحة بعد لحظات.</p></div>';
      return;
    }
    host.innerHTML = window.MZRender.reader(d, subjOf(host.dataset.book));
    host.dataset.done = '1';
    document.body.classList.remove('locked');
    if (window.MZReader) window.MZReader.init();
  }
  async function renderSubjectPanels() {
    const id = (route.match(/^\/subjects\/([^/]+)/) || [])[1];
    if (!id || !state.user) return;
    const d = await fetchBook(id);
    if (!d || !window.MZRender) return;
    const subj = subjOf(id);
    const p = window.MZRender.panels(d, subj, id);
    const set = (name, html) => { const el = document.getElementById('tab-' + name); if (el) el.innerHTML = html; };
    set('books', p.books); set('qs', p.qs); set('sums', p.sums);
  }
  async function loadSearch() {
    if (!window.MZSearch || !state.user) return;
    const { data } = await sb.from('books').select('id,toc');
    const rows = [];
    (data || []).forEach(b => (b.toc || []).forEach(c => rows.push({ u: U('/books/' + b.id + '/#ch-' + c.n), t: c.t, b: '', y: '', x: '' })));
    window.MZSearch.setRemote(rows);
  }
  const loadContent = () => { renderBook().catch(() => {}); renderSubjectPanels().catch(() => {}); loadSearch().catch(() => {}); };

  // ---------- owner page ----------
  const ownerBox = $('#ownerApp');
  if (ownerBox) {
    const renderOwner = async () => {
      ownerBox.innerHTML = '<p class="tiny">بنحمّل…</p>';
      if (!state.user) {
        ownerBox.innerHTML = '<div class="card"><p>الصفحة دي لصاحب الموقع. سجّل دخولك الأول.</p><button type="button" class="btn p" data-authopen="signin">دخول</button></div>';
        $$('[data-authopen]', ownerBox).forEach(b => b.addEventListener('click', () => open('signin')));
        return;
      }
      await checkOwner();
      if (!state.owner) {
        ownerBox.innerHTML = '<div class="card"><p>الصفحة دي لصاحب الموقع بس. حسابك مسجل، بس مش من ضمن قائمة المالكين.</p></div>';
        return;
      }
      const { data, error } = await sb.rpc('owner_stats');
      if (error) { ownerBox.innerHTML = '<div class="card"><p>حصلت مشكلة في تحميل البيانات.</p></div>'; return; }
      const rows = data || [];
      const f = d => d ? new Date(d).toLocaleString('ar-EG', { dateStyle: 'short', timeStyle: 'short' }) : '—';
      ownerBox.innerHTML = `<div class="card"><p class="eyebrow">${rows.length} حساب مسجل</p>
<table class="otable"><thead><tr><th>الإيميل</th><th>الطريقة</th><th>انضم</th><th>آخر نشاط</th><th>كتب</th><th>آخر تحديث</th></tr></thead><tbody>
${rows.map(r => `<tr><td dir="ltr">${r.email || '—'}</td><td>${r.provider === 'google' ? 'جوجل' : 'إيميل'}</td><td>${f(r.joined)}</td><td>${f(r.last_active)}</td><td>${r.books}</td><td>${f(r.updated)}</td></tr>`).join('') || '<tr><td colspan="6">مفيش حسابات لسه.</td></tr>'}
</tbody></table></div>`;
    };
    renderOwner();
  }

  // ---------- boot ----------
  (async () => {
    const { data } = await sb.auth.getSession();
    state.user = data.session ? data.session.user : null;
    await checkOwner();
    paint();
    if (state.user) { pull(true); loadContent(); }
    else if (isBookPage) forceOpen();
    sb.auth.onAuthStateChange(async (evt, session) => {
      state.user = session ? session.user : null;
      await checkOwner();
      paint();
      if (evt === 'SIGNED_IN' && state.user) {
        sb.rpc('touch_last_active').catch(() => {});
        pull(true);
        loadContent();
        if (ownerBox) location.reload();
      }
      if (evt === 'PASSWORD_RECOVERY') { open('newpass'); say('اكتب كلمة السر الجديدة في الخانة اللي تحت.', 'ok'); }
      if (evt === 'SIGNED_OUT') {
        const host = document.getElementById('readerHost');
        if (host && host.dataset.done) { location.reload(); return; }
        if (isBookPage) forceOpen();
      }
    });
  })();
})();
