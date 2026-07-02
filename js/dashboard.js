/* ============================================================
   AITUTOR — DASHBOARD LOGIC
   ============================================================ */
document.addEventListener('DOMContentLoaded', async () => {
  if (!Session.requireAuth()) return;
  const user = Session.user;
  if (Session.isLecturer()) { /* lecturer may still browse dashboard, but nudge toward admin */ }

  qs('#welcome-title').textContent = `მოგესალმები, ${user.firstName}! 👋`;

  const TOPIC_COLOR_VAR = { cyan: 'var(--accent-cyan)', violet: 'var(--accent-violet)', mint: 'var(--accent-mint)', amber: 'var(--accent-amber)' };
  const lessons = getLessons();

  /* ---------- Progress helpers ---------- */
  function getProgress() { return user.progress || {}; }
  function progressFor(id) { return getProgress()[id] || 0; }

  function renderOverall() {
    const values = lessons.map(l => progressFor(l.id));
    const avg = values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 0;
    qs('#overall-pct').textContent = avg + '%';
    const ring = qs('#overall-ring');
    const circumference = 2 * Math.PI * 52;
    ring.setAttribute('stroke-dasharray', circumference.toFixed(1));
    ring.setAttribute('stroke-dashoffset', (circumference * (1 - avg / 100)).toFixed(1));

    const history = user.quizHistory || [];
    qs('#stat-quizzes').textContent = `${history.length} ქვიზი`;
    const avgScore = history.length ? Math.round(history.reduce((s, h) => s + (h.score / h.total) * 100, 0) / history.length) : 0;
    qs('#stat-avg').textContent = `საშ. ${avgScore}%`;
  }
  renderOverall();

  /* ---------- Topic cards ---------- */
  const grid = qs('#topics-grid');
  function statusOf(pct) { return pct === 0 ? 'not-started' : pct >= 100 ? 'done' : 'in-progress'; }

  function renderTopics(filterText = '', filterStatus = 'all') {
    grid.innerHTML = '';
    const q = filterText.trim().toLowerCase();
    const filtered = lessons.filter(l => {
      const pct = progressFor(l.id);
      const matchesText = !q || l.title.toLowerCase().includes(q) || l.summary.toLowerCase().includes(q) || l.subtitle.toLowerCase().includes(q);
      const matchesStatus = filterStatus === 'all' || statusOf(pct) === filterStatus;
      return matchesText && matchesStatus;
    });

    if (!filtered.length) {
      grid.innerHTML = `<p class="text-muted" style="grid-column:1/-1;text-align:center;padding:var(--space-xl) 0;">ვერაფერი მოიძებნა 🔍</p>`;
      return;
    }

    filtered.forEach((l, i) => {
      const pct = progressFor(l.id);
      const card = document.createElement('a');
      card.href = `lesson.html?topic=${l.id}`;
      card.className = 'topic-card card-hover glass tilt reveal reveal-delay-' + Math.min(i + 1, 3);
      card.style.setProperty('--tc-color', TOPIC_COLOR_VAR[l.color] || 'var(--accent-cyan)');
      card.innerHTML = `
        <div class="tilt-glare"></div>
        <div class="topic-card-top">
          <div class="topic-icon">${l.icon}</div>
          <span class="badge badge-${l.color}">${pct}%</span>
        </div>
        <h3>${escapeHtml(l.title)}</h3>
        <div class="subtitle">${escapeHtml(l.subtitle)}</div>
        <p class="summary">${escapeHtml(l.summary)}</p>
        <div class="topic-progress-row">
          <div class="progress-bar"><i style="width:${pct}%; background: color-mix(in srgb, ${TOPIC_COLOR_VAR[l.color]} 80%, white 0%);"></i></div>
          <span>${pct}%</span>
        </div>
        <span class="go-link">${pct > 0 ? 'გაგრძელება' : 'დაწყება'}
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
        </span>`;
      grid.appendChild(card);
    });

    // re-init reveal + tilt for newly injected nodes
    qsa('.reveal', grid).forEach(el => el.classList.add('is-visible'));
    qsa('.tilt', grid).forEach(card => {
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        card.style.setProperty('--ry', (px - 0.5) * 8 + 'deg');
        card.style.setProperty('--rx', (0.5 - py) * 8 + 'deg');
        card.style.setProperty('--mx', px * 100 + '%');
        card.style.setProperty('--my', py * 100 + '%');
        card.style.setProperty('--glare-o', 1);
      });
      card.addEventListener('pointerleave', () => card.style.setProperty('--glare-o', 0));
    });
  }
  renderTopics();

  qs('#topic-search').addEventListener('input', debounce(e => {
    const activeChip = qs('.chip.is-active');
    renderTopics(e.target.value, activeChip ? activeChip.dataset.filter : 'all');
  }, 200));

  qsa('.chip').forEach(chip => {
    chip.addEventListener('click', () => {
      qsa('.chip').forEach(c => c.classList.remove('is-active'));
      chip.classList.add('is-active');
      renderTopics(qs('#topic-search').value, chip.dataset.filter);
    });
  });

  /* ---------- Live discussions (real fetch) ---------- */
  LiveAPI.fetchDiscussions(4).then(posts => {
    const list = qs('#discussions-list');
    if (!posts.length) { list.innerHTML = `<p class="text-muted">განხილვების ჩატვირთვა ვერ მოხერხდა — შეამოწმეთ ინტერნეტ კავშირი.</p>`; return; }
    list.innerHTML = posts.map(p => `
      <div class="discussion-item">
        <h4>${escapeHtml(p.title)}</h4>
        <p>${escapeHtml(p.body.slice(0, 90))}…</p>
      </div>`).join('');
  });

  /* ---------- Leaderboard ---------- */
  const allUsers = Store.get('users', []);
  const scored = allUsers
    .map(u => {
      const hist = u.quizHistory || [];
      if (!hist.length) return null;
      const best = hist.reduce((max, h) => Math.max(max, Math.round((h.score / h.total) * 100)), 0);
      return { name: `${u.firstName} ${u.lastName}`, score: best, isMe: u.id === user.id };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score)
    .slice(0, 6);

  const lbList = qs('#leaderboard-list');
  if (!scored.length) {
    lbList.innerHTML = `<div class="lb-empty">ჯერ არავის აქვს ქვიზი გავლილი — იყავი პირველი! 🚀</div>`;
  } else {
    const avatars = await LiveAPI.fetchAvatars(scored.length);
    lbList.innerHTML = scored.map((s, i) => `
      <div class="lb-row">
        <span class="lb-rank">#${i + 1}</span>
        ${avatars[i] ? `<img class="lb-avatar" src="${avatars[i].picture.thumbnail}" alt="" loading="lazy">`
          : `<span class="lb-avatar center-col" style="font-family:var(--font-mono);font-size:12px;">${initials(s.name.split(' ')[0], s.name.split(' ')[1] || '')}</span>`}
        <span class="lb-name">${escapeHtml(s.name)}${s.isMe ? ' (შენ)' : ''}</span>
        <span class="lb-score">${s.score}%</span>
      </div>`).join('');
  }
});
