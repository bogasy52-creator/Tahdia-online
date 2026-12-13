(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const search = $('gameSearch'), cards = [...document.querySelectorAll('.home-game')];
  if (!search || !cards.length) return;
  let category = 'all';
  const historyKey = 'tahdia-recent-v1';
  const routes = new Set(cards.map(card => card.getAttribute('href')));
  function recentGames() {
    try {
      const saved = JSON.parse(localStorage.getItem(historyKey) || '[]');
      const last = localStorage.getItem('tahdia-last-game-v14');
      return [...new Set([last, ...Array.isArray(saved) ? saved : []])].filter(x => routes.has(x)).slice(0, 8);
    } catch { return []; }
  }
  const recentButton = $('gameFilters').querySelector?.('[data-category="recent"]');
  const pick = $('gamePick');
  const normalize = value => String(value).normalize('NFKC').replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').toLowerCase().trim();
  // Include the aliases already curated in the HTML, but not image descriptions.
  const entries = cards.map(card => ({card, categories: (card.dataset.categories || '').split(/\s+/), text: normalize(card.textContent + ' ' + (card.dataset.tags || '') + ' ' + (card.getAttribute('href') || '').replace(/^\//, ''))}));
  function filterGames() {
    const terms = normalize(search.value).split(/\s+/).filter(Boolean);
    const history = recentGames();
    if (recentButton) recentButton.hidden = !history.length;
    let count = 0;
    for (const {card, categories, text} of entries) {
      const matches = (category === 'all' || (category === 'recent' ? history.includes(card.getAttribute('href')) : categories.includes(category))) && terms.every(term => text.includes(term));
      card.classList.toggle('hidden', !matches);
      if (card.style) card.style.order = category === 'recent' ? String(history.indexOf(card.getAttribute('href'))) : '';
      if (matches) count++;
    }
    $('gameResults').textContent = count === 0 ? 'لا توجد ألعاب مطابقة' : count === 1 ? 'لعبة وحدة جاهزة للعب' : count === 2 ? 'لعبتين جاهزة للعب' : count <= 10 ? count + ' ألعاب جاهزة للعب' : count + ' لعبة جاهزة للعب';
    if (pick) pick.disabled = !count;
    $('gameEmpty').classList.toggle('hidden', count > 0);
  }
  if (pick) pick.onclick = () => {
    const visible = cards.filter(card => !card.classList.contains('hidden'));
    const fresh = visible.filter(card => !recentGames().includes(card.getAttribute('href')));
    const choices = fresh.length ? fresh : visible;
    choices[Math.floor(Math.random() * choices.length)]?.click();
  };
  window.addEventListener?.('pageshow', filterGames);
  search.addEventListener('input', filterGames);
  $('gameFilters').addEventListener('click', event => {
    const button = event.target.closest('[data-category]');
    if (!button) return;
    category = button.dataset.category;
    $('gameFilters').querySelectorAll('button').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    filterGames();
  });
  $('gameReset').onclick = () => {
    category = 'all'; search.value = '';
    $('gameFilters').querySelectorAll('button').forEach(item => item.setAttribute('aria-pressed', String(item.dataset.category === 'all')));
    filterGames(); search.focus();
  };
  const allowed = new Map(cards.map(card => [card.getAttribute('href'), card]));
  try {
    const last = allowed.get(localStorage.getItem('tahdia-last-game-v14'));
    if (last) {
      $('lastGame').href = last.getAttribute('href');
      $('lastGameName').textContent = last.querySelector('h3').textContent;
      $('lastGame').classList.remove('hidden');
    }
  } catch {}
  document.querySelectorAll('[data-game-route], .home-game').forEach(link => link.addEventListener('click', () => {
    const route = link.dataset.gameRoute || link.getAttribute('href');
    if (allowed.has(route)) try {
      const history = recentGames().filter(x => x !== route);
      localStorage.setItem('tahdia-last-game-v14', route);
      localStorage.setItem(historyKey, JSON.stringify([route, ...history].slice(0,8)));
    } catch {}
  }));
  // 33.4.0: no room or quick-match box on the home page; each game has its own inside
  $('editProfile').onclick = async () => {
    const name = prompt('اكتب اسم اللاعب', window.BS_CAREER.get().name);
    if (!name?.trim()) return;
    try { await window.BS_CAREER.rename(name.trim()); }
    catch (error) { window.BS_PLATFORM?.toast?.(error.message); }
  };
  filterGames();
})();
