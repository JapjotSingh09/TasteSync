import { useEffect } from 'react';

/**
 * Initializes global interactive 3D enhancements:
 * 1. 3D magnetic tilt effect on cards (.panel, .feature-card, .metric-card, .insight-card, .step-card, .setup-card, .decide-cat-card, .decide-option-card)
 * 2. 3D press physics & ripple coordinate glow on all buttons
 * 3. Scroll-driven reveal and 3D depth tilt on elements (.reveal-3d)
 */
export function useInteractive3D() {
  useEffect(() => {
    // 1. Magnetic Card 3D Tilt
    const handlePointerMove = (e: PointerEvent) => {
      // Find closest tiltable element
      const target = (e.target as HTMLElement | null)?.closest?.(
        '.panel, .feature-card, .metric-card, .insight-card, .step-card, .setup-card, .decide-cat-card, .decide-option-card, .wheel-result-card, .summary-banner'
      ) as HTMLElement | null;

      if (!target) return;

      const rect = target.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;

      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      // Calculate tilt angles (-10deg to +10deg)
      const rotateX = ((y - centerY) / centerY) * -9;
      const rotateY = ((x - centerX) / centerX) * 9;

      // Update CSS variables for 3D tilt and specular lighting reflection
      target.style.setProperty('--mouse-x', `${x}px`);
      target.style.setProperty('--mouse-y', `${y}px`);
      target.style.setProperty('--tilt-x', `${rotateX.toFixed(2)}deg`);
      target.style.setProperty('--tilt-y', `${rotateY.toFixed(2)}deg`);
      target.classList.add('has-tilt-active');
    };

    const handlePointerLeave = (e: PointerEvent) => {
      const target = (e.target as HTMLElement | null)?.closest?.(
        '.panel, .feature-card, .metric-card, .insight-card, .step-card, .setup-card, .decide-cat-card, .decide-option-card, .wheel-result-card, .summary-banner'
      ) as HTMLElement | null;

      if (target) {
        target.style.removeProperty('--tilt-x');
        target.style.removeProperty('--tilt-y');
        target.classList.remove('has-tilt-active');
      }
    };

    // 2. Button 3D Press, ripple origin, and magnetic micro-tilt
    const handleButtonPointerMove = (e: PointerEvent) => {
      const btn = (e.target as HTMLElement | null)?.closest?.(
        '.btn, .category-tab, .segmented button, .rating-slider__tick, .sidebar__link, .sidebar__reset'
      ) as HTMLElement | null;

      if (!btn) return;

      const rect = btn.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;

      const rotX = ((y - centerY) / centerY) * -12;
      const rotY = ((x - centerX) / centerX) * 12;

      btn.style.setProperty('--btn-x', `${x}px`);
      btn.style.setProperty('--btn-y', `${y}px`);
      btn.style.setProperty('--btn-tilt-x', `${rotX.toFixed(2)}deg`);
      btn.style.setProperty('--btn-tilt-y', `${rotY.toFixed(2)}deg`);
    };

    const handleButtonPointerLeave = (e: PointerEvent) => {
      const btn = (e.target as HTMLElement | null)?.closest?.(
        '.btn, .category-tab, .segmented button, .rating-slider__tick, .sidebar__link, .sidebar__reset'
      ) as HTMLElement | null;

      if (btn) {
        btn.style.removeProperty('--btn-tilt-x');
        btn.style.removeProperty('--btn-tilt-y');
      }
    };

    // 3. Scroll Reveal Observer with 3D entry
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible-3d');
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -40px 0px',
      }
    );

    const observeElements = () => {
      const elements = document.querySelectorAll(
        '.landing-section, .hero__visual, .hero__copy, .feature-card, .step-card, .metric-card, .chart-panel, .insight-card, .report-summary, .report-section, .settings-card, .decide-match-panel, .wheel-stage, .setup-card'
      );
      elements.forEach((el) => {
        if (!el.classList.contains('reveal-3d')) {
          el.classList.add('reveal-3d');
          observer.observe(el);
        }
      });
    };

    observeElements();

    // Re-observe if DOM updates
    const mutationObserver = new MutationObserver(() => {
      observeElements();
    });
    mutationObserver.observe(document.body, { childList: true, subtree: true });

    document.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerout', handlePointerLeave, { passive: true });
    document.addEventListener('pointermove', handleButtonPointerMove, { passive: true });
    document.addEventListener('pointerout', handleButtonPointerLeave, { passive: true });

    return () => {
      observer.disconnect();
      mutationObserver.disconnect();
      document.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerout', handlePointerLeave);
      document.removeEventListener('pointermove', handleButtonPointerMove);
      document.removeEventListener('pointerout', handleButtonPointerLeave);
    };
  }, []);
}
