import gsap from 'gsap';

export class LoadingScreen {
  constructor() {
    this.el = document.getElementById('loading-screen');
    this.bar = document.getElementById('loading-bar');
    this.percent = document.getElementById('loading-percent');
    this.status = document.getElementById('loading-status');
  }

  setProgress(value, statusText) {
    const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
    if (this.bar) this.bar.style.width = `${pct}%`;
    if (this.percent) this.percent.textContent = `${pct}%`;
    if (statusText && this.status) this.status.textContent = statusText;
  }

  hide() {
    if (!this.el) return;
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
