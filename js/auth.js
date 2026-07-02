/* ============================================================
   AITUTOR — AUTH LOGIC
   ============================================================ */
document.addEventListener('DOMContentLoaded', () => {

  const LECTURER_EMAIL = 'sounarbalet@gmail.com';

  /* already logged in? skip straight to dashboard */
  if (Session.user) {
    window.location.href = Session.isLecturer() ? 'admin.html' : 'dashboard.html';
    return;
  }

  /* ---------- Tabs ---------- */
  const loginForm = qs('#login-form');
  const registerForm = qs('#register-form');
  qsa('#auth-tabs .tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      qsa('#auth-tabs .tab-btn').forEach(b => { b.classList.remove('is-active'); b.setAttribute('aria-selected', 'false'); });
      btn.classList.add('is-active');
      btn.setAttribute('aria-selected', 'true');
      const isLogin = btn.dataset.tab === 'login';
      loginForm.hidden = !isLogin;
      registerForm.hidden = isLogin;
    });
  });

  /* ---------- Password show/hide ---------- */
  qsa('.pw-toggle').forEach(btn => {
    btn.addEventListener('click', () => {
      const input = document.getElementById(btn.dataset.target);
      const show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.textContent = show ? '🙈' : '👁️';
    });
  });

  /* ---------- Role select ---------- */
  let selectedRole = 'student';
  const roleHint = qs('#role-hint');
  qsa('.role-card').forEach(card => {
    const choose = () => {
      qsa('.role-card').forEach(c => c.classList.remove('is-active'));
      card.classList.add('is-active');
      selectedRole = card.dataset.role;
      roleHint.textContent = selectedRole === 'lecturer'
        ? 'ლექტორის რეგისტრაცია შესაძლებელია მხოლოდ ავტორიზებული საკურსო მეილით.'
        : '';
      roleHint.className = 'field-hint';
    };
    card.addEventListener('click', choose);
    card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(); } });
  });

  /* ---------- Email (gmail-only) live validation ---------- */
  const emailRe = /^[a-zA-Z0-9._%+-]+@gmail\.com$/;
  function validateEmailField(input, hintEl) {
    const val = input.value.trim();
    if (!val) { hintEl.textContent = ''; hintEl.className = 'field-hint'; input.classList.remove('is-valid', 'is-invalid'); return false; }
    const ok = emailRe.test(val);
    hintEl.textContent = ok ? '✓ სწორი Gmail მისამართია' : 'გამოიყენეთ @gmail.com მისამართი (მაგ: student@gmail.com)';
    hintEl.className = 'field-hint ' + (ok ? 'is-ok' : 'is-error');
    input.classList.toggle('is-valid', ok);
    input.classList.toggle('is-invalid', !ok);
    return ok;
  }

  const regEmail = qs('#reg-email');
  regEmail.addEventListener('input', debounce(() => validateEmailField(regEmail, qs('#email-hint')), 250));

  const loginEmail = qs('#login-email');
  loginEmail.addEventListener('input', debounce(() => {
    const hint = qs('.field-hint', loginEmail.closest('.field'));
    if (!loginEmail.value.trim()) { hint.textContent = ''; return; }
    hint.textContent = emailRe.test(loginEmail.value.trim()) ? '' : 'გამოიყენეთ @gmail.com მისამართი';
    hint.className = 'field-hint ' + (emailRe.test(loginEmail.value.trim()) ? '' : 'is-error');
  }, 250));

  /* ---------- Password strength ---------- */
  const pwInput = qs('#reg-password');
  const pwMeterBars = qsa('.pw-meter i');
  const pwHint = qs('#pw-hint');
  function strengthScore(pw) {
    let s = 0;
    if (pw.length >= 8) s++;
    if (/[A-Z]/.test(pw)) s++;
    if (/[0-9]/.test(pw)) s++;
    if (/[^A-Za-z0-9]/.test(pw)) s++;
    return s;
  }
  const strengthColors = ['var(--accent-rose)', 'var(--accent-amber)', 'var(--accent-cyan)', 'var(--accent-mint)'];
  const strengthLabels = ['ძალიან სუსტი', 'სუსტი', 'კარგი', 'ძლიერი'];
  pwInput.addEventListener('input', () => {
    const score = strengthScore(pwInput.value);
    pwMeterBars.forEach((bar, i) => { bar.style.background = i < score ? strengthColors[Math.max(score - 1, 0)] : ''; });
    pwHint.textContent = pwInput.value ? `სირთულე: ${strengthLabels[Math.max(score - 1, 0)]}` : '';
    pwHint.className = 'field-hint';
  });

  const pw2 = qs('#reg-password2');
  const pw2Hint = qs('#pw2-hint');
  function checkMatch() {
    if (!pw2.value) { pw2Hint.textContent = ''; return true; }
    const match = pw2.value === pwInput.value;
    pw2Hint.textContent = match ? '✓ პაროლები ემთხვევა' : 'პაროლები არ ემთხვევა';
    pw2Hint.className = 'field-hint ' + (match ? 'is-ok' : 'is-error');
    return match;
  }
  pw2.addEventListener('input', checkMatch);
  pwInput.addEventListener('input', checkMatch);

  /* ---------- Register submit ---------- */
  registerForm.addEventListener('submit', async e => {
    e.preventDefault();
    const firstName = qs('#reg-first').value.trim();
    const lastName = qs('#reg-last').value.trim();
    const email = regEmail.value.trim();
    const password = pwInput.value;
    const terms = qs('#reg-terms').checked;

    const emailOk = validateEmailField(regEmail, qs('#email-hint'));
    const matchOk = checkMatch();

    if (!firstName || !lastName) { toast('გთხოვთ შეავსოთ სახელი და გვარი', 'error'); return; }
    if (!emailOk) { toast('გთხოვთ მიუთითოთ სწორი @gmail.com მისამართი', 'error'); return; }
    if (strengthScore(password) < 2) { toast('პაროლი ძალიან სუსტია — დაამატეთ ციფრი ან სპეციალური სიმბოლო', 'error'); return; }
    if (!matchOk) { toast('პაროლები არ ემთხვევა ერთმანეთს', 'error'); return; }
    if (!terms) { toast('გასაგრძელებლად საჭიროა წესებზე თანხმობა', 'error'); return; }
    if (selectedRole === 'lecturer' && email.toLowerCase() !== LECTURER_EMAIL) {
      toast('ლექტორის რეგისტრაცია შესაძლებელია მხოლოდ ავტორიზებული საკურსო მეილით', 'error');
      return;
    }

    const submitBtn = registerForm.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.querySelector('.btn-label').textContent = 'იტვირთება…';

    try {
      const { user } = await FakeAPI.register({ firstName, lastName, email, password });
      Session.user = user;
      toast(`კეთილი იყოს შენი მობრძანება, ${user.firstName}!`, 'success');
      setTimeout(() => window.location.href = user.role === 'lecturer' ? 'admin.html' : 'dashboard.html', 900);
    } catch (err) {
      toast(err.message || 'რეგისტრაცია ვერ მოხერხდა', 'error');
      submitBtn.disabled = false;
      submitBtn.querySelector('.btn-label').textContent = 'ანგარიშის შექმნა';
    }
  });

  /* ---------- Login submit ---------- */
  loginForm.addEventListener('submit', async e => {
    e.preventDefault();
    const email = loginEmail.value.trim();
    const password = qs('#login-password').value;
    if (!email || !password) { toast('შეავსეთ ორივე ველი', 'error'); return; }

    const submitBtn = loginForm.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    submitBtn.querySelector('.btn-label').textContent = 'შემოწმება…';

    try {
      const { user } = await FakeAPI.login({ email, password });
      Session.user = user;
      toast(`მოგესალმებით, ${user.firstName}!`, 'success');
      setTimeout(() => window.location.href = user.role === 'lecturer' ? 'admin.html' : 'dashboard.html', 800);
    } catch (err) {
      toast(err.message || 'შესვლა ვერ მოხერხდა', 'error');
      submitBtn.disabled = false;
      submitBtn.querySelector('.btn-label').textContent = 'შესვლა';
    }
  });

  /* seed demo lecturer account so grading/testing is easy on first run */
  (function seedLecturer() {
    const users = Store.get('users', []);
    if (!users.some(u => u.email === LECTURER_EMAIL)) {
      users.push({
        id: 'u_lecturer', firstName: 'ლექტორი', lastName: 'ადმინი', email: LECTURER_EMAIL,
        password: 'lecturer123', role: 'lecturer', createdAt: Date.now(), progress: {}, quizHistory: []
      });
      Store.set('users', users);
    }
  })();
});
