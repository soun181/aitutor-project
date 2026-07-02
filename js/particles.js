/* ============================================================
   AITUTOR — PARTICLE NETWORK (ambient background signature)

   ეს ფონი არ არის უბრალო დეკორაცია: ის თავად უტარებს მარტივ
   k-means კლასტერიზაციას საკუთარ წერტილებზე რეალურ დროში —
   ანუ ინტერფეისი ვიზუალურადაც "სწავლობს" საკუთარ სტრუქტურას,
   ისევე როგორც პლატფორმაზე ნასწავლი მოდელები.
   ============================================================ */

(function () {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function initParticleNetwork(canvas) {
    const ctx = canvas.getContext('2d');
    let w, h, dpr;
    let particles = [];
    let centroids = [];
    const K = 3;
    const COLORS = ['0, 229, 255', '157, 107, 255', '0, 255, 168']; // cyan, violet, mint (rgb)
    let mouse = { x: -9999, y: -9999, active: false };
    let frame = 0;
    let raf = null;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth = window.innerWidth;
      h = canvas.clientHeight = window.innerHeight;
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const target = Math.round((w * h) / 16000);
      const count = Math.max(28, Math.min(85, target));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.35,
        vy: (Math.random() - 0.5) * 0.35,
        r: 1.4 + Math.random() * 1.6,
        cluster: 0
      }));
      centroids = Array.from({ length: K }, () => ({
        x: Math.random() * w,
        y: Math.random() * h
      }));
    }

    function kmeansStep() {
      // assign
      particles.forEach(p => {
        let best = 0, bestD = Infinity;
        centroids.forEach((c, i) => {
          const d = (p.x - c.x) ** 2 + (p.y - c.y) ** 2;
          if (d < bestD) { bestD = d; best = i; }
        });
        p.cluster = best;
      });
      // update centroids (soft lerp toward true mean, for a slow "learning" feel)
      centroids.forEach((c, i) => {
        const members = particles.filter(p => p.cluster === i);
        if (!members.length) return;
        const mx = members.reduce((s, p) => s + p.x, 0) / members.length;
        const my = members.reduce((s, p) => s + p.y, 0) / members.length;
        c.x += (mx - c.x) * 0.02;
        c.y += (my - c.y) * 0.02;
      });
    }

    function step() {
      frame++;
      ctx.clearRect(0, 0, w, h);

      particles.forEach(p => {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
        if (mouse.active) {
          const dx = p.x - mouse.x, dy = p.y - mouse.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 120) {
            const f = (120 - dist) / 120 * 0.04;
            p.vx += (dx / dist) * f;
            p.vy += (dy / dist) * f;
          }
        }
        p.vx *= 0.995; p.vy *= 0.995;
        const speed = Math.hypot(p.vx, p.vy);
        if (speed > 0.5) { p.vx = (p.vx / speed) * 0.5; p.vy = (p.vy / speed) * 0.5; }
      });

      if (frame % 90 === 0) kmeansStep();

      // edges between nearby particles of the same cluster
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i], b = particles[j];
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          const maxD = a.cluster === b.cluster ? 130 : 70;
          if (d < maxD) {
            const alpha = (1 - d / maxD) * (a.cluster === b.cluster ? 0.22 : 0.08);
            ctx.strokeStyle = `rgba(${COLORS[a.cluster]}, ${alpha})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      // mouse connections
      if (mouse.active) {
        particles.forEach(p => {
          const d = Math.hypot(p.x - mouse.x, p.y - mouse.y);
          if (d < 160) {
            ctx.strokeStyle = `rgba(${COLORS[p.cluster]}, ${(1 - d / 160) * 0.35})`;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.stroke();
          }
        });
      }

      // nodes
      particles.forEach(p => {
        ctx.beginPath();
        ctx.fillStyle = `rgba(${COLORS[p.cluster]}, 0.85)`;
        ctx.shadowColor = `rgba(${COLORS[p.cluster]}, 0.9)`;
        ctx.shadowBlur = 6;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.shadowBlur = 0;

      raf = requestAnimationFrame(step);
    }

    window.addEventListener('resize', debounce(resize, 200));
    window.addEventListener('pointermove', e => { mouse.x = e.clientX; mouse.y = e.clientY; mouse.active = true; });
    window.addEventListener('pointerleave', () => { mouse.active = false; });

    resize();
    if (reduceMotion) {
      kmeansStep();
      step(); // draw a single static-ish frame
      cancelAnimationFrame(raf);
    } else {
      step();
    }
  }

  function initMatrixRain(canvas) {
    const ctx = canvas.getContext('2d');
    let w, h, columns, drops;
    const glyphs = 'ABCDEFGH0123456789ΣΔΘλμπ∑∫∇01'.split('');

    function resize() {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
      columns = Math.floor(w / 18);
      drops = Array.from({ length: columns }, () => Math.random() * -100);
    }
    function step() {
      ctx.fillStyle = 'rgba(8,11,20,0.08)';
      ctx.fillRect(0, 0, w, h);
      ctx.font = '14px "JetBrains Mono", monospace';
      for (let i = 0; i < columns; i++) {
        const text = glyphs[Math.floor(Math.random() * glyphs.length)];
        ctx.fillStyle = 'rgba(0, 229, 255, 0.55)';
        ctx.fillText(text, i * 18, drops[i] * 18);
        if (drops[i] * 18 > h && Math.random() > 0.975) drops[i] = 0;
        drops[i]++;
      }
      if (canvas.classList.contains('is-on')) requestAnimationFrame(step);
    }
    window.addEventListener('resize', debounce(resize, 200));
    resize();
    requestAnimationFrame(step);
    // keep the loop alive even when hidden (cheap), toggled via opacity+class check in step()
    const relaunch = () => { if (canvas.classList.contains('is-on')) requestAnimationFrame(step); };
    canvas._relaunch = relaunch;
  }

  document.addEventListener('DOMContentLoaded', () => {
    const netCanvas = document.getElementById('bg-particles');
    if (netCanvas) initParticleNetwork(netCanvas);

    const matrixCanvas = document.getElementById('bg-matrix');
    if (matrixCanvas) {
      initMatrixRain(matrixCanvas);
      const toggle = document.getElementById('matrix-toggle');
      if (toggle) {
        toggle.addEventListener('click', () => {
          const on = matrixCanvas.classList.toggle('is-on');
          Store.set('matrixEnabled', on);
          if (on) matrixCanvas._relaunch?.();
          toggle.classList.toggle('is-active', on);
        });
        if (Store.get('matrixEnabled', false)) {
          matrixCanvas.classList.add('is-on');
          toggle.classList.add('is-active');
        }
      }
    }
  });
})();
