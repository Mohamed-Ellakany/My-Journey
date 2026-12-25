const LANG_KEY = 'portfolio_lang_v1';

let currentLang = (() => {
  try {
    const saved = window.localStorage.getItem(LANG_KEY);
    return saved === 'ar' ? 'ar' : 'en';
  } catch {
    return 'en';
  }
})();

const listeners = new Set();

export function getLang() {
  return currentLang;
}

export function isArabic() {
  return currentLang === 'ar';
}

export function t(en, ar) {
  return currentLang === 'ar' ? ar : en;
}

export function onLangChange(cb) {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function setLang(lang) {
  const next = lang === 'ar' ? 'ar' : 'en';
  currentLang = next;
  try {
    window.localStorage.setItem(LANG_KEY, next);
  } catch {
    // ignore storage errors
  }
  applyDocumentLang();
  applyStaticTranslations();
  listeners.forEach((cb) => {
    try {
      cb(next);
    } catch (err) {
      console.error('[i18n] listener error:', err);
    }
  });
  return next;
}

export function toggleLang() {
  return setLang(currentLang === 'ar' ? 'en' : 'ar');
}

export function applyDocumentLang() {
  const ar = currentLang === 'ar';
  document.documentElement.lang = ar ? 'ar' : 'en';
  document.body.classList.toggle('is-rtl', ar);
}

/**
 * Updates static text in index.html whenever language changes or on initial load.
 */
export function applyStaticTranslations() {
  const ar = currentLang === 'ar';

  // Brand name
  const brandSpan = document.querySelector('#brand-home-btn span');
  if (brandSpan) brandSpan.textContent = ar ? 'مـحـمـد اللـــقانى' : 'Mohamed Ellakany';
  const brandBtn = document.getElementById('brand-home-btn');
  if (brandBtn) {
    brandBtn.setAttribute('title', ar ? 'الرئيسية' : 'Home');
    brandBtn.setAttribute(
      'aria-label',
      ar ? 'محمد اللقاني — العودة للرئيسية' : 'Mohamed Ellakany — Return to home'
    );
  }

  // Desktop editorial nav
  const navMap = {
    journey: { en: 'Journey', ar: 'رحلــــــــتى' },
    projects: { en: 'Projects', ar: 'المشاريع' },
    skills: { en: 'Skills', ar: 'المهارات' },
    achievements: { en: 'Achievements', ar: 'الإنجازات' },
    certificates: { en: 'Certificates', ar: 'الشهادات' },
    contact: { en: 'Contact', ar: 'تواصل' }
  };

  document.querySelectorAll('header nav [data-nav-action]').forEach((btn) => {
    const key = btn.dataset.navAction;
    const item = navMap[key];
    if (!item) return;
    const idx = btn.querySelector('.nav-idx');
    const idxText = idx ? idx.textContent : '';
    btn.innerHTML = idx
      ? `<span class="nav-idx hidden xl:inline">${idxText}</span>${ar ? item.ar : item.en}`
      : ar
        ? item.ar
        : item.en;
  });

  // Mobile nav sheet items & footer buttons
  document.querySelectorAll('#mobile-nav [data-nav-action]').forEach((btn) => {
    const key = btn.dataset.navAction;
    const item = navMap[key];
    if (!item) return;
    const label = btn.querySelector('span');
    if (label) label.textContent = ar ? item.ar : item.en;
  });
  const mobileName = document.querySelector('.mobile-nav-name');
  if (mobileName) mobileName.textContent = ar ? 'مـحـمـد اللـــقانى' : 'Mohamed Ellakany';
  const mobileRole = document.querySelector('.mobile-nav-role');
  if (mobileRole) mobileRole.textContent = 'Software Engineer · .NET & Angular';

  const mobileQuickBtn = document.querySelector('#mobile-nav [data-quick-view-open]');
  if (mobileQuickBtn) {
    mobileQuickBtn.innerHTML = `<span aria-hidden="true">⚡</span> ${ar ? 'عرض سريع' : 'Quick View'}`;
  }
  const mobileCvLink = document.querySelector('#mobile-nav .mobile-nav-actions a');
  if (mobileCvLink) {
    mobileCvLink.innerHTML = `<span aria-hidden="true">↓</span> ${ar ? 'تحميل الـ CV' : 'Download CV'}`;
  }

  // Hero overlay
  const heroEyebrow = document.querySelector('.hero-eyebrow span');
  if (heroEyebrow) {
    heroEyebrow.textContent = ar
      ? 'مـحـمـد اللـــقانى · معرض أعمال تفاعلي'
      : 'Mohamed Ellakany · Interactive Portfolio';
  }
  const heroWordMy = document.querySelector('.hero-word-my');
  const heroWordJourney = document.querySelector('.hero-word-journey');
  if (heroWordMy && heroWordJourney) {
    if (ar) {
      heroWordMy.textContent = 'مرحباً';
      heroWordJourney.textContent = 'رحلــــــــتى';
      heroWordMy.classList.add('is-ar-hidden');
    } else {
      heroWordMy.textContent = 'MY';
      heroWordJourney.textContent = 'JOURNEY';
      heroWordMy.classList.remove('is-ar-hidden');
    }
  }

  const startLabel = document.querySelector('#start-journey-btn .btn-editorial-label span:first-child');
  if (startLabel) startLabel.textContent = ar ? 'ابدأ الرحلة' : 'Start the Journey';
  const startArrow = document.querySelector('#start-journey-btn .btn-editorial-arrow');
  if (startArrow) startArrow.textContent = ar ? '←' : '→';

  const heroContactSpan = document.querySelector('#hero-contact-btn span');
  if (heroContactSpan) heroContactSpan.textContent = ar ? 'تواصل' : 'Contact';

  const heroTagline = document.querySelector('.hero-depth-tagline');
  if (heroTagline) {
    heroTagline.textContent = ar
      ? 'تجول بين المحطات والمشاريع والمهارات التي صنعت مسيرتي.'
      : 'Walk through the milestones, projects, and skills that built my career.';
  }

  const quickHint = document.querySelector('.hero-quick-hint');
  if (quickHint) quickHint.textContent = ar ? 'مستعجل؟' : 'In a hurry?';
  const heroQuickBtn = document.querySelector('.hero-quick-links [data-quick-view-open]');
  if (heroQuickBtn) {
    heroQuickBtn.innerHTML = `<span aria-hidden="true">⚡</span> ${ar ? 'عرض سريع' : 'Quick View'}`;
  }
  const heroCvLink = document.querySelector('.hero-quick-links a');
  if (heroCvLink) {
    heroCvLink.innerHTML = `<span aria-hidden="true">↓</span> ${ar ? 'تحميل الـ CV' : 'Download CV'}`;
  }

  // Loading fallback
  const loadingStatus = document.getElementById('loading-status');
  if (loadingStatus && !loadingStatus.dataset.custom) {
    loadingStatus.textContent = ar ? 'جاري تجهيز العالم ثلاثي الأبعاد...' : 'Initializing 3D World...';
  }

  // Gameplay HUD labels
  const sitText = document.querySelector('#sit-status-pill span:last-child');
  if (sitText) {
    sitText.textContent = ar
      ? 'وضع التركيز · اضغط WASD أو الأسهم للقيام'
      : 'Coding at the setup · Press WASD / Arrows to stand up';
  }

  const progressTitle = document.querySelector('#journey-progress-hud .text-slate-300');
  if (progressTitle) {
    progressTitle.textContent = ar ? 'تقدم الرحلة' : 'Journey Progress';
  }

  const toastTitle = document.querySelector('#journey-complete-toast .text-xs');
  if (toastTitle) toastTitle.textContent = ar ? 'اكتملت الرحلة!' : 'Journey Completed!';
  const toastSub = document.getElementById('journey-complete-subtitle');
  if (toastSub && toastSub.textContent) {
    const match = toastSub.textContent.match(/\d+/);
    const total = match ? match[0] : '8';
    toastSub.textContent = ar
      ? `تم استكشاف جميع المحطات الـ ${total}`
      : `All ${total} milestones explored`;
  }

  // Mobile action buttons
  const interactBtn = document.getElementById('mobile-interact-btn');
  if (interactBtn) interactBtn.textContent = ar ? 'معلومات' : 'INFO';
  const sprintBtn = document.getElementById('mobile-sprint-btn');
  if (sprintBtn) sprintBtn.textContent = ar ? 'جري' : 'RUN';

  // Controls help button tooltip
  const helpBtn = document.getElementById('controls-help-btn');
  if (helpBtn) helpBtn.setAttribute('title', ar ? 'دليل التحكم' : 'Controls Guide');

  // Language toggle button
  const langBtn = document.getElementById('lang-toggle');
  if (langBtn) {
    const label = langBtn.querySelector('.lang-toggle-label');
    if (label) label.textContent = ar ? 'EN' : 'ع';
    langBtn.setAttribute('title', ar ? 'Switch to English' : 'التحويل للعربية');
    langBtn.setAttribute('aria-label', ar ? 'Switch to English' : 'Switch to Arabic');
    langBtn.setAttribute('aria-pressed', String(ar));
  }

  // Document title
  document.title = ar
    ? 'مـحـمـد اللـــقانى - رحلــــــــتى'
    : 'Mohamed Esam Ellakany - My Journey';
}
