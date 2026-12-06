/* مذاكرة — رسم صفحات القراءة في المتصفح.
   نص المذاكرة مش موجود في أي ملف عام: بيتجاب من قاعدة البيانات بجلسة الحساب،
   وده الكود اللي بيحوّل الـ JSON لصفحة القراءة وصفحة المادة. */
window.MZRender = (() => {
  const B = window.MZ_BASE || '/';
  const U = (p = '/') => B + String(p).replace(/^\/+/, '');
  const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const ic = (id, cls = '') => `<svg class="ic ${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;

  const gate = (s) => `<div class="card gatecard"><p class="eyebrow">محتاج حساب</p>
<h2>المذاكرة دي للحسابات المسجلة</h2>
<p>اعمل حساب مجاني بالإيميل أو جوجل، وتقدمك في المذاكرة هيتحفظ ويتفتح من أي جهاز.</p>
<button type="button" class="btn p" data-authopen="signup">اعمل حساب أو ادخل</button></div>`;

  function chapterHtml(bookId, c) {
    return `<article class="ch" id="ch-${c.n}" data-ch="${c.n}">
<header class="chhead"><span class="chnum">${ic('i-book')} فصل ${c.n}</span><h2>${esc(c.title)}</h2></header>
<div class="prose">${c.body.map(p => `<p>${esc(p)}</p>`).join('')}</div>
<div class="sum" id="sum-${c.n}"><h3>${ic('i-check')} أهم النقاط</h3><ul>${c.points.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>
<div class="gloss"><h3>${ic('i-pen')} مصطلحات</h3><dl>${c.glossary.map(g => `<dt>${esc(g.t)}</dt><dd>${esc(g.d)}</dd>`).join('')}</dl></div>
<div class="quiz" id="quiz-${c.n}" data-quiz="${bookId}-${c.n}"><h3>${ic('i-quiz')} أسئلة سريعة</h3>
${c.quiz.map((q, qi) => `<div class="q" data-a="${q.a}" data-qid="${bookId}-${c.n}-${qi}"><p class="qt">${qi + 1}. ${esc(q.q)}</p>
<div class="opts">${q.o.map((o, oi) => `<button type="button" class="opt" data-i="${oi}">${esc(o)}</button>`).join('')}</div>
<p class="why" hidden>${esc(q.why)}</p></div>`).join('')}
</div>
<footer class="chfoot"><button class="btn g" type="button" data-act="done" data-ch="${c.n}">علّم إنك خلصت الفصل</button></footer>
</article>`;
  }

  function reader(d, subj) {
    const chapters = d.chapters || [];
    return `<header class="rhead"><a class="back" href="${subj.url}">${ic('i-arrow')} ${esc(subj.name)}</a><h1>${esc(d.title)}</h1><p class="tiny">${esc(subj.yearName)} · ${chapters.length} فصول · آخر تحديث ${esc(d.updated || '')}</p></header>
<div class="reader-bar" id="rbar">
<button type="button" data-act="reader" class="rb" title="وضع القراءة">${ic('i-book')}<span class="lbl">قراءة</span></button>
<button type="button" data-act="theme" class="rb" title="المظهر">${ic('i-lamp')}<span class="lbl">نهاري</span></button>
<button type="button" data-act="minus" class="rb" title="تصغير الخط">أ−</button>
<button type="button" data-act="plus" class="rb" title="تكبير الخط">أ+</button>
<button type="button" data-act="bm" class="rb" title="علامة مرجعية">${ic('i-bookmark')}<span class="lbl">علامة</span></button>
<button type="button" data-act="note" class="rb" title="ملاحظة">${ic('i-pencil')}<span class="lbl">ملاحظة</span></button>
<label class="jump">${ic('i-toc')}<select id="tocJump" aria-label="روح لفصل">${chapters.map(c => `<option value="ch-${c.n}">${c.n}. ${esc(c.title)}</option>`).join('')}</select></label>
</div>
<div class="pbar"><i id="pbar"></i></div>
<section id="noteBox" class="card hidden"><label for="noteText">ملاحظتك على <span id="noteCh">الفصل</span></label><textarea id="noteText" rows="4" placeholder="اكتب اللي محتاج تفتكره من الفصل ده"></textarea><button type="button" class="btn g" id="noteSave">احفظ الملاحظة</button><p class="tiny" id="noteMsg" hidden>اتحفظت على جهازك.</p></section>
<div class="book">${chapters.map(c => chapterHtml(d.id, c)).join('')}</div>
<p class="hint">${ic('i-book')} اضغط في نص الصفحة تخفي كل الأزرار، واضغط تاني ترجّعها.</p>`;
  }

  function panels(d, subj, bookId) {
    const chapters = d.chapters || [];
    const gq = Array.isArray(d.general) ? d.general : [];
    const books = `<div class="bookcard"><span class="thumb">${subj.cover || ''}</span>
<div class="bc-meta"><b>${esc(d.title)}</b><small>${esc(subj.yearName)} · ${chapters.length} فصول · مذاكرة مركزة</small></div>
<a class="btn p bc-btn" href="${U('/books/' + bookId + '/')}">${ic('i-book')} افتح الكتاب</a></div>`;
    const sums = `<div class="list">${chapters.map(c => `<a class="card row" href="${U('/books/' + bookId + '/#sum-' + c.n)}"><span class="num">${c.n}</span><span class="rmain"><b>ملخص: ${esc(c.title)}</b><small>${c.points.length} نقاط · ${c.glossary.length} مصطلحات</small></span></a>`).join('')}</div>`;
    const qs = `<div class="list">${chapters.map(c => `<a class="card row" href="${U('/books/' + bookId + '/#quiz-' + c.n)}"><span class="num q">${ic('i-quiz')}</span><span class="rmain"><b>أسئلة: ${esc(c.title)}</b><small>${c.quiz.length} أسئلة بإجاباتها</small></span></a>`).join('')}</div>
${gq.length ? `<h2>أسئلة عامة على المادة</h2><p class="note">${gq.length} أسئلة بتغطي الفصول التلاتة. جرّب تجاوب الأول، وبعدين افتح الإجابة.</p>
<div class="gqs">${gq.map((g, i) => `<details class="card gq"><summary><span class="gqn">${i + 1}</span><span>${esc(g.q)}</span></summary>
<ol class="gqopts" type="a">${g.o.map((o, oi) => `<li class="${oi === g.a ? 'right' : ''}">${esc(o)}${oi === g.a ? ' ✓' : ''}</li>`).join('')}</ol>
<p class="gqwhy">${esc(g.why)}</p></details>`).join('')}</div>` : ''}`;
    return { books, qs, sums };
  }

  return { gate, reader, panels, chapterHtml, esc, ic, U };
})();
