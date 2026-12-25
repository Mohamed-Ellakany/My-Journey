import { animate } from 'motion';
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

export class DetailModals {
  constructor() {
    this.backdrop = document.getElementById('detail-modal-backdrop');
    this.panel = document.getElementById('detail-modal-panel');
    this.isOpen = false;
    this.currentTarget = null;
    this.expandedCertFolders = new Set();
    this.selectedCert = null;
    this.activeProjectFilter = 'All';

    this.backdrop?.addEventListener('click', (e) => {
      if (e.target === this.backdrop) this.close();
    });
  }

  refreshIfOpen() {
    if (this.isOpen && this.currentTarget) {
      this.open(this.currentTarget, { skipAnim: true });
    }
  }

  open(target, { skipAnim = false } = {}) {
    if (!this.backdrop || !this.panel) return;
    this.isOpen = true;
    this.currentTarget = target;
    this.panel.setAttribute('dir', isArabic() ? 'rtl' : 'ltr');

    // Widen modal cleanly for large CV & Certificates viewer
    const isWide = target === 'cv' || target === 'certificates';
    this.panel.classList.toggle('max-w-6xl', isWide);
    this.panel.classList.toggle('max-w-4xl', !isWide);

    let html = '';
    if (target === 'skills') {
      html = this.renderSkills();
    } else if (target === 'achievements') {
      html = this.renderAchievements();
    } else if (target === 'certificates') {
      html = this.renderCertificates();
    } else if (target === 'contact') {
      html = this.renderContact();
    } else if (target === 'cv') {
      html = this.renderCvPreview();
    } else if (target === 'controls') {
      html = this.renderControls();
    } else if (target === 'projects' || target.startsWith('project:')) {
      const focusId = target.startsWith('project:') ? target.split(':')[1] : null;
      html = this.renderProjects(focusId);
    } else {
      html = this.renderProjects(null);
    }

    this.panel.innerHTML = html;
    this.backdrop.classList.remove('hidden');
    createIcons({ icons });

    this.bindInnerEvents();

    if (!skipAnim) {
      animate(this.backdrop, { opacity: [0, 1] }, { duration: 0.24 });
      animate(
        this.panel,
        { opacity: [0, 1], y: [24, 0], scale: [0.97, 1] },
        { duration: 0.36, ease: [0.22, 1, 0.36, 1] }
      );
    }
  }

  close() {
    if (!this.isOpen || !this.backdrop || !this.panel) return;
    this.isOpen = false;
    animate(this.panel, { opacity: [1, 0], y: [0, 18], scale: [1, 0.97] }, { duration: 0.2 });
    animate(this.backdrop, { opacity: [1, 0] }, { duration: 0.22 }).finished.then(() => {
      this.backdrop.classList.add('hidden');
    });
  }

  bindInnerEvents() {
    this.panel.querySelector('#modal-close-btn')?.addEventListener('click', () => this.close());

    this.panel.querySelector('#copy-email-btn')?.addEventListener('click', (e) => {
      const profile = getLocalizedProfile();
      const label = e.currentTarget.querySelector('[data-copy-label]');
      const showCopied = () => {
        if (label) {
          label.textContent = isArabic() ? 'تم النسخ ✓' : 'Copied ✓';
          setTimeout(() => (label.textContent = profile.email), 1800);
        }
      };
      const fallbackCopy = () => {
        try {
          const ta = document.createElement('textarea');
          ta.value = profile.email;
          ta.setAttribute('readonly', '');
          ta.style.position = 'fixed';
          ta.style.opacity = '0';
          document.body.appendChild(ta);
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
        } catch {}
        showCopied();
      };
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(profile.email).then(showCopied, fallbackCopy);
      } else {
        fallbackCopy();
      }
    });

    this.panel.querySelector('#show-cv-btn')?.addEventListener('click', () => {
      this.open('cv');
    });

