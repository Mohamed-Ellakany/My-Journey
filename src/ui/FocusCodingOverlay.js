import gsap from 'gsap';

const DOTNET_SNIPPET = [
  { text: 'using ', cls: 'tok-kw' }, { text: 'Microsoft.AspNetCore.Builder;\n', cls: 'tok-ns' },
  { text: 'using ', cls: 'tok-kw' }, { text: 'Microsoft.Extensions.AI;\n\n', cls: 'tok-ns' },
  { text: '// Mohamed Ellakany — Deep Focus Mode\n', cls: 'tok-cm' },
  { text: 'var ', cls: 'tok-kw' }, { text: 'builder = WebApplication.', cls: 'tok-id' },
  { text: 'CreateBuilder', cls: 'tok-fn' }, { text: '(args);\n\n', cls: 'tok-id' },
  { text: 'builder.Services.', cls: 'tok-id' }, { text: 'AddOpenApi', cls: 'tok-fn' }, { text: '();\n', cls: 'tok-id' },
  { text: 'builder.Services.', cls: 'tok-id' }, { text: 'AddChatClient', cls: 'tok-fn' },
  { text: '<', cls: 'tok-id' }, { text: 'JourneyAssistant', cls: 'tok-ty' }, { text: '>();\n\n', cls: 'tok-id' },
  { text: 'var ', cls: 'tok-kw' }, { text: 'app = builder.', cls: 'tok-id' },
  { text: 'Build', cls: 'tok-fn' }, { text: '();\n\n', cls: 'tok-id' },
  { text: 'app.', cls: 'tok-id' }, { text: 'MapPost', cls: 'tok-fn' }, { text: '(', cls: 'tok-id' },
  { text: '"/api/journey/ask"', cls: 'tok-str' }, { text: ', async (', cls: 'tok-id' },
  { text: 'IChatClient ', cls: 'tok-ty' }, { text: 'ai, ', cls: 'tok-id' },
  { text: 'Prompt ', cls: 'tok-ty' }, { text: 'req) =>\n{\n', cls: 'tok-id' },
  { text: '    var ', cls: 'tok-kw' }, { text: 'reply = await ai.', cls: 'tok-id' },
  { text: 'GetResponseAsync', cls: 'tok-fn' }, { text: '(req.Text);\n', cls: 'tok-id' },
  { text: '    return ', cls: 'tok-kw' }, { text: 'Results.', cls: 'tok-id' },
  { text: 'Ok', cls: 'tok-fn' }, { text: '(new { ', cls: 'tok-id' },
  { text: 'answer = reply.Text', cls: 'tok-id' }, { text: ' });\n});\n\n', cls: 'tok-id' },
  { text: 'app.', cls: 'tok-id' }, { text: 'Run', cls: 'tok-fn' }, { text: '();  ', cls: 'tok-id' },
  { text: '// ✓ Listening on https://localhost:7290', cls: 'tok-cm' }
];

const QURAN_SURAHS = [
  { id: '067', name: 'سورة الملك' },
  { id: '093', name: 'سورة الضحى' },
  { id: '112', name: 'سورة الإخلاص' },
  { id: '055', name: 'سورة الرحمن' }
];

const getSurahUrls = (surahId) => [
  `https://server10.mp3quran.net/minsh/${surahId}.mp3`,
  `https://server7.mp3quran.net/minsh/${surahId}.mp3`,
  `https://download.quranicaudio.com/quran/muhammad_siddeeq_al-minshaawee/${surahId}.mp3`,
  `https://quranicaudio.com/quran/minshawi/${surahId}.mp3`
];

export class FocusCodingOverlay {
  constructor(soundEngine, onRequestExit) {
    this.soundEngine = soundEngine;
    this.onRequestExit = onRequestExit;
    this.isOpen = false;
    this.typingTimer = null;
    this.quranMuted = false;
    this.quranFadeTween = null;
    this.sourceIdx = 0;
    this.surahId = '067';
    this.targetVolume = 0.38;
    this.menuOpen = false;

    this.audio = new Audio(getSurahUrls(this.surahId)[0]);
    this.audio.loop = true;
    this.audio.preload = 'metadata';
    this.audio.volume = 0;

    this.audio.addEventListener('error', () => {
      const urls = getSurahUrls(this.surahId);
      if (this.sourceIdx + 1 < urls.length) {
        this.sourceIdx += 1;
        this.audio.src = urls[this.sourceIdx];
        if (this.isOpen && !this.quranMuted && !this.soundEngine?.muted) {
          this.audio.play().catch(() => {});
        }
      } else {
        console.warn('Could not load Al-Minshawi audio stream from fallback URLs.');
      }
    });
    this.openedAt = 0;

    this.handleOutsideClick = (e) => {
      if (!this.isOpen) return;
      // Ignore clicks right as focus mode opens (e.g. clicking near chair)
      if (performance.now() - this.openedAt < 500) return;
      // Ignore clicks inside the code popup itself (selecting text, Quran button, etc.)
      if (this.wrap && this.wrap.contains(e.target)) return;
      if (this.onRequestExit) this.onRequestExit();
    };

    this.buildDom();
  }

