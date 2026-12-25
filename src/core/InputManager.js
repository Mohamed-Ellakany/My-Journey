export class InputManager {
  constructor(domElement) {
    this.domElement = domElement;
    this.keys = new Set();

    // Normalized joystick vector (-1..1)
    this.joystick = { x: 0, y: 0, active: false };
    this.virtualSprint = false;
    this.virtualJump = false;

    // Pinch-to-zoom tracking for touch devices
    this.activeTouches = new Map();
    this.lastPinchDist = null;

    // Camera orbit deltas consumed each frame
    this.lookDeltaX = 0;
    this.lookDeltaY = 0;
    this.zoomDelta = 0;
    this.isDragging = false;
    this.lastPointerX = 0;
    this.lastPointerY = 0;
    this.pointerMovedDist = 0;

    this.listeners = {
      interact: [],
      escape: [],
      start: [],
      click: []
    };

    this.pointerDownPos = { x: 0, y: 0 };
    this.bindEvents();
  }

  on(event, cb) {
    if (this.listeners[event]) {
      this.listeners[event].push(cb);
    }
  }

  emit(event, payload) {
    if (!this.listeners[event]) return;
    for (const cb of this.listeners[event]) cb(payload);
  }

  bindEvents() {
    // Prevent mobile browsers from hijacking finger drags/swipes as scroll or back-navigation
    this.domElement.style.touchAction = 'none';

    window.addEventListener('keydown', (e) => {
      if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
      const code = e.code;
      this.keys.add(code);

      if (code === 'KeyE') {
        this.emit('interact');
      } else if (code === 'Escape') {
        this.emit('escape');
      } else if (code === 'Enter' || code === 'Space') {
        this.emit('start');
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.isDragging = false;
    });

    this.domElement.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch' && e.button !== 0 && e.button !== 2) return;
      if (this.activeTouches.size >= 2) return;
      this.isDragging = true;
      this.activePointerId = e.pointerId;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
      this.pointerMovedDist = 0;
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.isDragging || e.pointerId !== this.activePointerId) return;
      if (this.activeTouches.size >= 2) return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.pointerMovedDist += Math.hypot(dx, dy);

      // Boost sensitivity slightly on touch screens so thumb swipes rotate camera smoothly
      const sens = e.pointerType === 'touch' ? 1.85 : 1.0;
      this.lookDeltaX += dx * sens;
      this.lookDeltaY += dy * sens;
    });

    window.addEventListener('pointerup', (e) => {
      if (!this.isDragging || e.pointerId !== this.activePointerId) return;
      this.isDragging = false;
      this.activePointerId = null;
      if (this.pointerMovedDist < 6) {
        this.emit('click', {
          clientX: e.clientX,
          clientY: e.clientY
        });
      }
    });

    window.addEventListener('pointercancel', (e) => {
      if (e.pointerId === this.activePointerId) {
        this.isDragging = false;
        this.activePointerId = null;
      }
    });

    this.domElement.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        // Laptop trackpad pinch emits e.ctrlKey=true with tiny deltaY; normal scroll uses larger steps
        const factor = e.ctrlKey ? 0.032 : 0.014;
        this.zoomDelta += e.deltaY * factor;
      },
      { passive: false }
    );

    // Two-finger pinch-to-zoom on phones & tablets
    this.domElement.addEventListener(
      'touchstart',
      (e) => {
        for (const t of e.changedTouches) {
          this.activeTouches.set(t.identifier, { x: t.clientX, y: t.clientY });
        }
        if (this.activeTouches.size === 2) {
          const pts = [...this.activeTouches.values()];
          this.lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          this.isDragging = false;
        }
      },
      { passive: true }
    );

    this.domElement.addEventListener(
      'touchmove',
      (e) => {
        for (const t of e.changedTouches) {
          if (this.activeTouches.has(t.identifier)) {
            this.activeTouches.set(t.identifier, { x: t.clientX, y: t.clientY });
          }
        }
        if (this.activeTouches.size === 2) {
          e.preventDefault();
          const pts = [...this.activeTouches.values()];
          const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          if (this.lastPinchDist !== null) {
            const delta = this.lastPinchDist - dist;
            this.zoomDelta += delta * 0.028;
          }
          this.lastPinchDist = dist;
          this.isDragging = false;
        }
      },
      { passive: false }
    );

    const endTouch = (e) => {
      for (const t of e.changedTouches) {
        this.activeTouches.delete(t.identifier);
      }
      if (this.activeTouches.size < 2) {
        this.lastPinchDist = null;
      }
    };
    this.domElement.addEventListener('touchend', endTouch, { passive: true });
    this.domElement.addEventListener('touchcancel', endTouch, { passive: true });

    this.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  setJoystick(x, y, active) {
    this.joystick.x = x;
    this.joystick.y = y;
    this.joystick.active = active;
  }

  setVirtualSprint(active) {
    this.virtualSprint = active;
  }

  setVirtualJump(active) {
    this.virtualJump = active;
  }

  getMoveAxes() {
    let x = 0;
    let y = 0;

    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y -= 1;

    if (this.joystick.active) {
      x += this.joystick.x;
      y += this.joystick.y;
    }

    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }

    return { x, y, hasInput: len > 0.05 };
  }

  isSprinting() {
    return (
      this.keys.has('ShiftLeft') ||
      this.keys.has('ShiftRight') ||
      this.virtualSprint
    );
  }

  isJumping() {
    return this.keys.has('Space') || this.virtualJump;
  }

  consumeCameraDeltas() {
    const out = {
      lookX: this.lookDeltaX,
      lookY: this.lookDeltaY,
      zoom: this.zoomDelta
    };
    this.lookDeltaX = 0;
    this.lookDeltaY = 0;
    this.zoomDelta = 0;
    return out;
  }
}
