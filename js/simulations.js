/* ============================================================
   AITUTOR — INTERACTIVE ML SIMULATIONS
   ოთხივე დემო იზიარებს საერთო canvas-სქეილინგის ლოგიკას და
   მუშაობს mouse/touch ორივეზე.
   ============================================================ */

function setupCanvas(canvas) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const rect = canvas.getBoundingClientRect();
  const W = Math.max(rect.width, 280);
  const H = Math.max(rect.height, 210);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, W, H };
}

function pointerPos(e, canvas) {
  const r = canvas.getBoundingClientRect();
  const clientX = e.touches ? e.touches[0].clientX : e.clientX;
  const clientY = e.touches ? e.touches[0].clientY : e.clientY;
  return { x: clientX - r.left, y: clientY - r.top };
}

const Simulations = {};

/* ============================================================
   1) CLASSIFICATION — logistic regression, live decision field
   ============================================================ */
Simulations.classification = function (panel) {
  panel.innerHTML = `
    <div class="demo-layout">
      <div class="demo-canvas-wrap"><canvas id="clf-canvas"></canvas>
        <span class="demo-hint">დააკლიკე ტილოზე წერტილის დასამატებლად</span>
      </div>
      <div class="demo-controls">
        <div class="tabs" style="width:100%;">
          <button class="tab-btn is-active" data-cls="0" style="flex:1;">კლასი A</button>
          <button class="tab-btn" data-cls="1" style="flex:1;">კლასი B</button>
        </div>
        <button class="btn btn-ghost btn-sm" id="clf-sample">🎲 მაგალითის ჩატვირთვა</button>
        <button class="btn btn-ghost btn-sm" id="clf-clear">🗑 გასუფთავება</button>
        <div class="demo-legend">
          <span><i class="dot" style="background:var(--accent-cyan)"></i> კლასი A</span>
          <span><i class="dot" style="background:var(--accent-violet)"></i> კლასი B</span>
        </div>
        <div class="demo-stat"><span>წერტილები</span><b id="clf-count">0</b></div>
        <div class="demo-stat"><span>სიზუსტე</span><b id="clf-acc">—</b></div>
      </div>
    </div>`;

  const canvas = qs('#clf-canvas', panel);
  let { ctx, W, H } = setupCanvas(canvas);
  let points = [];
  let currentCls = 0;
  let w = { x: 0, y: 0, b: 0 };
  let target = { x: 0, y: 0, b: 0 };
  const countEl = qs('#clf-count', panel), accEl = qs('#clf-acc', panel);

  function train() {
    if (points.length < 2) { target = { x: 0, y: 0, b: 0 }; accEl.textContent = '—'; return; }
    const norm = points.map(p => ({ x: (p.x / W) * 2 - 1, y: (p.y / H) * 2 - 1, cls: p.cls }));
    let tw = { x: Math.random() - 0.5, y: Math.random() - 0.5, b: 0 };
    const lr = 0.6;
    for (let iter = 0; iter < 350; iter++) {
      let gx = 0, gy = 0, gb = 0;
      norm.forEach(p => {
        const z = tw.x * p.x + tw.y * p.y + tw.b;
        const pred = 1 / (1 + Math.exp(-z));
        const err = pred - p.cls;
        gx += err * p.x; gy += err * p.y; gb += err;
      });
      const n = norm.length;
      tw.x -= lr * gx / n; tw.y -= lr * gy / n; tw.b -= lr * gb / n;
    }
    target = tw;
    let correct = 0;
    norm.forEach(p => { const z = tw.x * p.x + tw.y * p.y + tw.b; if ((z >= 0 ? 1 : 0) === p.cls) correct++; });
    accEl.textContent = Math.round((correct / norm.length) * 100) + '%';
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    // decision field (coarse grid)
    const cell = 14;
    for (let gx = 0; gx < W; gx += cell) {
      for (let gy = 0; gy < H; gy += cell) {
        const nx = ((gx + cell / 2) / W) * 2 - 1;
        const ny = ((gy + cell / 2) / H) * 2 - 1;
        const z = w.x * nx + w.y * ny + w.b;
        ctx.fillStyle = z >= 0 ? 'rgba(157,107,255,0.10)' : 'rgba(0,229,255,0.10)';
        ctx.fillRect(gx, gy, cell, cell);
      }
    }
    // boundary line where w.x*nx + w.y*ny + w.b = 0
    if (Math.abs(w.y) > 0.001 || Math.abs(w.x) > 0.001) {
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      const pts = [];
      for (const nx of [-1, 1]) {
        if (Math.abs(w.y) > 0.001) {
          const ny = -(w.x * nx + w.b) / w.y;
          pts.push([((nx + 1) / 2) * W, ((ny + 1) / 2) * H]);
        }
      }
      if (pts.length === 2) { ctx.moveTo(...pts[0]); ctx.lineTo(...pts[1]); ctx.stroke(); }
    }
    // points
    points.forEach(p => {
      ctx.beginPath();
      ctx.fillStyle = p.cls === 0 ? '#00e5ff' : '#9d6bff';
      ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10;
      ctx.arc(p.x, p.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.5; ctx.stroke();
    });
  }

  function loop() {
    w.x += (target.x - w.x) * 0.08;
    w.y += (target.y - w.y) * 0.08;
    w.b += (target.b - w.b) * 0.08;
    draw();
    requestAnimationFrame(loop);
  }

  qsa('.tab-btn', panel).forEach(btn => btn.addEventListener('click', () => {
    qsa('.tab-btn', panel).forEach(b => b.classList.remove('is-active'));
    btn.classList.add('is-active');
    currentCls = Number(btn.dataset.cls);
  }));

  canvas.addEventListener('pointerdown', e => {
    const { x, y } = pointerPos(e, canvas);
    points.push({ x, y, cls: currentCls });
    countEl.textContent = points.length;
    train();
  });

  qs('#clf-clear', panel).addEventListener('click', () => { points = []; countEl.textContent = 0; train(); });
  qs('#clf-sample', panel).addEventListener('click', () => {
    points = [];
    for (let i = 0; i < 9; i++) points.push({ x: W * 0.28 + (Math.random() - 0.5) * W * 0.28, y: H * 0.68 + (Math.random() - 0.5) * H * 0.28, cls: 0 });
    for (let i = 0; i < 9; i++) points.push({ x: W * 0.72 + (Math.random() - 0.5) * W * 0.28, y: H * 0.32 + (Math.random() - 0.5) * H * 0.28, cls: 1 });
    countEl.textContent = points.length;
    train();
  });

  new ResizeObserver(debounce(() => { const s = setupCanvas(canvas); ctx = s.ctx; W = s.W; H = s.H; }, 150)).observe(canvas);
  loop();
};

/* ============================================================
   2) REGRESSION — least squares live fit
   ============================================================ */
Simulations.regression = function (panel) {
  panel.innerHTML = `
    <div class="demo-layout">
      <div class="demo-canvas-wrap"><canvas id="reg-canvas"></canvas>
        <span class="demo-hint">დააკლიკე წერტილების დასამატებლად</span>
      </div>
      <div class="demo-controls">
        <button class="btn btn-ghost btn-sm" id="reg-sample">🎲 მაგალითის ჩატვირთვა</button>
        <button class="btn btn-ghost btn-sm" id="reg-clear">🗑 გასუფთავება</button>
        <div class="demo-stat"><span>წერტილები</span><b id="reg-count">0</b></div>
        <div class="demo-stat"><span>განტოლება</span><b id="reg-eq" style="font-size:11px;">—</b></div>
        <div class="demo-stat"><span>R²</span><b id="reg-r2">—</b></div>
      </div>
    </div>`;

  const canvas = qs('#reg-canvas', panel);
  let { ctx, W, H } = setupCanvas(canvas);
  let points = [];
  let line = { m: 0, b: 0 };
  let target = { m: 0, b: 0 };
  const countEl = qs('#reg-count', panel), eqEl = qs('#reg-eq', panel), r2El = qs('#reg-r2', panel);

  function fit() {
    if (points.length < 2) { target = { m: 0, b: H / 2 }; eqEl.textContent = '—'; r2El.textContent = '—'; return; }
    const n = points.length;
    const xBar = points.reduce((s, p) => s + p.x, 0) / n;
    const yBar = points.reduce((s, p) => s + p.y, 0) / n;
    let num = 0, den = 0;
    points.forEach(p => { num += (p.x - xBar) * (p.y - yBar); den += (p.x - xBar) ** 2; });
    const m = den === 0 ? 0 : num / den;
    const b = yBar - m * xBar;
    target = { m, b };
    // R^2
    let ssTot = 0, ssRes = 0;
    points.forEach(p => { const pred = m * p.x + b; ssRes += (p.y - pred) ** 2; ssTot += (p.y - yBar) ** 2; });
    const r2 = ssTot === 0 ? 1 : Math.max(0, 1 - ssRes / ssTot);
    r2El.textContent = r2.toFixed(2);
    // convert slope to "per 100px" readable units, and flip sign (canvas y is inverted vs intuitive "up")
    eqEl.textContent = `y = ${(-m * 100).toFixed(1)}x + ${b.toFixed(0)}`;
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(0,229,255,0.85)';
    ctx.lineWidth = 2.5;
    ctx.shadowColor = 'rgba(0,229,255,0.6)'; ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(0, line.m * 0 + line.b);
    ctx.lineTo(W, line.m * W + line.b);
    ctx.stroke();
    ctx.shadowBlur = 0;
    points.forEach(p => {
      ctx.beginPath();
      ctx.fillStyle = '#ffb627';
      ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.5; ctx.stroke();
    });
  }

  function loop() {
    line.m += (target.m - line.m) * 0.08;
    line.b += (target.b - line.b) * 0.08;
    draw();
    requestAnimationFrame(loop);
  }

  canvas.addEventListener('pointerdown', e => {
    const { x, y } = pointerPos(e, canvas);
    points.push({ x, y });
    countEl.textContent = points.length;
    fit();
  });
  qs('#reg-clear', panel).addEventListener('click', () => { points = []; countEl.textContent = 0; fit(); });
  qs('#reg-sample', panel).addEventListener('click', () => {
    points = [];
    for (let i = 0; i < 12; i++) {
      const x = (i / 11) * W * 0.9 + W * 0.05;
      const y = H * 0.85 - (x / W) * H * 0.6 + (Math.random() - 0.5) * H * 0.15;
      points.push({ x, y });
    }
    countEl.textContent = points.length;
    fit();
  });

  new ResizeObserver(debounce(() => { const s = setupCanvas(canvas); ctx = s.ctx; W = s.W; H = s.H; }, 150)).observe(canvas);
  fit();
  loop();
};

/* ============================================================
   3) CLUSTERING — animated K-means
   ============================================================ */
Simulations.clustering = function (panel) {
  panel.innerHTML = `
    <div class="demo-layout">
      <div class="demo-canvas-wrap"><canvas id="km-canvas"></canvas>
        <span class="demo-hint">K-means — ცენტრები „სწავლობენ" მონაცემის სტრუქტურას</span>
      </div>
      <div class="demo-controls">
        <label style="font-size:var(--fs-xs); color:var(--text-muted);">კლასტერების რაოდენობა (k)
          <select id="km-k" style="width:100%; margin-top:6px; padding:0.5em; border-radius:8px; background:rgba(255,255,255,.03); border:1px solid var(--glass-border-strong); color:var(--text-primary);">
            <option value="2">2</option><option value="3" selected>3</option><option value="4">4</option>
          </select>
        </label>
        <button class="btn btn-primary btn-sm" id="km-step">➜ ერთი ნაბიჯი</button>
        <button class="btn btn-ghost btn-sm" id="km-auto">▶ ავტომატური გაშვება</button>
        <button class="btn btn-ghost btn-sm" id="km-new">🎲 ახალი მონაცემი</button>
        <div class="demo-stat"><span>იტერაცია</span><b id="km-iter">0</b></div>
        <div class="demo-stat"><span>ცენტრების მოძრაობა</span><b id="km-shift">—</b></div>
      </div>
    </div>`;

  const canvas = qs('#km-canvas', panel);
  let { ctx, W, H } = setupCanvas(canvas);
  const palette = ['#00e5ff', '#9d6bff', '#00ffa8', '#ffb627'];
  let points = [], centroids = [], iter = 0, autoTimer = null;
  const iterEl = qs('#km-iter', panel), shiftEl = qs('#km-shift', panel);

  function genData() {
    points = [];
    const blobCount = 3;
    for (let b = 0; b < blobCount; b++) {
      const cx = W * (0.22 + b * 0.3 + Math.random() * 0.08);
      const cy = H * (0.25 + Math.random() * 0.5);
      for (let i = 0; i < 15; i++) {
        points.push({ x: cx + (Math.random() - 0.5) * W * 0.22, y: cy + (Math.random() - 0.5) * H * 0.28, cluster: -1 });
      }
    }
    resetCentroids();
  }
  function resetCentroids() {
    const k = Number(qs('#km-k', panel).value);
    centroids = Array.from({ length: k }, () => ({ x: Math.random() * W, y: Math.random() * H }));
    points.forEach(p => p.cluster = -1);
    iter = 0; iterEl.textContent = 0; shiftEl.textContent = '—';
  }

  function step() {
    points.forEach(p => {
      let best = 0, bestD = Infinity;
      centroids.forEach((c, i) => { const d = (p.x - c.x) ** 2 + (p.y - c.y) ** 2; if (d < bestD) { bestD = d; best = i; } });
      p.cluster = best;
    });
    let totalShift = 0;
    centroids.forEach((c, i) => {
      const members = points.filter(p => p.cluster === i);
      if (!members.length) return;
      const mx = members.reduce((s, p) => s + p.x, 0) / members.length;
      const my = members.reduce((s, p) => s + p.y, 0) / members.length;
      totalShift += Math.hypot(mx - c.x, my - c.y);
      c.tx = mx; c.ty = my;
    });
    iter++; iterEl.textContent = iter;
    shiftEl.textContent = totalShift.toFixed(1) + 'px';
    if (totalShift < 1 && autoTimer) { clearInterval(autoTimer); autoTimer = null; qs('#km-auto', panel).textContent = '▶ ავტომატური გაშვება'; }
  }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    centroids.forEach(c => { if (c.tx !== undefined) { c.x += (c.tx - c.x) * 0.15; c.y += (c.ty - c.y) * 0.15; } });
    points.forEach(p => {
      ctx.beginPath();
      ctx.fillStyle = p.cluster === -1 ? 'rgba(200,205,225,0.55)' : palette[p.cluster % palette.length];
      ctx.arc(p.x, p.y, 5.5, 0, Math.PI * 2);
      ctx.fill();
    });
    centroids.forEach((c, i) => {
      ctx.beginPath();
      ctx.fillStyle = palette[i % palette.length];
      ctx.shadowColor = palette[i % palette.length]; ctx.shadowBlur = 14;
      ctx.arc(c.x, c.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = 2; ctx.strokeStyle = '#fff';
      ctx.beginPath(); ctx.moveTo(c.x - 6, c.y); ctx.lineTo(c.x + 6, c.y); ctx.moveTo(c.x, c.y - 6); ctx.lineTo(c.x, c.y + 6); ctx.stroke();
    });
    requestAnimationFrame(draw);
  }

  qs('#km-step', panel).addEventListener('click', step);
  qs('#km-auto', panel).addEventListener('click', (e) => {
    if (autoTimer) { clearInterval(autoTimer); autoTimer = null; e.target.textContent = '▶ ავტომატური გაშვება'; return; }
    e.target.textContent = '⏸ გაჩერება';
    autoTimer = setInterval(step, 650);
  });
  qs('#km-new', panel).addEventListener('click', () => { if (autoTimer) { clearInterval(autoTimer); autoTimer = null; qs('#km-auto', panel).textContent = '▶ ავტომატური გაშვება'; } genData(); });
  qs('#km-k', panel).addEventListener('change', resetCentroids);

  new ResizeObserver(debounce(() => { const s = setupCanvas(canvas); ctx = s.ctx; W = s.W; H = s.H; genData(); }, 150)).observe(canvas);
  genData();
  draw();
};

/* ============================================================
   4) REINFORCEMENT LEARNING — Q-learning grid world
   ============================================================ */
Simulations.rl = function (panel) {
  panel.innerHTML = `
    <div class="demo-layout">
      <div class="demo-canvas-wrap"><canvas id="rl-canvas"></canvas>
        <span class="demo-hint">აგენტი 🤖 სწავლობს გზას მიზნამდე 🏁, ერიდება ხაფანგს ⚠️</span>
      </div>
      <div class="demo-controls">
        <button class="btn btn-primary btn-sm" id="rl-episode">▶ 1 ეპიზოდი (ანიმაცია)</button>
        <button class="btn btn-ghost btn-sm" id="rl-fast">⏩ 50 ეპიზოდი (სწრაფად)</button>
        <button class="btn btn-ghost btn-sm" id="rl-reset">↺ თავიდან დაწყება</button>
        <div class="demo-stat"><span>ეპიზოდი</span><b id="rl-ep">0</b></div>
        <div class="demo-stat"><span>ბოლო გარბენის ნაბიჯი</span><b id="rl-steps">—</b></div>
        <div class="demo-stat"><span>ε (exploration)</span><b id="rl-eps">1.00</b></div>
      </div>
    </div>`;

  const canvas = qs('#rl-canvas', panel);
  let { ctx, W, H } = setupCanvas(canvas);
  const COLS = 6, ROWS = 5;
  const GOAL = { r: 0, c: COLS - 1 };
  const PIT = { r: 2, c: 3 };
  const START = { r: ROWS - 1, c: 0 };
  let Q = {}, episode = 0, agent = { ...START }, running = false;
  const epEl = qs('#rl-ep', panel), stepsEl = qs('#rl-steps', panel), epsEl = qs('#rl-eps', panel);

  function key(r, c) { return r + ',' + c; }
  function qv(r, c) { return Q[key(r, c)] || (Q[key(r, c)] = [0, 0, 0, 0]); } // up down left right
  const ACTIONS = [[-1, 0], [1, 0], [0, -1], [0, 1]];

  function epsilon() { return Math.max(0.05, 1 - episode / 60); }

  function chooseAction(r, c) {
    const eps = epsilon();
    if (Math.random() < eps) return Math.floor(Math.random() * 4);
    const q = qv(r, c);
    let best = 0; for (let i = 1; i < 4; i++) if (q[i] > q[best]) best = i;
    return best;
  }

  function stepAgent() {
    const { r, c } = agent;
    const a = chooseAction(r, c);
    let nr = r + ACTIONS[a][0], nc = c + ACTIONS[a][1];
    nr = Math.max(0, Math.min(ROWS - 1, nr)); nc = Math.max(0, Math.min(COLS - 1, nc));
    let reward = -0.02, done = false;
    if (nr === GOAL.r && nc === GOAL.c) { reward = 1; done = true; }
    else if (nr === PIT.r && nc === PIT.c) { reward = -1; done = true; }
    const q = qv(r, c);
    const nq = qv(nr, nc);
    const maxNext = Math.max(...nq);
    q[a] += 0.35 * (reward + 0.9 * maxNext - q[a]);
    agent = { r: nr, c: nc };
    return done;
  }

  function cellSize() { return { cw: W / COLS, ch: H / ROWS }; }

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const { cw, ch } = cellSize();
    // Q-value heat tint
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const q = qv(r, c);
      const maxQ = Math.max(0, Math.max(...q));
      ctx.fillStyle = `rgba(0,255,168,${Math.min(maxQ, 1) * 0.35})`;
      ctx.fillRect(c * cw, r * ch, cw, ch);
      ctx.strokeStyle = 'rgba(255,255,255,0.07)';
      ctx.strokeRect(c * cw, r * ch, cw, ch);
    }
    // goal & pit
    ctx.font = `${Math.min(cw, ch) * 0.5}px sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('🏁', GOAL.c * cw + cw / 2, GOAL.r * ch + ch / 2);
    ctx.fillText('⚠️', PIT.c * cw + cw / 2, PIT.r * ch + ch / 2);
    // agent
    ctx.beginPath();
    ctx.fillStyle = '#00e5ff';
    ctx.shadowColor = '#00e5ff'; ctx.shadowBlur = 14;
    ctx.arc(agent.c * cw + cw / 2, agent.r * ch + ch / 2, Math.min(cw, ch) * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  async function runEpisodeAnimated() {
    if (running) return;
    running = true;
    agent = { ...START };
    let steps = 0;
    draw();
    while (steps < 60) {
      const done = stepAgent();
      steps++;
      draw();
      await new Promise(res => setTimeout(res, 140));
      if (done) break;
    }
    episode++;
    epEl.textContent = episode;
    stepsEl.textContent = steps;
    epsEl.textContent = epsilon().toFixed(2);
    running = false;
  }

  function runEpisodeFast() {
    agent = { ...START };
    let steps = 0;
    while (steps < 80) { const done = stepAgent(); steps++; if (done) break; }
    episode++;
    return steps;
  }

  qs('#rl-episode', panel).addEventListener('click', runEpisodeAnimated);
  qs('#rl-fast', panel).addEventListener('click', () => {
    if (running) return;
    let lastSteps = 0;
    for (let i = 0; i < 50; i++) lastSteps = runEpisodeFast();
    agent = { ...START };
    epEl.textContent = episode;
    stepsEl.textContent = lastSteps;
    epsEl.textContent = epsilon().toFixed(2);
    draw();
  });
  qs('#rl-reset', panel).addEventListener('click', () => {
    Q = {}; episode = 0; agent = { ...START };
    epEl.textContent = 0; stepsEl.textContent = '—'; epsEl.textContent = '1.00';
    draw();
  });

  new ResizeObserver(debounce(() => { const s = setupCanvas(canvas); ctx = s.ctx; W = s.W; H = s.H; draw(); }, 150)).observe(canvas);
  draw();
};

window.Simulations = Simulations;
