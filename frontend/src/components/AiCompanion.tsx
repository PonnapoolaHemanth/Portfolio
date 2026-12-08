import { Float, Html } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { Bot, Send, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { QUICK_PROMPTS } from '../data/portfolioData';
import { runAction } from '../lib/actions';
import { getHealth, sendChat } from '../lib/api';
import { useReducedMotion } from '../lib/useReducedMotion';
import { useWorldStore } from '../store/useWorldStore';
import type { ChatTurn, HealthStatus } from '../types';

export function CompanionOrb() {
  const reducedMotion = useReducedMotion();
  const chatPending = useWorldStore((s) => s.chatPending);

  const orbRef = useRef<THREE.Group>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const targetVec = useRef(new THREE.Vector3(1.2, 2.2, 26.5));

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const charPos = useWorldStore.getState().characterPos;
    const t = state.clock.elapsedTime;
    const orbitX = reducedMotion ? 0 : Math.cos(t * 0.9) * 0.25;
    const orbitZ = reducedMotion ? 0 : Math.sin(t * 0.9) * 0.25;

    targetVec.current.set(
      charPos[0] + 1.2 + orbitX,
      charPos[1] + 2.2,
      charPos[2] + 0.5 + orbitZ
    );

    if (orbRef.current) {
      if (reducedMotion) {
        orbRef.current.position.copy(targetVec.current);
      } else {
        orbRef.current.position.lerp(targetVec.current, 1 - Math.exp(-4.5 * dt));
      }
    }

    if (!reducedMotion) {
      if (ring1Ref.current) {
        ring1Ref.current.rotation.x += dt * 1.4;
        ring1Ref.current.rotation.y += dt * 0.9;
      }
      if (ring2Ref.current) {
        ring2Ref.current.rotation.z -= dt * 1.2;
        ring2Ref.current.rotation.x += dt * 0.6;
      }
    }
  });

  return (
    <group ref={orbRef} position={[1.2, 2.2, 26.5]}>
      <Float
        speed={reducedMotion ? 0 : 2.5}
        rotationIntensity={reducedMotion ? 0 : 0.2}
        floatIntensity={reducedMotion ? 0 : 0.35}
      >
        {/* Glowing drone core */}
        <mesh>
          <sphereGeometry args={[0.24, 20, 20]} />
          <meshStandardMaterial
            color="#a5f3fc"
            emissive="#22d3ee"
            emissiveIntensity={2.0}
            toneMapped={false}
          />
        </mesh>

        {/* Two rotating rings */}
        <mesh ref={ring1Ref}>
          <torusGeometry args={[0.38, 0.025, 10, 32]} />
          <meshStandardMaterial
            color="#f0abfc"
            emissive="#e879f9"
            emissiveIntensity={1.6}
            toneMapped={false}
          />
        </mesh>
        <mesh ref={ring2Ref} rotation={[Math.PI / 2, 0.4, 0]}>
          <torusGeometry args={[0.46, 0.02, 10, 32]} />
          <meshStandardMaterial
            color="#67e8f9"
            emissive="#06b6d4"
            emissiveIntensity={1.4}
            toneMapped={false}
          />
        </mesh>

        <pointLight color="#22d3ee" intensity={1.8} distance={5} decay={2} />

        {chatPending && (
          <Html center position={[0, 0.68, 0]} occlude={false}>
            <div className="px-2.5 py-0.5 rounded-full bg-slate-900/90 border border-cyan-400/60 text-cyan-200 text-xs font-semibold tracking-widest shadow-lg">
              ...
            </div>
          </Html>
        )}
      </Float>
    </group>
  );
}

