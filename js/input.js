(function () {
  'use strict';

  const N = (window.NASH2026 = window.NASH2026 || {});

  const KEYMAP = {
    ArrowUp: 'up',
    KeyW: 'up',
    ArrowDown: 'down',
    KeyS: 'down',
    ArrowLeft: 'left',
    KeyA: 'left',
    ArrowRight: 'right',
    KeyD: 'right',
    KeyE: 'action',
    KeyX: 'action',
    // Пробел открывает меню действий пары (обняться / поцеловаться /
    // взяться за руки). Действия у объектов остаются на E, X и Enter.
    Space: 'menu',
    Enter: 'action'
  };

  const held = Object.create(null);
  // Нажатия «в этом кадре»: нужны для действий (E, X, Enter) и меню пары (Space),
  // чтобы удержание клавиши не срабатывало повторно на каждом кадре игрового цикла.
  const pressed = Object.create(null);
  const stick = { active: false, id: null, x: 0, y: 0, cx: 0, cy: 0 };
  const RADIUS = 42;

  let stickEl = null;
  let knobEl = null;

  function updateStickVisual() {
    if (!stickEl || !knobEl) return;
    knobEl.style.transform =
      'translate(-50%, -50%) translate(' +
      (stick.x * 28).toFixed(1) + 'px, ' +
      (stick.y * 28).toFixed(1) + 'px)';
  }

  N.input = {
    held: held,
    stick: stick,

    init: function () {
      window.addEventListener('keydown', function (e) {
        const action = KEYMAP[e.code];
        if (!action) return;
        if (action !== 'action' || e.code !== 'Enter') e.preventDefault();
        if (!e.repeat) pressed[action] = true;
        held[action] = true;
      });

      window.addEventListener('keyup', function (e) {
        const action = KEYMAP[e.code];
        if (action) held[action] = false;
      });

      window.addEventListener('blur', function () {
        for (const k in held) held[k] = false;
        N.input.clearPresses();
        stick.active = false;
        stick.x = 0;
        stick.y = 0;
        if (stickEl) stickEl.style.display = 'none';
      });

      this.initStick();
    },

    initStick: function () {
      stickEl = document.getElementById('stick');
      knobEl = document.getElementById('stick-knob');
      if (!stickEl || !knobEl) return;

      const onDown = function (e) {
        if (e.pointerType !== 'touch') return;
        if (stick.active) return;
        if (e.clientX > window.innerWidth * 0.62) return;
        if (e.target && e.target.closest && e.target.closest('.no-stick')) return;

        stick.active = true;
        stick.id = e.pointerId;
        stick.cx = e.clientX;
        stick.cy = e.clientY;
        stick.x = 0;
        stick.y = 0;

        stickEl.style.left = e.clientX + 'px';
        stickEl.style.top = e.clientY + 'px';
        stickEl.style.display = 'block';
        updateStickVisual();
        e.preventDefault();
      };

      const onMove = function (e) {
        if (!stick.active || e.pointerId !== stick.id) return;
        let dx = e.clientX - stick.cx;
        let dy = e.clientY - stick.cy;
        const len = Math.hypot(dx, dy) || 1;
        const clamped = Math.min(len, RADIUS);
        dx = (dx / len) * clamped;
        dy = (dy / len) * clamped;
        stick.x = dx / RADIUS;
        stick.y = dy / RADIUS;
        updateStickVisual();
        e.preventDefault();
      };

      const onUp = function (e) {
        if (e.pointerId !== stick.id) return;
        stick.active = false;
        stick.id = null;
        stick.x = 0;
        stick.y = 0;
        if (stickEl) stickEl.style.display = 'none';
      };

      window.addEventListener('pointerdown', onDown, { passive: false });
      window.addEventListener('pointermove', onMove, { passive: false });
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    },

    // Однократное нажатие действия: true ровно один раз, затем флаг сбрасывается.
    consumePress: function (name) {
      const value = !!pressed[name];
      pressed[name] = false;
      return value;
    },

    clearPresses: function () {
      for (const k in pressed) pressed[k] = false;
    },

    // Сброс удерживаемых клавиш (например, на входе в катсцену).
    clearHeld: function () {
      for (const k in held) held[k] = false;
    },

    getVector: function () {
      let x = (held.right ? 1 : 0) - (held.left ? 1 : 0);
      let y = (held.down ? 1 : 0) - (held.up ? 1 : 0);

      if (stick.active && (stick.x !== 0 || stick.y !== 0)) {
        const sl = Math.hypot(stick.x, stick.y);
        if (sl >= 0.15) {
          x = stick.x;
          y = stick.y;
        } else {
          x = 0;
          y = 0;
        }
      }

      const len = Math.hypot(x, y);
      if (len > 1) {
        x /= len;
        y /= len;
      }

      return { x: x, y: y, active: len > 0.1 };
    }
  };
})();
