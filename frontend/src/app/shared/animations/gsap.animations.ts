import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

// ── Product card staggered scroll reveal ──────────────────
export function revealProductCards(containerSelector = '.products-grid'): void {
  gsap.fromTo(
    `${containerSelector} .product-card`,
    { opacity: 0, y: 60, scale: 0.96 },
    {
      opacity: 1,
      y: 0,
      scale: 1,
      duration: 0.7,
      ease: 'power3.out',
      stagger: 0.07,
      scrollTrigger: {
        trigger: containerSelector,
        start: 'top 88%',
        toggleActions: 'play none none reverse',
      },
    }
  );
}

// ── Hero section entrance ─────────────────────────────────
export function animateHero(): void {
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });
  tl.fromTo('.hero-eyebrow',  { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.6 })
    .fromTo('.hero-title .word', { opacity: 0, yPercent: 100 },
      { opacity: 1, yPercent: 0, duration: 0.8, stagger: 0.12 }, '-=0.3')
    .fromTo('.hero-subtitle', { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: 0.6 }, '-=0.4')
    .fromTo('.hero-cta',      { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.5 }, '-=0.3');
}

// ── Hero image parallax ───────────────────────────────────
export function heroParallax(imageSelector = '.hero-image'): void {
  gsap.to(imageSelector, {
    yPercent: -20,
    ease: 'none',
    scrollTrigger: {
      trigger: '.hero-section',
      start: 'top top',
      end: 'bottom top',
      scrub: true,
    },
  });
}

// ── Filter panel slide-in ─────────────────────────────────
export function animateFilterPanel(): void {
  gsap.from('.filter-panel', {
    x: -40,
    opacity: 0,
    duration: 0.5,
    ease: 'power2.out',
  });
}

// ── Section title reveal ──────────────────────────────────
export function revealSectionTitle(trigger: string): void {
  gsap.fromTo(
    `${trigger} .section-title`,
    { opacity: 0, y: 40 },
    {
      opacity: 1, y: 0, duration: 0.7, ease: 'power2.out',
      scrollTrigger: { trigger, start: 'top 85%' },
    }
  );
}

// ── Recommendation cards horizontal slide-in ──────────────
export function revealRecommendationCards(): void {
  gsap.fromTo(
    '.reco-card',
    { opacity: 0, x: 50 },
    {
      opacity: 1,
      x: 0,
      duration: 0.6,
      ease: 'power2.out',
      stagger: 0.09,
      scrollTrigger: {
        trigger: '.reco-track',
        start: 'top 90%',
      },
    }
  );
}

// ── Cart drawer slide-in ──────────────────────────────────
export function openCartDrawer(drawerEl: HTMLElement): void {
  gsap.fromTo(drawerEl, { x: '100%' }, { x: '0%', duration: 0.45, ease: 'power3.inOut' });
}

export function closeCartDrawer(drawerEl: HTMLElement, onComplete: () => void): void {
  gsap.to(drawerEl, { x: '100%', duration: 0.4, ease: 'power3.inOut', onComplete });
}

// ── Refresh scroll triggers after DOM changes ─────────────
export function refreshScrollTriggers(): void {
  ScrollTrigger.refresh();
}
