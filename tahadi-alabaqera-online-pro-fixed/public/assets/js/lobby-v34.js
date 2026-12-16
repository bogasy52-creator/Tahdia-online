/* 33.42.0 — احتكار's start screen: the rules open in a pop-up from «شرح اللعبة», and «عشوائي» picks the settings. */
(function () {
  'use strict';
  const intro = document.getElementById('mpIntro');
  const rules = intro && intro.querySelector('.ng-rules');
  if (!intro || !rules || intro.querySelector('.v34-tools')) return;
  const tools = document.createElement('div'); tools.className = 'v34-tools';
  const how = document.createElement('button'); how.type = 'button'; how.className = 'v34-how-open'; how.setAttribute('aria-haspopup', 'dialog'); how.textContent = '📖 شرح اللعبة';
  how.addEventListener('click', () => {
    const shade = document.createElement('div'); shade.className = 'v34-how'; shade.setAttribute('role', 'dialog'); shade.setAttribute('aria-modal', 'true'); shade.setAttribute('aria-labelledby', 'v34HowTitle');
    const card = document.createElement('div'); card.className = 'v34-how-card';
    const h3 = document.createElement('h3'); h3.id = 'v34HowTitle'; h3.textContent = 'شرح احتكار'; card.append(h3);
    const ol = document.createElement('ol');
    for (const li of rules.querySelectorAll('li')) { const item = document.createElement('li'); item.textContent = (li.querySelector('span') || li).textContent.trim(); ol.append(item); }
    card.append(ol);
    const ok = document.createElement('button'); ok.type = 'button'; ok.className = 'v34-how-ok'; ok.textContent = 'فهمت، يلا نلعب'; card.append(ok);
    const close = () => { shade.remove(); document.removeEventListener('keydown', esc, true); how.focus({ preventScroll: true }); };
    const esc = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    ok.addEventListener('click', close);
    shade.addEventListener('click', (e) => { if (e.target === shade) close(); });
    document.addEventListener('keydown', esc, true);
    shade.append(card); document.body.append(shade); ok.focus({ preventScroll: true });
  });
  tools.append(how);
  const groups = [...intro.querySelectorAll('[role="group"]')];
  if (groups.some((g) => g.querySelectorAll('button').length > 1)) {
    const dice = document.createElement('button'); dice.type = 'button'; dice.className = 'v34-random'; dice.setAttribute('aria-label', 'اختيار عشوائي للإعدادات'); dice.textContent = '🎲 عشوائي';
    dice.addEventListener('click', () => {
      for (const g of groups) {
        const options = [...g.querySelectorAll('button')].filter((b) => !b.disabled && !b.hidden && b.offsetParent !== null);
        if (options.length > 1) options[Math.floor(Math.random() * options.length)].click();
      }
      dice.classList.remove('is-rolling'); void dice.offsetWidth; dice.classList.add('is-rolling');
    });
    tools.append(dice);
  }
  rules.dataset.v34Moved = '';
  rules.before(tools);
})();
