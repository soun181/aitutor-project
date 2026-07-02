/* ============================================================
   AITUTOR — QUIZ LOGIC
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {
  if (!Session.requireAuth()) return;

  const COLOR_VAR = { cyan: '#00e5ff', violet: '#9d6bff', mint: '#00ffa8', amber: '#ffb627' };
  const lessons = getLessons();
  const bank = getQuizBank();
  const params = new URLSearchParams(location.search);
  const preselect = params.get('topic');

  let selectedTopic = null; // null = mixed (all topics)
  let selectedLen = 5;
  let quizQuestions = [];
  let currentIndex = 0;
  let score = 0;
  let timer = null;
  let timeLeft = 20;
  const TIME_PER_Q = 20;

  /* ---------- Setup stage ---------- */
  const topicGrid = qs('#quiz-topic-grid');
  const cardsHtml = lessons.filter(l => (bank[l.id] || []).length).map(l => `
    <div class="quiz-topic-pick" data-topic="${l.id}" style="--qc-color:${COLOR_VAR[l.color]};">
      <div class="qt-icon">${l.icon}</div>
      <h3>${escapeHtml(l.title)}</h3>
      <p>${(bank[l.id] || []).length} კითხვა</p>
    </div>`).join('');
  topicGrid.innerHTML = cardsHtml + `
    <div class="quiz-topic-pick" data-topic="__mixed__" style="--qc-color:#ffffff;">
      <div class="qt-icon">🌐</div>
      <h3>ყველა თემა</h3>
      <p>შერეული კითხვები</p>
    </div>`;

  const startBtn = qs('#quiz-start-btn');
  function pickTopic(el) {
    qsa('.quiz-topic-pick', topicGrid).forEach(c => c.classList.remove('is-selected'));
    el.classList.add('is-selected');
    selectedTopic = el.dataset.topic === '__mixed__' ? null : el.dataset.topic;
    startBtn.disabled = false;
    startBtn.textContent = 'ქვიზის დაწყება →';
  }
  qsa('.quiz-topic-pick', topicGrid).forEach(el => el.addEventListener('click', () => pickTopic(el)));

  if (preselect) {
    const match = qs(`.quiz-topic-pick[data-topic="${preselect}"]`, topicGrid);
    if (match) pickTopic(match);
  }

  qsa('#quiz-length-tabs .tab-btn').forEach(btn => btn.addEventListener('click', () => {
    qsa('#quiz-length-tabs .tab-btn').forEach(b => b.classList.remove('is-active'));
    btn.classList.add('is-active');
    selectedLen = Number(btn.dataset.len);
  }));

  function shuffle(arr) { return arr.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(v => v[1]); }

  function buildQuestionSet() {
    let pool = [];
    if (selectedTopic) {
      pool = (bank[selectedTopic] || []).map(q => ({ ...q, topic: selectedTopic }));
    } else {
      Object.entries(bank).forEach(([topic, qs_]) => { pool.push(...qs_.map(q => ({ ...q, topic }))); });
    }
    pool = shuffle(pool);
    const n = selectedLen === 12 ? pool.length : Math.min(selectedLen, pool.length);
    quizQuestions = pool.slice(0, n).map(q => {
      const optionsWithIdx = q.options.map((text, i) => ({ text, isCorrect: i === q.correct }));
      const shuffled = shuffle(optionsWithIdx);
      return { q: q.q, topic: q.topic, options: shuffled };
    });
  }

  startBtn.addEventListener('click', () => {
    if (!selectedTopic && !qs('.quiz-topic-pick.is-selected')) return;
    buildQuestionSet();
    if (!quizQuestions.length) { toast('ამ თემაზე ჯერ არ არის კითხვები', 'error'); return; }
    currentIndex = 0; score = 0;
    qs('#quiz-setup').hidden = true;
    qs('#quiz-results').hidden = true;
    qs('#quiz-play').hidden = false;
    renderQuestion();
  });

  /* ---------- Play stage ---------- */
  const timerRing = qs('#timer-ring');
  const timerLabel = qs('#timer-label');
  const circumference = 2 * Math.PI * 24;
  timerRing.setAttribute('stroke-dasharray', circumference.toFixed(1));

  function startTimer() {
    clearInterval(timer);
    timeLeft = TIME_PER_Q;
    updateTimerUI();
    timer = setInterval(() => {
      timeLeft--;
      updateTimerUI();
      if (timeLeft <= 0) { clearInterval(timer); lockOptions(-1); }
    }, 1000);
  }
  function updateTimerUI() {
    timerLabel.textContent = timeLeft;
    const ratio = timeLeft / TIME_PER_Q;
    timerRing.setAttribute('stroke-dashoffset', (circumference * (1 - ratio)).toFixed(1));
    timerRing.style.stroke = ratio < 0.25 ? 'var(--accent-rose)' : ratio < 0.5 ? 'var(--accent-amber)' : 'var(--accent-cyan)';
  }

  function renderQuestion() {
    const total = quizQuestions.length;
    qs('#quiz-progress-label').textContent = `${currentIndex + 1} / ${total}`;
    qs('#quiz-progress-bar').style.width = `${(currentIndex / total) * 100}%`;
    qs('#quiz-score-badge').textContent = `ქულა: ${score}`;

    const item = quizQuestions[currentIndex];
    qs('#question-text').textContent = item.q;
    const optWrap = qs('#quiz-options');
    const letters = ['A', 'B', 'C', 'D'];
    optWrap.innerHTML = item.options.map((o, i) => `
      <button class="quiz-option" data-i="${i}"><span class="opt-letter">${letters[i]}</span><span>${escapeHtml(o.text)}</span></button>`).join('');
    qsa('.quiz-option', optWrap).forEach(btn => btn.addEventListener('click', () => lockOptions(Number(btn.dataset.i))));
    startTimer();
  }

  function lockOptions(chosenIdx) {
    clearInterval(timer);
    const item = quizQuestions[currentIndex];
    const buttons = qsa('.quiz-option', qs('#quiz-options'));
    buttons.forEach(b => b.disabled = true);
    let correct = false;
    item.options.forEach((o, i) => {
      if (o.isCorrect) qsa('.quiz-option', qs('#quiz-options'))[i].classList.add('is-correct');
      if (i === chosenIdx && !o.isCorrect) qsa('.quiz-option', qs('#quiz-options'))[i].classList.add('is-wrong');
      if (i === chosenIdx && o.isCorrect) correct = true;
    });
    if (correct) { score++; qs('#quiz-score-badge').textContent = `ქულა: ${score}`; }
    setTimeout(() => {
      currentIndex++;
      if (currentIndex >= quizQuestions.length) finishQuiz();
      else renderQuestion();
    }, 1100);
  }

  /* ---------- Results stage ---------- */
  function finishQuiz() {
    qs('#quiz-play').hidden = true;
    qs('#quiz-results').hidden = false;
    qs('#quiz-progress-bar').style.width = '100%';

    const total = quizQuestions.length;
    const pct = Math.round((score / total) * 100);
    const passed = pct >= 70;

    qs('#results-emoji').textContent = passed ? '🎉' : '💪';
    qs('#results-title').textContent = passed ? 'შესანიშნავი შედეგი!' : 'კარგი ცდა!';
    qs('#results-sub').textContent = passed ? 'შენ წარმატებით გაართვი თავი ქვიზს.' : 'გადახედე მასალას და სცადე ხელახლა — გამოგივა!';
    qs('#results-pct').textContent = pct + '%';
    const ring = qs('#results-ring');
    const c2 = 2 * Math.PI * 60;
    ring.setAttribute('stroke-dasharray', c2.toFixed(1));
    requestAnimationFrame(() => { ring.setAttribute('stroke-dashoffset', (c2 * (1 - pct / 100)).toFixed(1)); });
    ring.style.stroke = passed ? 'var(--accent-mint)' : 'var(--accent-amber)';

    const certBtn = qs('#cert-btn');
    certBtn.style.display = passed ? 'inline-flex' : 'none';
    if (passed) confettiBurst(90);

    const user = Session.user;
    user.quizHistory = user.quizHistory || [];
    user.quizHistory.push({ topic: selectedTopic || 'mixed', score, total, date: Date.now() });
    Session.user = user;
    FakeAPI.updateUser(user);

    certBtn.onclick = () => generateCertificate(user, pct, selectedTopic);
  }

  qs('#retry-btn').addEventListener('click', () => {
    qs('#quiz-results').hidden = true;
    qs('#quiz-setup').hidden = false;
    startBtn.disabled = !qs('.quiz-topic-pick.is-selected');
  });

  /* ---------- Certificate (canvas -> PNG download) ---------- */
  async function generateCertificate(user, pct, topicId) {
    if (document.fonts && document.fonts.ready) { try { await document.fonts.ready; } catch (e) {} }
    const canvas = qs('#cert-canvas');
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    const topicTitle = topicId ? (lessons.find(l => l.id === topicId)?.title || 'ML') : 'ყველა თემა';

    // background
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#0a0e1a'); grad.addColorStop(1, '#141b33');
    ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);

    // border
    ctx.strokeStyle = '#00e5ff'; ctx.lineWidth = 6; ctx.strokeRect(30, 30, W - 60, H - 60);
    ctx.strokeStyle = 'rgba(157,107,255,0.6)'; ctx.lineWidth = 2; ctx.strokeRect(46, 46, W - 92, H - 92);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#8792b0';
    ctx.font = '28px "JetBrains Mono", monospace';
    ctx.fillText('A I T U T O R', W / 2, 140);

    ctx.fillStyle = '#edf1fb';
    ctx.font = '600 56px "Noto Serif Georgian", serif';
    ctx.fillText('სერტიფიკატი', W / 2, 230);

    ctx.font = '24px "Noto Sans Georgian", sans-serif';
    ctx.fillStyle = '#b7bfdb';
    ctx.fillText('გადაეცემა', W / 2, 300);

    ctx.font = '600 46px "Noto Serif Georgian", serif';
    ctx.fillStyle = '#00e5ff';
    ctx.fillText(`${user.firstName} ${user.lastName}`, W / 2, 370);

    ctx.font = '22px "Noto Sans Georgian", sans-serif';
    ctx.fillStyle = '#b7bfdb';
    ctx.fillText(`თემის „${topicTitle}" წარმატებით დასრულებისთვის`, W / 2, 430);

    ctx.font = '700 40px "JetBrains Mono", monospace';
    ctx.fillStyle = '#00ffa8';
    ctx.fillText(`შედეგი: ${pct}%`, W / 2, 510);

    ctx.font = '18px "JetBrains Mono", monospace';
    ctx.fillStyle = '#565f80';
    ctx.fillText(new Date().toLocaleDateString('ka-GE', { year: 'numeric', month: 'long', day: 'numeric' }), W / 2, H - 90);

    const link = document.createElement('a');
    link.download = `AITUTOR-certificate-${user.firstName}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    toast('სერტიფიკატი გადმოწერილია!', 'success');
  }
});
