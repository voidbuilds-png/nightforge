const searchInput = document.getElementById('searchInput');
const filters = document.getElementById('filters');
const cards = [...document.querySelectorAll('.pack-card')];
const emptyState = document.getElementById('emptyState');
const genreFilters = document.getElementById('genreFilters');
let activeFilter = 'all';
let activeGenre = 'all';

function updateCards() {
  const query = searchInput.value.trim().toLowerCase();
  let visible = 0;
  cards.forEach(card => {
    const matchesFilter = activeFilter === 'all' || card.dataset.status === activeFilter;
    const matchesGenre = activeGenre === 'all' || card.dataset.genre === activeGenre;
    const matchesSearch = card.dataset.search.toLowerCase().includes(query) || card.innerText.toLowerCase().includes(query);
    const show = matchesFilter && matchesGenre && matchesSearch;
    card.hidden = !show;
    if (show) visible++;
  });
  emptyState.hidden = visible !== 0;
}
searchInput.addEventListener('input', updateCards);
filters.addEventListener('click', event => {
  const button = event.target.closest('button[data-filter]');
  if (!button) return;
  activeFilter = button.dataset.filter;
  filters.querySelectorAll('.filter').forEach(item => item.classList.toggle('active', item === button));
  updateCards();
});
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

genreFilters.addEventListener('click', event => {
  const button = event.target.closest('button[data-genre]');
  if (!button) return;
  activeGenre = button.dataset.genre;
  genreFilters.querySelectorAll('.filter').forEach(item => item.classList.toggle('active', item === button));
  updateCards();
});
