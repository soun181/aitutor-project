/* ============================================================
   AITUTOR — ADMIN LOGIC
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  if (!Session.requireAuth()) return;
  if (!Session.isLecturer()) {
    toast('წვდომა შეზღუდულია — ეს გვერდი მხოლოდ ლექტორისთვისაა', 'error');
    setTimeout(() => location.href = 'dashboard.html', 1200);
    return;
  }

  const COLOR_HEX = { cyan: '#00e5ff', violet: '#9d6bff', mint: '#00ffa8', amber: '#ffb627' };
  let lessons = getLessons();
  let editingId = null; // null => creating a new lesson

  /* ---------- Stats ---------- */
  function renderStats() {
    const users = Store.get('users', []);
    const students = users.filter(u => u.role !== 'lecturer');
    const allQuizzes = students.flatMap(u => u.quizHistory || []);
    const avgScore = allQuizzes.length
      ? Math.round(allQuizzes.reduce((s, h) => s + (h.score / h.total) * 100, 0) / allQuizzes.length)
      : 0;
    qs('#admin-stats').innerHTML = `
      <div class="glass stat-card"><b>${students.length}</b><span>რეგისტრირებული სტუდენტი</span></div>
      <div class="glass stat-card"><b>${lessons.length}</b><span>სასწავლო თემა</span></div>
      <div class="glass stat-card"><b>${allQuizzes.length}</b><span>ჩატარებული ქვიზი</span></div>
      <div class="glass stat-card"><b>${avgScore}%</b><span>საშუალო შედეგი</span></div>`;
  }

  /* ---------- Lessons grid ---------- */
  function renderLessonsGrid() {
    const grid = qs('#admin-lessons-grid');
    grid.innerHTML = lessons.sort((a, b) => a.order - b.order).map(l => `
      <div class="glass admin-lesson-card">
        <div class="top"><span class="icon">${l.icon}</span><h3>${escapeHtml(l.title)}</h3></div>
        <div class="meta">${l.sections.length} სექცია · ${l.faq.length} FAQ · დემო: ${l.demo}</div>
        <p class="text-muted" style="font-size:var(--fs-xs); min-height:2.6em;">${escapeHtml(l.summary.slice(0, 90))}…</p>
        <div class="actions">
          <button class="btn btn-ghost btn-sm" data-edit="${l.id}">✎ რედაქტირება</button>
        </div>
      </div>`).join('');
    qsa('[data-edit]', grid).forEach(btn => btn.addEventListener('click', () => openModal(btn.dataset.edit)));
  }

  /* ---------- Students table ---------- */
  function renderStudents() {
    const users = Store.get('users', []).filter(u => u.role !== 'lecturer');
    const tbody = qs('#students-table tbody');
    if (!users.length) { tbody.innerHTML = `<tr><td colspan="5" class="text-muted" style="text-align:center;">ჯერ არავინ დარეგისტრირებულა</td></tr>`; return; }
    tbody.innerHTML = users.map(u => {
      const progressVals = Object.values(u.progress || {});
      const avgProg = progressVals.length ? Math.round(progressVals.reduce((a, b) => a + b, 0) / progressVals.length) : 0;
      return `<tr>
        <td>${escapeHtml(u.firstName)} ${escapeHtml(u.lastName)}</td>
        <td>${escapeHtml(u.email)}</td>
        <td>${formatDate(u.createdAt)}</td>
        <td>${avgProg}%</td>
        <td>${(u.quizHistory || []).length}</td>
      </tr>`;
    }).join('');
  }

  renderStats(); renderLessonsGrid(); renderStudents();

  /* ================= MODAL ================= */
  const overlay = qs('#lesson-modal-overlay');
  const form = qs('#lesson-form');

  function openModal(id) {
    editingId = id || null;
    const l = id ? lessons.find(x => x.id === id) : {
      id: null, order: lessons.length + 1, title: '', subtitle: '', icon: '✨', color: 'cyan',
      demo: 'none', summary: '', sections: [], faq: [], realWorld: []
    };
    qs('#modal-title').textContent = id ? 'თემის რედაქტირება' : 'ახალი თემის დამატება';
    qs('#f-title').value = l.title;
    qs('#f-subtitle').value = l.subtitle;
    qs('#f-icon').value = l.icon;
    qs('#f-color').value = l.color;
    qs('#f-demo').value = l.demo;
    qs('#f-summary').value = l.summary;
    qs('#delete-lesson-btn').style.display = id ? 'inline-flex' : 'none';

    renderSectionsList(l.sections || []);
    renderFaqList(l.faq || []);
    renderRealworldList(l.realWorld || []);

    qsa('#modal-tabs .tab-btn').forEach((b, i) => b.classList.toggle('is-active', i === 0));
    qsa('.modal-panel').forEach(p => p.hidden = p.dataset.panel !== 'basic');

    overlay.classList.add('is-open');
  }
  function closeModal() { overlay.classList.remove('is-open'); }

  qs('#add-lesson-btn').addEventListener('click', () => openModal(null));
  qs('#close-modal-btn').addEventListener('click', closeModal);
  overlay.addEventListener('click', e => { if (e.target === overlay) closeModal(); });

  qsa('#modal-tabs .tab-btn').forEach(btn => btn.addEventListener('click', () => {
    qsa('#modal-tabs .tab-btn').forEach(b => b.classList.remove('is-active'));
    btn.classList.add('is-active');
    qsa('.modal-panel').forEach(p => p.hidden = p.dataset.panel !== btn.dataset.panel);
  }));

  /* ---------- Dynamic: sections ---------- */
  function renderSectionsList(sections) {
    const wrap = qs('#sections-list');
    wrap.innerHTML = sections.map((s, i) => sectionItemHtml(s, i)).join('');
    wireDynRemove(wrap);
  }
  function sectionItemHtml(s = {}, i) {
    const varsText = (s.formula?.vars || []).map(v => `${v.sym} | ${v.desc}`).join('\n');
    return `
      <div class="dyn-item" data-idx="${i}">
        <button type="button" class="remove-btn" data-remove>✕</button>
        <div class="field"><label>სექციის სათაური</label><input type="text" class="s-title" value="${escapeHtml(s.title || '')}"></div>
        <div class="field"><label>ტექსტი</label><textarea class="s-body" rows="3">${escapeHtml(s.body || '')}</textarea></div>
        <div class="field"><label>ფორმულა (არასავალდებულო)</label><input type="text" class="s-formula" value="${escapeHtml(s.formula?.tex || '')}" placeholder="მაგ: ŷ = w·x + b"></div>
        <div class="field"><label>ცვლადები (თითო ხაზზე: სიმბოლო | განმარტება)</label><textarea class="s-vars" rows="2">${escapeHtml(varsText)}</textarea></div>
        <div class="field"><label>კოდი (არასავალდებულო, python)</label><textarea class="s-code" rows="2">${escapeHtml(s.code || '')}</textarea></div>
      </div>`;
  }
  qs('#add-section-btn').addEventListener('click', () => {
    qs('#sections-list').insertAdjacentHTML('beforeend', sectionItemHtml({}, qsa('.dyn-item', qs('#sections-list')).length));
    wireDynRemove(qs('#sections-list'));
  });

  /* ---------- Dynamic: FAQ ---------- */
  function renderFaqList(faq) {
    const wrap = qs('#faq-list');
    wrap.innerHTML = faq.map((f, i) => faqItemHtml(f, i)).join('');
    wireDynRemove(wrap);
  }
  function faqItemHtml(f = {}, i) {
    return `
      <div class="dyn-item" data-idx="${i}">
        <button type="button" class="remove-btn" data-remove>✕</button>
        <div class="field"><label>კითხვა</label><input type="text" class="f-q" value="${escapeHtml(f.q || '')}"></div>
        <div class="field"><label>პასუხი</label><textarea class="f-a" rows="2">${escapeHtml(f.a || '')}</textarea></div>
      </div>`;
  }
  qs('#add-faq-btn').addEventListener('click', () => {
    qs('#faq-list').insertAdjacentHTML('beforeend', faqItemHtml({}, qsa('.dyn-item', qs('#faq-list')).length));
    wireDynRemove(qs('#faq-list'));
  });

  /* ---------- Dynamic: real world ---------- */
  function renderRealworldList(rw) {
    const wrap = qs('#realworld-list');
    wrap.innerHTML = rw.map((r, i) => rwItemHtml(r, i)).join('');
    wireDynRemove(wrap);
  }
  function rwItemHtml(r = {}, i) {
    return `
      <div class="dyn-item" data-idx="${i}">
        <button type="button" class="remove-btn" data-remove>✕</button>
        <div class="field"><label>დასახელება</label><input type="text" class="r-name" value="${escapeHtml(r.name || '')}"></div>
        <div class="field"><label>აღწერა</label><textarea class="r-desc" rows="2">${escapeHtml(r.desc || '')}</textarea></div>
      </div>`;
  }
  qs('#add-realworld-btn').addEventListener('click', () => {
    qs('#realworld-list').insertAdjacentHTML('beforeend', rwItemHtml({}, qsa('.dyn-item', qs('#realworld-list')).length));
    wireDynRemove(qs('#realworld-list'));
  });

  function wireDynRemove(wrap) {
    qsa('[data-remove]', wrap).forEach(btn => btn.onclick = () => btn.closest('.dyn-item').remove());
  }

  /* ---------- Save ---------- */
  form.addEventListener('submit', e => {
    e.preventDefault();
    const title = qs('#f-title').value.trim();
    const subtitle = qs('#f-subtitle').value.trim();
    if (!title || !subtitle) { toast('შეავსე სათაური და ქვესათაური', 'error'); return; }

    const sections = qsa('.dyn-item', qs('#sections-list')).map(item => {
      const tex = qs('.s-formula', item).value.trim();
      const varsRaw = qs('.s-vars', item).value.trim();
      const vars = varsRaw ? varsRaw.split('\n').map(line => {
        const [sym, ...rest] = line.split('|');
        return { sym: (sym || '').trim(), desc: rest.join('|').trim() };
      }).filter(v => v.sym) : [];
      const code = qs('.s-code', item).value.trim();
      const sec = { id: 's_' + Math.random().toString(36).slice(2, 8), title: qs('.s-title', item).value.trim(), body: qs('.s-body', item).value.trim() };
      if (tex) sec.formula = { tex, vars };
      if (code) sec.code = code;
      return sec;
    }).filter(s => s.title);

    const faq = qsa('.dyn-item', qs('#faq-list')).map(item => ({
      q: qs('.f-q', item).value.trim(), a: qs('.f-a', item).value.trim()
    })).filter(f => f.q && f.a);

    const realWorld = qsa('.dyn-item', qs('#realworld-list')).map(item => ({
      name: qs('.r-name', item).value.trim(), desc: qs('.r-desc', item).value.trim()
    })).filter(r => r.name);

    const payload = {
      id: editingId || ('topic_' + Date.now()),
      order: editingId ? lessons.find(l => l.id === editingId).order : lessons.length + 1,
      title, subtitle,
      icon: qs('#f-icon').value.trim() || '✨',
      color: qs('#f-color').value,
      demo: qs('#f-demo').value,
      summary: qs('#f-summary').value.trim(),
      sections, faq, realWorld
    };

    if (editingId) {
      lessons = lessons.map(l => l.id === editingId ? payload : l);
    } else {
      lessons = [...lessons, payload];
    }
    saveLessons(lessons);
    renderStats(); renderLessonsGrid();
    closeModal();
    toast(editingId ? 'თემა განახლდა!' : 'ახალი თემა დაემატა!', 'success');
  });

  qs('#delete-lesson-btn').addEventListener('click', () => {
    if (!editingId) return;
    if (!confirm('ნამდვილად გსურს ამ თემის სამუდამოდ წაშლა?')) return;
    lessons = lessons.filter(l => l.id !== editingId);
    saveLessons(lessons);
    renderStats(); renderLessonsGrid();
    closeModal();
    toast('თემა წაიშალა', 'default');
  });
});
