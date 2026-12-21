const searchInput = document.getElementById('searchInput');
const filters = document.getElementById('filters');
const cards = [...document.querySelectorAll('.pack-card')];
const emptyState = document.getElementById('emptyState');
const genreFilters = document.getElementById('genreFilters');
const resultsCount = document.getElementById('resultsCount');
const resetCatalog = document.getElementById('resetCatalog');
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
  resultsCount.textContent = `Найдено сборок: ${visible} из ${cards.length}`;
  const hasActiveFilters = Boolean(query) || activeFilter !== 'all' || activeGenre !== 'all';
  resetCatalog.hidden = !hasActiveFilters;
}
searchInput.addEventListener('input', updateCards);
resetCatalog.addEventListener('click', () => {
  searchInput.value = '';
  activeFilter = 'all';
  activeGenre = 'all';
  filters.querySelectorAll('.filter').forEach(item => item.classList.toggle('active', item.dataset.filter === 'all'));
  genreFilters.querySelectorAll('.filter').forEach(item => item.classList.toggle('active', item.dataset.genre === 'all'));
  updateCards();
});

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

// Новости загружаются из отдельного файла updates.json.
const updatesList = document.getElementById('updatesList');

function renderUpdates(items) {
  updatesList.replaceChildren();
  if (!Array.isArray(items) || items.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'updates-loading';
    empty.textContent = 'Пока нет опубликованных обновлений.';
    updatesList.append(empty);
    return;
  }

  items.forEach(item => {
    const row = document.createElement('article');
    row.className = 'update-row';

    const number = document.createElement('div');
    number.className = 'update-date';
    number.textContent = item.number || '';
    const type = document.createElement('span');
    type.textContent = item.type || 'UPDATE';
    number.append(type);

    const content = document.createElement('div');
    const title = document.createElement('h3');
    const titleLink = document.createElement('a');
    titleLink.href = `update.html?id=${encodeURIComponent(item.id || '')}`;
    titleLink.textContent = item.title || 'Обновление NIGHTFORGE';
    title.append(titleLink);
    const description = document.createElement('p');
    description.textContent = item.description || '';
    content.append(title, description);

    const state = document.createElement('span');
    state.className = 'update-state';
    state.textContent = item.state || '';
    row.append(number, content, state);
    updatesList.append(row);
  });
}

updateCards();

fetch('updates.json')
  .then(response => {
    if (!response.ok) throw new Error('Не удалось загрузить обновления');
    return response.json();
  })
  .then(renderUpdates)
  .catch(() => {
    updatesList.replaceChildren();
    const error = document.createElement('p');
    error.className = 'updates-loading';
    error.textContent = 'Не удалось загрузить обновления. Попробуй обновить страницу позже.';
    updatesList.append(error);
  });