    // Project category filter tabs
    this.panel.querySelectorAll('[data-project-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeProjectFilter = btn.dataset.projectFilter;
        this.panel.innerHTML = this.renderProjects(null);
        createIcons({ icons });
        this.bindInnerEvents();
      });
    });

    this.panel.querySelector('#cv-back-contact-btn')?.addEventListener('click', () => {
      this.open('contact');
    });

    // Interactive Certificates Tree: toggle platform folder branches
    this.panel.querySelectorAll('[data-cert-folder]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const slug = btn.dataset.certFolder;
        if (this.expandedCertFolders.has(slug)) {
          this.expandedCertFolders.delete(slug);
        } else {
          this.expandedCertFolders.add(slug);
          // Auto-select the first certificate in this folder so preview updates immediately
          const folder = (certificatesData.folders || []).find((f) => f.slug === slug);
          if (folder?.items?.length) {
            const alreadyInFolder = folder.items.some((it) => it.id === this.selectedCert?.id);
            if (!alreadyInFolder) {
              const first = folder.items[0];
              this.selectedCert = {
                ...first,
                folderName: folder.name.replace(/corsera/i, 'Coursera'),
                accent: folder.accent
              };
            }
          }
        }
        this.panel.innerHTML = this.renderCertificates();
        createIcons({ icons });
        this.bindInnerEvents();
      });
    });

    // Interactive Certificates Tree: select certificate leaf to preview
    this.panel.querySelectorAll('[data-cert-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const certId = btn.dataset.certId;
        for (const folder of certificatesData.folders || []) {
          const found = folder.items.find((it) => it.id === certId);
          if (found) {
            this.selectedCert = {
              ...found,
              folderName: folder.name.replace(/corsera/i, 'Coursera'),
              accent: folder.accent
            };
            break;
          }
        }
        this.panel.innerHTML = this.renderCertificates();
        createIcons({ icons });
        this.bindInnerEvents();
        if (window.innerWidth < 1024) {
          this.panel.querySelector('#cert-preview-pane')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });

    const waAnchor = this.panel.querySelector('#send-whatsapp-btn');
    if (waAnchor) {
      const updateWaHref = () => {
        const profile = getLocalizedProfile();
        const form = this.panel.querySelector('#contact-quick-form');
        const name = form?.querySelector('[name="senderName"]')?.value.trim() || '';
        const msg = form?.querySelector('[name="senderMessage"]')?.value.trim() || '';
        const text = encodeURIComponent(
          isArabic()
            ? `أهلاً محمد، أنا ${name || 'زائر'} من معرض أعمالك.\n\n${msg || 'حبيت أتواصل معك!'}`
            : `Hi Mohamed, I'm ${name || 'a visitor'} from your portfolio.\n\n${msg || "I'd love to connect with you!"}`
        );
        waAnchor.setAttribute('href', `https://wa.me/${profile.whatsapp}?text=${text}`);
      };
      updateWaHref();
      this.panel.querySelector('#contact-quick-form')?.addEventListener('input', updateWaHref);
      waAnchor.addEventListener('click', () => {
        updateWaHref();
        const status = this.panel.querySelector('#contact-form-status');
        if (status) {
          status.textContent = isArabic() ? 'جاري فتح WhatsApp برسالتك!' : 'Opening WhatsApp with your message!';
          status.classList.remove('hidden');
        }
      });
    }

    this.panel.querySelector('#contact-quick-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const profile = getLocalizedProfile();
      const form = e.currentTarget;
      const name = form.querySelector('[name="senderName"]').value.trim();
      const msg = form.querySelector('[name="senderMessage"]').value.trim();
      const status = this.panel.querySelector('#contact-form-status');
      if (status) {
        status.textContent = isArabic()
          ? `شكراً ${name || 'لك'}! جاري فتح تطبيق البريد لإرسال رسالتك.`
          : `Thanks ${name || 'there'}! Opening your mail client to deliver your message.`;
        status.classList.remove('hidden');
      }
      const subject = encodeURIComponent(`Portfolio Inquiry from ${name || 'Visitor'}`);
      const body = encodeURIComponent(msg);
      window.location.href = `mailto:${profile.email}?subject=${subject}&body=${body}`;
    });
  }

  headerShell(badge, title, subtitle) {
    return `
      <div class="flex items-start justify-between gap-4 pb-5 mb-6 border-b border-white/10">
        <div>
          <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-purple-500/20 border border-purple-400/35 text-purple-200 mb-2">
            ${badge}
          </span>
          <h2 class="font-display font-bold text-2xl sm:text-3xl text-white">${title}</h2>
          <p class="text-sm text-slate-300 mt-1">${subtitle}</p>
        </div>
        <button type="button" id="modal-close-btn"
          class="p-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-slate-300 hover:text-white transition cursor-pointer"
          aria-label="Close modal">
          <i data-lucide="x" class="w-5 h-5"></i>
        </button>
      </div>
    `;
  }

  renderProjects(focusId) {
    const ar = isArabic();
    const stationProjects = getLocalizedStations().flatMap((s) =>
      (s.projects || []).map((p) => ({ ...p, stationTitle: s.title, period: s.period }))
    );
    const allProjects = [...stationProjects, ...getLocalizedExtraProjects()];
    const filter = focusId ? 'All' : this.activeProjectFilter || 'All';
    const categories = ['All', 'Full-Stack .NET', 'AI / RAG', 'Frontend / Web'];
    const filteredProjects =
      filter === 'All' ? allProjects : allProjects.filter((p) => p.category === filter);

    const filterTabs = `
      <div class="flex flex-wrap items-center gap-2 mb-5">
        ${categories
          .map(
            (cat) => `
          <button type="button" data-project-filter="${cat}"
            class="px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
              filter === cat
                ? 'bg-blue-600 text-white shadow-md'
                : 'bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-slate-300'
            }">
            ${cat === 'All' && ar ? 'الكل' : cat}
          </button>`
          )
          .join('')}
      </div>
    `;

    const greenMindSpotlight = `
      <div class="rounded-2xl p-5 mb-6 bg-gradient-to-br from-emerald-950/60 via-slate-900/80 to-purple-950/40 border border-emerald-400/30">
        <div class="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <div class="text-xs font-semibold uppercase tracking-wider text-emerald-300">${ar ? 'مشروع التخرج المميز · ITI (11 شهر)' : 'Featured Graduation Showcase · ITI (11 Months)'}</div>
            <h3 class="font-display font-bold text-xl sm:text-2xl text-white mt-0.5">${ar ? 'GreenMind — منصة زراعية مدعومة بـ AI لدعم القرار' : 'GreenMind — AI-Powered Agricultural Decision Support'}</h3>
          </div>
          <span class="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 border border-emerald-400/40 text-emerald-200">
            ${ar ? 'المركز #1 على المسار · Live Demo' : 'Ranked #1 in Track · Live Demo'}
          </span>
        </div>
        <p class="text-sm text-slate-200/90 leading-relaxed mb-4">
          ${
            ar
              ? 'منصة GenAI Backend مبنية بـ Clean Architecture (ASP.NET Core 10, EF Core, SQL Server) لمساعدة المزارع التصديرية على التخطيط الزراعي المتوافق مع لوائح EU PDFs عبر PdfPig RAG، ودردشة عربية السياق، وتحليل أمراض النبات بالرؤية الحاسوبية، وموافقات بشرية على المهام.'
              : 'Production-minded GenAI backend in Clean Architecture (ASP.NET Core 10, EF Core, SQL Server) helping export-oriented farms plan compliant crop operations with grounded EU regulatory PDFs (PdfPig RAG), Arabic-first contextual chat, vision disease analysis, and human-in-the-loop approvals.'
          }
        </p>
        <div class="flex flex-wrap items-center gap-2 mb-4">
          <a href="https://green-mind-silk.vercel.app" target="_blank" rel="noopener noreferrer"
            class="px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white inline-flex items-center gap-1.5 transition">
            <i data-lucide="external-link" class="w-3.5 h-3.5"></i> ${ar ? 'عرض Live Demo' : 'Live Demo'}
          </a>
          <a href="https://github.com/Mohamed-Ellakany/GreenMind-Backend" target="_blank" rel="noopener noreferrer"
            class="px-3 py-1.5 rounded-full text-xs font-semibold bg-white/[0.08] hover:bg-white/[0.16] border border-white/15 text-white inline-flex items-center gap-1.5 transition">
            <svg class="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55 0-.27-.01-1.17-.02-2.12-3.2.69-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.76 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.58.23 2.75.11 3.04.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.39-5.26 5.67.41.36.78 1.06.78 2.14 0 1.55-.01 2.79-.01 3.17 0 .31.21.67.8.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/>
            </svg>
            <span>Backend GitHub</span>
          </a>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div class="p-3 rounded-xl bg-white/[0.05] border border-white/10">
            <div class="text-xs font-semibold text-emerald-300 flex items-center gap-1.5"><i data-lucide="bot" class="w-4 h-4"></i> AI Agents</div>
            <p class="text-xs text-slate-300 mt-1">${ar ? 'وكلاء متخصصون لتشخيص المحاصيل وجاهزية التصدير.' : 'Specialized agents orchestrating crop diagnostics and export readiness workflows.'}</p>
          </div>
          <div class="p-3 rounded-xl bg-white/[0.05] border border-white/10">
            <div class="text-xs font-semibold text-sky-300 flex items-center gap-1.5"><i data-lucide="book-open-check" class="w-4 h-4"></i> RAG (EU Guidelines)</div>
            <p class="text-xs text-slate-300 mt-1">${ar ? 'نظام RAG موثق بأحدث معايير EU وحدود MRL.' : 'Retrieval-Augmented Generation grounded in up-to-date EU phytosanitary & MRL limits.'}</p>
          </div>
          <div class="p-3 rounded-xl bg-white/[0.05] border border-white/10">
            <div class="text-xs font-semibold text-amber-300 flex items-center gap-1.5"><i data-lucide="shield-check" class="w-4 h-4"></i> ${ar ? 'جاهزية التصدير' : 'Export Readiness'}</div>
            <p class="text-xs text-slate-300 mt-1">${ar ? 'قوائم امتثال وتقييمات جودة آلية قبل الشحن.' : 'Automated compliance checklists and pre-shipment quality scorecards.'}</p>
          </div>
          <div class="p-3 rounded-xl bg-white/[0.05] border border-white/10">
            <div class="text-xs font-semibold text-purple-300 flex items-center gap-1.5"><i data-lucide="cloud-sun" class="w-4 h-4"></i> ${ar ? 'الطقس والتربة' : 'Weather & Soil'}</div>
            <p class="text-xs text-slate-300 mt-1">${ar ? 'تحليل المناخ والتربة لتقديم توصيات استباقية للمزرعة.' : 'Microclimate and soil-condition analytics driving proactive farm recommendations.'}</p>
          </div>
        </div>
      </div>
    `;

    const cards = filteredProjects
      .map((p) => {
        const highlighted = focusId === p.id;
        return `
        <div class="rounded-2xl p-4 bg-white/[0.04] border ${highlighted ? 'border-purple-400 shadow-[0_0_25px_rgba(199,125,255,0.28)]' : 'border-white/10'} flex flex-col justify-between">
          <div>
            <div class="flex items-center justify-between gap-2 mb-1.5">
              <span class="text-[11px] font-medium text-slate-400">${p.stationTitle} (${p.period})</span>
              <span class="w-2.5 h-2.5 rounded-full" style="background: ${p.accent}"></span>
            </div>
            <h4 class="font-display font-bold text-lg text-white">${p.name}</h4>
            <div class="text-xs font-medium text-purple-200/80 mb-2">${p.role}</div>
            <p class="text-xs sm:text-sm text-slate-300 leading-relaxed mb-3">${p.description}</p>
          </div>
          <div class="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
            <div class="flex flex-wrap gap-1.5">
              ${p.stack.map((s) => `<span class="px-2.5 py-0.5 rounded-full text-[11px] bg-white/[0.07] text-slate-200">${s}</span>`).join('')}
            </div>
            <div class="flex flex-wrap items-center gap-1.5 shrink-0">
              ${
                p.liveUrl
                  ? `<a href="${p.liveUrl}" target="_blank" rel="noopener noreferrer"
                      class="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-600 hover:bg-emerald-500 text-white inline-flex items-center gap-1 transition">
                      <i data-lucide="external-link" class="w-3 h-3"></i>
                      <span>Live</span>
                    </a>`
                  : ''
              }
              ${
                p.githubUrl
                  ? `<a href="${p.githubUrl}" target="_blank" rel="noopener noreferrer"
                      class="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-white/[0.08] hover:bg-white/[0.16] border border-white/15 text-white inline-flex items-center gap-1.5 transition shrink-0">
                      <svg class="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55 0-.27-.01-1.17-.02-2.12-3.2.69-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.76 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.58.23 2.75.11 3.04.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.39-5.26 5.67.41.36.78 1.06.78 2.14 0 1.55-.01 2.79-.01 3.17 0 .31.21.67.8.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/>
                      </svg>
                      <span>GitHub</span>
                    </a>`
                  : ''
              }
            </div>
          </div>
        </div>
      `;
      })
      .join('');

    return `
      ${this.headerShell(
        ar ? 'معرض المشاريع' : 'Project Showcase',
        ar ? 'المشاريع ودراسات الحالة الهندسية' : 'Projects & Engineering Case Studies',
        ar ? 'من أساسيات علوم الحاسب إلى .NET Clean Architecture وأنظمة الذكاء الاصطناعي.' : 'From Computer Science foundations to .NET Clean Architecture and AI-powered systems.'
      )}
      ${filterTabs}
      ${!focusId && (filter === 'All' || filter === 'AI / RAG') ? greenMindSpotlight : focusId === 'green-mind' ? greenMindSpotlight : ''}
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">${cards}</div>
    `;
  }

  renderSkills() {
    const ar = isArabic();
    const items = getLocalizedTechStack().map(
      (t) => `
      <div class="p-3.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 hover:border-purple-400/45 transition flex items-center gap-3">
        <div class="w-10 h-10 rounded-xl flex items-center justify-center font-display font-bold text-xs text-white shrink-0 shadow-lg"
          style="background: linear-gradient(135deg, ${t.color}, #1e1b4b); border: 1px solid ${t.color}99;">
          ${t.badge}
        </div>
        <div class="min-w-0">
          <div class="font-display font-semibold text-white text-sm truncate">${t.name}</div>
          <div class="text-[11px] text-slate-400">${t.category}</div>
        </div>
      </div>
    `
    ).join('');

    const softItems = getLocalizedSoftSkills().map(
      (s) => `
      <div class="p-3.5 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 hover:border-emerald-400/45 transition flex items-start gap-3">
        <div class="w-10 h-10 rounded-xl flex items-center justify-center font-mono font-bold text-[10px] text-emerald-200 shrink-0 bg-emerald-500/15 border border-emerald-400/35">
          ${s.badge}
        </div>
        <div class="min-w-0">
          <div class="font-display font-semibold text-white text-sm">${s.name}</div>
          <div class="text-[11px] text-slate-400 leading-snug mt-0.5">${s.detail}</div>
        </div>
      </div>
    `
    ).join('');

    return `
      ${this.headerShell(
        ar ? 'المهارات التقنية والشخصية' : 'Technical & Soft Skills',
        ar ? 'المهارات والأدوات الهندسية' : 'Skills & Engineering Arsenal',
        ar ? '.NET, Angular, قواعد البيانات, AI/RAG, أساسيات CS والمهارات الشخصية.' : '.NET, Angular, Databases, AI/RAG, CS Core & Professional Soft Skills.'
      )}
      <h3 class="font-display font-semibold text-sm uppercase tracking-wider text-sky-300 mb-3">${ar ? 'المهارات التقنية' : 'Technical Skills'}</h3>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-7">${items}</div>
      <h3 class="font-display font-semibold text-sm uppercase tracking-wider text-emerald-300 mb-3">${ar ? 'المهارات الشخصية' : 'Soft Skills'}</h3>
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${softItems}</div>
    `;
  }

  renderAchievements() {
    const ar = isArabic();
    const rows = getLocalizedAchievements().map(
      (a) => `
      <div class="p-4 rounded-2xl bg-white/[0.04] border border-white/10 flex items-start justify-between gap-4">
        <div class="flex items-start gap-3">
          <div class="mt-0.5 w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center text-amber-300 shrink-0">
            <i data-lucide="trophy" class="w-4 h-4"></i>
          </div>
          <div>
            <h4 class="font-display font-bold text-white text-base">${a.title}</h4>
            <p class="text-xs sm:text-sm text-slate-300 mt-1">${a.detail}</p>
          </div>
        </div>
        <span class="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-purple-500/20 border border-purple-400/35 text-purple-200 shrink-0">${a.badge}</span>
      </div>
    `
    ).join('');

    return `
      ${this.headerShell(
        ar ? 'قاعة الإنجازات' : 'Hall of Honors',
        ar ? 'الإنجازات والمحطات البارزة' : 'Achievements & Milestones',
        ar ? 'أبرز التكريمات والإنجازات في الدراسة والتدريب الوطني والخدمة العسكرية وتنفيذ المشاريع.' : 'Key highlights earned across academic excellence, national training, military service, and real-world software delivery.'
      )}
      <div class="space-y-3">${rows}</div>
    `;
  }

  renderContact() {
    const ar = isArabic();
    const profile = getLocalizedProfile();
    return `
      ${this.headerShell(
        ar ? 'الفصل القادم' : 'The Next Chapter',
        ar ? 'خلينا نبني حاجة مؤثرة سوا' : "Let's Build Something Impactful Together",
        ar ? 'متاح لفرص Software Engineer (.NET, Angular, AI).' : 'Available for Software Engineer (.NET, Angular, and AI) opportunities.'
      )}
      <div class="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        <div class="md:col-span-5 space-y-4">
          <div class="rounded-2xl overflow-hidden border border-white/15 bg-gradient-to-b from-purple-950/40 to-slate-950/80 p-4 flex flex-col items-center text-center">
            <img src="./images/avatar.png" alt="${profile.name}" class="w-36 h-36 rounded-2xl object-cover object-top border border-purple-400/40 shadow-lg mb-3" />
            <h3 class="font-display font-bold text-lg text-white">${profile.name}</h3>
            <p class="text-xs text-purple-200/80">Software Engineer</p>
          </div>

          <div class="grid grid-cols-2 gap-2.5">
            <a href="${profile.github}" target="_blank" rel="noopener noreferrer"
              class="px-3.5 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 text-sm font-medium text-white flex items-center justify-center gap-2 transition">
              <svg class="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.55 0-.27-.01-1.17-.02-2.12-3.2.69-3.87-1.36-3.87-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.76 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.58.23 2.75.11 3.04.74.81 1.18 1.83 1.18 3.09 0 4.41-2.69 5.39-5.26 5.67.41.36.78 1.06.78 2.14 0 1.55-.01 2.79-.01 3.17 0 .31.21.67.8.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z"/>
              </svg>
              <span>GitHub</span>
            </a>
            <a href="${profile.linkedin}" target="_blank" rel="noopener noreferrer"
              class="px-3.5 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 text-sm font-medium text-white flex items-center justify-center gap-2 transition">
              <svg class="w-4 h-4 fill-[#0A66C2] shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.45v6.29ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.72V1.72C24 .77 23.2 0 22.22 0Z"/>
              </svg>
              <span>LinkedIn</span>
            </a>
          </div>

          <div class="grid grid-cols-2 gap-2.5">
            <button type="button" id="show-cv-btn"
              class="px-3.5 py-2.5 rounded-xl bg-blue-600/85 hover:bg-blue-500 border border-blue-400/50 text-sm font-semibold text-white flex items-center justify-center gap-2 transition cursor-pointer">
              <i data-lucide="file-text" class="w-4 h-4"></i> ${ar ? 'عرض الـ CV' : 'Show CV'}
            </button>
            <a href="${profile.cvUrl}" download="Mohamed_Esam_Ellakany_CV.pdf"
              class="px-3.5 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 text-sm font-semibold text-white flex items-center justify-center gap-2 transition">
              <i data-lucide="download" class="w-4 h-4 text-emerald-300"></i> ${ar ? 'تحميل' : 'Download'}
            </a>
          </div>

          <button type="button" id="copy-email-btn"
            class="w-full px-4 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs sm:text-sm text-slate-200 flex items-center justify-between gap-2 cursor-pointer transition">
            <span class="flex items-center gap-2 truncate"><i data-lucide="mail" class="w-4 h-4 text-amber-300 shrink-0"></i> <span data-copy-label class="truncate" dir="ltr">${profile.email}</span></span>
            <span class="text-[11px] text-purple-300 font-semibold shrink-0">${ar ? 'نسخ' : 'Copy'}</span>
          </button>
        </div>

        <form id="contact-quick-form" class="md:col-span-7 space-y-3.5 bg-white/[0.03] border border-white/10 rounded-2xl p-5">
          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1.5">${ar ? 'الاسم' : 'Your Name'}</label>
            <input type="text" name="senderName" required placeholder="${ar ? 'الاسم أو الشركة' : 'Recruiter / Founder / Collaborator'}"
              class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/70 border border-white/15 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-400" />
          </div>
          <div>
            <label class="block text-xs font-medium text-slate-300 mb-1.5">${ar ? 'الرسالة' : 'Message'}</label>
            <textarea name="senderMessage" rows="4" required placeholder="${ar ? 'اكتب رسالتك بخصوص فرصة عمل أو مشروع أو تعاون...' : "Let's talk about a role, project, or collaboration..."}"
              class="w-full px-3.5 py-2.5 rounded-xl bg-slate-950/70 border border-white/15 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-purple-400 resize-none"></textarea>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <a id="send-whatsapp-btn"
              href="https://wa.me/${profile.whatsapp}"
              target="_blank"
              rel="noopener noreferrer"
              class="px-4 py-2.5 rounded-xl font-display font-semibold text-sm text-white bg-emerald-600 hover:bg-emerald-500 transition cursor-pointer flex items-center justify-center gap-2">
              <i data-lucide="message-circle" class="w-4 h-4"></i> ${ar ? 'إرسال عبر WhatsApp' : 'Send via WhatsApp'}
            </a>
            <button type="submit"
              class="px-4 py-2.5 rounded-xl font-display font-semibold text-sm text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:brightness-110 transition cursor-pointer flex items-center justify-center gap-2">
              <i data-lucide="mail" class="w-4 h-4"></i> ${ar ? 'إرسال عبر Email' : 'Send via Email'}
            </button>
          </div>
          <p class="text-[11px] text-slate-400 pt-0.5">${ar ? `الرسالة بتوصل فوراً على WhatsApp (${profile.phone}) · أو بتفتح تطبيق البريد إلى ${profile.email}` : `WhatsApp delivers instantly to ${profile.phone} · Email opens your mail app to ${profile.email}`}</p>
          <p id="contact-form-status" class="hidden text-xs text-emerald-300 pt-1"></p>
        </form>
      </div>
    `;
  }

  renderCvPreview() {
    const ar = isArabic();
    const profile = getLocalizedProfile();
    return `
      ${this.headerShell(
        ar ? 'السيرة الذاتية' : 'Curriculum Vitae',
        ar ? 'محمد اللقاني — CV' : 'Mohamed Esam Ellakany — CV',
        ar ? 'معاينة مباشرة وتحميل PDF.' : 'Live preview & direct PDF download.'
      )}
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2.5">
          <button type="button" id="cv-back-contact-btn"
            class="px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] border border-white/15 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer transition">
            <i data-lucide="${ar ? 'arrow-right' : 'arrow-left'}" class="w-3.5 h-3.5"></i> ${ar ? 'العودة للتواصل' : 'Back to Contact'}
          </button>
          <div class="flex flex-wrap items-center gap-2">
            <a href="${profile.cvUrl}" target="_blank" rel="noopener noreferrer"
              class="px-3.5 py-2 rounded-xl bg-emerald-600/85 hover:bg-emerald-500 border border-emerald-400/40 text-xs font-semibold text-white flex items-center gap-1.5 transition lg:hidden">
              <i data-lucide="external-link" class="w-3.5 h-3.5"></i> ${ar ? 'فتح PDF في تبويب جديد' : 'Open PDF'}
            </a>
            <a href="${profile.cvDriveUrl}" target="_blank" rel="noopener noreferrer"
              class="px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] border border-white/15 text-xs font-semibold text-white flex items-center gap-1.5 transition">
              <i data-lucide="external-link" class="w-3.5 h-3.5 text-sky-300"></i> ${ar ? 'فتح على Drive' : 'Open on Drive'}
            </a>
            <a href="${profile.cvUrl}" download="Mohamed_Esam_Ellakany_CV.pdf"
              class="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white flex items-center gap-1.5 transition">
              <i data-lucide="download" class="w-3.5 h-3.5"></i> ${ar ? 'تحميل PDF' : 'Download PDF'}
            </a>
          </div>
        </div>

        <a href="${profile.cvUrl}" target="_blank" rel="noopener noreferrer"
          class="flex lg:hidden items-center justify-center gap-2 w-full py-3 px-4 rounded-xl bg-white/[0.07] border border-white/15 text-xs font-semibold text-sky-200 hover:bg-white/[0.14] transition">
          <i data-lucide="file-text" class="w-4 h-4"></i>
          <span>${ar ? 'اضغط هنا لفتح الـ CV كامل على الموبايل' : 'Tap here to open full PDF on mobile'}</span>
          <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
        </a>

        <div class="rounded-2xl overflow-hidden border border-white/15 bg-slate-900/60" style="height: 74vh; min-height: 540px;">
          <iframe
            src="${profile.cvUrl}#toolbar=1&navpanes=0&scrollbar=1&zoom=page-width"
            title="Mohamed Esam Ellakany CV"
            class="w-full h-full border-0 bg-white"
          ></iframe>
        </div>
      </div>
    `;
  }

  renderCertificates() {
    const folders = certificatesData.folders || [];
    const totalCerts = folders.reduce((sum, f) => sum + (f.items?.length || 0), 0);

    // Build interactive branching folder tree
    const treeHtml = folders
      .map((folder) => {
        const isOpen = this.expandedCertFolders.has(folder.slug);
        const leavesHtml = isOpen
          ? `
          <div class="cert-tree-branches">
            ${folder.items
              .map((item) => {
                const isActive = this.selectedCert?.id === item.id;
                return `
                <button type="button" data-cert-id="${item.id}"
                  class="cert-leaf-btn ${isActive ? 'is-active' : ''}">
                  <i data-lucide="${item.type === 'image' ? 'image' : 'file-text'}" class="w-3.5 h-3.5 shrink-0" style="color: ${folder.accent}"></i>
                  <span class="truncate">${item.title}</span>
                </button>`;
              })
              .join('')}
          </div>`
          : '';

        return `
          <div class="cert-tree-node">
            <button type="button" data-cert-folder="${folder.slug}" class="cert-folder-btn ${isOpen ? 'is-open' : ''}">
              <span class="flex items-center gap-2 min-w-0">
                <i data-lucide="${isOpen ? 'chevron-down' : 'chevron-right'}" class="w-3.5 h-3.5 text-slate-400 shrink-0"></i>
                <i data-lucide="${isOpen ? 'folder-open' : 'folder'}" class="w-4 h-4 shrink-0" style="color: ${folder.accent}"></i>
                <span class="truncate font-semibold text-sm">${folder.name.replace(/corsera/i, 'Coursera')}</span>
              </span>
              <span class="px-2 py-0.5 rounded-full text-[10px] font-mono bg-white/10 text-slate-200 shrink-0">${folder.items.length}</span>
            </button>
            ${leavesHtml}
          </div>`;
      })
      .join('');

    const previewHtml = this.selectedCert
      ? `
      <div class="flex flex-col h-full gap-3">
        <div class="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
          <div class="min-w-0">
            <div class="text-[10px] font-mono uppercase tracking-wider" style="color: ${this.selectedCert.accent}">${this.selectedCert.folderName}</div>
            <h4 class="font-display font-bold text-base sm:text-lg text-white truncate">${this.selectedCert.title}</h4>
          </div>
          <div class="flex flex-wrap items-center gap-2 shrink-0">
            ${
              this.selectedCert.type !== 'image'
                ? `<a href="${this.selectedCert.localUrl}" target="_blank" rel="noopener noreferrer"
                    class="px-3 py-1.5 rounded-xl bg-blue-600/85 hover:bg-blue-500 border border-blue-400/40 text-xs font-semibold text-white flex lg:hidden items-center gap-1.5 transition">
                    <i data-lucide="external-link" class="w-3.5 h-3.5"></i> ${isArabic() ? 'فتح PDF' : 'Open PDF'}
                  </a>`
                : ''
            }
            <a href="${this.selectedCert.driveUrl}" target="_blank" rel="noopener noreferrer"
              class="px-3 py-1.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] border border-white/15 text-xs font-semibold text-white flex items-center gap-1.5 transition">
              <i data-lucide="external-link" class="w-3.5 h-3.5 text-sky-300"></i> Drive
            </a>
            <a href="${this.selectedCert.localUrl}" download="${this.selectedCert.fileName}"
              class="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white flex items-center gap-1.5 transition">
              <i data-lucide="download" class="w-3.5 h-3.5"></i> ${isArabic() ? 'تحميل' : 'Download'}
            </a>
          </div>
        </div>

        ${
          this.selectedCert.type !== 'image'
            ? `<a href="${this.selectedCert.localUrl}" target="_blank" rel="noopener noreferrer"
                class="flex lg:hidden items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-white/[0.07] border border-white/15 text-xs font-semibold text-sky-200 hover:bg-white/[0.14] transition">
                <i data-lucide="file-text" class="w-4 h-4"></i>
                <span>${isArabic() ? 'فتح الشهادة PDF في تبويب جديد' : 'Open certificate PDF in new tab'}</span>
                <i data-lucide="external-link" class="w-3.5 h-3.5"></i>
              </a>`
            : ''
        }

        <div class="cert-preview-frame w-full rounded-2xl overflow-hidden border border-white/15 bg-slate-950/60">
          ${
            this.selectedCert.type === 'image'
              ? `<img src="${this.selectedCert.localUrl}" alt="${this.selectedCert.title}" class="w-full h-full object-contain p-2 bg-slate-950 block" />`
              : `<iframe src="${this.selectedCert.localUrl}#toolbar=1&navpanes=0&view=Fit" title="${this.selectedCert.title}" class="w-full h-full border-0 bg-white block" style="width: 100%; height: 100%;"></iframe>`
          }
        </div>
      </div>`
      : `
      <div class="h-full min-h-[360px] rounded-2xl border border-dashed border-white/15 bg-white/[0.02] flex flex-col items-center justify-center text-center p-6 gap-3">
        <div class="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center text-emerald-300">
          <i data-lucide="folder-tree" class="w-6 h-6"></i>
        </div>
        <div>
          <h4 class="font-display font-bold text-white text-base">${isArabic() ? 'اختر مجلد الجهة' : 'Select a Platform Folder'}</h4>
          <p class="text-xs text-slate-400 mt-1 max-w-xs">
            ${
              isArabic()
                ? 'اضغط على أي جهة لعرض شهاداتها بالحجم الكامل أو تحميلها.'
                : '<span class="lg:hidden">Tap any organization above</span><span class="hidden lg:inline">Click any organization on the left</span> to preview its certificates full-size or download them.'
            }
          </p>
        </div>
      </div>`;

    const ar = isArabic();
    return `
      ${this.headerShell(
        ar ? `${folders.length} جهات · ${totalCerts} شهادة` : `${folders.length} Platforms · ${totalCerts} Certificates`,
        ar ? 'الشهادات والاعتمادات' : 'Certificates & Credentials',
        ar ? 'شهادات موثقة من أبرز منصات الهندسة والتعلم العالمية.' : 'Verified certificates across leading global engineering & learning platforms.'
      )}
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div class="lg:col-span-4 space-y-2">
          <div class="flex items-center justify-between px-2 pb-1 text-[11px] font-mono uppercase tracking-wider text-slate-400">
            <span>${ar ? 'الجهات' : 'Organizations'}</span>
            <a href="${certificatesData.driveFolderUrl}" target="_blank" rel="noopener noreferrer" class="text-sky-300 hover:underline flex items-center gap-1">
              <span>Drive</span>
              <i data-lucide="external-link" class="w-3 h-3"></i>
            </a>
          </div>
          <div class="cert-tree-root">
            ${treeHtml}
          </div>
        </div>
        <div id="cert-preview-pane" class="lg:col-span-8">
          ${previewHtml}
        </div>
      </div>
    `;
  }

  renderControls() {
    const ar = isArabic();
    return `
      ${this.headerShell(
        ar ? 'أدوات التحكم' : 'Game Controls',
        ar ? 'التجول داخل الرحلة' : 'Navigating The Journey',
        ar ? 'استكشف العالم ثلاثي الأبعاد بسهولة باستخدام الكيبورد والماوس أو اللمس.' : 'Explore the 3D world seamlessly using keyboard & mouse or touch controls.'
      )}
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
        <div class="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between">
          <span class="text-slate-300">${ar ? 'المشي / الحركة' : 'Walk / Move'}</span>
          <kbd dir="ltr" class="px-2.5 py-1 rounded-lg bg-slate-900 border border-white/15 text-xs text-purple-200 font-mono">W A S D / Arrows</kbd>
        </div>
        <div class="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between">
          <span class="text-slate-300">${ar ? 'الجري' : 'Sprint'}</span>
          <kbd dir="ltr" class="px-2.5 py-1 rounded-lg bg-slate-900 border border-white/15 text-xs text-purple-200 font-mono">Hold Shift</kbd>
        </div>
        <div class="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between">
          <span class="text-slate-300">${ar ? 'تدوير الكاميرا' : 'Orbit Camera'}</span>
          <kbd dir="ltr" class="px-2.5 py-1 rounded-lg bg-slate-900 border border-white/15 text-xs text-purple-200 font-mono">Drag Mouse</kbd>
        </div>
        <div class="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between">
          <span class="text-slate-300">${ar ? 'التقريب / الإبعاد' : 'Zoom Camera'}</span>
          <kbd dir="ltr" class="px-2.5 py-1 rounded-lg bg-slate-900 border border-white/15 text-xs text-purple-200 font-mono">Mouse Wheel</kbd>
        </div>
        <div class="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between">
          <span class="text-slate-300">${ar ? 'النط' : 'Jump Hop'}</span>
          <kbd dir="ltr" class="px-2.5 py-1 rounded-lg bg-slate-900 border border-white/15 text-xs text-purple-200 font-mono">Space</kbd>
        </div>
        <div class="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 flex items-center justify-between">
          <span class="text-slate-300">${ar ? 'معاينة / مشي تلقائي' : 'Inspect / Auto-Walk'}</span>
          <kbd dir="ltr" class="px-2.5 py-1 rounded-lg bg-slate-900 border border-white/15 text-xs text-purple-200 font-mono">E / Click Signpost</kbd>
        </div>
      </div>
    `;
  }
}
