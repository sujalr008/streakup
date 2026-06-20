// If already logged in, skip straight to dashboard
if (localStorage.getItem('streakup_token')) {
  window.location.href = 'dashboard.html';
}

function switchTab(tab) {
  document.getElementById('tab-login').classList.toggle('active', tab === 'login');
  document.getElementById('tab-signup').classList.toggle('active', tab === 'signup');
  document.getElementById('login-form').style.display = tab === 'login' ? 'block' : 'none';
  document.getElementById('signup-form').style.display = tab === 'signup' ? 'block' : 'none';
  document.getElementById('success-msg').style.display = 'none';
  hideError('login-error');
  hideError('signup-error');
}

function toggleEye(id, btn) {
  const input = document.getElementById(id);
  const isPass = input.type === 'password';
  input.type = isPass ? 'text' : 'password';
  btn.innerHTML = isPass ? '<i class="ti ti-eye-off"></i>' : '<i class="ti ti-eye"></i>';
}

function checkStrength(val) {
  let score = 0;
  if (val.length >= 6) score++;
  if (val.length >= 10) score++;
  if (/[A-Z]/.test(val) && /[0-9]/.test(val)) score++;
  if (/[^A-Za-z0-9]/.test(val)) score++;

  const colors = ['', '#E24B4A', '#EF9F27', '#1D9E75', '#5DCAA5'];
  const labels = ['Enter a password', 'Weak', 'Fair', 'Good', 'Strong'];
  for (let i = 1; i <= 4; i++) {
    document.getElementById('s' + i).style.background = i <= score ? colors[score] : 'rgba(255,255,255,0.1)';
  }
  document.getElementById('strength-label').textContent = val.length === 0 ? 'Enter a password' : labels[score];
  document.getElementById('strength-label').style.color = val.length === 0 ? 'rgba(255,255,255,0.35)' : colors[score];
}

function showError(id, msg) {
  const el = document.getElementById(id);
  el.textContent = msg;
  el.style.display = 'block';
}

function hideError(id) {
  document.getElementById(id).style.display = 'none';
}

function setLoading(btnId, loading, originalHTML) {
  const btn = document.getElementById(btnId);
  btn.disabled = loading;
  btn.innerHTML = loading ? '<i class="ti ti-loader-2"></i> Please wait...' : originalHTML;
}

async function handleLogin() {
  const email = document.getElementById('login-email').value.trim();
  const pass = document.getElementById('login-pass').value;
  hideError('login-error');

  if (!email || !pass) {
    showError('login-error', 'Please fill in all fields');
    return;
  }

  setLoading('login-btn', true);
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: pass })
    });
    const data = await res.json();

    if (!res.ok) {
      showError('login-error', data.error || 'Login failed');
      setLoading('login-btn', false, '<i class="ti ti-login"></i> Log in');
      return;
    }

    localStorage.setItem('streakup_token', data.token);
    localStorage.setItem('streakup_user_name', data.user.name);

    document.getElementById('login-form').style.display = 'none';
    document.getElementById('success-title').textContent = 'Welcome back!';
    document.getElementById('success-sub').textContent = 'Redirecting to your dashboard...';
    document.getElementById('success-msg').style.display = 'block';

    setTimeout(() => { window.location.href = 'dashboard.html'; }, 900);

  } catch (err) {
    showError('login-error', 'Could not reach server. Is the backend running?');
    setLoading('login-btn', false, '<i class="ti ti-login"></i> Log in');
  }
}

async function handleSignup() {
  const name = document.getElementById('signup-name').value.trim();
  const email = document.getElementById('signup-email').value.trim();
  const pass = document.getElementById('signup-pass').value;
  hideError('signup-error');

  if (!name || !email || !pass) {
    showError('signup-error', 'Please fill in all fields');
    return;
  }
  if (pass.length < 6) {
    showError('signup-error', 'Password should be at least 6 characters');
    return;
  }

  setLoading('signup-btn', true);
  try {
    const res = await fetch('/api/auth/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password: pass })
    });
    const data = await res.json();

    if (!res.ok) {
      showError('signup-error', data.error || 'Signup failed');
      setLoading('signup-btn', false, '<i class="ti ti-user-plus"></i> Create account');
      return;
    }

    localStorage.setItem('streakup_token', data.token);
    localStorage.setItem('streakup_user_name', data.user.name);

    document.getElementById('signup-form').style.display = 'none';
    document.getElementById('success-title').textContent = 'Account created!';
    document.getElementById('success-sub').textContent = 'Welcome to StreakUp, ' + name.split(' ')[0] + '!';
    document.getElementById('success-msg').style.display = 'block';

    setTimeout(() => { window.location.href = 'dashboard.html'; }, 900);

  } catch (err) {
    showError('signup-error', 'Could not reach server. Is the backend running?');
    setLoading('signup-btn', false, '<i class="ti ti-user-plus"></i> Create account');
  }
}