/* ============================================================
   AITUTOR — NAV & GLOBAL INTERACTIONS
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {

  /* ---- Loader screen ---- */
  const loader = qs('.loader-screen');
  if (loader) {
    window.addEventListener('load', () => {
      setTimeout(() => loader.classList.add('is-hidden'), 350);
    });
    // safety fallback in case 'load' already fired
    setTimeout(() => loader.classList.add('is-hidden'), 2200);
  }

  /* ---- Header scroll state ---- */
  const header = qs('.site-header');
  if (header) {
    const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---- Active nav link ---- */
  const path = location.pathname.split('/').pop() || 'index.html';
  qsa('.main-nav a, .mobile-drawer a').forEach(a => {
    const href = a.getAttribute('href') || '';
    if (!href.includes('#') && href === path) a.classList.add('is-active');
  });

  /* ---- Burger / mobile drawer ---- */
  const burger = qs('.burger');
  const drawer = qs('.mobile-drawer');
  if (burger && drawer) {
    burger.addEventListener('click', () => {
      const open = burger.classList.toggle('is-open');
      drawer.classList.toggle('is-open', open);
      document.body.style.overflow = open ? 'hidden' : '';
    });
    qsa('a', drawer).forEach(a => a.addEventListener('click', () => {
      burger.classList.remove('is-open');
      drawer.classList.remove('is-open');
      document.body.style.overflow = '';
    }));
  }

  /* ---- Auth-aware nav (show name / login link) ---- */
  const authSlot = qs('[data-auth-slot]');
  if (authSlot) {
    const user = Session.user;
    if (user) {
      authSlot.innerHTML = `
        <a href="dashboard.html" class="badge badge-cyan" title="${escapeHtml(user.email)}">👤 ${escapeHtml(user.firstName)}</a>
        <button class="btn btn-ghost btn-sm" id="logout-btn">გასვლა</button>`;
      qs('#logout-btn', authSlot)?.addEventListener('click', () => {
        Session.logout();
        toast('წარმატებით გამოხვედით სისტემიდან', 'default');
        setTimeout(() => location.href = 'index.html', 700);
      });
    } else {
      authSlot.innerHTML = `<a href="index.html" class="btn btn-primary btn-sm">შესვლა</a>`;
    }
  }

  /* ---- Cookie consent banner ---- */
  const banner = qs('.cookie-banner');
  if (banner) {
    const consent = Cookies.get('aitutor_cookie_consent');
    if (!consent) setTimeout(() => banner.classList.add('is-visible'), 900);
    qs('[data-cookie="accept"]', banner)?.addEventListener('click', () => {
      Cookies.set('aitutor_cookie_consent', 'accepted');
      banner.classList.remove('is-visible');
    });
    qs('[data-cookie="reject"]', banner)?.addEventListener('click', () => {
      Cookies.set('aitutor_cookie_consent', 'rejected');
      banner.classList.remove('is-visible');
    });
  }

  /* ---- Scroll reveal (IntersectionObserver) ---- */
  const revealEls = qsa('.reveal');
  if (revealEls.length) {
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(el => io.observe(el));
  }

  /* ---- Cursor glow (desktop) ---- */
  if (window.matchMedia('(hover:hover)').matches) {
    const glow = document.createElement('div');
    glow.className = 'cursor-glow';
    document.body.appendChild(glow);
    window.addEventListener('pointermove', e => {
      glow.style.transform = `translate(${e.clientX}px, ${e.clientY}px) translate(-50%,-50%)`;
    }, { passive: true });
  }

  /* ---- 3D tilt cards ---- */
  qsa('.tilt').forEach(card => {
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      card.style.setProperty('--ry', (px - 0.5) * 10 + 'deg');
      card.style.setProperty('--rx', (0.5 - py) * 10 + 'deg');
      card.style.setProperty('--mx', px * 100 + '%');
      card.style.setProperty('--my', py * 100 + '%');
      card.style.setProperty('--glare-o', 1);
    });
    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
      card.style.setProperty('--glare-o', 0);
    });
  });

  /* ---- Scroll-to-top button ---- */
  const toTop = qs('.to-top');
  if (toTop) {
    window.addEventListener('scroll', debounce(() => {
      toTop.classList.toggle('is-visible', window.scrollY > 700);
    }, 100), { passive: true });
    toTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
  }

  /* ---- Accordion (FAQ) ---- */
  qsa('.accordion-item').forEach(item => {
    const trigger = qs('.accordion-trigger', item);
    const panel = qs('.accordion-panel', item);
    trigger?.addEventListener('click', () => {
      const isOpen = item.classList.contains('is-open');
      item.parentElement?.querySelectorAll('.accordion-item.is-open').forEach(other => {
        if (other !== item) {
          other.classList.remove('is-open');
          qs('.accordion-panel', other).style.maxHeight = null;
        }
      });
      item.classList.toggle('is-open', !isOpen);
      panel.style.maxHeight = !isOpen ? panel.scrollHeight + 'px' : null;
    });
  });
});
