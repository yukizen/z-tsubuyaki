const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ログイン済みならfeed.htmlへ、未ログインならindex.htmlへリダイレクト
async function requireAuth(redirectToFeed = false) {
  const { data: { session } } = await supabase.auth.getSession();
  if (redirectToFeed && session) {
    window.location.href = 'feed.html';
    return null;
  }
  if (!redirectToFeed && !session) {
    window.location.href = 'index.html';
    return null;
  }
  return session;
}

// ===== index.html 用 =====
let currentTab = 'login';

function switchTab(tab) {
  currentTab = tab;
  document.getElementById('tab-login').classList.toggle('active', tab === 'login');
  document.getElementById('tab-signup').classList.toggle('active', tab === 'signup');
  document.getElementById('submit-btn').textContent = tab === 'login' ? 'ログイン' : '新規登録';
  hideError();
}

async function handleSubmit(e) {
  e.preventDefault();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const btn = document.getElementById('submit-btn');

  btn.disabled = true;
  hideError();

  let result;
  if (currentTab === 'login') {
    result = await supabase.auth.signInWithPassword({ email, password });
  } else {
    result = await supabase.auth.signUp({ email, password });
  }

  btn.disabled = false;

  if (result.error) {
    showError(translateError(result.error.message));
    return;
  }

  if (currentTab === 'signup' && !result.data.session) {
    showError('確認メールを送信しました。メールを確認してからログインしてください。');
    return;
  }

  window.location.href = 'feed.html';
}

// ===== feed.html 用 =====
async function handleLogout() {
  await supabase.auth.signOut();
  window.location.href = 'index.html';
}

function showError(msg) {
  const el = document.getElementById('error-msg');
  el.textContent = msg;
  el.classList.remove('hidden');
}

function hideError() {
  document.getElementById('error-msg')?.classList.add('hidden');
}

function translateError(msg) {
  if (msg.includes('Invalid login credentials')) return 'メールアドレスまたはパスワードが間違っています。';
  if (msg.includes('Email not confirmed')) return 'メールアドレスの確認が完了していません。';
  if (msg.includes('User already registered')) return 'このメールアドレスはすでに登録されています。';
  if (msg.includes('Password should be at least')) return 'パスワードは6文字以上にしてください。';
  return msg;
}

// ページごとの初期化
(async () => {
  const isAuthPage = document.body.classList.contains('auth-page');
  if (isAuthPage) {
    await requireAuth(true); // ログイン済みならfeedへ
  }
})();
