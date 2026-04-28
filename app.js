let currentUser = null;

async function init() {
  const session = await requireAuth(false);
  if (!session) return;

  currentUser = session.user;
  document.getElementById('user-email').textContent = currentUser.email;

  setupCharCount();
  await loadPosts();
  subscribeToNewPosts();
}

function setupCharCount() {
  const textarea = document.getElementById('post-content');
  const counter = document.getElementById('char-count');

  textarea.addEventListener('input', () => {
    const len = textarea.value.length;
    counter.textContent = `${len} / 280`;
    counter.className = 'char-count';
    if (len >= 260) counter.classList.add('danger');
    else if (len >= 220) counter.classList.add('warn');
  });
}

async function handlePost() {
  const textarea = document.getElementById('post-content');
  const content = textarea.value.trim();
  if (!content) return;

  const btn = document.getElementById('post-btn');
  btn.disabled = true;

  const { error } = await supabase
    .from('posts')
    .insert({ user_id: currentUser.id, content });

  btn.disabled = false;

  if (error) {
    showError('投稿に失敗しました: ' + error.message);
    return;
  }

  textarea.value = '';
  document.getElementById('char-count').textContent = '0 / 280';
  document.getElementById('char-count').className = 'char-count';
}

async function loadPosts() {
  const feed = document.getElementById('feed');
  feed.innerHTML = '<p class="loading-msg">読み込み中...</p>';

  const { data, error } = await supabase
    .from('posts')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) {
    feed.innerHTML = '<p class="loading-msg">読み込みに失敗しました。</p>';
    return;
  }

  renderPosts(data);
}

function renderPosts(posts) {
  const feed = document.getElementById('feed');
  if (!posts.length) {
    feed.innerHTML = '<p class="empty-msg">まだつぶやきがありません。最初のつぶやきをしよう！</p>';
    return;
  }
  feed.innerHTML = posts.map(postHTML).join('');
}

function postHTML(post) {
  const author = post.user_id === currentUser.id ? 'あなた' : maskEmail(post.user_email ?? post.user_id);
  const time = formatTime(post.created_at);
  const content = escapeHTML(post.content);
  return `
    <article class="post-item">
      <div class="post-meta">
        <span class="post-author">${author}</span>
        <span class="post-time">${time}</span>
      </div>
      <p class="post-content">${content}</p>
    </article>
  `;
}

function subscribeToNewPosts() {
  supabase
    .channel('posts-channel')
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'posts' }, () => {
      loadPosts();
    })
    .subscribe();
}

function maskEmail(str) {
  if (!str || !str.includes('@')) return str?.slice(0, 8) + '...';
  const [local, domain] = str.split('@');
  return local.slice(0, 2) + '***@' + domain;
}

function formatTime(iso) {
  const d = new Date(iso);
  const now = new Date();
  const diff = Math.floor((now - d) / 1000);
  if (diff < 60) return `${diff}秒前`;
  if (diff < 3600) return `${Math.floor(diff / 60)}分前`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}時間前`;
  return d.toLocaleDateString('ja-JP', { month: 'numeric', day: 'numeric' });
}

function escapeHTML(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

init();
