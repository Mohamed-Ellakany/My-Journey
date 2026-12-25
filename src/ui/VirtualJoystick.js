export class VirtualJoystick {
  constructor(inputManager) {
    this.inputManager = inputManager;
    this.root = document.getElementById('mobile-controls');
    this.base = document.getElementById('joystick-base');
    this.knob = document.getElementById('joystick-knob');
    this.sprintBtn = document.getElementById('mobile-sprint-btn');
    this.interactBtn = document.getElementById('mobile-interact-btn');

    this.activeTouchId = null;
    this.maxRadius = 36;
    this.isGameplayActive = false;
    this.bind();
    window.addEventListener('resize', () => this.syncVisibility());
  }

  syncVisibility() {
    if (!this.root) return;
    if (!this.isGameplayActive) {
      this.root.classList.add('hidden');
      return;
    }
    // Show on phones, tablets (incl. iPad Pro 1032x1376), or any coarse-pointer touch device
    const isCoarseTouch =
      window.matchMedia?.('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
    const isCompactViewport = window.innerWidth < 1180 || window.innerHeight > window.innerWidth;
    this.root.classList.toggle('hidden', !(isCoarseTouch || isCompactViewport));
  }

  showIfTouch() {
    this.isGameplayActive = true;
    this.syncVisibility();
  }

  hide() {
    this.isGameplayActive = false;
    if (this.root) {
      this.root.classList.add('hidden');
    }
    this.activeTouchId = null;
    if (this.knob) this.knob.style.transform = 'translate(0px, 0px)';
    this.inputManager.setJoystick(0, 0, false);
    this.inputManager.setVirtualSprint(false);
    this.inputManager.setVirtualJump(false);
    this.sprintBtn?.classList.remove('is-active');
    this.interactBtn?.classList.remove('is-active');
  }

  bind() {
    if (!this.base || !this.knob) return;

    const updateStick = (clientX, clientY) => {
      const rect = this.base.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);

      if (dist > this.maxRadius) {
        dx = (dx / dist) * this.maxRadius;
        dy = (dy / dist) * this.maxRadius;
      }

      this.knob.style.transform = `translate(${dx}px, ${dy}px)`;
      // Screen Y down = negative forward axis; screen X right = positive right axis
      this.inputManager.setJoystick(dx / this.maxRadius, -dy / this.maxRadius, true);
    };

    const resetStick = () => {
      this.activeTouchId = null;
      this.knob.style.transform = 'translate(0px, 0px)';
      this.inputManager.setJoystick(0, 0, false);
    };

    this.base.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.activeTouchId = e.pointerId;
      this.base.setPointerCapture(e.pointerId);
      updateStick(e.clientX, e.clientY);
    });

    this.base.addEventListener('pointermove', (e) => {
      if (e.pointerId !== this.activeTouchId) return;
      e.stopPropagation();
      updateStick(e.clientX, e.clientY);
    });

    this.base.addEventListener('pointerup', (e) => {
      if (e.pointerId !== this.activeTouchId) return;
      resetStick();
    });

    this.base.addEventListener('pointercancel', resetStick);

    this.sprintBtn?.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.inputManager.setVirtualSprint(true);
      this.sprintBtn.classList.add('is-active');
    });
    const endSprint = () => {
      this.inputManager.setVirtualSprint(false);
      this.sprintBtn?.classList.remove('is-active');
    };
    this.sprintBtn?.addEventListener('pointerup', endSprint);
    this.sprintBtn?.addEventListener('pointercancel', endSprint);

    this.interactBtn?.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.inputManager.setVirtualJump(true);
      this.interactBtn.classList.add('is-active');
    });
    const endJump = () => {
      this.inputManager.setVirtualJump(false);
      this.interactBtn?.classList.remove('is-active');
    };
    this.interactBtn?.addEventListener('pointerup', endJump);
    this.interactBtn?.addEventListener('pointercancel', endJump);
  }
}
