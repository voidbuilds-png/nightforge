const siteHeader = document.getElementById('siteHeader');
const headerLogin = document.getElementById('headerLogin');
const headerAccount = document.getElementById('headerAccount');
const headerAvatar = document.getElementById('headerAvatar');

function updateHeaderScrollState() {
  siteHeader.classList.toggle('is-scrolled', window.scrollY > 24);
}
updateHeaderScrollState();
window.addEventListener('scroll', updateHeaderScrollState, { passive: true });

const currentPage = location.pathname.split('/').pop() || 'index.html';
const activeNav = currentPage === 'subscriptions.html' ? 'subscriptions'
  : currentPage === 'lighthouse.html' ? 'packs'
  : currentPage === 'update.html' ? 'updates'
  : currentPage === 'index.html' ? ((location.hash === '#packs' || location.hash === '#searchInput') ? 'packs' : location.hash === '#updates' ? 'updates' : location.hash === '#about' ? 'about' : 'home')
  : '';
document.querySelectorAll('[data-nav]').forEach(link => {
  const isActive = Boolean(activeNav) && link.dataset.nav === activeNav;
  link.classList.toggle('active', isActive);
  if (isActive) link.setAttribute('aria-current', 'location');
  else link.removeAttribute('aria-current');
});

async function loadHeaderAccount() {
  if (location.protocol === 'file:') {
    headerLogin.hidden = false;
    headerAccount.hidden = true;
    return;
  }
  try {
    const response = await fetch('/api/me', { credentials: 'same-origin', cache: 'no-store' });
    if (!response.ok) {
      headerLogin.hidden = false;
      headerAccount.hidden = true;
      return;
    }
    const data = await response.json();
    if (data.authenticated && data.user) {
      const label = (data.user.nickname || data.user.email || 'N').trim();
      headerAvatar.textContent = label.charAt(0).toUpperCase();
      headerLogin.hidden = true;
      headerAccount.hidden = false;
    } else {
      headerLogin.hidden = false;
      headerAccount.hidden = true;
    }
  } catch {
    headerLogin.hidden = false;
    headerAccount.hidden = true;
  }
}
loadHeaderAccount();

const headerSearchForm = document.getElementById('headerSearchForm');
const headerSearchInput = document.getElementById('headerSearchInput');
const catalogSearchInput = document.getElementById('searchInput');

if (headerSearchInput) {
  const params = new URLSearchParams(location.search);
  const initialQuery = params.get('search') || '';
  headerSearchInput.value = initialQuery;

  if (catalogSearchInput && initialQuery) {
    catalogSearchInput.value = initialQuery;
    catalogSearchInput.dispatchEvent(new Event('input', { bubbles: true }));
  }

  headerSearchInput.addEventListener('input', () => {
    if (!catalogSearchInput) return;
    catalogSearchInput.value = headerSearchInput.value;
    catalogSearchInput.dispatchEvent(new Event('input', { bubbles: true }));
  });

  if (catalogSearchInput) {
    catalogSearchInput.addEventListener('input', () => {
      if (headerSearchInput.value !== catalogSearchInput.value) {
        headerSearchInput.value = catalogSearchInput.value;
      }
    });
  }

  headerSearchForm?.addEventListener('submit', event => {
    if (currentPage === 'index.html' && catalogSearchInput) {
      event.preventDefault();
      document.getElementById('packs')?.scrollIntoView({ behavior: 'smooth' });
      catalogSearchInput.focus({ preventScroll: true });
    }
  });
}

window.addEventListener('nightforge:account-updated', loadHeaderAccount);

// Единое управление мобильной навигацией на всех страницах.
const menuToggle = document.getElementById('menuToggle');
const nav = document.getElementById('nav');

function closeHeaderMenu() {
  if (!menuToggle || !nav) return;
  nav.classList.remove('open');
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.setAttribute('aria-label', 'Открыть меню');
  menuToggle.textContent = '☰';
}

if (menuToggle && nav) {
  menuToggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
    menuToggle.textContent = isOpen ? '✕' : '☰';
  });

  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', closeHeaderMenu));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeHeaderMenu();
  });
  document.addEventListener('click', event => {
    if (!nav.classList.contains('open')) return;
    if (nav.contains(event.target) || menuToggle.contains(event.target)) return;
    closeHeaderMenu();
  });
}
