import gsap from 'gsap';
import { createIcons, icons } from 'lucide';

export class TopHud {
  constructor({ onToggleDayNight, onToggleWinter, onToggleLang, onNavAction, onToggleSound }) {
    this.onToggleDayNight = onToggleDayNight;
    this.onToggleWinter = onToggleWinter;
    this.onToggleLang = onToggleLang;
    this.onNavAction = onNavAction;
    this.onToggleSound = onToggleSound;

    this.dayNightBtn = document.getElementById('day-night-toggle');
    this.winterBtn = document.getElementById('winter-toggle');
    this.langBtn = document.getElementById('lang-toggle');
    this.soundBtn = document.getElementById('sound-toggle');
    this.helpBtn = document.getElementById('controls-help-btn');
    this.brandBtn = document.getElementById('brand-home-btn');
    this.navButtons = document.querySelectorAll('[data-nav-action]');

    this.isDay = false;
    this.isWinter = false;
    this.isMuted = false;

    this.bind();
    this.refreshIcons();
  }

  refreshIcons() {
    createIcons({ icons });
  }

  bind() {
    this.dayNightBtn?.addEventListener('click', () => {
      this.isDay = this.onToggleDayNight();
      this.updateDayNightUi(this.isDay);
    });

    this.winterBtn?.addEventListener('click', () => {
      if (!this.onToggleWinter) return;
      this.isWinter = this.onToggleWinter();
      this.updateWinterUi(this.isWinter);
    });

    this.langBtn?.addEventListener('click', () => {
      if (!this.onToggleLang) return;
      this.onToggleLang();
    });

    this.soundBtn?.addEventListener('click', () => {
      this.isMuted = this.onToggleSound();
      this.soundBtn.innerHTML = this.isMuted
        ? '<i data-lucide="volume-x" class="w-4 h-4"></i>'
        : '<i data-lucide="volume-2" class="w-4 h-4"></i>';
      this.soundBtn.setAttribute('aria-label', this.isMuted ? 'Unmute audio' : 'Mute audio');
      this.refreshIcons();
    });

    this.helpBtn?.addEventListener('click', () => {
      this.onNavAction('controls');
    });

    this.brandBtn?.addEventListener('click', () => {
      this.onNavAction('home');
    });

    this.navButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const action = btn.dataset.navAction;
        this.setActiveNav(action);
        this.onNavAction(action);
      });
    });
  }

  setActiveNav(action) {
    this.navButtons.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.navAction === action);
    });
  }

  updateDayNightUi(isDay) {
    document.body.classList.toggle('is-day', isDay);

    this.dayNightBtn?.setAttribute('aria-checked', String(isDay));
    this.dayNightBtn?.setAttribute(
      'title',
      isDay ? 'Switch to Night Mode' : 'Switch to Day Mode'
    );
  }

  updateWinterUi(isWinter) {
    document.body.classList.toggle('is-winter', isWinter);
    this.winterBtn?.classList.toggle('is-active', isWinter);
    this.winterBtn?.setAttribute('aria-pressed', String(isWinter));
    this.winterBtn?.setAttribute(
      'title',
      isWinter ? 'Turn off Winter Mode' : 'Turn on Winter Mode'
    );
  }
}
