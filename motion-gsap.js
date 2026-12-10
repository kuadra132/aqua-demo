(() => {
  if (!window.gsap || !window.ScrollTrigger) return;

  const { gsap, ScrollTrigger } = window;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  gsap.registerPlugin(ScrollTrigger);

  const mm = gsap.matchMedia();
  mm.add({
    desktop: '(min-width: 851px)',
    touch: '(max-width: 850px)',
    reduce: '(prefers-reduced-motion: reduce)'
  }, (context) => {
    const { desktop, reduce } = context.conditions;
    if (reduce) return () => {};

    const hero = document.querySelector('.hero');
    const title = document.querySelector('.hero h1');
    const kicker = document.querySelector('.hero .kicker');
    const intro = document.querySelector('.hero .intro');
    const actions = document.querySelector('.hero .actions');
    const film = document.querySelector('.hero .film');
    const cover = document.querySelector('#cover');
    if (!hero || !title || !cover) return () => {};

    const split = window.SplitText ? new window.SplitText(title, { type: 'lines', linesClass: 'hero-line' }) : null;
    const lines = split ? split.lines : title.querySelectorAll('br, em');
    const introNodes = [kicker, ...(lines || []), intro, actions, film].filter(Boolean);
    gsap.from(introNodes, {
      autoAlpha: 0,
      y: (i) => i < 3 ? 22 : 14,
      duration: 0.8,
      stagger: 0.075,
      ease: 'power3.out',
      clearProps: 'all'
    });

    const parallax = gsap.to(cover, {
      yPercent: desktop ? 6 : 2,
      scale: desktop ? 1.08 : 1.05,
      ease: 'none',
      paused: true,
      scrollTrigger: {
        trigger: hero,
        start: 'top top',
        end: 'bottom top',
        scrub: 0.7
      }
    });

    const reveals = gsap.utils.toArray('.section-head, .services article, .steps > div, .gallery figure, .philosophy, .faq details, .booking form');
    gsap.set(reveals, { autoAlpha: 0, y: 24 });
    ScrollTrigger.batch(reveals, {
      start: 'top 88%',
      once: true,
      onEnter: (batch) => gsap.to(batch, {
        autoAlpha: 1,
        y: 0,
        duration: 0.72,
        stagger: 0.06,
        ease: 'power3.out',
        overwrite: 'auto'
      })
    });

    const cards = gsap.utils.toArray('.services article, .gallery figure');
    const cleanups = [];
    if (desktop) {
      cards.forEach((card) => {
        const image = card.querySelector('img');
        if (!image) return;
        const moveX = gsap.quickTo(image, 'x', { duration: 0.45, ease: 'power3.out' });
        const moveY = gsap.quickTo(image, 'y', { duration: 0.45, ease: 'power3.out' });
        const onMove = (event) => {
          const bounds = card.getBoundingClientRect();
          moveX((event.clientX - bounds.left - bounds.width / 2) * 0.025);
          moveY((event.clientY - bounds.top - bounds.height / 2) * 0.02);
        };
        const reset = () => { moveX(0); moveY(0); };
        card.addEventListener('pointermove', onMove, { passive: true });
        card.addEventListener('pointerleave', reset, { passive: true });
        cleanups.push(() => {
          card.removeEventListener('pointermove', onMove);
          card.removeEventListener('pointerleave', reset);
        });
      });
    }

    return () => {
      parallax.scrollTrigger?.kill();
      parallax.kill();
      split?.revert();
      cleanups.forEach((cleanup) => cleanup());
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
    };
  });

  reduced.addEventListener('change', () => ScrollTrigger.refresh());
})();
