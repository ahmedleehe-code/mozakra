(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const LS = {
    get(k, d) { try { const v = localStorage.getItem('mz:' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('mz:' + k, JSON.stringify(v)); window.dispatchEvent(new CustomEvent('mz:save', { detail: k })); } catch (e) {} }
  };
  const norm = s => String(s || '').toLowerCase().replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[ؤئ]/g, 'ء');
  const DATA = window.MZ_DATA || { years: [], books: {} };
  const B = window.MZ_BASE || '/';
  const today = () => new Date().toISOString().slice(0, 10);

  // ---- theme + font ----
  const prefs = LS.get('prefs', { theme: 'day', size: 0 });
  const applyPrefs = () => {
    document.documentElement.dataset.theme = prefs.theme;
    document.documentElement.style.setProperty('--fs', (1 + prefs.size * 0.06).toFixed(2));
    const tb = $('[data-act="theme"] .lbl');
    if (tb) tb.textContent = ({ day: 'نهاري', night: 'ليلي', sepia: 'سيبيا' }[prefs.theme] || 'نهاري');
  };
  applyPrefs();
  const cycleTheme = () => { const o = ['day', 'night', 'sepia']; prefs.theme = o[(o.indexOf(prefs.theme) + 1) % o.length]; LS.set('prefs', prefs); applyPrefs(); };
  const bumpFont = d => { prefs.size = Math.max(-2, Math.min(4, prefs.size + d)); LS.set('prefs', prefs); applyPrefs(); };

  // ---- streak ----
  const markDay = () => { const d = LS.get('days', []); if (!d.includes(today())) { d.push(today()); LS.set('days', d.slice(-400)); } };
  const streakCount = () => {
    const days = LS.get('days', []).slice().sort();
    if (!days.length) return 0;
    let n = 0; const d = new Date();
    for (;;) {
      const k = d.toISOString().slice(0, 10);
      if (days.includes(k)) { n++; d.setDate(d.getDate() - 1); } else if (n === 0 && k === today()) { d.setDate(d.getDate() - 1); if (!days.includes(d.toISOString().slice(0, 10))) return 0; } else break;
      if (n > 400) break;
    }
    return n;
  };

  // ---- hero book ----
  const art = $('#heroArt'), hint = $('#openHint');
  if (art) {
    const setOpen = on => { document.body.classList.toggle('hero-open', on); if (hint) hint.textContent = on ? 'اقفل الكتاب' : 'افتح الكتاب'; };
    setTimeout(() => setOpen(true), 900);
    if (hint) hint.addEventListener('click', () => setOpen(!document.body.classList.contains('hero-open')));
    const cv = $('.bcover', art); if (cv) cv.addEventListener('click', () => setOpen(!document.body.classList.contains('hero-open')));
  }

  // ================= HOME =================
  const route = document.body.dataset.route || '';
  if (route === '/') {
    const welcome = $('#welcome'), hub = $('#hub');
    const year = () => LS.get('year', null);
    const yearObj = () => DATA.years.find(y => y.slug === year());

    const renderHub = () => {
      const y = yearObj(); if (!y) return;
      $('#myYear').textContent = '· ' + y.name;
      const st = $('#streak');
      const n = streakCount();
      st.innerHTML = n > 0 ? `<b>${n}</b> يوم متتابع 🔥` : 'ابدأ سلسلتك النهاردة';
      const last = LS.get('last', null);
      const slot = $('#resumeSlot');
      const done = LS.get('done', {});
      const book = last && DATA.books[last.b];
      if (book) {
        const total = book.ch.length;
        const doneN = (done[last.b] || []).length;
        const at = Math.max(doneN, Number(last.ch) || 1);
        const pct = Math.max(4, Math.round((at / total) * 100));
        slot.innerHTML = `<a class="resume-hero" href="${last.u}"><span class="rh-top"><small>كمل مذاكرة</small><b>${book.title}</b></span>
<span class="rh-bar"><i style="width:${pct}%"></i></span><span class="rh-meta">فصل ${at} من ${total} · ${pct}%</span>
<span class="rh-btn">كمل قراءة ${'<svg class="ic"><use href="#i-arrow"/></svg>'}</span></a>`;
      } else {
        const first = y.subjects.find(s => s.book);
        slot.innerHTML = first ? `<a class="resume-hero start" href="${first.book.url}"><span class="rh-top"><small>أول مذاكرة ليك</small><b>${first.book.title}</b></span><span class="rh-meta">${first.book.n} فصول · مذاكرة مركزة</span><span class="rh-btn">ابدأ قراءة</span></a>`
          : `<div class="resume-hero start"><span class="rh-top"><small>${y.name}</small><b>مفيش مذاكرة مكتوبة لصفك لسه</b></span><span class="rh-meta">اختار مادة من تحت وشوف حالتها</span></div>`;
      }
      $('#mySubjects').innerHTML = y.subjects.map(s => `<a class="scard" href="${s.url}" style="--tone:${s.tone}"><span class="sic"><svg class="ic" aria-hidden="true"><use href="#${s.motif}"/></svg></span><b>${s.name}</b><small>${s.book ? s.book.n + ' فصول' : 'قيد الإعداد'}</small></a>`).join('');
    };
    const showHub = () => { welcome.classList.add('hidden'); hub.classList.remove('hidden'); renderHub(); };
    const showWelcome = () => { hub.classList.add('hidden'); welcome.classList.remove('hidden'); window.scrollTo({ top: 0 }); };
    if (year()) showHub(); else showWelcome();

    $$('[data-pick]').forEach(b => b.addEventListener('click', () => {
      LS.set('year', b.dataset.pick);
      showHub(); window.scrollTo({ top: 0, behavior: 'smooth' });
    }));
    const more = $('#moreYears'); if (more) more.addEventListener('click', () => $('#allYears').classList.toggle('hidden'));
    const chg = $('#changeYear'); if (chg) chg.addEventListener('click', () => { LS.set('year', null); showWelcome(); });


    // smart search over the curriculum
    const form = $('#smartSearch'), q = $('#q'), res = $('#qres');
    // فهرس البحث: أسماء المواد والكتب علني، وفصول الكتب بتيجي من قاعدة البيانات للحساب المسجل بس
    let remote = [];
    const local = () => {
      const out = [];
      DATA.years.forEach(y => y.subjects.forEach(s => out.push({ u: s.url, t: s.name, b: s.name, y: y.name, x: '' })));
      Object.keys(DATA.books || {}).forEach(k => { const bk = DATA.books[k]; if (bk && bk.url) out.push({ u: bk.url, t: bk.title, b: bk.title, y: '', x: '' }); });
      return out;
    };
    const loadIdx = () => Promise.resolve(local().concat(remote));
    window.MZSearch = { setRemote: rows => { remote = Array.isArray(rows) ? rows : []; } };
    const run = async () => {
      const nq = norm(q.value).trim();
      if (nq.length < 2) { res.classList.add('hidden'); res.innerHTML = ''; return; }
      const data = await loadIdx();
      const words = nq.split(/\s+/);
      const hits = [];
      for (const it of data) {
        const hay = norm(it.t + ' ' + it.b + ' ' + it.y + ' ' + it.x);
        if (words.every(w => hay.includes(w))) hits.push(it);
        if (hits.length > 13) break;
      }
      res.innerHTML = hits.length ? hits.map(h => `<a href="${h.u}"><b>${h.t}</b><small>${h.b} · ${h.y}</small></a>`).join('')
        : `<p class="empty">مفيش نتيجة لـ «${q.value}». جرّب اسم المادة أو كلمة من الدرس.</p>`;
      res.classList.remove('hidden');
    };
    if (form) {
      let t; q.addEventListener('input', () => { clearTimeout(t); t = setTimeout(run, 130); });
      form.addEventListener('submit', e => { e.preventDefault(); run(); });
      document.addEventListener('click', e => { if (!form.contains(e.target)) res.classList.add('hidden'); });
      const q0 = new URLSearchParams(location.search).get('q');
      if (q0) { showHub(); q.value = q0; run(); }
    }
  }

  // ================= SUBJECT TABS =================
  if (route.startsWith('/subjects/')) {
    const tabs = $$('[role="tab"]');
    const show = name => {
      tabs.forEach(t => {
        const on = t.dataset.tab === name;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        const p = document.getElementById('tab-' + t.dataset.tab);
        if (p) p.hidden = !on;
      });
    };
    tabs.forEach(t => t.addEventListener('click', () => show(t.dataset.tab)));
    if (location.hash === '#sums') show('sums');
    if (location.hash === '#qs') show('qs');
  }

// ================= LAZY PDF (pdf.js) =================
  const loadPdfJs = () => new Promise((res, rej) => {
    if (window.pdfjsLib) return res(window.pdfjsLib);
    const s = document.createElement('script');
    s.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
    s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'; res(window.pdfjsLib); };
    s.onerror = rej;
    document.head.appendChild(s);
  });

  const hasSession = async () => {
    try { const { data } = await window.MZSB.auth.getSession(); return !!(data && data.session); } catch (e) { return false; }
  };

  $$('[data-pdf]').forEach(btn => btn.addEventListener('click', async () => {
    if (!(await hasSession())) {
      const gate = document.querySelector('[data-authopen]');
      if (gate) gate.click();
      return;
    }
    const card = btn.closest('.pdfcard');
    const box = card && card.querySelector('[data-pdfbox]');
    if (!box || box.dataset.loaded) return;
    box.dataset.loaded = '1';
    box.innerHTML = '<div class="pdfmsg">بنجهّز الكتاب…</div>';
    try {
      const lib = await loadPdfJs();
      const doc = await lib.getDocument(btn.dataset.pdf).promise;
      let n = 1;
      const cv = document.createElement('canvas');
      const nav = document.createElement('div');
      nav.className = 'pdfnav';
      nav.innerHTML = '<button type="button" class="btn s" data-pg="-1">السابق</button><span class="pdfcount"></span><button type="button" class="btn s" data-pg="1">التالي</button>';
      box.innerHTML = '';
      box.appendChild(cv);
      box.appendChild(nav);
      const draw = async () => {
        const page = await doc.getPage(n);
        const w = Math.min(box.clientWidth || 360, 900);
        const vp = page.getViewport({ scale: 1 });
        const scale = w / vp.width;
        const v = page.getViewport({ scale });
        cv.width = Math.floor(v.width); cv.height = Math.floor(v.height);
        await page.render({ canvasContext: cv.getContext('2d'), viewport: v }).promise;
        box.querySelector('.pdfcount').textContent = 'صفحة ' + n + ' من ' + doc.numPages;
      };
      nav.addEventListener('click', e => {
        const b = e.target.closest('[data-pg]');
        if (!b) return;
        n = Math.min(doc.numPages, Math.max(1, n + Number(b.dataset.pg)));
        draw();
      });
      await draw();
      btn.disabled = true;
      btn.textContent = 'الكتاب مفتوح تحت';
    } catch (err) {
      box.innerHTML = '<div class="pdfmsg">مش قادر أعرض الكتاب هنا. استخدم زرار «نزّل الـPDF» تحت.</div>';
    }
  }));

  // ================= READER =================
  const bm = route.match(/^\/books\/([^/]+)\//);
  const initReader = () => {
    const bm = (document.body.dataset.route || '').match(/^\/books\/([^/]+)\//);
    if (!bm) return;
    if (document.body.dataset.readerReady) return;
    const bookId = bm[1];
    const chs = $$('.ch');
    if (chs.length) {
      document.body.dataset.readerReady = '1';
      markDay();
      const marks = LS.get('bm', {}), notes = LS.get('notes', {}), done = LS.get('done', {}), quiz = LS.get('quiz', {});
      let cur = chs[0];
      const setCur = ch => {
        if (!ch || ch === cur) return;
        cur = ch;
        chs.forEach(c => c.classList.toggle('cur', c === ch));
        const sel = $('#tocJump'); if (sel) sel.value = ch.id;
        const nc = $('#noteCh'); if (nc) nc.textContent = 'فصل ' + ch.dataset.ch;
        renderNav();
      };
      const saveLast = () => LS.set('last', { u: B + route.replace(/^\/+/,'') + '#ch-' + cur.dataset.ch, t: ($('h1') || {}).textContent || 'مذاكرة', ch: cur.dataset.ch, b: bookId, d: today() });
      const nav = document.createElement('div'); nav.className = 'rnav hidden'; document.body.appendChild(nav);
      const renderNav = () => {
        const i = chs.indexOf(cur), prev = chs[i - 1], next = chs[i + 1];
        nav.innerHTML = `${prev ? `<button type="button" class="btn s" data-goto="${prev.id}">→ السابق</button>` : ''}<button type="button" class="btn g" data-goto="${next ? next.id : 'top'}">${next ? 'التالي ←' : 'خلصت المذاكرة'}</button>`;
      };
      const bmBtn = $('[data-act="bm"]');
      const paintBm = () => { if (bmBtn) { bmBtn.classList.toggle('on', marks[bookId] === cur.dataset.ch); const l = $('.lbl', bmBtn); if (l) l.textContent = marks[bookId] === cur.dataset.ch ? 'علامة ✓' : 'علامة'; } };
      const paintDone = () => $$('[data-act="done"]').forEach(b => { const on = (done[bookId] || []).includes(b.dataset.ch); b.textContent = on ? 'خلصت الفصل ✓' : 'علّم إنك خلصت الفصل'; b.classList.toggle('done', on); });

      $$('.q').forEach(qq => {
        const saved = quiz[qq.dataset.qid];
        if (saved !== undefined && saved !== null) {
          const b = $(`.opt[data-i="${saved}"]`, qq);
          if (b) { b.classList.add(+saved === +qq.dataset.a ? 'ok' : 'no'); qq.classList.add('answered'); }
          const w = $('.why', qq); if (w) w.hidden = false;
        }
      });
      document.addEventListener('click', e => {
        const opt = e.target.closest('.opt');
        if (opt) {
          const qq = opt.closest('.q'); if (!qq || qq.classList.contains('answered')) return;
          const i = +opt.dataset.i;
          opt.classList.add(i === +qq.dataset.a ? 'ok' : 'no');
          if (i !== +qq.dataset.a) { const r = $(`.opt[data-i="${qq.dataset.a}"]`, qq); if (r) r.classList.add('ok'); }
          qq.classList.add('answered'); const w = $('.why', qq); if (w) w.hidden = false;
          quiz[qq.dataset.qid] = i; LS.set('quiz', quiz); return;
        }
        const act = e.target.closest('[data-act]');
        if (act) {
          const a = act.dataset.act;
          if (a === 'reader') { document.body.classList.toggle('reading'); const on = document.body.classList.contains('reading'); const l = $('.lbl', act); if (l) l.textContent = on ? 'خروج' : 'قراءة'; nav.classList.toggle('hidden', !on); if (on) { setCur(cur); renderNav(); } return; }
          if (a === 'theme') return cycleTheme();
          if (a === 'plus') return bumpFont(1);
          if (a === 'minus') return bumpFont(-1);
          if (a === 'bm') { if (marks[bookId] === cur.dataset.ch) delete marks[bookId]; else marks[bookId] = cur.dataset.ch; LS.set('bm', marks); paintBm(); saveLast(); return; }
          if (a === 'note') { const nb = $('#noteBox'); nb.classList.toggle('hidden'); $('#noteCh').textContent = 'فصل ' + cur.dataset.ch; $('#noteText').value = notes[bookId + '#' + cur.dataset.ch] || ''; if (!nb.classList.contains('hidden')) { nb.scrollIntoView({ behavior: 'smooth', block: 'center' }); $('#noteText').focus(); } return; }
          if (a === 'done') { const arr = done[bookId] || (done[bookId] = []); const i = arr.indexOf(act.dataset.ch); if (i > -1) arr.splice(i, 1); else arr.push(act.dataset.ch); LS.set('done', done); paintDone(); saveLast(); return; }
        }
        const go = e.target.closest('[data-goto]');
        if (go) {
          const id = go.dataset.goto;
          if (id === 'top') { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
          const el = document.getElementById(id); if (el) { setCur(el); window.scrollTo({ top: el.offsetTop - 130, behavior: 'smooth' }); }
        }
      });
      const noteSave = $('#noteSave');
      if (noteSave) noteSave.addEventListener('click', () => {
        const k = bookId + '#' + cur.dataset.ch, v = $('#noteText').value.trim();
        if (v) notes[k] = v; else delete notes[k];
        LS.set('notes', notes); const m = $('#noteMsg'); m.hidden = false; setTimeout(() => { m.hidden = true; }, 2200);
      });
      const sel = $('#tocJump');
      if (sel) sel.addEventListener('change', () => { const el = document.getElementById(sel.value); if (el) { setCur(el); el.scrollIntoView({ behavior: 'smooth', block: 'start' }); } });

      // tap in the middle of the text hides the chrome
      const textArea = $('.book');
      if (textArea) textArea.addEventListener('click', e => {
        if (e.target.closest('a,button,select,input,textarea,label,.opt,.q')) return;
        document.body.classList.toggle('zen');
      });

      let raf = 0, lastSave = 0;
      const onScroll = () => {
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          const mid = window.scrollY + window.innerHeight * 0.35;
          let found = chs[0];
          for (const c of chs) if (c.offsetTop <= mid) found = c;
          setCur(found);
          const h = document.documentElement.scrollHeight - window.innerHeight;
          const bar = $('#pbar'); if (bar) bar.style.width = (h > 0 ? Math.min(1, window.scrollY / h) * 100 : 0).toFixed(1) + '%';
          if (Date.now() - lastSave > 1500) { lastSave = Date.now(); saveLast(); }
        });
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      chs[0].classList.add('cur');
      if (marks[bookId]) { const el = chs.find(c => c.dataset.ch === marks[bookId]); if (el) setCur(el); }
      paintBm(); paintDone(); renderNav();
      const hash = location.hash.match(/^#ch-(\d+)$/);
      if (hash) { const el = document.getElementById('ch-' + hash[1]); if (el) setCur(el); }
      saveLast();
    }
  };
  window.MZReader = { init: initReader };
  if (bm) initReader();

  // ---- التحديث: أي نسخة جديدة على السيرفر توصل للجهاز حتى لو فيه نسخة قديمة ----
  if ('serviceWorker' in navigator) {
    const VER = window.MZ_VER || '';
    navigator.serviceWorker.register(B + 'sw.js?v=' + VER, { updateViaCache: 'none' })
      .then(reg => { try { reg.update(); } catch (e) {} }).catch(() => {});
    let bounced = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (bounced) return; bounced = true;
      if (!VER || sessionStorage.getItem('mz:swreload') === VER) return;
      sessionStorage.setItem('mz:swreload', VER);
      location.reload();
    });
    // قارن نسخة الصفحة بالنسخة المنشورة؛ لو مختلفة امسح الكاش والـ SW وارجع حمّل
    fetch(B + 'version.json?t=' + Date.now(), { cache: 'no-store' })
      .then(r => (r && r.ok ? r.json() : null))
      .then(v => {
        if (!v || !v.ver || !VER || v.ver === VER) return;
        if (sessionStorage.getItem('mz:verreload') === v.ver) return;
        sessionStorage.setItem('mz:verreload', v.ver);
        (async () => {
          try { const ks = await caches.keys(); await Promise.all(ks.map(k => caches.delete(k))); } catch (e) {}
          try { const rs = await navigator.serviceWorker.getRegistrations(); await Promise.all(rs.map(r => r.unregister())); } catch (e) {}
          location.reload();
        })();
      }).catch(() => {});
  }
})();
