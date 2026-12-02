const stage = document.querySelector('#stage');
const slides = [...stage.querySelectorAll('.slide')];
const previous = document.querySelector('#previous');
const next = document.querySelector('#next');
const counter = document.querySelector('#counter');
const notes = document.querySelector('#notes');
const notesButton = document.querySelector('#notes-button');
const fullscreenButton = document.querySelector('#fullscreen');
const menu = document.querySelector('#slide-menu');
const menuButton = document.querySelector('#menu-button');
const list = document.querySelector('#slide-list');
let current = -1;
let language = 'en';

const languageButton = document.querySelector('#language');
const translations = [];
const textWalker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
for (let node = textWalker.nextNode(); node; node = textWalker.nextNode()) {
  if (node.parentElement.closest('#phase-copy, #format-next')) continue;
  const trimmed = node.nodeValue.trim();
  const key = trimmed.replace(/\s+/g, ' ');
  if (!Object.hasOwn(khmer, key)) continue;
  const source = node.nodeValue;
  const textNode = node;
  translations.push({ source: key, update: value => { textNode.nodeValue = source.replace(trimmed, value); } });
}
for (const element of document.querySelectorAll('[title], [aria-label], img[alt]')) {
  for (const attribute of ['title', 'aria-label', 'alt']) {
    const source = element.getAttribute(attribute);
    if (!Object.hasOwn(khmer, source)) continue;
    translations.push({ source, update: value => element.setAttribute(attribute, value) });
  }
}

function t(source) {
  return language === 'km' && Object.hasOwn(khmer, source) ? khmer[source] : source;
}

function menuLabel(slide, index) {
  return `${String(index + 1).padStart(2, '0')}  ·  ${t(slide.dataset.name)}`;
}

function updateNotes(slide) {
  document.querySelector('#notes-title').textContent = t(slide.dataset.name);
  const source = slide.querySelector('aside');
  document.querySelector('#notes-content').replaceChildren(
    ...(source ? [...source.childNodes].map(node => node.cloneNode(true)) : [t('No speaker notes for this slide.')])
  );
}

function toggleLanguage() {
  language = language === 'en' ? 'km' : 'en';
  document.documentElement.lang = language;
  document.title = `${t('Phnom Penh Tenpin 2027')} · ${t('Team Classic Rollers')}`;
  languageButton.textContent = language === 'km' ? 'English' : 'ខ្មែរ';
  languageButton.lang = language === 'km' ? 'en' : 'km';
  languageButton.setAttribute('aria-label', language === 'km' ? 'Present in English' : 'បង្ហាញជាភាសាខ្មែរ');
  for (const { source, update } of translations) update(t(source));
  slides.forEach((slide, index) => { list.children[index].firstElementChild.textContent = menuLabel(slide, index); });
  updateNotes(slides[current]);
  if (slides[current] === format) showFormat(phaseIndex, false);
}
languageButton.addEventListener('click', toggleLanguage);

const format = document.querySelector('#format');
const formatScreen = document.querySelector('#format-screen');
const formatField = document.querySelector('#format-field');
const formatNext = document.querySelector('#format-next');
const phaseCopy = document.querySelector('#phase-copy');
const phaseTitle = document.querySelector('#phase-title');
const phaseDetail = document.querySelector('#phase-detail');
const divisionButtons = [...format.querySelectorAll('[data-division]')];
const phases = [
  { id: 'field', detail: 'Everyone begins in qualifying.', next: 'Start qualifying' },
  { id: 'games', title: 'Six qualifying games', detail: 'The field is ranked after the sixth game.', next: 'Reveal the top five' },
  { id: 'cut', title: 'Five bowlers advance', detail: 'The top five qualify in each division.', next: 'Place #4 and #5' },
  { id: 'placements', title: 'Fourth and fifth are set', detail: 'Seeds #4 and #5 finish in their qualifying positions.', next: 'Show the semifinal' },
  { id: 'semifinal', title: '#3 vs #2', detail: 'Seed #1 waits in the title match.', next: 'Show the title match' },
  { id: 'final', title: 'Winner vs #1', detail: 'The semifinal winner bowls against seed #1 for the title.', next: 'Next slide' },
];
const indicators = phases.map(() => {
  const dot = document.createElement('span');
  document.querySelector('#phase-progress').append(dot);
  return dot;
});
const divisionSizes = divisionButtons.map(button => Number(button.dataset.division));
const tokens = Array.from({ length: Math.max(...divisionSizes) }, () => {
  const token = document.createElement('span');
  token.className = 'player-token';
  formatField.append(token);
  return token;
});
let fieldSize = Number(divisionButtons.find(button => button.getAttribute('aria-pressed') === 'true').dataset.division);
let phaseIndex = 0;

