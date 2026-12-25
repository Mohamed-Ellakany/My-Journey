export class InputManager {
  constructor(domElement) {
    this.domElement = domElement;
    this.keys = new Set();

    // Normalized joystick vector (-1..1)
    this.joystick = { x: 0, y: 0, active: false };
    this.virtualSprint = false;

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
      if (e.button !== 0 && e.button !== 2) return;
      this.isDragging = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
      this.pointerMovedDist = 0;
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.isDragging) return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.pointerMovedDist += Math.hypot(dx, dy);

      this.lookDeltaX += dx;
      this.lookDeltaY += dy;
    });

    window.addEventListener('pointerup', (e) => {
      if (!this.isDragging) return;
      this.isDragging = false;
      if (this.pointerMovedDist < 6) {
        this.emit('click', {
          clientX: e.clientX,
          clientY: e.clientY
        });
      }
    });

    this.domElement.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.zoomDelta += e.deltaY * 0.0045;
      },
      { passive: false }
    );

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
    return this.keys.has('Space');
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
