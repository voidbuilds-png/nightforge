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
const memberSince = document.getElementById('memberSince');
const signedInEmail = document.getElementById('signedInEmail');
const onlineState = document.querySelector('.online-state');
const developerBadge = document.getElementById('developerBadge');
const tierEmblem = document.getElementById('tierEmblem');
const tierName = document.getElementById('tierName');
const tierStatus = document.getElementById('tierStatus');
const tierDescription = document.getElementById('tierDescription');
const membershipState = document.getElementById('membershipState');
const membershipRenewal = document.getElementById('membershipRenewal');

const accessPanel = document.getElementById('accessPanel');
const accessLevel = document.getElementById('accessLevel');
const accessList = document.getElementById('accessList');

const membershipBenefits = {
  copper: ['Личный аккаунт и профиль NIGHTFORGE', 'Каталог доступных сборок', 'Список друзей', 'Базовая поддержка'],
  iron: ['Всё из тарифа «Медь»', 'Авторские сборки NIGHTFORGE', 'Установка сборок через лаунчер', 'Обновления и оценки сборок'],
  gold: ['Всё из тарифа «Железо»', 'Приоритетная поддержка', 'Ранний доступ к проектам', 'Тестовые версии сборок'],
  diamond: ['Всё из тарифа «Золото»', 'Закрытый чат участников', 'Закрытые новости и дневники разработки'],
  netherite: ['Всё из тарифа «Алмаз»', 'Совместная игра через лаунчер', 'Игровые комнаты и приглашения друзей', 'Максимальный приоритет поддержки', 'Ранний доступ к функциям лаунчера']
};

function renderMembershipBenefits(tierKey, lifetime) {
  const benefits = membershipBenefits[tierKey] || membershipBenefits.copper;
  accessLevel.textContent = lifetime ? 'LIFETIME' : (membershipLabels[tierKey]?.name || 'МЕДЬ').toUpperCase();
  accessList.replaceChildren();
  benefits.forEach(benefit => {
    const item = document.createElement('li');
    item.textContent = benefit;
    accessList.appendChild(item);
  });
  accessPanel.hidden = false;
}


const membershipLabels = {
  copper: { name: 'Медь', emblem: 'Cu', status: 'БЕСПЛАТНЫЙ ТАРИФ', description: 'Базовый доступ к платформе NIGHTFORGE.' },
  iron: { name: 'Железо', emblem: 'Fe', status: 'IRON', description: 'Доступ к авторским сборкам и возможностям тарифа Железо.' },
  gold: { name: 'Золото', emblem: 'Au', status: 'GOLD', description: 'Расширенный доступ NIGHTFORGE уровня Золото.' },
  diamond: { name: 'Алмаз', emblem: '◆', status: 'DIAMOND', description: 'Расширенный доступ NIGHTFORGE уровня Алмаз.' },
  netherite: { name: 'Незерит', emblem: 'N', status: 'NETHERITE', description: 'Полный доступ к возможностям уровня Незерит.' }
};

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
  window.dispatchEvent(new Event('nightforge:account-updated'));
  authTabs.forEach(button => button.hidden = true);
  loginForm.hidden = true;
  registerForm.hidden = true;
  signedInPanel.hidden = false;
  profileGrid.hidden = false;
  renderMembershipBenefits(user.membershipTier, Boolean(user.membershipLifetime));
  prototypeNote.hidden = false;
  accountStatus.textContent = 'АККАУНТ АКТИВЕН';
  signedInEmail.textContent = user.email;
  const nickname = user.nickname || '';
  profileName.textContent = nickname || user.email.split('@')[0];
  avatar.textContent = (nickname || user.email).charAt(0).toUpperCase();
  nicknameInput.value = nickname;
  memberId.textContent = user.id;
  memberSince.textContent = user.createdAt ? new Date(user.createdAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
  onlineState.textContent = user.email;
  const isDeveloper = user.role === 'developer';
  developerBadge.hidden = !isDeveloper;
  const tier = membershipLabels[user.membershipTier] || membershipLabels.copper;
  tierEmblem.textContent = tier.emblem;
  tierName.textContent = tier.name;
  tierStatus.textContent = user.membershipLifetime ? 'LIFETIME • ВЫДАН РАЗРАБОТЧИКУ' : tier.status;
  tierDescription.textContent = user.membershipLifetime ? 'Бессрочный доступ к платным возможностям NIGHTFORGE уровня Незерит. Платёж не требуется.' : tier.description;
  membershipState.textContent = user.membershipLifetime ? 'Бессрочный' : 'Активен';
  membershipRenewal.textContent = user.membershipLifetime ? 'Нет — Lifetime' : 'Нет';
  setMessage(user.emailVerified ? 'Почта подтверждена.' : 'Аккаунт активен. Подтверждение почты подключим следующим этапом.');
}

function showSignedOut() {
  window.dispatchEvent(new Event('nightforge:account-updated'));
  authTabs.forEach(button => button.hidden = false);
  signedInPanel.hidden = true;
  profileGrid.hidden = true;
  accessPanel.hidden = true;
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
    const account = await api('/api/me');
    showAccount(account.user);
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
    const account = await api('/api/me');
    showAccount(account.user);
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
    window.dispatchEvent(new Event('nightforge:account-updated'));
    document.getElementById('nicknameMessage').textContent = 'Никнейм сохранён в аккаунте.';
  } catch (error) {
    document.getElementById('nicknameMessage').textContent = error.message;
  } finally {
    submit.disabled = false;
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
