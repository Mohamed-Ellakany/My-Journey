import gsap from 'gsap';
import { createIcons, icons } from 'lucide';

/**
 * Bottom-sheet navigation for phones & tablets (< md), where the
 * editorial top nav is hidden. Nav buttons reuse `data-nav-action`
 * so TopHud wires them exactly like the desktop links.
 */
export class MobileNav {
  constructor() {
    this.root = document.getElementById('mobile-nav');
    this.trigger = document.getElementById('mobile-menu-btn');
    this.sheet = this.root?.querySelector('.mobile-nav-sheet');
    this.backdrop = this.root?.querySelector('.mobile-nav-backdrop');
    this.isOpen = false;
    if (!this.root || !this.trigger || !this.sheet) return;

    createIcons({ icons, root: this.root });

    this.trigger.addEventListener('click', () => (this.isOpen ? this.close() : this.open()));
    this.root.querySelectorAll('[data-mobile-nav-close]').forEach((el) =>
      el.addEventListener('click', () => this.close())
    );
    // Any action inside the sheet closes it (nav, Quick View, CV download)
    this.root.querySelectorAll('[data-nav-action], [data-quick-view-open], a[href]').forEach((el) =>
      el.addEventListener('click', () => this.close({ restoreFocus: false }))
    );

    document.addEventListener('keydown', (e) => {
      if (this.isOpen && e.key === 'Escape') {
        e.stopPropagation();
        this.close();
      }
    }, true);

    this.bindSwipeToClose();

    // Auto-close if the viewport grows into desktop layout
    window.matchMedia('(min-width: 768px)').addEventListener?.('change', (mq) => {
      if (mq.matches) this.close({ restoreFocus: false, instant: true });
    });
  }

  open() {
    if (this.isOpen) return;
    this.isOpen = true;
    this.root.classList.add('is-open');
    this.root.setAttribute('aria-hidden', 'false');
    this.trigger.setAttribute('aria-expanded', 'true');
    this.trigger.classList.add('is-active');

    gsap.killTweensOf([this.sheet, this.backdrop]);
    gsap.fromTo(this.backdrop, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: 'power2.out' });
    gsap.fromTo(this.sheet, { yPercent: 100 }, { yPercent: 0, duration: 0.42, ease: 'power3.out' });

    const items = this.sheet.querySelectorAll('.mobile-nav-item, .mobile-nav-actions > *');
    gsap.fromTo(items, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.22, stagger: 0.015, delay: 0.01, ease: 'power2.out' });

    window.setTimeout(() => this.sheet.querySelector('.mobile-nav-item')?.focus({ preventScroll: true }), 60);
  }

  close({ restoreFocus = true, instant = false } = {}) {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.trigger.setAttribute('aria-expanded', 'false');
    this.trigger.classList.remove('is-active');
    this.root.setAttribute('aria-hidden', 'true');

    const finish = () => {
      this.root.classList.remove('is-open');
      gsap.set(this.sheet, { clearProps: 'transform' });
    };

    gsap.killTweensOf([this.sheet, this.backdrop]);
    if (instant) {
      finish();
    } else {
      gsap.to(this.backdrop, { opacity: 0, duration: 0.22, ease: 'power2.in' });
      gsap.to(this.sheet, { yPercent: 100, duration: 0.28, ease: 'power2.in', onComplete: finish });
    }
    if (restoreFocus) this.trigger.focus({ preventScroll: true });
  }

  bindSwipeToClose() {
    let startY = null;
    let dy = 0;
    this.sheet.addEventListener('touchstart', (e) => {
      startY = e.touches[0].clientY;
      dy = 0;
    }, { passive: true });
    this.sheet.addEventListener('touchmove', (e) => {
      if (startY === null) return;
      dy = Math.max(0, e.touches[0].clientY - startY);
      gsap.set(this.sheet, { y: dy });
    }, { passive: true });
    this.sheet.addEventListener('touchend', () => {
      if (startY === null) return;
      startY = null;
      if (dy > 80) {
        gsap.set(this.sheet, { y: 0 });
        this.close();
      } else {
        gsap.to(this.sheet, { y: 0, duration: 0.2, ease: 'power2.out' });
      }
    });
  }
}