export function ChatDrawer() {
  const chatOpen = useWorldStore((s) => s.chatOpen);
  const setChatOpen = useWorldStore((s) => s.setChatOpen);
  const messages = useWorldStore((s) => s.messages);
  const pushMessage = useWorldStore((s) => s.pushMessage);
  const chatPending = useWorldStore((s) => s.chatPending);
  const setChatPending = useWorldStore((s) => s.setChatPending);
  const scene = useWorldStore((s) => s.scene);
  const readerMode = useWorldStore((s) => s.readerMode);
  const activeBuildingId = useWorldStore((s) => s.activeBuildingId);

  const [input, setInput] = useState('');
  const [health, setHealth] = useState<HealthStatus>({
    status: 'checking',
    llm: 'unknown',
    model: 'checking...',
    mode: 'fallback',
  });

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let active = true;
    getHealth().then((h) => {
      if (active) setHealth(h);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, chatOpen, chatPending]);

  const handleSend = async (rawText?: string) => {
    const text = (rawText ?? input).trim();
    if (!text || chatPending) return;

    if (!rawText) setInput('');

    const history: ChatTurn[] = messages.slice(-12).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    pushMessage({
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
    });

    setChatPending(true);
    try {
      const { response, source } = await sendChat(text, history, {
        scene: readerMode ? 'reader' : scene,
        currentBuildingId: activeBuildingId,
      });

      pushMessage({
        id: `bot-${Date.now()}`,
        role: 'assistant',
        content: response.reply,
        action: response.action,
        buildingId: response.buildingId,
        stationId: response.stationId,
        source,
      });

      runAction(response);
    } finally {
      setChatPending(false);
    }
  };

  if (!chatOpen) return null;

  const statusColor =
    health.mode === 'llm'
      ? 'bg-emerald-400'
      : health.mode === 'fallback'
        ? 'bg-amber-400'
        : 'bg-slate-400';

  const statusLabel =
    health.mode === 'llm'
      ? `LLM · ${health.model}`
      : health.mode === 'fallback'
        ? 'Grounded Fallback'
        : 'Offline Fallback';

  return (
    <aside
      aria-label="AI Portfolio Assistant"
      className="pointer-events-auto fixed z-40 inset-x-3 bottom-3 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:w-[24rem] max-h-[75vh] flex flex-col rounded-2xl glass-panel overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 bg-slate-950/60">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-300 border border-cyan-400/30">
            <Bot className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-white truncate">
              AI Guide Drone
            </h2>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
              <span className={`w-2 h-2 rounded-full ${statusColor}`} />
              <span className="truncate">{statusLabel}</span>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setChatOpen(false)}
          aria-label="Close AI chat"
          className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Messages */}
      <div
        ref={scrollRef}
        aria-live="polite"
        className="flex-1 overflow-y-auto px-3.5 py-3 space-y-2.5 text-sm min-h-[12rem]"
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[85%] rounded-2xl px-3.5 py-2 leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-cyan-500/25 border border-cyan-400/40 text-white'
                  : 'bg-slate-800/85 border border-white/10 text-slate-100'
              }`}
            >
              <p>{msg.content}</p>
              {msg.action && msg.action !== 'NONE' && (
                <div className="mt-1.5 flex items-center gap-1 text-[10px] uppercase tracking-wider text-cyan-300">
                  <Sparkles className="w-3 h-3" />
                  <span>
                    {msg.action === 'FOCUS_STATION'
                      ? `Opening ${msg.stationId}`
                      : `Walking to ${msg.buildingId}`}
                  </span>
                </div>
              )}
            </div>
          </div>
        ))}
        {chatPending && (
          <div className="flex justify-start">
            <div className="rounded-2xl px-3.5 py-2 bg-slate-800/80 border border-white/10 text-slate-300 text-xs">
              Thinking...
            </div>
          </div>
        )}
      </div>

      {/* Quick prompt chips */}
      <div className="px-3 py-2 border-t border-white/10 bg-slate-950/40 flex flex-wrap gap-1.5">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={chatPending}
            onClick={() => handleSend(prompt)}
            className="text-[11px] px-2.5 py-1 rounded-full bg-white/10 hover:bg-cyan-500/25 border border-white/15 hover:border-cyan-400/50 text-slate-200 transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Input form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="flex items-center gap-2 p-3 border-t border-white/10 bg-slate-950/70"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about projects, skills, experience..."
          aria-label="Message AI assistant"
          maxLength={1000}
          className="flex-1 bg-slate-800/90 border border-white/15 rounded-xl px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-400"
        />
        <button
          type="submit"
          disabled={chatPending || !input.trim()}
          aria-label="Send message"
          className="p-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-medium transition-colors disabled:opacity-40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </aside>
  );
}
