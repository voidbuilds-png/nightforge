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

  const suggestions = document.getElementById('headerSearchSuggestions');
  const packSuggestions = [
    { title: 'THE SILENT LIGHTHOUSE', search: 'silent lighthouse тихий маяк', url: 'lighthouse.html' },
    { title: 'THE FIRST FRONTIER', search: 'frontier survival приключение', url: 'index.html#packs' }
  ];
  let activeSuggestion = -1;

  function normalizeHeaderSearch(value) {
    return value.toLocaleLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  function renderHeaderSuggestions() {
    if (!suggestions) return;
    const query = normalizeHeaderSearch(headerSearchInput.value.trim());
    suggestions.replaceChildren();
    activeSuggestion = -1;
    if (!query) {
      suggestions.hidden = true;
      headerSearchInput.removeAttribute('aria-activedescendant');
      return;
    }

    const matches = packSuggestions.filter(pack => {
      const words = normalizeHeaderSearch(pack.search + ' ' + pack.title).split(/\s+/);
      return words.some(word => word.startsWith(query));
    }).slice(0, 5);

    if (!matches.length) {
      const empty = document.createElement('div');
      empty.className = 'header-search-empty';
      empty.textContent = 'Сборки не найдены';
      suggestions.append(empty);
      suggestions.hidden = false;
      return;
    }

    matches.forEach((pack, index) => {
      const option = document.createElement('a');
      option.className = 'header-search-option';
      option.href = pack.url === 'lighthouse.html'
        ? 'lighthouse.html'
        : `index.html?search=${encodeURIComponent(headerSearchInput.value.trim())}#packs`;
      option.id = `headerSearchOption-${index}`;
      option.setAttribute('role', 'option');
      option.setAttribute('aria-selected', 'false');
      const thumbnail = document.createElement('span');
      thumbnail.className = `header-search-thumb ${pack.url === 'lighthouse.html' ? 'thumb-lighthouse' : 'thumb-frontier'}`;
      thumbnail.setAttribute('aria-hidden', 'true');
      const details = document.createElement('span');
      details.className = 'header-search-details';
      const title = document.createElement('strong');
      title.textContent = pack.title;
      const subtitle = document.createElement('small');
      subtitle.textContent = pack.url === 'lighthouse.html' ? 'ХОРРОР · JAVA 1.20.1' : 'ПРИКЛЮЧЕНИЕ · СКОРО';
      details.append(title, subtitle);
      const arrow = document.createElement('span');
      arrow.className = 'header-search-arrow';
      arrow.setAttribute('aria-hidden', 'true');
      arrow.textContent = '↗';
      option.append(thumbnail, details, arrow);
      suggestions.append(option);
    });
    suggestions.hidden = false;
  }

  headerSearchInput.addEventListener('input', () => {
    if (catalogSearchInput) {
      catalogSearchInput.value = headerSearchInput.value;
      catalogSearchInput.dispatchEvent(new Event('input', { bubbles: true }));
    }
    renderHeaderSuggestions();
  });

  headerSearchInput.addEventListener('keydown', event => {
    if (!suggestions || suggestions.hidden) return;
    const options = [...suggestions.querySelectorAll('.header-search-option')];
    if (!options.length) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      activeSuggestion = (activeSuggestion + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
      options.forEach((option, index) => {
        option.setAttribute('aria-selected', String(index === activeSuggestion));
      });
      headerSearchInput.setAttribute('aria-activedescendant', options[activeSuggestion].id);
    } else if (event.key === 'Enter' && activeSuggestion >= 0) {
      event.preventDefault();
      options[activeSuggestion].click();
    } else if (event.key === 'Escape') {
      suggestions.hidden = true;
      headerSearchInput.removeAttribute('aria-activedescendant');
    }
  });

  document.addEventListener('click', event => {
    if (!headerSearchForm?.contains(event.target)) {
      if (suggestions) suggestions.hidden = true;
      headerSearchInput.removeAttribute('aria-activedescendant');
    }
  });

  if (catalogSearchInput) {
    catalogSearchInput.addEventListener('input', () => {
      if (headerSearchInput.value !== catalogSearchInput.value) {
        headerSearchInput.value = catalogSearchInput.value;
      }
    });
  }

  headerSearchInput.addEventListener('focus', renderHeaderSuggestions);

  headerSearchForm?.addEventListener('submit', event => {
    if (suggestions) suggestions.hidden = true;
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
