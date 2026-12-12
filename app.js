const menu = document.querySelector('.menu');
const nav = document.querySelector('#navigation');
const progress = document.querySelector('.scroll-progress span');
const compactMenu = matchMedia('(max-width: 700px)');
function toggleMenu(open) {
  nav.classList.toggle('open', open);
  nav.inert = compactMenu.matches && !open;
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
}
menu.addEventListener('click', event => {
  const open = menu.getAttribute('aria-expanded') !== 'true';
  toggleMenu(open);
  if (open && event.detail === 0) nav.querySelector('a').focus({preventScroll:true});
});
compactMenu.addEventListener('change', () => toggleMenu(false));
toggleMenu(false);
document.addEventListener('click', event => {
  if (!menu.contains(event.target) && !nav.contains(event.target)) toggleMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    toggleMenu(false);
    menu.focus();
  }
});
const frames = [
  ['foam', 'Bentley во время нанесения пены', 'Нанесение пены'],
  ['detail', 'Решётка Bentley под слоем пены', 'Обработка решётки'],
  ['wash', 'Ручная мойка кузова струёй воды', 'Ручная мойка'],
  ['coupe', 'Спорткар в открытом гараже', 'В боксе']
];
const cover = document.querySelector('#cover');
const filmControls = document.querySelector('.film-control');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let progressFrame;
function updateProgress() {
  progressFrame = undefined;
  const max = document.documentElement.scrollHeight - innerHeight;
  progress.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
}
window.addEventListener('scroll', () => {
  if (progressFrame === undefined) progressFrame = requestAnimationFrame(updateProgress);
}, {passive:true});
window.addEventListener('resize', updateProgress, {passive:true});
updateProgress();
let current = 0;
let requested = 0;
let switching = false;
let frameFade;
async function changeFrame(step) {
  requested = (requested + step + frames.length) % frames.length;
  if (switching) {
    // When the visitor returns to the visible photo, reverse the live blend.
    if (frameFade && (requested === current) !== (frameFade.playbackRate < 0)) frameFade.reverse();
    return;
  }
  switching = true;
  try {
    while (current !== requested) {
      const target = requested;
      const [file, description, label] = frames[target];
      const incoming = new Image();
      incoming.alt = '';
      incoming.className = 'previous-frame';
      incoming.sizes = cover.sizes;
      incoming.srcset = 'media/' + file + '-720.jpg 720w, media/' + file + '.jpg 1500w';
      incoming.src = 'media/' + file + '.jpg';
      filmControls.setAttribute('aria-busy', 'true');
      try { await incoming.decode(); }
      finally { filmControls.removeAttribute('aria-busy'); }
      if (requested !== target) continue;
      cover.after(incoming);
      if (!reduced.matches) {
        frameFade = incoming.animate([{opacity:0},{opacity:1}], {
          duration:640, easing:'cubic-bezier(.3,0,.2,1)'
        });
        await frameFade.finished;
        const reversed = frameFade.playbackRate < 0;
        frameFade = null;
        if (reversed) {
          incoming.remove();
          continue;
        }
      }
      cover.srcset = incoming.srcset;
      cover.src = incoming.src;
      cover.alt = description;
      current = target;
      document.querySelector('#frame-name').textContent = label;
      filmControls.style.setProperty('--position', current);
      document.querySelector('#count').textContent = String(current + 1).padStart(2, '0');
      try { await cover.decode(); } finally { incoming.remove(); }
    }
  } catch {
    requested = current;
  } finally {
    switching = false;
  }
}
document.querySelector('#prev').addEventListener('click', () => changeFrame(-1));
document.querySelector('#next').addEventListener('click', () => changeFrame(1));
const hero = document.querySelector('.hero');
const sceneFrames = cover.parentElement;
const finePointer = matchMedia('(hover:hover) and (pointer:fine)');
hero.addEventListener('pointermove', event => {
  if (finePointer.matches && !reduced.matches) {
    const rect = hero.getBoundingClientRect();
    sceneFrames.style.setProperty('--shift', ((event.clientY - rect.top) / rect.height - .5) * 10 + 'px');
  }
});
hero.addEventListener('pointerleave', () => sceneFrames.style.removeProperty('--shift'));
const slider = document.querySelector('#slider');
function updateComparison() {
  const before = slider.valueAsNumber;
  slider.parentElement.style.setProperty('--pos', `${before}%`);
  slider.setAttribute('aria-valuetext', `До — ${before}%, после — ${100 - before}%`);
}
slider.addEventListener('input', updateComparison);
window.addEventListener('pageshow', updateComparison);
updateComparison();
const service = document.querySelector('#service');

const output = document.querySelector('output');
const form = document.querySelector('form');
const submit = form.querySelector('button[type="submit"]');
form.addEventListener('change', () => {
  output.textContent = '';
  submit.disabled = false;
});
form.addEventListener('submit', event => {
  event.preventDefault();
  output.textContent = 'Демо завершено. ' + service.selectedOptions[0].text + ' · ' + form.elements.time.value + '. Визит не забронирован. Данные не отправлены.';
  submit.disabled = true;
});
if (!(window.gsap && window.ScrollTrigger) && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    if (entry.isIntersecting) {
      if (!reduced.matches) entry.target.classList.add('reveal');
      observer.unobserve(entry.target);
    }
  }), {threshold:.12});
  document.querySelectorAll('.section-head h2,.section-head>p,.services article,.inspection,.philosophy h2').forEach(el => observer.observe(el));
}

let activeScroll;
document.addEventListener('click', async event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.defaultPrevented || event.button !== 0 ||
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const target = document.getElementById(link.hash.slice(1));
  if (!target) return;
  event.preventDefault();
  activeScroll?.abort();
  const controller = new AbortController();
  activeScroll = controller;
  const {signal} = controller;
  const cancel = () => controller.abort();
  for (const type of ['wheel', 'touchstart', 'pointerdown', 'popstate']) {
    window.addEventListener(type, cancel, {passive:true, signal});
  }
  window.addEventListener('keydown', key => {
    if (['ArrowUp','ArrowDown','PageUp','PageDown','Home','End',' ','Escape','Tab'].includes(key.key)) cancel();
  }, {signal});

  if (nav.classList.contains('open')) {
    toggleMenu(false);
    await Promise.allSettled(nav.getAnimations().map(animation => animation.finished));
  }
  if (signal.aborted) return;

  const start = window.scrollY;
  const limit = document.documentElement.scrollHeight - document.documentElement.clientHeight;
  const end = Math.max(0, Math.min(limit, start + target.getBoundingClientRect().top));
  const distance = end - start;
  const duration = reduced.matches ? 0 : Math.min(1200, 800 + Math.abs(distance) * .14);
  let lastFrame;
  let elapsed = 0;
  function advance(now) {
    if (signal.aborted) return;
    // Delayed frames must not consume the entire visible transition.
    if (lastFrame !== undefined) elapsed += Math.min(64, Math.max(0, now - lastFrame));
    lastFrame = now;
    const t = !duration || Math.abs(distance) < 1 ? 1 : Math.min(1, elapsed / duration);
    const progress = t * t * (3 - 2 * t);
    window.scrollTo({top:start + distance * progress, behavior:'instant'});
    if (t < 1) {
      requestAnimationFrame(advance);
      return;
    }
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    if (!target.hasAttribute('tabindex')) {
      target.tabIndex = -1;
      target.addEventListener('blur', () => target.removeAttribute('tabindex'), {once:true});
    }
    target.focus({preventScroll:true});
    cancel();
  }
  requestAnimationFrame(advance);
}, {capture:true});
