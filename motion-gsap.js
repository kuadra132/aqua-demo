(() => {
  const { gsap, ScrollTrigger, SplitText } = window;
  if (!gsap || !ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  if (SplitText) gsap.registerPlugin(SplitText);

  const hero = document.querySelector('.hero');
  const media = gsap.matchMedia();
  const motion = '(prefers-reduced-motion: no-preference)';

  media.add(motion, () => {
    const title = document.querySelector('main h1');
    const split = title && SplitText?.create(title, {
      type: 'lines',
      tag: 'span',
      mask: 'lines',
      linesClass: 'hero-line',
      autoSplit: true,
      onSplit: ({ lines }) => gsap.from(lines, {
        yPercent: 95,
        duration: 0.72,
        stagger: 0.085,
        ease: 'power3.out'
      })
    });
    if (title && !split) {
      gsap.from(title, { y: 18, opacity: 0.55, duration: 0.62, clearProps: 'transform,opacity' });
    }

    gsap.from(hero ? '.hero .kicker, .hero .intro, .hero .actions, .hero .film' : '.aq-intro .kicker, .aq-lead, .aq-intro .aq-actions', {
      opacity: 0.5,
      y: 14,
      duration: 0.68,
      stagger: 0.075,
      ease: 'power3.out',
      clearProps: 'transform,opacity'
    });

    gsap.utils.toArray('.aq-hero-photo, .service-photo > div, .aq-wide-photo, .aq-case-card figure').forEach(frame => {
      gsap.from(frame, {
        clipPath: 'inset(0 10% 0 0)',
        duration: 0.72,
        ease: 'power3.out',
        immediateRender: false,
        clearProps: 'clipPath',
        scrollTrigger: { trigger: frame, start: 'clamp(top 92%)', once: true }
      });
    });

    const reveals = '.section-head, .services article, .steps > div, .gallery figure, .philosophy, .faq details, .booking form, .aq-section > h2, .aq-service-row, .aq-steps li, .aq-questions details, .aq-detail h2';
    gsap.utils.toArray(reveals).forEach(item => {
      gsap.from(item, {
        opacity: 0.45,
        y: 21,
        duration: 0.68,
        ease: 'power3.out',
        immediateRender: false,
        clearProps: 'transform,opacity',
        scrollTrigger: { trigger: item, start: 'clamp(top 90%)', once: true }
      });
    });

    if (hero) {
      const wide = matchMedia('(min-width: 851px)');
      gsap.to('.scene-frames', {
        yPercent: () => wide.matches ? 4.5 : 2,
        scale: () => wide.matches ? 1.07 : 1.035,
        ease: 'none',
        scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.7, invalidateOnRefresh: true }
      });
    }
    return () => split?.revert();
  });

  media.add('(min-width: 851px) and (hover: hover) and (pointer: fine) and ' + motion, () => {
    const cleanups = gsap.utils.toArray('.service-photo > div img, .gallery figure > img').map(image => {
      const frame = image.parentElement;
      const moveX = gsap.quickTo(image, 'x', { duration: 0.45, ease: 'power3.out' });
      const moveY = gsap.quickTo(image, 'y', { duration: 0.45, ease: 'power3.out' });
      const move = event => {
        const bounds = frame.getBoundingClientRect();
        moveX((event.clientX - bounds.left - bounds.width / 2) * 0.025);
        moveY((event.clientY - bounds.top - bounds.height / 2) * 0.02);
      };
      const reset = () => { moveX(0); moveY(0); };
      frame.addEventListener('pointermove', move, { passive: true });
      frame.addEventListener('pointerleave', reset, { passive: true });
      return () => {
        frame.removeEventListener('pointermove', move);
        frame.removeEventListener('pointerleave', reset);
      };
    });
    return () => cleanups.forEach(cleanup => cleanup());
  });
})();
