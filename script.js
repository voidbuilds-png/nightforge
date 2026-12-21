const searchInput = document.getElementById('searchInput');
const filters = document.getElementById('filters');
const cards = [...document.querySelectorAll('.pack-card')];
const emptyState = document.getElementById('emptyState');
const genreFilters = document.getElementById('genreFilters');
const resultsCount = document.getElementById('resultsCount');
const resetCatalog = document.getElementById('resetCatalog');
let activeFilter = 'all';
let activeGenre = 'all';

const initialSearch = new URLSearchParams(location.search).get('search') || '';
if (initialSearch) searchInput.value = initialSearch;

function syncFilterButtons() {
  filters.querySelectorAll('button[data-filter]').forEach(button => {
    const active = button.dataset.filter === activeFilter;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  genreFilters.querySelectorAll('button[data-genre]').forEach(button => {
    const active = button.dataset.genre === activeGenre;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

function updateCards() {
  const query = searchInput.value.trim().toLowerCase();
  let visible = 0;
  cards.forEach(card => {
    const matchesFilter = activeFilter === 'all' || card.dataset.status === activeFilter;
    const matchesGenre = activeGenre === 'all' || card.dataset.genre === activeGenre;
    const normalizeSearch = value => value
      .toLocaleLowerCase()
      .normalize('NFD')
      .replace(/[\\u0300-\\u036f]/g, '');
    const normalizedQuery = normalizeSearch(query);
    const title = normalizeSearch(card.querySelector('h3')?.textContent || '');
    const searchWords = normalizeSearch(card.dataset.search || '').split(/\\s+/).filter(Boolean);
    const titleWords = title.split(/\\s+/).filter(Boolean);
    const matchesSearch = !normalizedQuery ||
      title.startsWith(normalizedQuery) ||
      titleWords.some(word => word.startsWith(normalizedQuery)) ||
      searchWords.some(word => word.startsWith(normalizedQuery));
    const show = matchesFilter && matchesGenre && matchesSearch;
    card.hidden = !show;
    if (show) visible++;
  });
  emptyState.hidden = visible !== 0;
  resultsCount.textContent = `Найдено сборок: ${visible} из ${cards.length}`;
  const hasActiveFilters = Boolean(query) || activeFilter !== 'all' || activeGenre !== 'all';
  resetCatalog.hidden = !hasActiveFilters;
  syncFilterButtons();
}
searchInput.addEventListener('input', updateCards);
resetCatalog.addEventListener('click', () => {
  searchInput.value = '';
  activeFilter = 'all';
  activeGenre = 'all';
  updateCards();
});

filters.addEventListener('click', event => {
  const button = event.target.closest('button[data-filter]');
  if (!button) return;
  activeFilter = button.dataset.filter;
  updateCards();
});
genreFilters.addEventListener('click', event => {
  const button = event.target.closest('button[data-genre]');
  if (!button) return;
  activeGenre = button.dataset.genre;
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
