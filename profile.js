const menuToggle = document.getElementById('menuToggle');
const nav = document.getElementById('nav');

function closeMenu() {
  nav.classList.remove('open');
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.setAttribute('aria-label', 'Открыть меню');
  menuToggle.textContent = '☰';
}

menuToggle.addEventListener('click', () => {
  const isOpen = nav.classList.toggle('open');
  menuToggle.setAttribute('aria-expanded', String(isOpen));
  menuToggle.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
  menuToggle.textContent = isOpen ? '✕' : '☰';
});
nav.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));

const authPanel = document.getElementById('authPanel');
const authTabs = [...document.querySelectorAll('[data-auth-tab]')];
const loginForm = document.getElementById('loginForm');
const registerForm = document.getElementById('registerForm');
const signedInPanel = document.getElementById('signedInPanel');
const authMessage = document.getElementById('authMessage');
const accountStatus = document.getElementById('accountStatus');
const profileGrid = document.querySelector('.profile-grid');
const prototypeNote = document.getElementById('prototypeNote');
const nicknameForm = document.getElementById('nicknameForm');
const nicknameInput = document.getElementById('nicknameInput');
const profileName = document.getElementById('profileName');
const avatar = document.getElementById('avatar');
const memberId = document.getElementById('memberId');
const signedInEmail = document.getElementById('signedInEmail');
const onlineState = document.querySelector('.online-state');

async function api(path, options = {}) {
  const response = await fetch(path, {
    credentials: 'same-origin',
    cache: 'no-store',
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'Не удалось выполнить запрос.');
  return data;
}

function setMessage(text, isError = false) {
  authMessage.textContent = text;
  authMessage.classList.toggle('error', isError);
}

function showAuthTab(tab) {
  const isLogin = tab === 'login';
  loginForm.hidden = !isLogin;
  registerForm.hidden = isLogin;
  signedInPanel.hidden = true;
  authTabs.forEach(button => button.classList.toggle('active', button.dataset.authTab === tab));
  setMessage('');
}

authTabs.forEach(button => button.addEventListener('click', () => showAuthTab(button.dataset.authTab)));

function showAccount(user) {
  authTabs.forEach(button => button.hidden = true);
  loginForm.hidden = true;
  registerForm.hidden = true;
  signedInPanel.hidden = false;
  profileGrid.hidden = false;
  prototypeNote.hidden = false;
  accountStatus.textContent = 'АККАУНТ АКТИВЕН';
  signedInEmail.textContent = user.email;
  const nickname = user.nickname || '';
  profileName.textContent = nickname || user.email.split('@')[0];
  avatar.textContent = (nickname || user.email).charAt(0).toUpperCase();
  nicknameInput.value = nickname;
  memberId.textContent = user.id;
  onlineState.textContent = user.email;
  setMessage(user.emailVerified ? 'Почта подтверждена.' : 'Аккаунт активен. Подтверждение почты подключим следующим этапом.');
}

function showSignedOut() {
  authTabs.forEach(button => button.hidden = false);
  signedInPanel.hidden = true;
  profileGrid.hidden = true;
  accountStatus.textContent = 'ТРЕБУЕТСЯ ВХОД';
  showAuthTab('login');
}

async function loadAccount() {
  try {
    const data = await api('/api/me');
    if (data.authenticated) showAccount(data.user);
    else showSignedOut();
  } catch {
    showSignedOut();
    setMessage('Не удалось связаться с сервером. Обнови страницу или попробуй позже.', true);
  }
}

loginForm.addEventListener('submit', async event => {
  event.preventDefault();
  const button = loginForm.querySelector('button[type="submit"]');
  button.disabled = true;
  setMessage('Выполняем вход…');
  try {
    const data = await api('/api/login', {
      method: 'POST',
      body: JSON.stringify({
        email: document.getElementById('loginEmail').value,
        password: document.getElementById('loginPassword').value
      })
    });
    loginForm.reset();
    showAccount(data.user);
  } catch (error) {
    setMessage(error.message, true);
  } finally {
    button.disabled = false;
  }
});

registerForm.addEventListener('submit', async event => {
  event.preventDefault();
  const button = registerForm.querySelector('button[type="submit"]');
  button.disabled = true;
  setMessage('Создаём аккаунт…');
  try {
    const data = await api('/api/register', {
      method: 'POST',
      body: JSON.stringify({
        email: document.getElementById('registerEmail').value,
        nickname: document.getElementById('registerNickname').value,
        password: document.getElementById('registerPassword').value
      })
    });
    registerForm.reset();
    showAccount(data.user);
  } catch (error) {
    setMessage(error.message, true);
  } finally {
    button.disabled = false;
  }
});

nicknameForm.addEventListener('submit', async event => {
  event.preventDefault();
  const nickname = nicknameInput.value.trim();
  if (!/^[A-Za-z0-9_]{3,16}$/.test(nickname)) {
    document.getElementById('nicknameMessage').textContent = 'Никнейм должен содержать 3–16 латинских букв, цифр или _.';
    return;
  }
  const submit = nicknameForm.querySelector('button[type="submit"]');
  submit.disabled = true;
  try {
    const data = await api('/api/profile', {
      method: 'PATCH',
      body: JSON.stringify({ nickname })
    });
    profileName.textContent = data.nickname;
    avatar.textContent = data.nickname.charAt(0).toUpperCase();
    document.getElementById('nicknameMessage').textContent = 'Никнейм сохранён в аккаунте.';
  } catch (error) {
    document.getElementById('nicknameMessage').textContent = error.message;
  } finally {
    submit.disabled = false;
  }
});

document.getElementById('passwordChangeForm').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget;
  const button = form.querySelector('button[type="submit"]');
  const currentPassword = document.getElementById('currentPassword').value;
  const newPassword = document.getElementById('newPassword').value;
  if (newPassword.length < 10 || newPassword.length > 128) {
    setMessage('Новый пароль должен содержать от 10 до 128 символов.', true);
    return;
  }
  button.disabled = true;
  setMessage('Изменяем пароль…');
  try {
    const data = await api('/api/password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword })
    });
    form.reset();
    setMessage(data.message);
  } catch (error) {
    setMessage(error.message, true);
  } finally {
    button.disabled = false;
  }
});

document.getElementById('logoutButton').addEventListener('click', async () => {
  try {
    await api('/api/logout', { method: 'POST', body: '{}' });
    showSignedOut();
    setMessage('Ты вышел из аккаунта.');
  } catch (error) {
    setMessage(error.message, true);
  }
});

loadAccount();
