// Keyboard + mouse input. The game reads this plain state object every
// step; nothing here touches the world directly except through the
// edge-triggered flags (pressed) that main.js consumes once per frame.
export function createInput() {
  return {
    left: false,
    right: false,
    mouseX: null, // pointer x in canvas pixels, null until the mouse moves
    mouseActive: false,
    pressed: {
      enter: false,
      restart: false,
      pause: false,
      any: false,
    },
  };
}

// Bind listeners to the window; call once at boot.
export function bindInput(input, canvas) {
  const down = (event) => {
    if (event.repeat) return;
    input.pressed.any = true;
    switch (event.code) {
      case 'ArrowLeft':
      case 'KeyA':
        input.left = true;
        event.preventDefault();
        break;
      case 'ArrowRight':
      case 'KeyD':
        input.right = true;
        event.preventDefault();
        break;
      case 'Enter':
      case 'Space':
        input.pressed.enter = true;
        event.preventDefault();
        break;
      case 'KeyR':
        input.pressed.restart = true;
        break;
      case 'KeyP':
        input.pressed.pause = true;
        break;
      default:
        break;
    }
  };
  const up = (event) => {
    switch (event.code) {
      case 'ArrowLeft':
      case 'KeyA':
        input.left = false;
        break;
      case 'ArrowRight':
      case 'KeyD':
        input.right = false;
        break;
      default:
        break;
    }
  };
  const pointer = (event) => {
    const rect = canvas.getBoundingClientRect();
    const scale = canvas.width / rect.width;
    input.mouseX = (event.clientX - rect.left) * scale;
    input.mouseActive = true;
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  canvas.addEventListener('pointermove', pointer);
  canvas.addEventListener('pointerdown', (event) => {
    pointer(event);
    input.pressed.any = true;
  });
}

// Clear the edge-triggered flags after main.js has read them.
export function clearPressed(input) {
  input.pressed.enter = false;
  input.pressed.restart = false;
  input.pressed.pause = false;
  input.pressed.any = false;
}
