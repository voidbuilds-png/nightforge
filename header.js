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
  link.classList.toggle('active', Boolean(activeNav) && link.dataset.nav === activeNav);
});

async function loadHeaderAccount() {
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

window.addEventListener('nightforge:account-updated', loadHeaderAccount);
