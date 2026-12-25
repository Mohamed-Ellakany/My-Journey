import gsap from 'gsap';
import { createIcons, icons } from 'lucide';
import {
  getLocalizedAchievements,
  getLocalizedExtraProjects,
  getLocalizedProfile,
  getLocalizedSoftSkills,
  getLocalizedStations,
  getLocalizedTechStack
} from '../i18n/arabicData.js';
import { isArabic } from '../i18n/i18n.js';
import certificatesData from '../data/certificatesData.json';

const HASH = '#quick-view';

// Brand icons (removed from lucide) as inline SVG
const ICON_GITHUB =
  '<svg class="qv-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .5C5.65.5.5 5.65.5 12a11.5 11.5 0 0 0 7.86 10.92c.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.53-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a10.9 10.9 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.42-2.7 5.39-5.26 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/></svg>';
const ICON_LINKEDIN =
  '<svg class="qv-svg" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.42v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.07 2.07 0 1 1 0-4.13 2.07 2.07 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z"/></svg>';

const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/**
 * Quick View / Recruiter Mode — a fast, scrollable 2D version of the whole
 * portfolio. Works without WebGL, so it doubles as the 3D fallback.
 * Opened by any element with `data-quick-view-open` or the `#quick-view` hash.
 */
export class QuickView {
  constructor({ onOpen, onClose, onEnter3D } = {}) {
    this.el = document.getElementById('quick-view');
    this.onOpen = onOpen;
    this.onClose = onClose;
    this.onEnter3D = onEnter3D;
    this.isOpen = false;
    this.rendered = false;
    this.lastFocus = null;
    if (!this.el) return;

    document.addEventListener('click', (e) => {
      const trigger = e.target.closest?.('[data-quick-view-open]');
      if (trigger) {
        e.preventDefault();
        this.open();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (!this.isOpen) return;
      if (e.key === 'Escape') {
        e.stopPropagation();
        this.close();
      } else if (e.key === 'Tab') {
        this.trapFocus(e);
      }
      // Keep game controls (WASD / Space / E) from reaching the 3D world
      e.stopPropagation();
    }, true);

    window.addEventListener('hashchange', () => {
      if (location.hash === HASH) this.open();
      else if (this.isOpen) this.close({ fromHash: true });
    });

    if (location.hash === HASH) this.open({ instant: true });
  }

  /** Allow main.js to wire callbacks after the 3D scene exists. */
  setCallbacks({ onOpen, onClose, onEnter3D }) {
    if (onOpen) this.onOpen = onOpen;
    if (onClose) this.onClose = onClose;
    if (onEnter3D) this.onEnter3D = onEnter3D;
  }

  set3DAvailable(available) {
    this.is3DAvailable = available;
    this.el?.classList.toggle('no-3d', !available);
  }

  open({ instant = false } = {}) {
    if (!this.el || this.isOpen) return;
    if (!this.rendered) this.render();
    this.isOpen = true;
    this.lastFocus = document.activeElement;

    this.el.classList.add('is-open');
    this.el.setAttribute('aria-hidden', 'false');
    document.body.classList.add('quick-view-open');
    this.el.scrollTop = 0;

    if (location.hash !== HASH) history.replaceState(null, '', HASH);

    gsap.killTweensOf(this.el);
    if (instant) {
      gsap.set(this.el, { opacity: 1, y: 0 });
    } else {
      gsap.fromTo(this.el, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.42, ease: 'power3.out' });
      gsap.fromTo(
        this.el.querySelectorAll('.qv-reveal'),
        { opacity: 0, y: 18 },
        { opacity: 1, y: 0, duration: 0.5, stagger: 0.05, delay: 0.1, ease: 'power2.out' }
      );
    }

    window.setTimeout(() => this.el.querySelector('.qv-close')?.focus({ preventScroll: true }), 50);
    this.onOpen?.();
  }

  close({ fromHash = false, enter3D = false } = {}) {
    if (!this.el || !this.isOpen) return;
    this.isOpen = false;
    this.el.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('quick-view-open');

    if (!fromHash && location.hash === HASH) {
      history.replaceState(null, '', location.pathname + location.search);
    }

    gsap.killTweensOf(this.el);
    gsap.to(this.el, {
      opacity: 0,
      y: 16,
      duration: 0.26,
      ease: 'power2.in',
      onComplete: () => this.el.classList.remove('is-open')
    });

    this.onClose?.();
    if (enter3D) this.onEnter3D?.();
    else if (this.lastFocus?.focus) this.lastFocus.focus({ preventScroll: true });
  }

