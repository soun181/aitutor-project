/* ============================================================
   AITUTOR — LESSON LOGIC
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  if (!Session.requireAuth()) return;

  const COLOR_VAR = { cyan: '#00e5ff', violet: '#9d6bff', mint: '#00ffa8', amber: '#ffb627' };
  const lessons = getLessons();
  const params = new URLSearchParams(location.search);
  const topicId = params.get('topic') || lessons[0].id;
  const lesson = lessons.find(l => l.id === topicId) || lessons[0];
  const lc = COLOR_VAR[lesson.color] || COLOR_VAR.cyan;

  qs('#page-title').textContent = `AITUTOR — ${lesson.title}`;

  /* ---------- Hero ---------- */
  qs('#lesson-hero-content').innerHTML = `
    <div class="lesson-breadcrumb"><a href="dashboard.html">დაფა</a> / <span>${escapeHtml(lesson.title)}</span></div>
    <div class="lesson-hero-top">
      <div class="lesson-hero-icon">${lesson.icon}</div>
      <div>
        <h1>${escapeHtml(lesson.title)}</h1>
        <div class="subtitle">${escapeHtml(lesson.subtitle)}</div>
      </div>
    </div>
    <p class="summary">${escapeHtml(lesson.summary)}</p>`;

  /* apply topic color across the lesson content areas */
  const styleTag = document.createElement('style');
  styleTag.textContent = `#lesson-hero-content, .lesson-sections, #demo-panel, #faq-accordion, .realworld-grid, .lesson-subnav { --lc-color: ${lc}; }`;
  document.head.appendChild(styleTag);

  /* ---------- Subnav ---------- */
  const subnavLinks = lesson.sections.map(s => `<a href="#sec-${s.id}">${escapeHtml(s.title)}</a>`).join('');
  qs('#lesson-subnav').innerHTML = subnavLinks + `<a href="#demo-section">დემო</a><a href="#faq-section">კითხვები</a><a href="#realworld-section">გამოყენება</a>`;

  /* ---------- Sections ---------- */
  const sectionsHtml = lesson.sections.map((s, i) => {
    const hasFormula = !!s.formula;
    const hasCode = !!s.code;
    return `
      <article class="lesson-section-block ${hasFormula || hasCode ? '' : 'no-formula'} reveal" id="sec-${s.id}">
        <div>
          <span class="idx">სექცია ${String(i + 1).padStart(2, '0')}</span>
          <h3>${escapeHtml(s.title)}</h3>
          <p class="body-text">${escapeHtml(s.body)}</p>
        </div>
        ${hasFormula ? `
        <div class="gradient-border">
          <div class="glass formula-card">
            <div class="formula-display">${escapeHtml(s.formula.tex)}</div>
            <ul class="formula-vars">
              ${s.formula.vars.map(v => `<li><b>${escapeHtml(v.sym)}</b><span>${escapeHtml(v.desc)}</span></li>`).join('')}
            </ul>
          </div>
        </div>` : ''}
        ${hasCode ? `
        <div class="glass code-card">
          <div class="code-card-head"><span>python</span><button class="btn btn-ghost btn-sm" data-copy-code>📋 კოპირება</button></div>
          <pre><code>${escapeHtml(s.code)}</code></pre>
        </div>` : ''}
      </article>`;
  }).join('');
  qs('#lesson-sections').innerHTML = sectionsHtml;

  qsa('[data-copy-code]').forEach(btn => btn.addEventListener('click', () => {
    const code = btn.closest('.code-card').querySelector('code').textContent;
    navigator.clipboard?.writeText(code).then(() => { toast('კოდი დაკოპირდა!', 'success'); });
  }));

  /* ---------- Demo panel ---------- */
  const demoPanel = qs('#demo-panel');
  if (lesson.demo && lesson.demo !== 'none' && Simulations[lesson.demo]) {
    qs('#demo-desc').textContent = {
      classification: 'დაამატე წერტილები ორ კლასში და უყურე, როგორ სწავლობს მოდელი გამყოფ ხაზს რეალურ დროში.',
      regression: 'დაამატე წერტილები და უყურე, როგორ ეძებს ალგორითმი საუკეთესოდ მორგებულ წრფეს.',
      clustering: 'გაუშვი K-means ალგორითმი ნაბიჯ-ნაბიჯ ან ავტომატურად და დააკვირდი, როგორ „სწავლობს" სტრუქტურას.',
      rl: 'გაუშვი ეპიზოდები და უყურე, როგორ სწავლობს აგენტი მიზნამდე მისვლის საუკეთესო გზას.'
    }[lesson.demo] || '';
    Simulations[lesson.demo](demoPanel);
  } else {
    qs('#demo-section').style.display = 'none';
  }

  /* ---------- FAQ ---------- */
  qs('#faq-accordion').innerHTML = lesson.faq.map((f, i) => `
    <div class="accordion-item ${i === 0 ? 'is-open' : ''}">
      <button class="accordion-trigger">${escapeHtml(f.q)}<span class="plus">+</span></button>
      <div class="accordion-panel"><div class="accordion-panel-inner">${escapeHtml(f.a)}</div></div>
    </div>`).join('');
  qsa('#faq-accordion .accordion-item').forEach(item => {
    const trigger = qs('.accordion-trigger', item);
    const p = qs('.accordion-panel', item);
    if (item.classList.contains('is-open')) p.style.maxHeight = p.scrollHeight + 'px';
    trigger.addEventListener('click', () => {
      const isOpen = item.classList.contains('is-open');
      qsa('#faq-accordion .accordion-item.is-open').forEach(other => { other.classList.remove('is-open'); qs('.accordion-panel', other).style.maxHeight = null; });
      if (!isOpen) { item.classList.add('is-open'); p.style.maxHeight = p.scrollHeight + 'px'; }
    });
  });

  /* ---------- Real world ---------- */
  qs('#realworld-grid').innerHTML = lesson.realWorld.map(r => `
    <div class="glass realworld-card reveal">
      <h4>${escapeHtml(r.name)}</h4>
      <p>${escapeHtml(r.desc)}</p>
    </div>`).join('');

  /* ---------- Quiz CTA ---------- */
  qs('#quiz-cta-link').href = `quiz.html?topic=${lesson.id}`;

  /* ---------- Progress ---------- */
  const user = Session.user;
  user.progress = user.progress || {};
  function persist() { Session.user = user; FakeAPI.updateUser(user); }
  if ((user.progress[lesson.id] || 0) < 20) { user.progress[lesson.id] = 20; persist(); }

  const markBtn = qs('#mark-complete-btn');
  if (user.progress[lesson.id] >= 100) {
    markBtn.textContent = 'დასრულებულია ✓';
    markBtn.disabled = true;
  }
  markBtn.addEventListener('click', () => {
    user.progress[lesson.id] = 100;
    persist();
    markBtn.textContent = 'დასრულებულია ✓';
    markBtn.disabled = true;
    confettiBurst(70);
    toast(`გილოცავ! „${lesson.title}" დასრულებულია.`, 'success');
  });

  /* ---------- Topic pager ---------- */
  const idx = lessons.findIndex(l => l.id === lesson.id);
  const prev = lessons[idx - 1], next = lessons[idx + 1];
  qs('#topic-pager').innerHTML = `
    ${prev ? `<a class="pager-link prev glass" href="lesson.html?topic=${prev.id}"><span class="dir">← წინა თემა</span><strong>${escapeHtml(prev.title)}</strong></a>` : '<span></span>'}
    ${next ? `<a class="pager-link next glass" href="lesson.html?topic=${next.id}"><span class="dir">შემდეგი თემა →</span><strong>${escapeHtml(next.title)}</strong></a>` : '<span></span>'}
  `;

  /* ---------- Reveal + scroll-spy for newly injected content ---------- */
  const revealEls = qsa('.reveal');
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('is-visible'); io.unobserve(entry.target); } });
  }, { threshold: 0.12 });
  revealEls.forEach(el => io.observe(el));

  const subnavAs = qsa('.lesson-subnav a');
  const spyTargets = [...lesson.sections.map(s => qs('#sec-' + s.id)), qs('#demo-section'), qs('#faq-section'), qs('#realworld-section')].filter(Boolean);
  const spy = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.id;
        subnavAs.forEach(a => a.classList.toggle('is-active', a.getAttribute('href') === '#' + id));
      }
    });
  }, { rootMargin: '-40% 0px -50% 0px' });
  spyTargets.forEach(t => spy.observe(t));
});
