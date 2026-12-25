import gsap from 'gsap';
import { getLocalizedStations } from '../i18n/arabicData.js';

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
    this.bindScrollCue();
    this.bindDragAndWheelScroll();
    this.techBtn?.addEventListener('click', () => this.onOpenSkills());
  }

  bindScrollCue() {
    if (!this.pillsWrap) return;
    const sync = () => {
      const el = this.pillsWrap;
      const maxScroll = el.scrollWidth - el.clientWidth;
      el.classList.toggle('has-scroll-left', el.scrollLeft > 6);
      el.classList.toggle('has-scroll-right', maxScroll - el.scrollLeft > 6);
    };
    this.syncScrollCue = sync;
    this.pillsWrap.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    requestAnimationFrame(sync);
  }

  /**
   * Native touch swipe works via CSS `overflow-x: auto; touch-action: pan-x`.
   * This adds mouse drag-to-scroll (for desktop / DevTools) and vertical wheel -> horizontal scroll.
   */
  bindDragAndWheelScroll() {
    const el = this.pillsWrap;
    if (!el) return;
    this.didDragScroll = false;

    el.addEventListener(
      'wheel',
      (e) => {
        if (el.scrollWidth <= el.clientWidth) return;
        const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        if (delta !== 0) {
          e.preventDefault();
          e.stopPropagation();
          el.scrollLeft += delta;
        }
      },
      { passive: false }
    );

    let isDown = false;
    let startX = 0;
    let startScroll = 0;

    el.addEventListener('pointerdown', (e) => {
      // Let touch pointers use smooth native momentum scrolling
      if (e.pointerType === 'touch') {
        this.didDragScroll = false;
        return;
      }
      if (e.button !== 0 || el.scrollWidth <= el.clientWidth) return;
      isDown = true;
      this.didDragScroll = false;
      startX = e.clientX;
      startScroll = el.scrollLeft;
      el.classList.add('is-dragging');
    });

    window.addEventListener('pointermove', (e) => {
      if (!isDown) return;
      const dx = e.clientX - startX;
      if (Math.abs(dx) > 5) this.didDragScroll = true;
      if (this.didDragScroll) {
        el.scrollLeft = startScroll - dx;
      }
    });

    const stopDrag = () => {
      if (!isDown) return;
      isDown = false;
      el.classList.remove('is-dragging');
      window.setTimeout(() => {
        this.didDragScroll = false;
      }, 0);
    };
    window.addEventListener('pointerup', stopDrag);
    window.addEventListener('pointercancel', stopDrag);
  }

  focusStation(stationId) {
    const btn = this.pillsWrap?.querySelector(`[data-jump-station="${stationId}"]`);
    btn?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }

  show() {
    if (!this.container) return;
    this.container.classList.remove('hidden');
    requestAnimationFrame(() => this.syncScrollCue?.());
    gsap.fromTo(
      this.container,
      { y: 24, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.55, ease: 'power3.out' }
    );
  }

  renderPills() {
    if (!this.pillsWrap) return;
    const stations = getLocalizedStations();
    this.pillsWrap.innerHTML = stations.map(
      (s) => `
      <button type="button" data-jump-station="${s.id}"
        class="station-jump-pill px-2.5 py-1 rounded-full text-[11px] font-medium border border-white/10 bg-white/[0.04] hover:bg-white/[0.12] text-slate-300 hover:text-white transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
        <span class="w-1.5 h-1.5 rounded-full" style="background: ${s.accentColor}"></span>
        <span>${s.number} ${s.navLabel}</span>
      </button>
    `
    ).join('');

    this.pillsWrap.querySelectorAll('[data-jump-station]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        if (this.didDragScroll) {
          e.preventDefault();
          return;
        }
        btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        this.onSelectStation(btn.dataset.jumpStation);
      });
    });
  }

  refreshLabels() {
    const stations = getLocalizedStations();
    stations.forEach((s) => {
      const btn = this.pillsWrap?.querySelector(`[data-jump-station="${s.id}"]`);
      const textSpan = btn?.querySelector('span:last-child');
      if (textSpan) textSpan.textContent = `${s.number} ${s.navLabel}`;
    });
    requestAnimationFrame(() => this.syncScrollCue?.());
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