  trapFocus(e) {
    const focusables = [...this.el.querySelectorAll('a[href], button:not([disabled])')].filter(
      (n) => n.offsetParent !== null
    );
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  /* ------------------------------------------------------------------ */
  /* Rendering                                                           */
  /* ------------------------------------------------------------------ */

  refreshIfRendered() {
    if (this.rendered) {
      const scroll = this.el.scrollTop;
      this.render();
      this.el.scrollTop = scroll;
    }
  }

  getAllProjects() {
    const fromStations = getLocalizedStations().flatMap((s) =>
      (s.projects || []).map((p) => ({ ...p, where: s.navLabel, period: s.period }))
    );
    const featured = ['green-mind', 'shoryan', 'shopiva', 'talabat'];
    const all = [...fromStations, ...getLocalizedExtraProjects().map((p) => ({ ...p, where: p.stationTitle }))];
    return all.sort((a, b) => {
      const ia = featured.indexOf(a.id);
      const ib = featured.indexOf(b.id);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
  }

  render() {
    const ar = isArabic();
    const profile = getLocalizedProfile();
    const projects = this.getAllProjects();
    const certFolders = certificatesData.folders || [];
    const certCount = certFolders.reduce((n, f) => n + (f.items?.length || 0), 0);
    const timeline = getLocalizedStations().filter((s) => s.id !== 'next-chapter' && s.id !== 'certificates' && s.id !== 'achievements');
    const waText = encodeURIComponent(
      ar
        ? 'أهلاً محمد، شفت معرض أعمالك وحبيت أتواصل معك.'
        : "Hi Mohamed, I saw your portfolio and I'd like to connect."
    );
    this.el.setAttribute('dir', ar ? 'rtl' : 'ltr');

    this.el.innerHTML = `
      <div class="qv-topbar" dir="ltr">
        <div class="qv-topbar-inner">
          <a class="qv-brand" href="${HASH}" aria-label="${esc(profile.name)}">
            <svg width="24" height="18" viewBox="0 0 36 28" fill="none" aria-hidden="true">
              <path d="M3 25L9.5 4L18 16L26.5 4L33 25" stroke="#F3EFE6" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
              <circle cx="18" cy="22" r="2.2" fill="#E0A458" />
            </svg>
            <span>${ar ? 'عرض سريع' : 'Quick View'}</span>
          </a>
          <nav class="qv-topnav" aria-label="Quick View sections">
            <a href="#qv-projects" data-qv-jump>${ar ? 'المشاريع' : 'Projects'}</a>
            <a href="#qv-journey" data-qv-jump>${ar ? 'رحلتي' : 'Journey'}</a>
            <a href="#qv-skills" data-qv-jump>${ar ? 'المهارات' : 'Skills'}</a>
            <a href="#qv-contact" data-qv-jump>${ar ? 'تواصل' : 'Contact'}</a>
          </nav>
          <div class="qv-topbar-actions">
            <button type="button" class="qv-btn qv-btn-ghost qv-btn-sm qv-enter-3d" data-qv-enter3d aria-label="${ar ? 'استكشف الرحلة ثلاثية الأبعاد' : 'Explore 3D Journey'}" title="${ar ? 'استكشف الرحلة ثلاثية الأبعاد' : 'Explore 3D Journey'}">
              <i data-lucide="box" class="w-4 h-4"></i><span>${ar ? 'الرحلة 3D' : '3D Journey'}</span>
            </button>
            <button type="button" class="qv-close" aria-label="${ar ? 'إغلاق' : 'Close Quick View'}">✕</button>
          </div>
        </div>
      </div>

      <main class="qv-page">
        <!-- Hero -->
        <section class="qv-hero qv-reveal">
          <div class="qv-avatar-wrap">
            <img src="./images/avatar.png" alt="${esc(profile.name)}" class="qv-avatar" loading="eager" />
          </div>
          <div class="qv-hero-text">
            <span class="qv-status"><span class="qv-status-dot"></span>${ar ? 'متاح للعمل · Software Engineer (.NET / Backend / AI)' : 'Open to work · Software Engineer (.NET / Backend / AI)'}</span>
            <h1 class="qv-name">${esc(profile.name)}</h1>
            <p class="qv-role">${esc(profile.subtitle)}</p>
            <p class="qv-summary">
              ${
                ar
                  ? 'Software Engineer يبني أنظمة جاهزة للإنتاج باستخدام C#, ASP.NET Core, Angular, SQL Server, Redis و AI/RAG (Microsoft Semantic Kernel). <strong>المركز الأول (#1) في ITI</strong> ومكرم من وزير الاتصالات.'
                  : 'Software Engineer building production-minded systems with C#, ASP.NET Core, Angular, SQL Server, Redis and AI/RAG (Microsoft Semantic Kernel). <strong>Ranked #1 at ITI</strong> and honored by the Minister of Communications.'
              }
            </p>
            <p class="qv-location"><i data-lucide="map-pin" class="w-4 h-4"></i>${esc(profile.location)}</p>
            <div class="qv-cta">
              <a class="qv-btn qv-btn-primary" href="${profile.cvUrl}" download="Mohamed_Esam_Ellakany_CV.pdf">
                <i data-lucide="download" class="w-4 h-4"></i>${ar ? 'تحميل الـ CV' : 'Download CV'}
              </a>
              <a class="qv-btn qv-btn-ghost" href="mailto:${profile.email}">
                <i data-lucide="mail" class="w-4 h-4"></i>${ar ? 'إيميل' : 'Email'}
              </a>
              <a class="qv-icon-btn" href="https://wa.me/${profile.whatsapp}?text=${waText}" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp">
                <i data-lucide="message-circle" class="w-[18px] h-[18px]"></i>
              </a>
              <a class="qv-icon-btn" href="${profile.linkedin}" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn">
                ${ICON_LINKEDIN}
              </a>
              <a class="qv-icon-btn" href="${profile.github}" target="_blank" rel="noopener noreferrer" aria-label="GitHub">
                ${ICON_GITHUB}
              </a>
            </div>
          </div>
        </section>

        <!-- Stats -->
        <section class="qv-stats qv-reveal" aria-label="Highlights">
          <div class="qv-stat"><b>#1</b><span>${ar ? 'الترتيب في ITI' : 'Rank at ITI'}</span></div>
          <div class="qv-stat"><b>${projects.length}</b><span>${ar ? 'مشاريع' : 'Projects'}</span></div>
          <div class="qv-stat"><b>${certCount}</b><span>${ar ? 'شهادة' : 'Certificates'}</span></div>
          <div class="qv-stat"><b>3.27</b><span>GPA / 4.0</span></div>
        </section>

        <!-- Projects -->
        <section id="qv-projects" class="qv-section qv-reveal">
          <header class="qv-section-head"><span class="qv-kicker">01</span><h2>${ar ? 'المشاريع' : 'Projects'}</h2></header>
          <div class="qv-projects">
            ${projects.map((p) => this.renderProject(p)).join('')}
          </div>
        </section>

        <!-- Journey -->
        <section id="qv-journey" class="qv-section qv-reveal">
          <header class="qv-section-head"><span class="qv-kicker">02</span><h2>${ar ? 'رحلتي' : 'Journey'}</h2></header>
          <ol class="qv-timeline">
            ${timeline
              .slice()
              .reverse()
              .map(
                (s) => `
              <li class="qv-tl-item" style="--accent:${s.accentColor}">
                <span class="qv-tl-dot" aria-hidden="true"></span>
                <div class="qv-tl-card">
                  <div class="qv-tl-meta"><span>${esc(s.period)}</span></div>
                  <h3>${esc(s.title)}</h3>
                  <p class="qv-tl-sub">${esc(s.subtitle)}</p>
                  <ul>${s.highlights.map((h) => `<li>${esc(h.text)}</li>`).join('')}</ul>
                </div>
              </li>`
              )
              .join('')}
          </ol>
        </section>

        <!-- Skills -->
        <section id="qv-skills" class="qv-section qv-reveal">
          <header class="qv-section-head"><span class="qv-kicker">03</span><h2>${ar ? 'المهارات' : 'Skills'}</h2></header>
          <h3 class="qv-sub-title">${ar ? 'المهارات التقنية' : 'Technical'}</h3>
          <div class="qv-chips">
            ${getLocalizedTechStack().map(
              (t) => `<span class="qv-chip" style="--c:${t.color}"><i></i>${esc(t.name)}</span>`
            ).join('')}
          </div>
          <h3 class="qv-sub-title">${ar ? 'المهارات الشخصية' : 'Soft skills'}</h3>
          <div class="qv-chips">
            ${getLocalizedSoftSkills().map((s) => `<span class="qv-chip qv-chip-soft" title="${esc(s.detail)}">${esc(s.name)}</span>`).join('')}
          </div>
        </section>

        <!-- Achievements -->
        <section id="qv-achievements" class="qv-section qv-reveal">
          <header class="qv-section-head"><span class="qv-kicker">04</span><h2>${ar ? 'الإنجازات' : 'Achievements'}</h2></header>
          <div class="qv-achievements">
            ${getLocalizedAchievements().map(
              (a) => `
              <article class="qv-ach">
                <span class="qv-ach-badge">${esc(a.badge)}</span>
                <h3>${esc(a.title)}</h3>
                <p>${esc(a.detail)}</p>
              </article>`
            ).join('')}
          </div>
        </section>

        <!-- Certificates -->
        <section id="qv-certificates" class="qv-section qv-reveal">
          <header class="qv-section-head"><span class="qv-kicker">05</span><h2>${ar ? 'الشهادات' : 'Certificates'} <small>${certCount}</small></h2></header>
          <div class="qv-certs">
            ${certFolders
              .map(
                (f) => `
              <div class="qv-cert-group" style="--accent:${f.accent || '#e0a458'}">
                <h3>${esc(this.prettyFolder(f.name))}</h3>
                <ul>
                  ${(f.items || [])
                    .map(
                      (c) => `<li><a href="${esc(c.localUrl || c.driveUrl)}" target="_blank" rel="noopener noreferrer">
                        <i data-lucide="${c.type === 'pdf' ? 'file-text' : 'image'}" class="w-3.5 h-3.5"></i>${esc(this.prettyTitle(c.title))}
                      </a></li>`
                    )
                    .join('')}
                </ul>
              </div>`
              )
              .join('')}
          </div>
        </section>

        <!-- Contact -->
        <section id="qv-contact" class="qv-section qv-contact qv-reveal">
          <h2>${ar ? 'خلينا نبني حاجة مؤثرة سوا.' : "Let's build something impactful together."}</h2>
          <p>${ar ? 'متاح لفرص Software Engineer (.NET, Backend & AI).' : 'Open to Software Engineer (.NET, Backend &amp; AI) roles.'}</p>
          <div class="qv-contact-grid">
            <button type="button" class="qv-contact-card" data-qv-copy-email>
              <i data-lucide="mail" class="w-5 h-5"></i>
              <span><small>${ar ? 'الإيميل · اضغط للنسخ' : 'Email · tap to copy'}</small><b data-qv-email-label dir="ltr">${esc(profile.email)}</b></span>
            </button>
            <a class="qv-contact-card" href="tel:${profile.phone.replace(/\s+/g, '')}">
              <i data-lucide="phone" class="w-5 h-5"></i>
              <span><small>${ar ? 'الهاتف' : 'Phone'}</small><b dir="ltr">${esc(profile.phone)}</b></span>
            </a>
            <a class="qv-contact-card" href="https://wa.me/${profile.whatsapp}?text=${waText}" target="_blank" rel="noopener noreferrer">
              <i data-lucide="message-circle" class="w-5 h-5"></i>
              <span><small>WhatsApp</small><b>${ar ? 'ابعت رسالة' : 'Send a message'}</b></span>
            </a>
            <a class="qv-contact-card" href="${profile.linkedin}" target="_blank" rel="noopener noreferrer">
              ${ICON_LINKEDIN}
              <span><small>LinkedIn</small><b>mohamed-esam-ellakany</b></span>
            </a>
          </div>
          <div class="qv-cta qv-cta-center">
            <a class="qv-btn qv-btn-primary" href="${profile.cvUrl}" download="Mohamed_Esam_Ellakany_CV.pdf">
              <i data-lucide="download" class="w-4 h-4"></i>${ar ? 'تحميل الـ CV' : 'Download CV'}
            </a>
            <button type="button" class="qv-btn qv-btn-ghost qv-enter-3d" data-qv-enter3d>
              <i data-lucide="box" class="w-4 h-4"></i>${ar ? 'استكشف الرحلة 3D' : 'Explore the 3D Journey'}
            </button>
          </div>
        </section>

        <footer class="qv-footer">© ${new Date().getFullYear()} ${esc(profile.name)}</footer>
      </main>
    `;

    createIcons({ icons, root: this.el });
    this.bindInner();
    this.rendered = true;
  }

  renderProject(p) {
    const ar = isArabic();
    const links = [
      p.liveUrl
        ? `<a class="qv-link qv-link-live" href="${esc(p.liveUrl)}" target="_blank" rel="noopener noreferrer"><i data-lucide="external-link" class="w-3.5 h-3.5"></i>${ar ? 'عرض مباشر' : 'Live demo'}</a>`
        : '',
      p.githubUrl
        ? `<a class="qv-link" href="${esc(p.githubUrl)}" target="_blank" rel="noopener noreferrer">${ICON_GITHUB}${ar ? 'الكود' : 'Code'}</a>`
        : ''
    ].join('');
    return `
      <article class="qv-project" style="--accent:${p.accent || '#e0a458'}">
        <div class="qv-project-top">
          <span class="qv-project-cat">${esc(p.category)}</span>
          ${p.liveUrl ? '<span class="qv-live-badge"><span></span>Live</span>' : ''}
        </div>
        <h3>${esc(p.name)}</h3>
        <p class="qv-project-role">${esc(p.role)}</p>
        <p class="qv-project-desc">${esc(p.description)}</p>
        <div class="qv-stack">${(p.stack || []).slice(0, 6).map((s) => `<span>${esc(s)}</span>`).join('')}</div>
        <div class="qv-project-links">${links}</div>
      </article>`;
  }

  prettyFolder(name = '') {
    return name
      .replace(/corsera/i, 'Coursera')
      .replace(/\b(certifications?|certificates?)\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim() || name;
  }

  prettyTitle(title = '') {
    return title.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
  }

  bindInner() {
    this.el.querySelector('.qv-close')?.addEventListener('click', () => this.close());

    this.el.querySelectorAll('[data-qv-enter3d]').forEach((btn) =>
      btn.addEventListener('click', () => this.close({ enter3D: true }))
    );

    this.el.querySelectorAll('[data-qv-jump]').forEach((a) =>
      a.addEventListener('click', (e) => {
        e.preventDefault();
        const target = this.el.querySelector(a.getAttribute('href'));
        if (!target) return;
        const top = target.offsetTop - (this.el.querySelector('.qv-topbar')?.offsetHeight || 0) - 12;
        this.el.scrollTo({ top, behavior: 'smooth' });
      })
    );

    this.el.querySelector('.qv-brand')?.addEventListener('click', (e) => {
      e.preventDefault();
      this.el.scrollTo({ top: 0, behavior: 'smooth' });
    });

    const copyBtn = this.el.querySelector('[data-qv-copy-email]');
    copyBtn?.addEventListener('click', () => {
      const profile = getLocalizedProfile();
      const label = this.el.querySelector('[data-qv-email-label]');
      const showCopied = () => {
        if (!label) return;
        copyBtn.classList.add('is-copied');
        label.textContent = isArabic() ? 'تم النسخ ✓' : 'Copied to clipboard ✓';
        window.clearTimeout(this.copyResetTimer);
        this.copyResetTimer = window.setTimeout(() => {
          copyBtn.classList.remove('is-copied');
          label.textContent = profile.email;
        }, 2000);
      };

      const fallbackCopy = (text) => {
        try {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          ta.style.pointerEvents = 'none';
          document.body.appendChild(ta);
          ta.select();
          ta.setSelectionRange(0, text.length);
          const ok = document.execCommand('copy');
          document.body.removeChild(ta);
          return ok;
        } catch {
          return false;
        }
      };

      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(getLocalizedProfile().email).then(showCopied, () => {
          if (fallbackCopy(getLocalizedProfile().email)) showCopied();
          else location.href = `mailto:${getLocalizedProfile().email}`;
        });
      } else if (fallbackCopy(getLocalizedProfile().email)) {
        showCopied();
      } else {
        location.href = `mailto:${getLocalizedProfile().email}`;
      }
    });
  }
}
