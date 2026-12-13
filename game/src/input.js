// Keyboard and mouse, unified: Space (or mouse press) is the one big
// verb — start, cast, hook, reel — arrows aim and lean, L opens the
// log/shop, M mutes. Edge events queue up for the game loop to drain.

export function createInput(canvas) {
  const input = {
    spaceHeld: false,
    lean: 0,           // -1 left, +1 right, from arrow keys / A,D
    aim: 0,            // same keys while aiming
    events: [],        // 'press' | 'release' | 'log' | 'mute'
    clicks: [],        // {x, y} in canvas coordinates
  };
  const keys = new Set();

  function refreshLean() {
    const left = keys.has('ArrowLeft') || keys.has('KeyA');
    const right = keys.has('ArrowRight') || keys.has('KeyD');
    input.lean = (right ? 1 : 0) - (left ? 1 : 0);
    input.aim = input.lean;
  }

  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    refreshLean();
    if (e.code === 'Space' || e.code === 'Enter') {
      input.spaceHeld = true;
      input.events.push('press');
    }
    if (e.code === 'KeyL' || e.code === 'Tab') { e.preventDefault(); input.events.push('log'); }
    if (e.code === 'KeyM') input.events.push('mute');
    if (e.code === 'Escape') input.events.push('log');
  });

  window.addEventListener('keyup', (e) => {
    keys.delete(e.code);
    refreshLean();
    if (e.code === 'Space' || e.code === 'Enter') {
      input.spaceHeld = false;
      input.events.push('release');
    }
  });

  function canvasPos(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / rect.width * canvas.width,
      y: (e.clientY - rect.top) / rect.height * canvas.height,
    };
  }

  canvas.addEventListener('pointerdown', (e) => {
    input.spaceHeld = true;
    input.events.push('press');
    input.clicks.push(canvasPos(e));
  });
  window.addEventListener('pointerup', () => {
    if (input.spaceHeld) {
      input.spaceHeld = false;
      input.events.push('release');
    }
  });
  // Touch halves lean left/right during a fight.
  canvas.addEventListener('touchstart', (e) => {
    const p = canvasPos(e.touches[0]);
    input.lean = p.x < canvas.width / 2 ? -1 : 1;
  }, { passive: true });
  canvas.addEventListener('touchend', () => { input.lean = 0; });

  input.drain = () => {
    const events = input.events;
    const clicks = input.clicks;
    input.events = [];
    input.clicks = [];
    return { events, clicks };
  };
  return input;
}
