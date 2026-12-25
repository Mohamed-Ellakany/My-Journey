import gsap from 'gsap';

export class LoadingScreen {
  constructor() {
    this.el = document.getElementById('loading-screen');
    this.bar = document.getElementById('loading-bar');
    this.percent = document.getElementById('loading-percent');
    this.status = document.getElementById('loading-status');
    this.fallback = document.getElementById('loading-fallback');
    this.fallbackTitle = document.getElementById('loading-fallback-title');
    this.fallbackText = document.getElementById('loading-fallback-text');
    this.retryBtn = document.getElementById('loading-retry-btn');
    this.isHidden = false;
    this.slowTimer = null;

    this.retryBtn?.addEventListener('click', () => window.location.reload());
  }

  setProgress(value, statusText) {
    const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
    if (this.bar) this.bar.style.width = `${pct}%`;
    if (this.percent) this.percent.textContent = `${pct}%`;
    if (statusText && this.status) this.status.textContent = statusText;
  }

  /** After `ms`, offer Quick View if the 3D world still hasn't loaded. */
  startSlowWatchdog(ms = 15000) {
    this.slowTimer = window.setTimeout(() => {
      if (this.isHidden) return;
      this.showFallback({
        title: 'Taking longer than usual…',
        text: 'The 3D world is still loading on this connection. Browse the full portfolio instantly meanwhile.',
        canRetry: false
      });
    }, ms);
  }

  showFallback({ title, text, canRetry }) {
    if (!this.fallback) return;
    if (this.fallbackTitle) this.fallbackTitle.textContent = title;
    if (this.fallbackText) this.fallbackText.textContent = text;
    this.retryBtn?.classList.toggle('hidden', !canRetry);
    if (this.fallback.classList.contains('hidden')) {
      this.fallback.classList.remove('hidden');
      gsap.fromTo(this.fallback, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' });
    }
  }

  /** Fatal error: stop the progress UI and show Retry + Quick View. */
  showError({ title = 'The 3D world couldn’t load', text, canRetry = true } = {}) {
    window.clearTimeout(this.slowTimer);
    this.el?.classList.add('has-error');
    if (this.status) this.status.textContent = 'Loading stopped';
    if (this.percent) this.percent.textContent = '';
    this.showFallback({
      title,
      text: text || 'Something went wrong while preparing the 3D experience. You can retry, or open the fast Quick View version of the portfolio.',
      canRetry
    });
  }

  hide() {
    if (!this.el) return;
    this.isHidden = true;
    window.clearTimeout(this.slowTimer);
    this.setProgress(1, 'World Ready');
    gsap.to(this.el, {
      opacity: 0,
      duration: 0.65,
      ease: 'power2.out',
      onComplete: () => {
        this.el.style.display = 'none';
      }
    });
  }
}
