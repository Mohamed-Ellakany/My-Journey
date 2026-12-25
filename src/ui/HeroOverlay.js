import gsap from 'gsap';

export class HeroOverlay {
  constructor(onStart, onContact) {
    this.onStart = onStart;
    this.onContact = onContact;
    this.el = document.getElementById('hero-overlay');
    this.textWrap = document.getElementById('hero-text-wrap');
    this.portraitWrap = document.getElementById('hero-portrait-wrap');
    this.ctaWrap = this.el?.querySelector('.hero-depth-cta-layer');
    this.vignetteEl = document.getElementById('hero-backdrop-vignette');
    this.startBtn = document.getElementById('start-journey-btn');
    this.mobileStartBtn = document.getElementById('mobile-start-journey-btn');
    this.contactBtn = document.getElementById('hero-contact-btn');
    this.mobileContactBtn = document.getElementById('mobile-hero-contact-btn');
    this.dismissed = false;

    this.onMouseMoveBound = (e) => this.handleMouseMove(e);

    this.bind();
    this.setupPortraitFit();
    this.playEntrance();
    this.setupParallax();
  }

  /**
   * Tablets & phones: size the portrait so the top of the head always
   * touches the bottom of the "JOURNEY" word (same look as on laptops).
   */
  setupPortraitFit() {
    if (!this.portraitWrap || !this.textWrap) return;
    this.portraitImg = this.portraitWrap.querySelector('.character-frame img');
    this.journeyWord = this.textWrap.querySelector('.hero-word-journey');

    let raf = 0;
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => this.fitPortrait());
    };
    window.addEventListener('resize', schedule);
    window.addEventListener('orientationchange', schedule);
    window.visualViewport?.addEventListener('resize', schedule);
    document.fonts?.ready?.then(schedule);
    if (this.portraitImg && !this.portraitImg.complete) {
      this.portraitImg.addEventListener('load', schedule, { once: true });
    }
    this.fitPortrait();
  }

  fitPortrait() {
    const layer = this.portraitWrap;
    const word = this.journeyWord;
    if (!layer || !word || !this.el) return;

    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const useFit = vw < 1024 || vh > vw;
    if (!useFit) {
      layer.classList.remove('is-fitted');
      return;
    }
    if (!word.offsetHeight) return; // overlay hidden

    // Transparent space above the head in avatar.png (130px of 1152px)
    const HEAD_TOP_RATIO = 130 / 1152;
    // How far the head tucks up into the bottom of "JOURNEY" (matches laptop look)
    const OVERLAP_EM = 0.16;
    const isShortLandscape = vh <= 500 && vw > vh;
    // Slightly smaller portrait on phones & tablets (scaled down on ultra-short landscape)
    const shrinkPx = isShortLandscape ? 8 : 33;
    const minHeight = isShortLandscape ? 140 : 220;

    const img = this.portraitImg;
    const aspect = img && img.naturalWidth ? img.naturalWidth / img.naturalHeight : 864 / 1152;

    const fontSize = parseFloat(getComputedStyle(word).fontSize) || 60;
    // offsetTop chain ignores the floating / parallax transforms
    const wordBottom = this.textWrap.offsetTop + word.offsetTop + word.offsetHeight;
    const stageH = this.el.clientHeight || vh;

    const headTop = wordBottom - fontSize * OVERLAP_EM;
    const height = Math.max(minHeight, (stageH - headTop) / (1 - HEAD_TOP_RATIO) - shrinkPx);
    const width = height * aspect;

    layer.style.setProperty('--hero-portrait-h', `${height.toFixed(1)}px`);
    layer.style.setProperty('--hero-portrait-w', `${width.toFixed(1)}px`);
    layer.classList.add('is-fitted');
  }

  playEntrance() {
    if (!this.el) return;
    const textChildren = this.textWrap
      ? this.textWrap.querySelectorAll('.hero-stagger')
      : this.el.querySelectorAll('.hero-stagger');

    gsap.fromTo(
      textChildren,
      { y: 26, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.78, stagger: 0.1, ease: 'power3.out', delay: 0.2 }
    );

    if (this.portraitWrap) {
      const pEl = this.portraitWrap.querySelector('.hero-stagger');
      if (pEl) {
        gsap.fromTo(
          pEl,
          { x: 46, y: 18, opacity: 0, scale: 0.96 },
          { x: 0, y: 0, opacity: 1, scale: 1, duration: 0.95, ease: 'power3.out', delay: 0.18 }
        );
      }
    }
  }

  setupParallax() {
    if (!this.textWrap && !this.portraitWrap) return;
    this.textXTo = this.textWrap ? gsap.quickTo(this.textWrap, 'x', { duration: 0.9, ease: 'power2.out' }) : null;
    this.textYTo = this.textWrap ? gsap.quickTo(this.textWrap, 'y', { duration: 0.9, ease: 'power2.out' }) : null;
    this.portraitXTo = this.portraitWrap ? gsap.quickTo(this.portraitWrap, 'x', { duration: 0.85, ease: 'power2.out' }) : null;
    this.portraitYTo = this.portraitWrap ? gsap.quickTo(this.portraitWrap, 'y', { duration: 0.85, ease: 'power2.out' }) : null;

    window.addEventListener('pointermove', this.onMouseMoveBound);
  }

  handleMouseMove(e) {
    if (this.dismissed) return;
    const xNorm = (e.clientX / window.innerWidth - 0.5) * 2;
    const yNorm = (e.clientY / window.innerHeight - 0.5) * 2;

    if (this.textXTo) this.textXTo(xNorm * -10);
    if (this.textYTo) this.textYTo(yNorm * -6);
    if (this.portraitXTo) this.portraitXTo(xNorm * 16);
    if (this.portraitYTo) this.portraitYTo(yNorm * 10);
  }

  bind() {
    const triggerStart = () => {
      this.dismiss();
      if (this.onStart) this.onStart();
    };
    const triggerContact = () => {
      if (this.onContact) this.onContact();
    };
    this.startBtn?.addEventListener('click', triggerStart);
    this.mobileStartBtn?.addEventListener('click', triggerStart);
    this.contactBtn?.addEventListener('click', triggerContact);
    this.mobileContactBtn?.addEventListener('click', triggerContact);

    // Interactive suede fabric pillow response (cursor sheen + soft 3D tilt)
    if (this.startBtn) {
      this.startBtn.addEventListener('pointermove', (e) => {
        const r = this.startBtn.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        this.startBtn.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
        this.startBtn.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
        this.startBtn.style.setProperty('--rx', `${((0.5 - py) * 14).toFixed(2)}deg`);
        this.startBtn.style.setProperty('--ry', `${((px - 0.5) * 16).toFixed(2)}deg`);
      });

      this.startBtn.addEventListener('pointerleave', () => {
        this.startBtn.style.setProperty('--mx', '50%');
        this.startBtn.style.setProperty('--my', '40%');
        this.startBtn.style.setProperty('--rx', '0deg');
        this.startBtn.style.setProperty('--ry', '0deg');
      });
    }
  }

  dismiss() {
    if (this.dismissed || !this.el) return;
    this.dismissed = true;
    window.removeEventListener('pointermove', this.onMouseMoveBound);

    if (this.dismissTl) this.dismissTl.kill();
    if (this.showTl) this.showTl.kill();

    const tl = gsap.timeline({
      onComplete: () => {
        if (this.dismissed) {
          this.el.style.pointerEvents = 'none';
          this.el.style.display = 'none';
        }
      }
    });
    this.dismissTl = tl;

    // Snappy upward lift-out of the centered title behind the avatar
    if (this.textWrap) {
      tl.to(
        this.textWrap,
        { opacity: 0, y: -28, filter: 'blur(4px)', duration: 0.28, ease: 'power2.inOut' },
        0
      );
    }

    if (this.ctaWrap) {
      tl.to(this.ctaWrap, { opacity: 0, y: 18, duration: 0.24, ease: 'power2.in' }, 0);
    }

    if (this.vignetteEl) {
      tl.to(this.vignetteEl, { opacity: 0, duration: 0.35, ease: 'power2.out' }, 0);
    }

    // Quickly pull the 2D portrait smoothly toward the 3D character
    if (this.portraitWrap) {
      const rect = this.portraitWrap.getBoundingClientRect();
      const targetX = window.innerWidth * 0.5 - (rect.left + rect.width * 0.5);
      const targetY = window.innerHeight * 0.58 - (rect.top + rect.height * 0.52);

      // Pause floating CSS animation so GSAP has 100% control
      const floatEl = this.portraitWrap.querySelector('.hero-float-portrait');
      if (floatEl) floatEl.style.animation = 'none';

      tl.to(
        this.portraitWrap,
        {
          x: targetX,
          y: targetY,
          scale: 0.34,
          duration: 0.48,
          ease: 'power3.inOut'
        },
        0.0
      );
      tl.to(
        this.portraitWrap,
        {
          opacity: 0,
          filter: 'blur(8px) brightness(1.2)',
          duration: 0.26,
          ease: 'power2.in'
        },
        0.24
      );
    }

    tl.to(
      this.el,
      { opacity: 0, duration: 0.28, ease: 'power2.out' },
      0.24
    );
  }

  show() {
    if (!this.el) return;
    if (this.dismissTl) {
      this.dismissTl.kill();
      this.dismissTl = null;
    }
    if (this.showTl) {
      this.showTl.kill();
      this.showTl = null;
    }
    this.dismissed = false;
    this.el.style.display = 'flex';
    this.el.style.visibility = 'visible';
    this.el.style.pointerEvents = 'none';
    if (this.textWrap) {
      this.textWrap.style.pointerEvents = 'auto';
      this.textWrap.style.visibility = 'visible';
    }
    if (this.startBtn) {
      this.startBtn.disabled = false;
      this.startBtn.style.pointerEvents = 'auto';
    }
    if (this.mobileStartBtn) {
      this.mobileStartBtn.disabled = false;
      this.mobileStartBtn.style.pointerEvents = 'auto';
    }
    gsap.killTweensOf([this.el, this.textWrap, this.portraitWrap, this.ctaWrap, this.vignetteEl]);
    gsap.set([this.el, this.textWrap, this.portraitWrap, this.ctaWrap], { clearProps: 'transform,filter,opacity' });
    if (this.vignetteEl) gsap.to(this.vignetteEl, { opacity: 1, duration: 0.45, ease: 'power2.out' });

    const floatEl = this.portraitWrap?.querySelector('.hero-float-portrait');
    if (floatEl) floatEl.style.animation = '';
    this.fitPortrait();

    const tl = gsap.timeline();
    this.showTl = tl;
    tl.fromTo(this.el, { opacity: 0 }, { opacity: 1, duration: 0.45, ease: 'power2.out' }, 0);
    if (this.textWrap) {
      tl.fromTo(
        this.textWrap,
        { opacity: 0, x: -32, filter: 'blur(4px)' },
        { opacity: 1, x: 0, filter: 'blur(0px)', duration: 0.55, ease: 'power3.out' },
        0
      );
    }
    if (this.portraitWrap) {
      tl.fromTo(
        this.portraitWrap,
        { opacity: 0, x: 24, y: 0, scale: 0.92, filter: 'blur(4px)' },
        { opacity: 1, x: 0, y: 0, scale: 1, filter: 'blur(0px)', duration: 0.65, ease: 'power3.out' },
        0
      );
    }

    window.addEventListener('pointermove', this.onMouseMoveBound);
  }
}
