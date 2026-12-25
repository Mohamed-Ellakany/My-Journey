import gsap from 'gsap';
import { isArabic } from '../i18n/i18n.js';

const STORAGE_KEYS = {
  atmosphere: 'portfolio_seen_atmosphere_hint_v1',
  game: 'portfolio_seen_game_hint_v1'
};

function hasSeen(key) {
  try {
    return window.localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function markSeen(key) {
  try {
    window.localStorage.setItem(key, '1');
  } catch {
    // Ignore storage errors (e.g. private browsing)
  }
}

export class OnboardingHints {
  constructor() {
    this.dayNightBtn = document.getElementById('day-night-toggle');
    this.winterBtn = document.getElementById('winter-toggle');

    this.atmosphereEl = null;
    this.gameEl = null;
    this.atmosphereTimer = null;
    this.gameTimer = null;

    this.isAtmosphereOpen = false;
    this.isGameOpen = false;

    this.onResizeBound = () => this.positionAtmosphereHint();
    this.createElements();
    this.bindSwitchDismiss();
  }

  createElements() {
    // 1. Atmosphere (Day/Night & Winter) callout anchored to top-right switches
    const atmo = document.createElement('div');
    atmo.id = 'onboarding-atmosphere-hint';
    atmo.className = 'onboarding-hint onboarding-atmosphere hidden';
    atmo.setAttribute('role', 'status');
    atmo.setAttribute('aria-live', 'polite');
    atmo.innerHTML = `
      <span class="onboarding-arrow" aria-hidden="true"></span>
      <div class="onboarding-head">
        <div class="onboarding-title-wrap">
          <span class="onboarding-dot" aria-hidden="true"></span>
          <span class="onboarding-title">Day, Night &amp; Weather</span>
        </div>
        <button type="button" class="onboarding-close" data-hint-dismiss="atmosphere" aria-label="Dismiss tip">✕</button>
      </div>
      <p class="onboarding-body">
        Switch between <strong>Day</strong> &amp; <strong>Night</strong> mode, or turn <strong>Winter</strong> snow on and off anytime.
      </p>
      <div class="onboarding-actions">
        <button type="button" class="onboarding-chip-btn" data-hint-dismiss="atmosphere">Got it</button>
      </div>
    `;
    document.body.appendChild(atmo);
    this.atmosphereEl = atmo;

    // 2. Game Controls hint shown first time entering the 3D journey
    const game = document.createElement('div');
    game.id = 'onboarding-game-hint';
    game.className = 'onboarding-hint onboarding-game hidden';
    game.setAttribute('role', 'status');
    game.setAttribute('aria-live', 'polite');
    game.innerHTML = `
      <div class="onboarding-game-items">
        <div class="onboarding-game-item">
          <span class="onboarding-game-keys">
            <kbd>Shift</kbd>+<kbd>Arrows</kbd>
          </span>
          <span class="onboarding-game-label">Run</span>
        </div>
        <span class="onboarding-game-sep" aria-hidden="true"></span>
        <div class="onboarding-game-item">
          <span class="onboarding-game-keys">
            <kbd>Space</kbd>
          </span>
          <span class="onboarding-game-label">Jump</span>
        </div>
        <span class="onboarding-game-sep" aria-hidden="true"></span>
        <div class="onboarding-game-item">
          <span class="onboarding-game-keys onboarding-game-text-key">Logo / Bed</span>
          <span class="onboarding-game-label">Return Home</span>
        </div>
      </div>
      <button type="button" class="onboarding-chip-btn" data-hint-dismiss="game">Got it</button>
    `;
    document.body.appendChild(game);
    this.gameEl = game;

    this.refreshLabels();

    atmo.querySelectorAll('[data-hint-dismiss="atmosphere"]').forEach((btn) => {
      btn.addEventListener('click', () => this.hideAtmosphereHint());
    });
    game.querySelectorAll('[data-hint-dismiss="game"]').forEach((btn) => {
      btn.addEventListener('click', () => this.hideGameHint());
    });
  }

  refreshLabels() {
    const ar = isArabic();
    if (this.atmosphereEl) {
      const title = this.atmosphereEl.querySelector('.onboarding-title');
      const body = this.atmosphereEl.querySelector('.onboarding-body');
      const dismiss = this.atmosphereEl.querySelector('.onboarding-chip-btn');
      if (title) title.textContent = ar ? 'النهار والليل والطقس' : 'Day, Night & Weather';
      if (body) {
        body.innerHTML = ar
          ? 'تقدر تبدّل بين <strong>النهار</strong> و<strong>الليل</strong>، أو تشغّل وضع <strong>الشتاء</strong> وتطفيه في أي وقت.'
          : 'Switch between <strong>Day</strong> &amp; <strong>Night</strong> mode, or turn <strong>Winter</strong> snow on and off anytime.';
      }
      if (dismiss) dismiss.textContent = ar ? 'تمام' : 'Got it';
      this.atmosphereEl.setAttribute('dir', ar ? 'rtl' : 'ltr');
    }
    if (this.gameEl) {
      const labels = this.gameEl.querySelectorAll('.onboarding-game-label');
      const textKey = this.gameEl.querySelector('.onboarding-game-text-key');
      const dismiss = this.gameEl.querySelector('.onboarding-chip-btn');
      if (labels[0]) labels[0].textContent = ar ? 'جري' : 'Run';
      if (labels[1]) labels[1].textContent = ar ? 'نط' : 'Jump';
      if (labels[2]) labels[2].textContent = ar ? 'الرجوع للرئيسية' : 'Return Home';
      if (textKey) textKey.textContent = ar ? 'اللوجو / السرير' : 'Logo / Bed';
      if (dismiss) dismiss.textContent = ar ? 'تمام' : 'Got it';
      this.gameEl.setAttribute('dir', ar ? 'rtl' : 'ltr');
    }
  }

  bindSwitchDismiss() {
    const dismissIfOpen = () => {
      if (this.isAtmosphereOpen) this.hideAtmosphereHint();
    };
    this.dayNightBtn?.addEventListener('click', dismissIfOpen);
    this.winterBtn?.addEventListener('click', dismissIfOpen);
  }

  positionAtmosphereHint() {
    if (!this.atmosphereEl || !this.isAtmosphereOpen) return;
    const dayRect = this.dayNightBtn?.getBoundingClientRect();
    const winterRect = this.winterBtn?.getBoundingClientRect();
    if (!dayRect || !winterRect) return;

    const hintWidth = this.atmosphereEl.offsetWidth || 276;
    const margin = 12;
    const centerTargets = (dayRect.left + winterRect.right) / 2;
    const left = Math.max(
      margin,
      Math.min(window.innerWidth - hintWidth - margin, centerTargets - hintWidth / 2)
    );
    const top = Math.max(dayRect.bottom, winterRect.bottom) + 14;

    this.atmosphereEl.style.left = `${left}px`;
    this.atmosphereEl.style.top = `${top}px`;

    // Point the arrow right between the day/night switch and winter button
    const arrowLeft = Math.max(18, Math.min(hintWidth - 28, centerTargets - left - 6));
    this.atmosphereEl.style.setProperty('--arrow-left', `${arrowLeft}px`);
  }

  showAtmosphereHintIfFirstTime() {
    if (this.isAtmosphereOpen || hasSeen(STORAGE_KEYS.atmosphere)) return;
    if (!this.atmosphereEl || !this.dayNightBtn || !this.winterBtn) return;

    markSeen(STORAGE_KEYS.atmosphere);
    this.isAtmosphereOpen = true;

    this.dayNightBtn.classList.add('is-hint-spotlight');
    this.winterBtn.classList.add('is-hint-spotlight');

    this.atmosphereEl.classList.remove('hidden');
    this.positionAtmosphereHint();
    window.addEventListener('resize', this.onResizeBound);

    gsap.killTweensOf(this.atmosphereEl);
    gsap.fromTo(
      this.atmosphereEl,
      { opacity: 0, y: -10, scale: 0.96 },
      { opacity: 1, y: 0, scale: 1, duration: 0.42, delay: 0.35, ease: 'back.out(1.4)' }
    );

    window.clearTimeout(this.atmosphereTimer);
    this.atmosphereTimer = window.setTimeout(() => {
      this.hideAtmosphereHint();
    }, 10500);
  }

  hideAtmosphereHint() {
    if (!this.isAtmosphereOpen || !this.atmosphereEl) return;
    this.isAtmosphereOpen = false;
    window.clearTimeout(this.atmosphereTimer);
    window.removeEventListener('resize', this.onResizeBound);

    this.dayNightBtn?.classList.remove('is-hint-spotlight');
    this.winterBtn?.classList.remove('is-hint-spotlight');

    gsap.killTweensOf(this.atmosphereEl);
    gsap.to(this.atmosphereEl, {
      opacity: 0,
      y: -8,
      scale: 0.96,
      duration: 0.24,
      ease: 'power2.in',
      onComplete: () => {
        if (!this.isAtmosphereOpen) this.atmosphereEl.classList.add('hidden');
      }
    });
  }

  showGameHintIfFirstTime() {
    this.hideAtmosphereHint();
    if (this.isGameOpen || hasSeen(STORAGE_KEYS.game)) return;
    if (!this.gameEl) return;

    markSeen(STORAGE_KEYS.game);
    this.isGameOpen = true;

    this.gameEl.classList.remove('hidden');
    gsap.killTweensOf(this.gameEl);
    gsap.fromTo(
      this.gameEl,
      { opacity: 0, y: -18, scale: 0.94 },
      { opacity: 1, y: 0, scale: 1, duration: 0.45, delay: 0.25, ease: 'back.out(1.4)' }
    );

    window.clearTimeout(this.gameTimer);
    this.gameTimer = window.setTimeout(() => {
      this.hideGameHint();
    }, 11500);
  }

  hideGameHint() {
    if (!this.isGameOpen || !this.gameEl) return;
    this.isGameOpen = false;
    window.clearTimeout(this.gameTimer);

    gsap.killTweensOf(this.gameEl);
    gsap.to(this.gameEl, {
      opacity: 0,
      y: -12,
      scale: 0.95,
      duration: 0.24,
      ease: 'power2.in',
      onComplete: () => {
        if (!this.isGameOpen) this.gameEl.classList.add('hidden');
      }
    });
  }
}
