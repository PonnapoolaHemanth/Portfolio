import { useEffect, useRef, useState } from 'react';
import { characterInput } from '../lib/characterInput';
import { useWorldStore } from '../store/useWorldStore';

export function TouchControls() {
  const [isCoarse, setIsCoarse] = useState(false);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const baseRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(pointer: coarse)');
    setIsCoarse(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setIsCoarse(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  if (!isCoarse) return null;

  const maxRadius = 36;

  const updateStick = (clientX: number, clientY: number) => {
    const rect = baseRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxRadius) {
      dx = (dx / dist) * maxRadius;
      dy = (dy / dist) * maxRadius;
    }
    setKnob({ x: dx, y: dy });
    characterInput.joyX = dx / maxRadius;
    characterInput.joyZ = dy / maxRadius;
    if (dist > 4 && useWorldStore.getState().walkPath) {
      useWorldStore.getState().cancelWalk();
    }
  };

  const resetStick = () => {
    pointerIdRef.current = null;
    setKnob({ x: 0, y: 0 });
    characterInput.joyX = 0;
    characterInput.joyZ = 0;
  };

  return (
    <div className="pointer-events-none fixed bottom-6 left-6 z-30">
      <div
        ref={baseRef}
        role="slider"
        aria-label="Movement joystick"
        aria-valuetext="Virtual joystick"
        style={{ touchAction: 'none' }}
        onPointerDown={(e) => {
          pointerIdRef.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (pointerIdRef.current !== e.pointerId) return;
          updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={resetStick}
        onPointerCancel={resetStick}
        className="pointer-events-auto relative w-24 h-24 rounded-full bg-slate-900/65 border border-white/25 backdrop-blur-md flex items-center justify-center shadow-xl"
      >
        <div
          style={{
            transform: `translate(${knob.x}px, ${knob.y}px)`,
          }}
          className="w-10 h-10 rounded-full bg-cyan-400/80 border border-white/60 shadow-md"
        />
      </div>
    </div>
  );
}