function showFormat(index, animate = true) {
  phaseIndex = index;
  const phase = phases[index];
  if (!animate) formatScreen.classList.add('instant');
  formatScreen.dataset.phase = phase.id;
  phaseTitle.textContent = phase.title ? t(phase.title) : language === 'km' ? `រំពឹងអ្នកចូលរួម ${fieldSize} នាក់` : `${fieldSize} expected players`;
  phaseDetail.textContent = t(phase.detail);
  formatNext.firstChild.nodeValue = t(phase.next) + ' ';
  const showingSeeds = index >= 2;
  const rows = Math.ceil(fieldSize / 12);
  const columns = Math.ceil(fieldSize / rows);

  tokens.forEach((token, position) => {
    const seed = position + 1;
    let x = ((position % columns + .5) / columns) * 100;
    let y = ((Math.floor(position / columns) + .5) / rows) * 100;
    let label = '';
    let state = position < fieldSize ? 'field-player' : 'out';
    if (showingSeeds) {
      label = '#' + seed;
      if (seed <= 5) {
        x = 15 + position * 17.5;
        y = 50;
        state = index >= 3 && seed >= 4 ? 'placed' : 'seed';
        if (index === 4 && seed === 1) state = 'waiting';
      } else {
        state = 'out';
      }
      if (index === 5) {
        state = seed <= 2 ? 'seed' : 'out';
        if (seed === 1) x = 68;
        if (seed === 2) {
          x = 32;
          label = t('SF winner');
          state = 'winner';
        }
      }
    }
    token.dataset.state = state;
    token.style.setProperty('--x', x + '%');
    token.style.setProperty('--y', y + '%');
    token.textContent = label;
  });
  indicators.forEach((dot, position) => {
    dot.classList.toggle('reached', position <= index);
  });
  if (animate) {
    phaseCopy.classList.remove('phase-enter');
    void phaseCopy.offsetWidth;
    phaseCopy.classList.add('phase-enter');
  } else {
    void formatScreen.offsetWidth;
    formatScreen.classList.remove('instant');
  }
}

function advance(direction) {
  if (slides[current] === format) {
    const nextPhase = phaseIndex + direction;
    if (nextPhase >= 0 && nextPhase < phases.length) {
      showFormat(nextPhase);
      return;
    }
  }
  go(current + direction);
}

for (const button of divisionButtons) {
  button.addEventListener('click', () => {
    const count = Number(button.dataset.division);
    if (fieldSize === count) return;
    fieldSize = count;
    for (const choice of divisionButtons) {
      choice.setAttribute('aria-pressed', String(choice === button));
    }
    showFormat(0);
  });
}
formatNext.addEventListener('click', () => {
  const leaving = phaseIndex === phases.length - 1;
  advance(1);
  if (leaving) next.focus({ preventScroll: true });
});

function fitStage() {
  const width = document.documentElement.clientWidth;
  const height = document.documentElement.clientHeight || innerHeight;
  stage.style.setProperty('--scale', Math.min(width / 1600, (height - 54) / 900));
}

