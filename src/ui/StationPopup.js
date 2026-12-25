import gsap from 'gsap';
import { animate } from 'motion';
import { createIcons, icons } from 'lucide';
import { getLocalizedStation } from '../i18n/arabicData.js';
import { isArabic } from '../i18n/i18n.js';

export class StationPopup {
  constructor(onOpenModal) {
    this.onOpenModal = onOpenModal;
    this.el = document.getElementById('station-popup');
    this.promptPill = document.getElementById('station-prompt-pill');
    this.promptText = document.getElementById('station-prompt-text');

    this.currentStation = null;
    this.isManuallyClosed = false;

    this.promptPill?.addEventListener('click', () => {
      if (this.currentStation) {
        this.isManuallyClosed = false;
        this.render(this.currentStation);
      }
    });
  }

  show(station) {
    this.currentStation = station;
    this.isManuallyClosed = false;
    this.render(station);
  }

  reopenIfInside() {
    if (this.currentStation) {
      this.isManuallyClosed = false;
      this.render(this.currentStation);
    }
  }

  refreshIfOpen() {
    if (!this.currentStation) return;
    const isVisible = this.el && !this.el.classList.contains('hidden');
    if (isVisible) {
      this.render(this.currentStation);
    } else if (this.promptPill && !this.promptPill.classList.contains('hidden') && this.promptText) {
      const st = getLocalizedStation(this.currentStation);
      this.promptText.textContent = isArabic()
        ? `استعراض ${st.title} (E)`
        : `Inspect ${st.title} (E)`;
    }
  }

  hide(completely = true) {
    if (completely) {
      this.currentStation = null;
      this.isManuallyClosed = false;
      if (this.promptPill) this.promptPill.classList.add('hidden');
    } else if (this.currentStation && this.promptPill && this.promptText) {
      const st = getLocalizedStation(this.currentStation);
      this.promptText.textContent = isArabic()
        ? `استعراض ${st.title} (E)`
        : `Inspect ${st.title} (E)`;
      this.promptPill.classList.remove('hidden');
    }

    if (!this.el || this.el.classList.contains('hidden')) return;

    animate(
      this.el,
      { opacity: [1, 0], x: [0, 32], scale: [1, 0.96] },
      { duration: 0.25, ease: 'easeIn' }
    ).finished.then(() => {
      this.el.classList.add('hidden');
    });
  }