  buildDom() {
    // Full-screen subtle focus vignette
    this.vignette = document.createElement('div');
    this.vignette.id = 'focus-vignette';
    this.vignette.className = 'hidden fixed inset-0 pointer-events-none z-20';
    document.body.appendChild(this.vignette);

    // Clean tall Liquid Glass code popup taking most of the RIGHT side
    this.wrap = document.createElement('div');
    this.wrap.id = 'focus-coding-overlay';
    this.wrap.className =
      'hidden fixed right-4 sm:right-8 top-20 bottom-20 z-30 w-[calc(100vw-2rem)] sm:w-[420px] lg:w-[460px] pointer-events-auto flex flex-col';

    this.wrap.innerHTML = `
      <div class="focus-laptop-card">
        <div class="focus-card-header">
          <div class="flex items-center gap-2 min-w-0">
            <span class="flex items-center gap-1.5 shrink-0">
              <span class="w-2.5 h-2.5 rounded-full bg-rose-400/90"></span>
              <span class="w-2.5 h-2.5 rounded-full bg-amber-300/90"></span>
              <span class="w-2.5 h-2.5 rounded-full bg-emerald-400/90"></span>
            </span>
            <span class="font-mono text-[11px] text-white/90 truncate">Program.cs · .NET 11</span>
          </div>

          <button id="focus-exit-btn" type="button" class="focus-mini-pill cursor-pointer shrink-0" title="Stand up">
            <span>Exit</span>
          </button>
        </div>

        <!-- Clean inline Surah Tabs + Mute + Volume bar (never overlaps Exit!) -->
        <div class="focus-quran-bar" dir="rtl">
          <div class="flex items-center gap-1.5 min-w-0 overflow-x-auto no-scrollbar">
            <button id="focus-quran-btn" type="button" class="focus-mini-pill cursor-pointer shrink-0" title="تشغيل / كتم التلاوة">
              <span class="quran-eq" aria-hidden="true"><i></i><i></i><i></i></span>
              <span id="focus-quran-label">المنشاوي</span>
            </button>
            ${QURAN_SURAHS.map(
              (s) => `
              <button type="button" data-surah-id="${s.id}" class="focus-surah-tab ${s.id === '067' ? 'is-active' : ''}">
                ${s.name.replace('سورة ', '')}
              </button>`
            ).join('')}
          </div>
          <input id="focus-quran-vol" type="range" min="0" max="1" step="0.05" value="0.38" aria-label="مستوى الصوت" class="focus-vol-slider shrink-0" />
        </div>

        <div class="focus-code-body">
          <pre id="focus-code-pre" class="focus-code-pre"></pre><span class="focus-cursor" aria-hidden="true"></span>
        </div>

        <div class="focus-card-footer">
          <span class="inline-flex items-center gap-1.5 text-[10px] font-mono text-emerald-300">
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
            <span>dotnet watch · Focus Mode</span>
          </span>
          <span class="text-[10px] font-mono text-white/60">Tap outside / Esc</span>
        </div>
      </div>
    `;

    document.body.appendChild(this.wrap);

    this.codeEl = this.wrap.querySelector('#focus-code-pre');
    this.quranBtn = this.wrap.querySelector('#focus-quran-btn');
    this.quranVolSlider = this.wrap.querySelector('#focus-quran-vol');
    this.exitBtn = this.wrap.querySelector('#focus-exit-btn');

    this.quranBtn?.addEventListener('click', () => {
      this.toggleQuranMute();
    });

    this.quranVolSlider?.addEventListener('input', (e) => {
      const v = parseFloat(e.target.value);
      this.targetVolume = v;
      if (!this.quranMuted) this.audio.volume = v;
    });

    this.wrap.querySelectorAll('[data-surah-id]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sid = btn.dataset.surahId;
        this.surahId = sid;
        this.sourceIdx = 0;
        this.quranMuted = false;
        this.quranBtn?.classList.remove('is-muted');
        this.wrap.querySelectorAll('[data-surah-id]').forEach((b) => {
          b.classList.toggle('is-active', b.dataset.surahId === sid);
        });
        this.audio.src = getSurahUrls(sid)[0];
        this.audio.play().catch(() => {});
        this.audio.volume = this.targetVolume;
      });
    });

    this.exitBtn?.addEventListener('click', () => {
      if (this.onRequestExit) this.onRequestExit();
    });
  }

  open() {
    if (this.isOpen) return;
    this.isOpen = true;
    this.openedAt = performance.now();
    window.addEventListener('pointerdown', this.handleOutsideClick);

    document.body.classList.add('is-focus-mode');
    this.vignette.classList.remove('hidden');
    this.wrap.classList.remove('hidden');

    gsap.killTweensOf([this.vignette, this.wrap]);
    gsap.fromTo(this.vignette, { opacity: 0 }, { opacity: 1, duration: 0.75, ease: 'power2.out' });
    gsap.fromTo(
      this.wrap,
      { opacity: 0, scale: 0.72, x: -32, y: 28, transformOrigin: 'bottom left' },
      { opacity: 1, scale: 1, x: 0, y: 0, duration: 0.62, delay: 0.2, ease: 'back.out(1.25)' }
    );

    this.startTyping();
    this.fadeInQuran();
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    window.removeEventListener('pointerdown', this.handleOutsideClick);

    document.body.classList.remove('is-focus-mode');
    this.stopTyping();
    this.fadeOutQuran();

    gsap.killTweensOf([this.vignette, this.wrap]);
    gsap.to(this.vignette, {
      opacity: 0,
      duration: 0.45,
      ease: 'power2.in',
      onComplete: () => this.vignette.classList.add('hidden')
    });
    gsap.to(this.wrap, {
      opacity: 0,
      scale: 0.92,
      y: 16,
      duration: 0.35,
      ease: 'power2.in',
      onComplete: () => this.wrap.classList.add('hidden')
    });
  }

  startTyping() {
    this.stopTyping();
    if (!this.codeEl) return;

    // Flatten tokens into character list for smooth realistic typing
    const chars = [];
    for (const tok of DOTNET_SNIPPET) {
      for (const ch of tok.text) {
        chars.push({ ch, cls: tok.cls });
      }
    }

    this.codeEl.innerHTML = '';
    let idx = 0;
    let currentSpan = null;
    let currentCls = null;

    const step = () => {
      if (!this.isOpen) return;
      if (idx >= chars.length) {
        // Pause briefly then restart fresh loop
        this.typingTimer = window.setTimeout(() => this.startTyping(), 4200);
        return;
      }

      const { ch, cls } = chars[idx++];
      if (cls !== currentCls) {
        currentSpan = document.createElement('span');
        currentSpan.className = cls;
        this.codeEl.appendChild(currentSpan);
        currentCls = cls;
      }
      currentSpan.textContent += ch;

      // Auto-scroll code viewport gently to bottom as code writes
      const body = this.codeEl.parentElement;
      if (body) body.scrollTop = body.scrollHeight;

      const delay = ch === '\n' ? 110 : 18 + Math.random() * 24;
      this.typingTimer = window.setTimeout(step, delay);
    };

    this.typingTimer = window.setTimeout(step, 350);
  }

  stopTyping() {
    if (this.typingTimer) {
      window.clearTimeout(this.typingTimer);
      this.typingTimer = null;
    }
  }

  toggleQuranMute() {
    this.quranMuted = !this.quranMuted;
    this.quranBtn?.classList.toggle('is-muted', this.quranMuted);
    if (this.quranMuted) {
      this.fadeOutQuran(false);
    } else if (this.isOpen && !this.soundEngine?.muted) {
      this.fadeInQuran();
    }
  }

  fadeInQuran() {
    if (this.quranMuted || this.soundEngine?.muted) {
      this.quranBtn?.classList.toggle('is-muted', true);
      return;
    }
    this.quranBtn?.classList.remove('is-muted');
    if (this.quranFadeTween) this.quranFadeTween.kill();

    const playPromise = this.audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch((err) => {
        console.warn('Al-Minshawi audio play blocked or failed:', err?.message || err);
        this.quranBtn?.classList.add('is-muted');
      });
    }

    this.quranFadeTween = gsap.to(this.audio, {
      volume: this.targetVolume,
      duration: 2.0,
      ease: 'power2.out'
    });
  }

  fadeOutQuran(pauseAfter = true) {
    if (this.quranFadeTween) this.quranFadeTween.kill();
    this.quranFadeTween = gsap.to(this.audio, {
      volume: 0,
      duration: 0.9,
      ease: 'power2.inOut',
      onComplete: () => {
        if (pauseAfter) {
          this.audio.pause();
        }
      }
    });
  }
}