function readHash() {
  const index = slides.findIndex(slide => '#' + slide.id === location.hash);
  return Math.max(0, index);
}

function go(index) {
  const target = Math.max(0, Math.min(index, slides.length - 1));
  if (target === current) return;
  current = target;
  if (slides[current] === format) showFormat(0, false);
  slides.forEach((slide, position) => {
    const active = position === current;
    slide.classList.toggle('active', active);
    slide.inert = !active;
    slide.setAttribute('aria-hidden', String(!active));
    const item = list.children[position].firstElementChild;
    if (active) item.setAttribute('aria-current', 'step');
    else item.removeAttribute('aria-current');
  });

  const slide = slides[current];
  counter.textContent = `${current + 1} / ${slides.length}`;
  previous.disabled = current === 0;
  next.disabled = current === slides.length - 1;
  document.documentElement.style.setProperty('--progress', (current + 1) / slides.length);
  updateNotes(slide);
  try {
    history.replaceState(null, '', '#' + slide.id);
  } catch {
    if (location.hash !== '#' + slide.id) location.hash = slide.id;
  }
}

function replay() {
  const slide = slides[current];
  if (slide === format) showFormat(0, false);
  slide.classList.remove('active');
  void slide.offsetWidth;
  slide.classList.add('active');
}

function toggleNotes() {
  notes.hidden = !notes.hidden;
  notesButton.setAttribute('aria-pressed', String(!notes.hidden));
}

async function fullscreen() {
  if (!document.fullscreenEnabled) return;
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    fullscreenButton.title = t('Fullscreen is unavailable in this browser view');
  }
}

slides.forEach((slide, index) => {
  slide.querySelectorAll('.reveal').forEach((part, position) => {
    part.style.setProperty('--delay', `${45 + Math.min(position, 8) * 85}ms`);
  });
  const li = document.createElement('li');
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = menuLabel(slide, index);
  button.addEventListener('click', () => {
    go(index);
    menu.close();
  });
  li.append(button);
  list.append(li);
});

previous.addEventListener('click', () => advance(-1));
next.addEventListener('click', () => advance(1));
notesButton.addEventListener('click', toggleNotes);
fullscreenButton.addEventListener('click', fullscreen);
document.querySelector('#replay').addEventListener('click', replay);
menuButton.addEventListener('click', () => menu.showModal());

window.addEventListener('resize', fitStage);
window.addEventListener('hashchange', () => go(readHash()));
document.addEventListener('fullscreenchange', () => {
  fullscreenButton.setAttribute('aria-pressed', String(Boolean(document.fullscreenElement)));
  fitStage();
});
document.addEventListener('keydown', event => {
  if (menu.open || event.altKey || event.metaKey || event.ctrlKey) return;
  if (event.key === ' ' && event.target.closest('button, a')) return;
  switch (event.key.toLowerCase()) {
    case 'arrowright': case 'pagedown': case ' ': advance(1); break;
    case 'arrowleft': case 'pageup': advance(-1); break;
    case 'home': go(0); break;
    case 'end': go(slides.length - 1); break;
    case 'f': fullscreen(); break;
    case 'n': toggleNotes(); break;
    case 'r': replay(); break;
    case 'm': menu.showModal(); break;
    case 'escape': if (!notes.hidden) toggleNotes(); else return; break;
    default: return;
  }
  event.preventDefault();
});

let start;
stage.addEventListener('touchstart', event => {
  const point = event.changedTouches[0];
  start = { x: point.clientX, y: point.clientY };
}, { passive: true });
stage.addEventListener('touchend', event => {
  if (!start) return;
  const point = event.changedTouches[0];
  const dx = point.clientX - start.x;
  const dy = point.clientY - start.y;
  if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) advance(dx < 0 ? 1 : -1);
  start = undefined;
}, { passive: true });
stage.addEventListener('touchcancel', () => { start = undefined; }, { passive: true });

fitStage();
go(readHash());
