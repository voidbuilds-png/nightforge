const article = document.getElementById('updateArticle');
const params = new URLSearchParams(window.location.search);
const requestedId = params.get('id');

function addText(tag, className, value, parent) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = value || '';
  parent.append(element);
  return element;
}

fetch('updates.json')
  .then(response => {
    if (!response.ok) throw new Error('Updates unavailable');
    return response.json();
  })
  .then(items => {
    const item = items.find(entry => entry.id === requestedId);
    article.replaceChildren();
    if (!item) {
      addText('div', 'eyebrow', 'NIGHTFORGE / DEVLOG', article);
      addText('h1', '', 'Запись не найдена', article);
      addText('p', 'update-article-lead', 'Возможно, ссылка устарела или запись была перемещена.', article);
      const back = addText('a', 'button button-primary update-back-button', 'Вернуться к обновлениям', article);
      back.href = 'index.html#updates';
      return;
    }

    addText('div', 'eyebrow', 'NIGHTFORGE / ' + (item.type || 'UPDATE'), article);
    addText('h1', '', item.title, article);
    addText('p', 'update-article-meta', [item.date, item.state].filter(Boolean).join(' · '), article);
    addText('p', 'update-article-lead', item.description, article);
    if (typeof item.image === 'string' && item.image.trim()) {
      const figure = document.createElement('figure');
      figure.className = 'update-article-image';
      const image = document.createElement('img');
      image.src = item.image;
      image.alt = item.imageAlt || item.title || 'Изображение к обновлению NIGHTFORGE';
      image.loading = 'lazy';
      image.decoding = 'async';
      image.addEventListener('error', () => figure.remove(), { once: true });
      figure.append(image);
      article.append(figure);
    }
    const body = document.createElement('div');
    body.className = 'update-article-body';
    (item.content || '').split(/\n\s*\n/).filter(Boolean).forEach(paragraph => {
      addText('p', '', paragraph, body);
    });
    article.append(body);
    const back = addText('a', 'button button-ghost update-back-button', '← Все обновления', article);
    back.href = 'index.html#updates';
  })
  .catch(() => {
    article.replaceChildren();
    addText('p', 'updates-loading', 'Не удалось загрузить запись. Попробуй обновить страницу позже.', article);
  });

const menuToggle = document.getElementById('menuToggle');
const nav = document.getElementById('nav');
if (menuToggle && nav) {
  menuToggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    menuToggle.setAttribute('aria-label', isOpen ? 'Закрыть меню' : 'Открыть меню');
    menuToggle.textContent = isOpen ? '✕' : '☰';
  });
  nav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
    nav.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Открыть меню');
    menuToggle.textContent = '☰';
  }));
}
