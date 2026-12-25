import gsap from 'gsap';
import { STATIONS } from '../data/portfolioData.js';

export class JourneyProgress {
  constructor(onSelectStation, onOpenSkills) {
    this.onSelectStation = onSelectStation;
    this.onOpenSkills = onOpenSkills;

    this.container = document.getElementById('journey-progress-hud');
    this.fill = document.getElementById('progress-bar-fill');
    this.pctLabel = document.getElementById('progress-percent');
    this.pillsWrap = document.getElementById('station-pills');
    this.techBtn = document.getElementById('quick-tech-btn');

    this.renderPills();
    this.techBtn?.addEventListener('click', () => this.onOpenSkills());
  }

  show() {
    if (!this.container) return;
    this.container.classList.remove('hidden');
    gsap.fromTo(
      this.container,
      { y: 24, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.55, ease: 'power3.out' }
    );
  }

  renderPills() {
    if (!this.pillsWrap) return;
    this.pillsWrap.innerHTML = STATIONS.map(
      (s) => `
      <button type="button" data-jump-station="${s.id}"
        class="station-jump-pill px-2.5 py-1 rounded-full text-[11px] font-medium border border-white/10 bg-white/[0.04] hover:bg-white/[0.12] text-slate-300 hover:text-white transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
        <span class="w-1.5 h-1.5 rounded-full" style="background: ${s.accentColor}"></span>
        <span>${s.number} ${s.navLabel}</span>
      </button>
    `
    ).join('');

    this.pillsWrap.querySelectorAll('[data-jump-station]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.onSelectStation(btn.dataset.jumpStation);
      });
    });
  }

  update({ visitedCount, total, visitedIds }) {
    const pct = Math.round((visitedCount / total) * 100);
    if (this.fill) {
      gsap.to(this.fill, { width: `${pct}%`, duration: 0.65, ease: 'power2.out' });
    }
    if (this.pctLabel) {
      this.pctLabel.textContent = `${pct}%`;
    }

    const visitedSet = new Set(visitedIds);
    this.pillsWrap?.querySelectorAll('[data-jump-station]').forEach((btn) => {
      btn.classList.toggle('is-visited', visitedSet.has(btn.dataset.jumpStation));
    });
  }
}
