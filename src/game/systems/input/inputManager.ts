import type {InputSnapshot} from '../../engine/types';

/**
 * Unified input layer combining Keyboard (WASD, Arrows, Shift, Space, E, ESC)
 * and Multi-touch virtual controls (left analog joystick + right action buttons).
 * Exposes one normalized frame snapshot to the Player controller.
 */
class InputManager {
  private keys = new Set<string>();
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchRunning = false;
  private touchRunLatched = false;
  private pendingInteract = false;
  private pendingPrimaryAction = false;
  private pendingCrouchToggle = false;
  private invertJoystick = false;
  private active = false;

  private onKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Tab'
    ) {
      e.preventDefault();
    }

    const wasDown = this.keys.has(code);
    this.keys.add(code);

    if (!wasDown) {
      if (code === 'KeyE') {
        this.pendingInteract = true;
      } else if (code === 'Space') {
        this.pendingPrimaryAction = true;
      } else if (code === 'KeyC' || code === 'ControlLeft') {
        this.pendingCrouchToggle = true;
      }
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private onBlur = () => {
    this.keys.clear();
    this.touchMoveX = 0;
    this.touchMoveY = 0;
    this.touchRunning = false;
  };

  attach(): void {
    if (this.active) return;
    this.active = true;
    window.addEventListener('keydown', this.onKeyDown, {passive: false});
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }

  detach(): void {
    if (!this.active) return;
    this.active = false;
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    this.keys.clear();
  }

  setInvertJoystick(invert: boolean): void {
    this.invertJoystick = invert;
  }

  setTouchVector(x: number, y: number): void {
    const mag = Math.hypot(x, y);
    if (mag < 0.08) {
      this.touchMoveX = 0;
      this.touchMoveY = 0;
      return;
    }
    const clampedX = mag > 1 ? x / mag : x;
    const clampedY = mag > 1 ? y / mag : y;
    const sign = this.invertJoystick ? -1 : 1;
    this.touchMoveX = clampedX * sign;
    this.touchMoveY = clampedY * sign;
  }

  setTouchRun(held: boolean): void {
    this.touchRunning = held;
  }

  toggleTouchRunLatch(): boolean {
    this.touchRunLatched = !this.touchRunLatched;
    return this.touchRunLatched;
  }

  triggerInteract(): void {
    this.pendingInteract = true;
  }

  triggerPrimaryAction(): void {
    this.pendingPrimaryAction = true;
  }

  triggerCrouchToggle(): void {
    this.pendingCrouchToggle = true;
  }

  clearPendingActions(): void {
    this.pendingInteract = false;
    this.pendingPrimaryAction = false;
    this.pendingCrouchToggle = false;
  }

  sample(): InputSnapshot {
    let kx = 0;
    let ky = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) kx -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) kx += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) ky -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) ky += 1;

    const kMag = Math.hypot(kx, ky);
    if (kMag > 0) {
      kx /= kMag;
      ky /= kMag;
    }

    const useTouch = kMag === 0 && (this.touchMoveX !== 0 || this.touchMoveY !== 0);
    const moveX = useTouch ? this.touchMoveX : kx;
    const moveY = useTouch ? this.touchMoveY : ky;

    const keyRunning = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const running = keyRunning || this.touchRunning || this.touchRunLatched;

    const interactPressed = this.pendingInteract;
    const primaryActionPressed = this.pendingPrimaryAction;
    const crouchPressed = this.pendingCrouchToggle;
    this.pendingInteract = false;
    this.pendingPrimaryAction = false;
    this.pendingCrouchToggle = false;

    const source: InputSnapshot['source'] =
      kMag > 0 ? 'keyboard' : useTouch ? 'touch' : 'idle';

    return {moveX, moveY, running, crouchPressed, interactPressed, primaryActionPressed, source};
  }
}

export const inputManager = new InputManager();
