import type { FrameInput } from '../game/session';
import type { PeriodKind, Vec2 } from '../game/types';

export interface InputCallbacks {
  onEscape: () => void;
  screenToMapCoord: (
    clientX: number,
    clientY: number,
    kind: 'AllocentricRetrieval' | 'EgocentricRetrieval',
  ) => Vec2 | null;
}

export interface InputManager {
  sample(explanationPlaying: boolean): FrameInput;
  setActiveKind(kind: PeriodKind | 'Menu'): void;
  triggerConfirm(): void;
  setTouchSteering(forward: number, turn: number): void;
  setTouchSprint(active: boolean): void;
  isTouchDevice(): boolean;
  clear(): void;
  dispose(): void;
}

const TRACKED_CODES = new Set([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'KeyW',
  'KeyA',
  'KeyS',
  'KeyD',
  'KeyY',
  'ShiftLeft',
  'ShiftRight',
  'KeyX',
  'Space',
  'Enter',
]);

export function createInputManager(
  canvasContainer: HTMLElement,
  callbacks: InputCallbacks,
): InputManager {
  const heldKeys = new Set<string>();
  let confirmQueued = false;
  let activeKind: PeriodKind | 'Menu' = 'Menu';
  let mapPointerPos: Vec2 | null = null;
  let pointerDragging = false;
  let touchForward = 0;
  let touchTurn = 0;
  let touchSprint = false;
  let sawTouch =
    typeof window !== 'undefined' &&
    (window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window);

  function isRetrieval(
    kind: PeriodKind | 'Menu',
  ): kind is 'AllocentricRetrieval' | 'EgocentricRetrieval' {
    return kind === 'AllocentricRetrieval' || kind === 'EgocentricRetrieval';
  }

  function isEditableTarget(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) {
      return false;
    }
    const tag = target.tagName;
    return tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA';
  }

  function onKeyDown(e: KeyboardEvent): void {
    if (e.code === 'Escape') {
      callbacks.onEscape();
      return;
    }
    if (activeKind === 'Menu' || isEditableTarget(e.target)) {
      return;
    }
    if (TRACKED_CODES.has(e.code)) {
      e.preventDefault();
    }
    if (
      !e.repeat &&
      (e.code === 'KeyX' || e.code === 'Space' || e.code === 'Enter')
    ) {
      confirmQueued = true;
    }
    heldKeys.add(e.code);
  }

  function onKeyUp(e: KeyboardEvent): void {
    heldKeys.delete(e.code);
  }

  function onBlur(): void {
    heldKeys.clear();
    pointerDragging = false;
    touchForward = 0;
    touchTurn = 0;
    touchSprint = false;
  }

  function updatePointer(e: PointerEvent): void {
    if (!isRetrieval(activeKind)) {
      return;
    }
    const coord = callbacks.screenToMapCoord(e.clientX, e.clientY, activeKind);
    if (coord) {
      mapPointerPos = coord;
    }
  }

  function onPointerDown(e: PointerEvent): void {
    if (e.pointerType === 'touch') {
      sawTouch = true;
    }
    if (!isRetrieval(activeKind)) {
      return;
    }
    pointerDragging = true;
    updatePointer(e);
  }

  function onPointerMove(e: PointerEvent): void {
    if (!pointerDragging || !isRetrieval(activeKind)) {
      return;
    }
    updatePointer(e);
  }

  function onPointerUp(): void {
    pointerDragging = false;
  }

  function onDoubleClick(e: MouseEvent): void {
    if (!isRetrieval(activeKind)) {
      return;
    }
    const coord = callbacks.screenToMapCoord(e.clientX, e.clientY, activeKind);
    if (coord) {
      mapPointerPos = coord;
      confirmQueued = true;
    }
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvasContainer.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  canvasContainer.addEventListener('dblclick', onDoubleClick);

  return {
    sample(explanationPlaying: boolean): FrameInput {
      const keyForward = heldKeys.has('ArrowUp') || heldKeys.has('KeyW') ? 1 : 0;
      const keyBack = heldKeys.has('ArrowDown') || heldKeys.has('KeyS') ? 1 : 0;
      const keyRight = heldKeys.has('ArrowRight') || heldKeys.has('KeyD') ? 1 : 0;
      const keyLeft = heldKeys.has('ArrowLeft') || heldKeys.has('KeyA') ? 1 : 0;
      const keySprint =
        heldKeys.has('KeyY') || heldKeys.has('ShiftLeft') || heldKeys.has('ShiftRight');

      const mapHorizontal = keyRight - keyLeft;
      const mapVertical = keyForward - keyBack;
      const pointerPos = mapPointerPos;
      mapPointerPos = null;

      const confirmPressed = confirmQueued;
      confirmQueued = false;

      return {
        moveForward: Math.max(keyForward, touchForward),
        turn: keyRight !== keyLeft ? keyRight - keyLeft : touchTurn,
        sprint: keySprint || touchSprint,
        mapHorizontal,
        mapVertical,
        mapPointerPos: mapHorizontal !== 0 || mapVertical !== 0 ? null : pointerPos,
        confirmPressed,
        explanationPlaying,
      };
    },

    setActiveKind(kind: PeriodKind | 'Menu'): void {
      if (kind !== activeKind) {
        activeKind = kind;
        mapPointerPos = null;
        pointerDragging = false;
        confirmQueued = false;
      }
    },

    triggerConfirm(): void {
      confirmQueued = true;
    },

    setTouchSteering(forward: number, turn: number): void {
      sawTouch = true;
      touchForward = Math.max(0, Math.min(1, forward));
      touchTurn = Math.max(-1, Math.min(1, turn));
    },

    setTouchSprint(active: boolean): void {
      sawTouch = true;
      touchSprint = active;
    },

    isTouchDevice(): boolean {
      return sawTouch;
    },

    clear(): void {
      heldKeys.clear();
      confirmQueued = false;
      mapPointerPos = null;
      pointerDragging = false;
      touchForward = 0;
      touchTurn = 0;
      touchSprint = false;
    },

    dispose(): void {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      canvasContainer.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      canvasContainer.removeEventListener('dblclick', onDoubleClick);
    },
  };
}
