import { useProgress } from '@react-three/drei';
import { useEffect, useState } from 'react';

export function LoadingOverlay() {
  const { active, progress } = useProgress();
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (!active && progress >= 100) {
      const timer = window.setTimeout(() => setHidden(true), 500);
      return () => window.clearTimeout(timer);
    }
    const safety = window.setTimeout(() => setHidden(true), 2000);
    return () => window.clearTimeout(safety);
  }, [active, progress]);

  return (
    <div
      aria-hidden={hidden}
      className={`pointer-events-none fixed inset-x-0 bottom-5 z-20 flex justify-center px-4 transition-opacity duration-500 ${
        hidden ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <div className="glass-pill rounded-2xl px-4 py-2.5 max-w-md w-full space-y-1.5">
        <div className="flex items-center justify-between text-[11px] text-slate-200">
          <span>Use WASD / Arrows or click any building to explore</span>
          <span className="text-cyan-300 font-semibold">
            {Math.round(progress || 100)}%
          </span>
        </div>
        <div className="h-1 w-full rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full bg-cyan-400 transition-all duration-200"
            style={{ width: `${Math.max(15, progress || 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
}
