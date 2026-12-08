import {
  ArrowLeft,
  BookOpenText,
  Bot,
  Briefcase,
  Cpu,
  Home,
  Mail,
  Rocket,
} from 'lucide-react';
import { useEffect } from 'react';
import { BUILDINGS, portfolio } from '../data/portfolioData';
import { useWorldStore } from '../store/useWorldStore';
import type { BuildingId } from '../types';

function NavIcon({ id }: { id: BuildingId }) {
  switch (id) {
    case 'home-info':
      return <Home className="w-3.5 h-3.5" />;
    case 'projects-hub':
      return <Rocket className="w-3.5 h-3.5" />;
    case 'experience-tower':
      return <Briefcase className="w-3.5 h-3.5" />;
    case 'skills-lab':
      return <Cpu className="w-3.5 h-3.5" />;
    case 'contact-hub':
      return <Mail className="w-3.5 h-3.5" />;
  }
}

export function Hud() {
  const scene = useWorldStore((s) => s.scene);
  const activeBuildingId = useWorldStore((s) => s.activeBuildingId);
  const openStationId = useWorldStore((s) => s.openStationId);
  const chatOpen = useWorldStore((s) => s.chatOpen);
  const walkToBuilding = useWorldStore((s) => s.walkToBuilding);
  const exitBuilding = useWorldStore((s) => s.exitBuilding);
  const setReaderMode = useWorldStore((s) => s.setReaderMode);
  const toggleChat = useWorldStore((s) => s.toggleChat);

  // Escape exits the interior when no StationModal is open
  useEffect(() => {
    if (scene !== 'interior' || openStationId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        exitBuilding();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [scene, openStationId, exitBuilding]);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-30 p-3 sm:p-4 flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Owner badge + Back to Street */}
        <div className="pointer-events-auto flex items-center gap-2">
          <div className="glass-pill rounded-full px-3.5 py-1.5 flex items-center gap-2">
            {portfolio.owner.avatarEmoji && (
              <span className="text-sm">{portfolio.owner.avatarEmoji}</span>
            )}
            <span className="text-xs font-semibold text-white max-w-[160px] truncate">
              {portfolio.owner.name}
            </span>
          </div>

          {scene === 'interior' && (
            <button
              type="button"
              onClick={exitBuilding}
              aria-label="Back to Street"
              className="glass-pill rounded-full px-3.5 py-1.5 flex items-center gap-1.5 text-xs font-semibold text-rose-200 border-rose-400/40 hover:bg-rose-500/20 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Street</span>
            </button>
          )}
        </div>

        {/* Building quick-jump bar */}
        <nav
          aria-label="Neighborhood buildings"
          className="pointer-events-auto flex flex-wrap items-center gap-1.5 glass-pill rounded-full p-1"
        >
          {BUILDINGS.map((b) => {
            const isActive = activeBuildingId === b.id;
            return (
              <button
                key={b.id}
                type="button"
                onClick={() => walkToBuilding(b.id)}
                aria-current={isActive ? 'location' : undefined}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                  isActive
                    ? 'bg-cyan-500/30 text-cyan-100 border border-cyan-400/50'
                    : 'text-slate-200 hover:bg-white/10'
                }`}
              >
                <NavIcon id={b.id} />
                <span className="hidden md:inline">{b.name}</span>
              </button>
            );
          })}
        </nav>

        {/* Utility controls: Reader View + AI Chat */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setReaderMode(true)}
            aria-label="Switch to 2D Reader View"
            className="glass-pill rounded-full px-3 py-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-100 hover:bg-white/10 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <BookOpenText className="w-3.5 h-3.5 text-indigo-300" />
            <span className="hidden sm:inline">Reader View</span>
          </button>

          <button
            type="button"
            onClick={toggleChat}
            aria-expanded={chatOpen}
            aria-label="Toggle AI Guide Chat"
            className={`glass-pill rounded-full px-3.5 py-1.5 flex items-center gap-1.5 text-xs font-semibold cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
              chatOpen
                ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                : 'text-cyan-100 hover:bg-cyan-500/20 border-cyan-400/40'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            <span>AI Guide</span>
          </button>
        </div>
      </div>
    </header>
  );
}
