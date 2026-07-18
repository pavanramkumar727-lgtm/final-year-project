// ========================================
// LEAVEFLOW — AUTH & 2FA
// ========================================

const USERS = {
  'admin@company.com': { password: 'admin123', role: 'admin', name: 'Alex Johnson' },
  'emp@company.com':   { password: 'emp123',   role: 'employee', name: 'Jamie Smith' }
};

let currentOTP = '';
let otpTimerInterval = null;
let pendingUser = null;

function log(level, msg, user = '') {
  const logs = JSON.parse(localStorage.getItem('lf_logs') || '[]');
  logs.unshift({ level, msg, user, time: new Date().toISOString() });
  localStorage.setItem('lf_logs', JSON.stringify(logs.slice(0, 200)));
}

function togglePassword() {
  const inp = document.getElementById('passwordInput');
  inp.type = inp.type === 'password' ? 'text' : 'password';
}

function handleLogin(e) {
  e.preventDefault();
  const email = document.getElementById('emailInput').value.trim();
  const pass  = document.getElementById('passwordInput').value;
  const btn   = document.getElementById('loginBtn');

  btn.innerHTML = '<span>Authenticating…</span>';
  btn.disabled = true;

  setTimeout(() => {
    const user = USERS[email];
    if (!user || user.password !== pass) {
      log('error', 'Failed login attempt', email);
      showToast('Invalid email or password', 'error');
      btn.innerHTML = '<span>Sign In</span> <span class="arrow">→</span>';
      btn.disabled = false;
      return;
    }

    log('auth', 'Password verified, sending OTP', email);
    pendingUser = { email, ...user };

    // Generate OTP
    currentOTP = Math.floor(100000 + Math.random() * 900000).toString();
    document.getElementById('otpValue').textContent = currentOTP;

    // Swap cards
    document.getElementById('loginCard').classList.add('hidden');
    document.getElementById('twoFACard').classList.remove('hidden');

    startOTPTimer(60);
    log('info', '2FA OTP generated and sent', email);
  }, 900);
}

function startOTPTimer(seconds) {
  clearInterval(otpTimerInterval);
  let remaining = seconds;
  const el = document.getElementById('otpTimer');
  el.textContent = `Expires in ${remaining}s`;

  otpTimerInterval = setInterval(() => {
    remaining--;
    el.textContent = `Expires in ${remaining}s`;
    if (remaining <= 10) el.style.color = 'var(--c-red)';
    if (remaining <= 0) {
      clearInterval(otpTimerInterval);
      el.textContent = 'OTP Expired';
      currentOTP = '';
      log('warn', 'OTP expired', pendingUser?.email);
    }
  }, 1000);
}

function otpNext(input, index) {
  input.classList.toggle('filled', input.value.length > 0);
  if (input.value && index < 5) {
    document.querySelectorAll('.otp-box')[index + 1].focus();
  }
  // Auto-verify when all 6 filled
  const boxes = document.querySelectorAll('.otp-box');
  const code = Array.from(boxes).map(b => b.value).join('');
  if (code.length === 6) setTimeout(() => verify2FA(), 150);
}

function verify2FA() {
  const boxes = document.querySelectorAll('.otp-box');
  const entered = Array.from(boxes).map(b => b.value).join('');

  if (!currentOTP) {
    showToast('OTP has expired. Please resend.', 'warn');
    return;
  }

  if (entered === currentOTP) {
    clearInterval(otpTimerInterval);
    log('success', '2FA verified, login successful', pendingUser.email);

    // Store session
    sessionStorage.setItem('lf_user', JSON.stringify(pendingUser));
    showToast('Login successful! Redirecting…', 'success');

    setTimeout(() => {
      window.location.href = 'dashboard.html';
    }, 1000);
  } else {
    log('error', 'Invalid 2FA OTP entered', pendingUser?.email);
    showToast('Incorrect OTP. Please try again.', 'error');
    boxes.forEach(b => { b.value = ''; b.classList.remove('filled'); });
    boxes[0].focus();
  }
}

function resendOTP() {
  currentOTP = Math.floor(100000 + Math.random() * 900000).toString();
  document.getElementById('otpValue').textContent = currentOTP;
  document.getElementById('otpTimer').style.color = 'var(--c-orange)';
  startOTPTimer(60);
  log('info', 'OTP resent', pendingUser?.email);
  showToast('New OTP generated!', 'info');
}

// ── Toast ─────────────────────────────────
function showToast(msg, type = 'info') {
  let container = document.getElementById('toastContainer');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toastContainer';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const icons = { success: '✅', error: '❌', warn: '⚠️', info: 'ℹ️' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span class="toast-icon">${icons[type]||'ℹ️'}</span><span class="toast-msg">${msg}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(30px)';
    toast.style.transition = 'opacity 0.3s, transform 0.3s';
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}
