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

const form = document.getElementById('nicknameForm');
const input = document.getElementById('nicknameInput');
const profileName = document.getElementById('profileName');
const avatar = document.getElementById('avatar');
const message = document.getElementById('nicknameMessage');

function applyNickname(value) {
  profileName.textContent = value;
  avatar.textContent = value.charAt(0).toUpperCase();
  input.value = value;
}

const savedNickname = localStorage.getItem('nightforge-demo-nickname');
if (savedNickname && /^[A-Za-z0-9_]{3,16}$/.test(savedNickname)) {
  applyNickname(savedNickname);
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const nickname = input.value.trim();
  if (!/^[A-Za-z0-9_]{3,16}$/.test(nickname)) {
    message.textContent = 'Проверь никнейм: от 3 до 16 допустимых символов.';
    return;
  }
  localStorage.setItem('nightforge-demo-nickname', nickname);
  applyNickname(nickname);
  message.textContent = 'Никнейм сохранён в этом браузере.';
});