  render(rawStation) {
    if (!this.el || !rawStation) return;
    const station = getLocalizedStation(rawStation);
    const ar = isArabic();
    if (this.promptPill) this.promptPill.classList.add('hidden');

    const highlightsHtml = station.highlights
      .map(
        (h) => `
        <div class="flex items-start gap-2.5 text-sm text-slate-200/95 leading-snug">
          <span class="mt-0.5 shrink-0" style="color: ${station.accentColor}">
            <i data-lucide="${h.icon}" class="w-4 h-4"></i>
          </span>
          <span>${h.text}</span>
        </div>
      `
      )
      .join('');

    const projectsHtml =
      station.projects && station.projects.length > 0
        ? `
      <div class="pt-3 border-t border-white/10">
        <div class="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-2">
          ${ar ? 'أبرز المشاريع' : 'Key Projects'}
        </div>
        <div class="grid grid-cols-1 gap-2">
          ${station.projects
            .map(
              (p) => `
            <button type="button" data-project-id="${p.id}"
              class="project-mini-card text-left w-full px-3 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 hover:border-purple-400/50 transition flex items-center justify-between gap-2 group cursor-pointer">
              <div>
                <div class="text-sm font-semibold text-white group-hover:text-purple-200 transition">${p.name}</div>
                <div class="text-xs text-slate-400">${p.role}</div>
              </div>
              <i data-lucide="arrow-up-right" class="w-4 h-4 text-slate-400 group-hover:text-white shrink-0"></i>
            </button>
          `
            )
            .join('')}
        </div>
      </div>
    `
        : '';

    const tagsHtml =
      station.tags && station.tags.length > 0
        ? `
      <div class="flex flex-wrap gap-1.5 pt-2">
        ${station.tags
          .map(
            (tag) =>
              `<span class="popup-tag px-2.5 py-1 rounded-full text-xs font-medium bg-white/[0.07] border border-white/15 text-slate-100">${tag}</span>`
          )
          .join('')}
      </div>
    `
        : '';

    const themes = {
      university: {
        bar: 'linear-gradient(90deg, #7d4330 0%, #c9bda2 60%, #7d4330 100%)',
        primary: '#7d4330',
        secondary: '#c9bda2',
        btnText: '#f7f2e8',
        badgeBg: 'rgba(125, 67, 48, 0.22)',
        border: 'rgba(201, 189, 162, 0.45)',
        subtitle: '#e8d9be',
        subtitleLight: '#6b3928'
      },
      route: {
        bar: 'linear-gradient(90deg, #003399 0%, #eef2f7 52%, #003399 100%)',
        primary: '#003399',
        secondary: '#eef2f7',
        btnText: '#ffffff',
        badgeBg: 'rgba(0, 51, 153, 0.25)',
        border: 'rgba(59, 130, 246, 0.5)',
        subtitle: '#93c5fd',
        subtitleLight: '#003399'
      },
      iti: {
        bar: 'linear-gradient(90deg, #ba222f 0%, #ba222f 24%, #d4b276 24%, #d4b276 50%, #18254a 50%, #18254a 76%, #ba222f 76%)',
        primary: '#ba222f',
        secondary: '#d4b276',
        btnText: '#ffffff',
        badgeBg: 'rgba(186, 34, 47, 0.22)',
        border: 'rgba(212, 178, 118, 0.45)',
        subtitle: '#e5cfa0',
        subtitleLight: '#9e1c27'
      },
      army: {
        bar: 'linear-gradient(90deg, #c0aa80 0%, #dac7a2 50%, #3a2f22 100%)',
        primary: '#5a4a33',
        secondary: '#e8d5ae',
        btnText: '#fffdf7',
        badgeBg: 'rgba(218, 199, 162, 0.22)',
        border: 'rgba(218, 199, 162, 0.48)',
        subtitle: '#e8d5ae',
        subtitleLight: '#5a4a33'
      },
      achievements: {
        bar: 'linear-gradient(90deg, #334155 0%, #c9b37e 50%, #334155 100%)',
        primary: '#9e8855',
        secondary: '#c9b37e',
        btnText: '#ffffff',
        badgeBg: 'rgba(201, 179, 126, 0.2)',
        border: 'rgba(201, 179, 126, 0.45)',
        subtitle: '#e2d4a8',
        subtitleLight: '#6e5c31'
      },
      'next-chapter': {
        bar: 'linear-gradient(90deg, #171c29 0%, #d8b278 50%, #171c29 100%)',
        primary: '#b5894b',
        secondary: '#d8b278',
        btnText: '#ffffff',
        badgeBg: 'rgba(216, 178, 120, 0.2)',
        border: 'rgba(216, 178, 120, 0.45)',
        subtitle: '#e4cba0',
        subtitleLight: '#7a5a2b'
      }
    };
    const th = themes[station.id] || themes['next-chapter'];
    const isRoute = station.id === 'route';

    this.el.innerHTML = `
      <div dir="${ar ? 'rtl' : 'ltr'}" class="station-card-surface station-theme-${station.id} relative rounded-xl p-5 shadow-2xl overflow-hidden"
           style="border-color: ${th.border} !important; --st-sub-dark: ${th.subtitle}; --st-sub-light: ${th.subtitleLight}; --st-primary: ${th.primary};">
        <div class="absolute top-0 left-0 right-0 h-1.5" style="background: ${th.bar};"></div>

        <div class="flex items-start justify-between gap-3 mb-3 pt-1">
          <div class="flex items-center gap-3">
            ${
              isRoute
                ? `<img src="./images/route-logo.jpg" alt="ROUTE" class="w-10 h-10 rounded-lg object-cover border border-white/25 shrink-0" />`
                : `<span class="station-num-badge inline-flex items-center justify-center w-9 h-9 rounded-lg font-mono font-bold text-xs shrink-0"
                     style="background: ${th.badgeBg}; border: 1px solid ${th.border}; color: ${th.secondary};">
                     ${station.number}
                   </span>`
            }
            <div>
              <div class="station-period font-mono text-[10px] font-semibold uppercase tracking-[0.16em]">${station.period}</div>
              <h3 class="font-display font-bold text-lg text-white leading-tight">${station.title}</h3>
            </div>
          </div>
          <button type="button" id="popup-close-btn"
            class="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
            aria-label="Close station card">
            <i data-lucide="x" class="w-4 h-4"></i>
          </button>
        </div>

        <p class="station-subtitle text-xs font-semibold mb-3">${station.subtitle}</p>

        <div class="space-y-2 mb-3">
          ${highlightsHtml}
        </div>

        ${tagsHtml}
        ${projectsHtml}

        <div class="pt-4 mt-3 border-t border-white/10 flex items-center justify-between gap-3">
          <button type="button" id="popup-cta-btn"
            class="station-cta-btn flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg font-display font-semibold text-xs sm:text-sm cursor-pointer transition hover:brightness-110"
            style="background: ${th.primary}; color: ${th.btnText}; border: 1px solid ${th.border}; box-shadow: 0 6px 18px -4px ${th.primary}88;">
            <span>${station.ctaLabel}</span>
            <i data-lucide="${ar ? 'arrow-left' : 'arrow-right'}" class="w-4 h-4"></i>
          </button>
        </div>
      </div>
    `;

    this.el.classList.remove('hidden');
    createIcons({ icons });

    // Bind popup controls
    document.getElementById('popup-close-btn')?.addEventListener('click', () => {
      this.isManuallyClosed = true;
      this.hide(false);
    });

    document.getElementById('popup-cta-btn')?.addEventListener('click', () => {
      this.onOpenModal(station.modalTarget);
    });

    this.el.querySelectorAll('[data-project-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.onOpenModal(`project:${btn.dataset.projectId}`);
      });
    });

    // Motion spring entrance + GSAP tag stagger
    animate(
      this.el,
      { opacity: [0, 1], x: [40, 0], scale: [0.95, 1] },
      { duration: 0.42, ease: [0.22, 1, 0.36, 1] }
    );

    const tagEls = this.el.querySelectorAll('.popup-tag');
    if (tagEls.length > 0) {
      gsap.fromTo(
        tagEls,
        { y: 8, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.32, stagger: 0.04, delay: 0.12, ease: 'power2.out' }
      );
    }
  }
}
