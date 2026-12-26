import {Backpack, EyeOff, Footprints, Hand, Sparkles} from 'lucide-react';
import {useEffect, useRef, useState} from 'react';
import {inputManager} from '../game/systems/input/inputManager';

interface TouchControlsProps {
  visible: boolean;
  canInteract: boolean;
  isCrouching?: boolean;
  onInteract: () => void;
  onPrimaryAction: () => void;
  onToggleStealth?: () => void;
  onToggleInventory: () => void;
}

/**
 * Multi-touch virtual controls:
 * - Left: Analog virtual joystick tracked strictly by pointerId
 * - Right: Interact (E), Action (Space), Stealth (C), Run (Shift hold), Inventory (I)
 * Designed for simultaneous multi-touch (move + run + interact simultaneously).
 */
export function TouchControls({
  visible,
  canInteract,
  isCrouching = false,
  onInteract,
  onPrimaryAction,
  onToggleStealth,
  onToggleInventory,
}: TouchControlsProps) {
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const [knobOffset, setKnobOffset] = useState({x: 0, y: 0});
  const [isRunHeld, setIsRunHeld] = useState(false);

  useEffect(() => {
    if (!visible) {
      activePointerId.current = null;
      setKnobOffset({x: 0, y: 0});
      setIsRunHeld(false);
      inputManager.setTouchVector(0, 0);
      inputManager.setTouchRun(false);
    }
  }, [visible]);

  if (!visible) return null;

  const updateStick = (clientX: number, clientY: number) => {
    const base = joyBaseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxRadius = rect.width * 0.36;

    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxRadius);
    const nx = dist > 0 ? dx / dist : 0;
    const ny = dist > 0 ? dy / dist : 0;

    setKnobOffset({x: nx * clamped, y: ny * clamped});
    inputManager.setTouchVector((nx * clamped) / maxRadius, (ny * clamped) / maxRadius);
  };

  const handleJoyDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== null) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointerId.current = e.pointerId;
    updateStick(e.clientX, e.clientY);
  };

  const handleJoyMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    updateStick(e.clientX, e.clientY);
  };

  const handleJoyUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerId.current !== e.pointerId) return;
    activePointerId.current = null;
    setKnobOffset({x: 0, y: 0});
    inputManager.setTouchVector(0, 0);
  };

  const handleRunDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsRunHeld(true);
    inputManager.setTouchRun(true);
  };

  const handleRunUp = () => {
    setIsRunHeld(false);
    inputManager.setTouchRun(false);
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-25 flex items-end justify-between safe-area-inset pb-4 px-4 sm:px-6">
      {/* Left: Virtual Analog Joystick */}
      <div
        ref={joyBaseRef}
        role="application"
        aria-label="Joystick virtual de movimentação"
        onPointerDown={handleJoyDown}
        onPointerMove={handleJoyMove}
        onPointerUp={handleJoyUp}
        onPointerCancel={handleJoyUp}
        className="pointer-events-auto relative flex h-28 w-28 sm:h-32 sm:w-32 items-center justify-center rounded-full border border-[#e6d6a6]/35 bg-[#081d13]/55 backdrop-blur-sm touch-none"
      >
        {/* Subtle cardinal ticks */}
        <div className="absolute inset-3 rounded-full border border-white/10" aria-hidden="true" />
        <div
          className="h-12 w-12 sm:h-14 sm:w-14 rounded-full bg-gradient-to-b from-[#e0c074] to-[#b88b3a] border border-[#fff2c8]/60 shadow-lg"
          style={{
            transform: `translate3d(${knobOffset.x}px, ${knobOffset.y}px, 0)`,
          }}
        />
      </div>

      {/* Right: Multi-touch Action Cluster */}
      <div className="pointer-events-auto flex items-end gap-3 touch-none">
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-2">
            {/* Stealth / Crouch toggle (C) */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                if (onToggleStealth) {
                  onToggleStealth();
                } else {
                  inputManager.triggerCrouchToggle();
                }
              }}
              aria-label={isCrouching ? 'Desativar modo furtivo' : 'Ativar modo furtivo'}
              aria-pressed={isCrouching}
              className={`flex h-11 w-11 items-center justify-center rounded-full border backdrop-blur-sm active:scale-95 transition ${
                isCrouching
                  ? 'border-[#7ed6a5] bg-[#1a4a33]/90 text-[#b4f2cf]'
                  : 'border-white/20 bg-[#0b2318]/75 text-[#b9d9c8]'
              }`}
            >
              <EyeOff className="w-4 h-4" aria-hidden="true" />
            </button>

            {/* Inventory button */}
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                onToggleInventory();
              }}
              aria-label="Abrir inventário"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-[#0b2318]/75 text-[#d9b25f] backdrop-blur-sm active:scale-95"
            >
              <Backpack className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          {/* Run button (hold while moving) */}
          <button
            type="button"
            onPointerDown={handleRunDown}
            onPointerUp={handleRunUp}
            onPointerCancel={handleRunUp}
            aria-label="Correr"
            className={`flex h-14 w-14 flex-col items-center justify-center rounded-full border text-[10px] font-semibold backdrop-blur-sm transition ${
              isRunHeld
                ? 'border-[#f0cf80] bg-[#d9b25f]/90 text-[#102016]'
                : 'border-white/22 bg-[#0b2318]/78 text-[#f3f2ea]'
            }`}
          >
            <Footprints className="w-5 h-5" aria-hidden="true" />
            <span>Correr</span>
          </button>
        </div>

        <div className="flex flex-col items-center gap-2.5">
          {/* Primary action (Space) */}
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onPrimaryAction();
            }}
            aria-label="Ação principal"
            className="flex h-14 w-14 flex-col items-center justify-center rounded-full border border-[#d9b25f]/50 bg-[#102e20]/82 text-[#f0cf80] backdrop-blur-sm active:scale-95 text-[10px] font-semibold"
          >
            <Sparkles className="w-5 h-5" aria-hidden="true" />
            <span>Ação</span>
          </button>

          {/* Main Interact button (E) */}
          <button
            type="button"
            onPointerDown={(e) => {
              e.stopPropagation();
              onInteract();
            }}
            aria-label="Interagir"
            className={`flex h-[68px] w-[68px] flex-col items-center justify-center rounded-full border text-[11px] font-bold shadow-lg transition active:scale-95 ${
              canInteract
                ? 'border-[#fff2c8] bg-gradient-to-b from-[#e4c274] to-[#bd8f3c] text-[#102016]'
                : 'border-[#d9b25f]/40 bg-[#0d281b]/85 text-[#f3f2ea]'
            }`}
          >
            <Hand className="w-6 h-6" aria-hidden="true" />
            <span>Interagir</span>
          </button>
        </div>
      </div>
    </div>
  );
}
