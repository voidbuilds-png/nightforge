const searchInput = document.getElementById('searchInput');
const filters = document.getElementById('filters');
const cards = [...document.querySelectorAll('.pack-card')];
const emptyState = document.getElementById('emptyState');
let activeFilter = 'all';

function updateCards() {
  const query = searchInput.value.trim().toLowerCase();
  let visible = 0;
  cards.forEach(card => {
    const matchesFilter = activeFilter === 'all' || card.dataset.status === activeFilter;
    const matchesSearch = card.dataset.search.toLowerCase().includes(query) || card.innerText.toLowerCase().includes(query);
    const show = matchesFilter && matchesSearch;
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
document.getElementById('menuToggle').addEventListener('click', () => {
  document.getElementById('nav').classList.toggle('open');
});
document.querySelectorAll('.nav a').forEach(link => link.addEventListener('click', () => {
  document.getElementById('nav').classList.remove('open');
}));
