import { Html } from '@react-three/drei';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import { DoorOpen } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  BUILDING_COORDS,
  getBuilding,
  getStationsForBuilding,
} from '../data/portfolioData';
import { useReducedMotion } from '../lib/useReducedMotion';
import { useWorldStore } from '../store/useWorldStore';
import type { BuildingId, StationRef } from '../types';
import { CompanionOrb } from './AiCompanion';
import { Character } from './Character';

interface StationNode {
  station: StationRef;
  position: [number, number, number];
  approach: [number, number, number];
  index: number;
}

function computeStationNodes(
  buildingId: BuildingId,
  stations: StationRef[]
): StationNode[] {
  if (buildingId === 'home-info') {
    const slots: [number, number, number][] = [
      [-3.2, 0, -2.2],
      [0, 0, -3.8],
      [3.2, 0, -2.2],
    ];
    return stations.map((station, i) => {
      const p = slots[i % slots.length];
      return {
        station,
        position: p,
        approach: [p[0] * 0.72, 0, p[2] + 1.4],
        index: i,
      };
    });
  }

  if (buildingId === 'projects-hub') {
    const count = Math.max(1, stations.length);
    return stations.map((station, i) => {
      const t = count === 1 ? 0 : i / (count - 1);
      const angle = -Math.PI * 0.78 + t * (Math.PI * 0.56);
      const radius = 3.6;
      const x = Math.sin(angle + Math.PI / 2) * radius;
      const z = -Math.abs(Math.cos(angle + Math.PI / 2)) * 2.5 - 1.0;
      return {
        station,
        position: [x, 0, z],
        approach: [x * 0.68, 0, z + 1.35],
        index: i,
      };
    });
  }

  if (buildingId === 'experience-tower') {
    const count = stations.length;
    return stations.map((station, i) => {
      const spread = count <= 1 ? 0 : ((i / (count - 1)) - 0.5) * 8.6;
      return {
        station,
        position: [spread, 0, -4.4],
        approach: [Math.max(-4.5, Math.min(4.5, spread)), 0, -2.8],
        index: i,
      };
    });
  }

  if (buildingId === 'skills-lab') {
    const count = stations.length;
    return stations.map((station, i) => {
      const spread = count <= 1 ? 0 : ((i / (count - 1)) - 0.5) * 7.8;
      return {
        station,
        position: [spread, 0, -3.5],
        approach: [Math.max(-4.5, Math.min(4.5, spread)), 0, -1.9],
        index: i,
      };
    });
  }

  // contact-hub: terminal + mail-slot posters
  const links = stations.filter((s) => s.kind === 'contactLink');
  const form = stations.find((s) => s.kind === 'contactForm');
  const nodes: StationNode[] = [];
  links.forEach((station, i) => {
    const spread =
      links.length <= 1 ? 0 : ((i / (links.length - 1)) - 0.5) * 6.8;
    nodes.push({
      station,
      position: [spread, 0, -4.4],
      approach: [Math.max(-4.5, Math.min(4.5, spread)), 0, -2.9],
      index: i,
    });
  });
  if (form) {
    nodes.push({
      station: form,
      position: [3.2, 0, -0.6],
      approach: [1.8, 0, -0.4],
      index: nodes.length,
    });
  }
  return nodes;
}

function RotatingWireframe({
  color,
  reducedMotion,
}: {
  color: string;
  reducedMotion: boolean;
}) {
  const ref = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    if (!reducedMotion && ref.current) {
      ref.current.rotation.y += delta * 0.9;
      ref.current.rotation.x += delta * 0.35;
    }
  });
  return (
    <mesh ref={ref} position={[0, 1.75, 0]}>
      <octahedronGeometry args={[0.45, 0]} />
      <meshStandardMaterial
        color={color}
        emissive={color}
        emissiveIntensity={1.6}
        wireframe
        toneMapped={false}
      />
    </mesh>
  );
}

function StationArtwork({
  station,
  index,
  hovered,
  accent,
  reducedMotion,
}: {
  station: StationRef;
  index: number;
  hovered: boolean;
  accent: string;
  reducedMotion: boolean;
}) {
  const glow = hovered ? 2.2 : 1.1;

  if (station.kind === 'bio') {
    return (
      <group>
        {/* Study desk & glowing laptop */}
        <mesh position={[0, 0.45, 0]}>
          <boxGeometry args={[1.9, 0.9, 1.0]} />
          <meshStandardMaterial color="#78350f" roughness={0.7} />
        </mesh>
        <mesh position={[0, 1.1, 0]} rotation={[-0.2, 0, 0]}>
          <boxGeometry args={[0.75, 0.5, 0.06]} />
          <meshStandardMaterial
            color="#fde68a"
            emissive="#fbbf24"
            emissiveIntensity={glow}
            toneMapped={false}
          />
        </mesh>
      </group>
    );
  }

  if (station.kind === 'education') {
    return (
      <group>
        {/* Bookshelf */}
        <mesh position={[0, 1.2, 0]}>
          <boxGeometry args={[2.0, 2.4, 0.55]} />
          <meshStandardMaterial color="#451a03" roughness={0.8} />
        </mesh>
        {[0.55, 1.2, 1.85].map((y) => (
          <mesh key={y} position={[0, y, 0.29]}>
            <boxGeometry args={[1.6, 0.32, 0.06]} />
            <meshStandardMaterial
              color="#fcd34d"
              emissive="#f59e0b"
              emissiveIntensity={hovered ? 1.4 : 0.45}
              toneMapped={false}
            />
          </mesh>
        ))}
      </group>
    );
  }

  if (station.kind === 'resume') {
    return (
      <group>
        {/* Framed pinboard */}
        <mesh position={[0, 1.45, 0]}>
          <boxGeometry args={[1.8, 1.4, 0.14]} />
          <meshStandardMaterial color="#92400e" />
        </mesh>
        <mesh position={[0, 1.45, 0.08]}>
          <boxGeometry args={[1.5, 1.1, 0.04]} />
          <meshStandardMaterial
            color="#fef3c7"
            emissive="#fbbf24"
            emissiveIntensity={glow * 0.7}
            toneMapped={false}
          />
        </mesh>
      </group>
    );
  }

  if (station.kind === 'project') {
    return (
      <group>
        {/* Holographic pedestal */}
        <mesh position={[0, 0.5, 0]}>
          <cylinderGeometry args={[0.6, 0.75, 1.0, 16]} />
          <meshStandardMaterial color="#0f172a" metalness={0.7} roughness={0.25} />
        </mesh>
        <mesh position={[0, 1.04, 0]}>
          <cylinderGeometry args={[0.64, 0.64, 0.08, 24]} />
          <meshStandardMaterial
            color="#67e8f9"
            emissive="#22d3ee"
            emissiveIntensity={glow}
            toneMapped={false}
          />
        </mesh>
        <RotatingWireframe color="#22d3ee" reducedMotion={reducedMotion} />
      </group>
    );
  }

  if (
    station.kind === 'experience' ||
    station.kind === 'training' ||
    station.kind === 'certification' ||
    station.kind === 'publication'
  ) {
    const frameColor =
      station.kind === 'publication'
        ? '#38bdf8'
        : station.kind === 'certification'
          ? '#a78bfa'
          : '#818cf8';
    return (
      <group>
        {/* Timeline gallery frame */}
        <mesh position={[0, 1.65, 0]}>
          <boxGeometry args={[1.35, 1.75, 0.16]} />
          <meshStandardMaterial color="#1e1b4b" metalness={0.5} />
        </mesh>
        <mesh position={[0, 1.65, 0.09]}>
          <boxGeometry args={[1.1, 1.45, 0.04]} />
          <meshStandardMaterial
            color={frameColor}
            emissive={frameColor}
            emissiveIntensity={glow}
            toneMapped={false}
          />
        </mesh>
        {/* Numbered pedestal base */}
        <mesh position={[0, 0.25, 0.35]}>
          <boxGeometry args={[0.6, 0.5, 0.4]} />
          <meshStandardMaterial color="#312e81" />
        </mesh>
        <Html center position={[0, 0.25, 0.6]} occlude={false}>
          <span className="text-[10px] font-bold text-indigo-200 bg-slate-950/80 px-1.5 py-0.5 rounded">
            #{index + 1}
          </span>
        </Html>
      </group>
    );
  }

  if (station.kind === 'skillCategory') {
    return (
      <group>
        {/* Server rack & console */}
        <mesh position={[0, 1.15, 0]}>
          <boxGeometry args={[1.35, 2.3, 0.85]} />
          <meshStandardMaterial color="#18181b" metalness={0.65} roughness={0.3} />
        </mesh>
        {[0.5, 1.0, 1.5, 2.0].map((y) => (
          <mesh key={y} position={[0, y, 0.44]}>
            <boxGeometry args={[1.05, 0.14, 0.04]} />
            <meshStandardMaterial
              color="#f0abfc"
              emissive="#e879f9"
              emissiveIntensity={glow}
              toneMapped={false}
            />
          </mesh>
        ))}
      </group>
    );
  }

  if (station.kind === 'contactForm') {
    return (
      <group>
        {/* Message terminal */}
        <mesh position={[0, 0.65, 0]}>
          <boxGeometry args={[0.9, 1.3, 0.7]} />
          <meshStandardMaterial color="#064e3b" metalness={0.5} />
        </mesh>
        <mesh position={[0, 1.45, 0.1]} rotation={[-0.35, 0, 0]}>
          <boxGeometry args={[0.95, 0.65, 0.08]} />
          <meshStandardMaterial
            color="#6ee7b7"
            emissive="#10b981"
            emissiveIntensity={glow}
            toneMapped={false}
          />
        </mesh>
      </group>
    );
  }

  // contactLink mail-slot poster
  return (
    <group>
      <mesh position={[0, 1.5, 0]}>
        <boxGeometry args={[1.25, 1.4, 0.14]} />
        <meshStandardMaterial color="#065f46" />
      </mesh>
      <mesh position={[0, 1.5, 0.08]}>
        <boxGeometry args={[1.0, 1.1, 0.04]} />
        <meshStandardMaterial
          color={accent}
          emissive={accent}
          emissiveIntensity={glow}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

export function InteriorRoom() {
  const activeBuildingId = useWorldStore((s) => s.activeBuildingId);
  const pendingStationId = useWorldStore((s) => s.pendingStationId);
  const consumePendingStation = useWorldStore((s) => s.consumePendingStation);
  const setWalkToStation = useWorldStore((s) => s.setWalkToStation);
  const exitBuilding = useWorldStore((s) => s.exitBuilding);
  const reducedMotion = useReducedMotion();

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [exitHovered, setExitHovered] = useState(false);

  const buildingId: BuildingId = activeBuildingId ?? 'home-info';
  const building = getBuilding(buildingId);
  const accent = BUILDING_COORDS[buildingId].accent;

  const nodes = useMemo(() => {
    const stations = getStationsForBuilding(buildingId);
    return computeStationNodes(buildingId, stations);
  }, [buildingId]);

  // Idempotent consumption of pendingStationId (from AI focusStation)
  useEffect(() => {
    if (!pendingStationId) return;
    const match = nodes.find((n) => n.station.id === pendingStationId);
    if (match) {
      consumePendingStation();
      setWalkToStation(match.station.id, match.approach);
    }
  }, [pendingStationId, nodes, consumePendingStation, setWalkToStation]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  const roomColors: Record<BuildingId, { wall: string; floor: string }> = {
    'home-info': { wall: '#2a2038', floor: '#3f2e21' },
    'projects-hub': { wall: '#0b162a', floor: '#0f172a' },
    'experience-tower': { wall: '#17153b', floor: '#1e1b4b' },
    'skills-lab': { wall: '#18181b', floor: '#09090b' },
    'contact-hub': { wall: '#132a24', floor: '#1f2937' },
  };
  const palette = roomColors[buildingId];

  return (
    <>
      <color attach="background" args={['#090d1a']} />

      <ambientLight intensity={0.65} color="#e2e8f0" />
      <pointLight position={[0, 3.8, 0]} intensity={28} distance={18} decay={2} color={accent} />
      <pointLight position={[0, 3.5, 3.5]} intensity={14} distance={14} decay={2} color="#f8fafc" />

      {/* Floor (12 x 12) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[12, 12]} />
        <meshStandardMaterial color={palette.floor} roughness={0.75} />
      </mesh>

      {/* Ceiling */}
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 4.5, 0]}>
        <planeGeometry args={[12, 12]} />
        <meshStandardMaterial color="#0f172a" roughness={0.9} />
      </mesh>

      {/* Walls: North (-Z), South (+Z), West (-X), East (+X) */}
      <mesh position={[0, 2.25, -6]}>
        <boxGeometry args={[12, 4.5, 0.2]} />
        <meshStandardMaterial color={palette.wall} roughness={0.8} />
      </mesh>
      <mesh position={[0, 2.25, 6]}>
        <boxGeometry args={[12, 4.5, 0.2]} />
        <meshStandardMaterial color={palette.wall} roughness={0.8} />
      </mesh>
      <mesh position={[-6, 2.25, 0]}>
        <boxGeometry args={[0.2, 4.5, 12]} />
        <meshStandardMaterial color={palette.wall} roughness={0.8} />
      </mesh>
      <mesh position={[6, 2.25, 0]}>
        <boxGeometry args={[0.2, 4.5, 12]} />
        <meshStandardMaterial color={palette.wall} roughness={0.8} />
      </mesh>

      {/* Room title banner on north wall */}
      <Html center position={[0, 3.85, -5.8]} occlude={false}>
        <div className="pointer-events-none px-4 py-1.5 rounded-full bg-slate-950/85 border border-white/20 text-xs font-semibold text-white whitespace-nowrap shadow-lg">
          {building.name} — {building.subtitle}
        </div>
      </Html>

      {/* Contact-hub lounge couch & coffee table decor */}
      {buildingId === 'contact-hub' && (
        <group position={[-3.2, 0, 1.2]}>
          <mesh position={[0, 0.35, 0]}>
            <boxGeometry args={[2.1, 0.7, 0.9]} />
            <meshStandardMaterial color="#047857" roughness={0.8} />
          </mesh>
          <mesh position={[0, 0.25, 1.25]}>
            <boxGeometry args={[1.3, 0.4, 0.7]} />
            <meshStandardMaterial color="#92400e" roughness={0.6} />
          </mesh>
        </group>
      )}

      {/* Stations generated dynamically from shared/portfolio.json */}
      {nodes.map(({ station, position, approach, index }) => {
        const isHovered = hoveredId === station.id;
        return (
          <group
            key={station.id}
            position={position}
            onPointerOver={(e: ThreeEvent<PointerEvent>) => {
              e.stopPropagation();
              setHoveredId(station.id);
              document.body.style.cursor = 'pointer';
            }}
            onPointerOut={(e: ThreeEvent<PointerEvent>) => {
              e.stopPropagation();
              setHoveredId((prev) => (prev === station.id ? null : prev));
              document.body.style.cursor = 'auto';
            }}
            onClick={(e: ThreeEvent<MouseEvent>) => {
              e.stopPropagation();
              setWalkToStation(station.id, approach);
            }}
          >
            <StationArtwork
              station={station}
              index={index}
              hovered={isHovered}
              accent={accent}
              reducedMotion={reducedMotion}
            />

            <Html center distanceFactor={10} position={[0, 2.75, 0]} occlude={false}>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setWalkToStation(station.id, approach);
                }}
                className={`px-3 py-1.5 rounded-xl text-left transition-all cursor-pointer backdrop-blur-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                  isHovered
                    ? 'bg-slate-900/95 border border-cyan-300 text-white scale-105 shadow-lg'
                    : 'bg-slate-900/80 border border-white/20 text-slate-100 hover:border-white/50'
                }`}
              >
                <span className="block text-[11px] font-semibold max-w-[170px] truncate">
                  {station.title}
                </span>
                <span className="block text-[10px] text-slate-300 max-w-[170px] truncate">
                  {station.subtitle}
                </span>
              </button>
            </Html>
          </group>
        );
      })}

      {/* Clickable EXIT Door on South (+Z) wall */}
      <group
        position={[0, 0, 5.82]}
        onPointerOver={(e) => {
          e.stopPropagation();
          setExitHovered(true);
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={(e) => {
          e.stopPropagation();
          setExitHovered(false);
          document.body.style.cursor = 'auto';
        }}
        onClick={(e) => {
          e.stopPropagation();
          exitBuilding();
        }}
      >
        <mesh position={[0, 1.35, 0]}>
          <boxGeometry args={[1.7, 2.7, 0.18]} />
          <meshStandardMaterial
            color="#fb7185"
            emissive="#f43f5e"
            emissiveIntensity={exitHovered ? 2.1 : 1.0}
            toneMapped={false}
          />
        </mesh>
        <Html center position={[0, 3.05, -0.15]} occlude={false}>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              exitBuilding();
            }}
            className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-950/90 border border-rose-400/70 text-rose-100 text-xs font-semibold shadow-lg cursor-pointer hover:bg-rose-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-300"
          >
            <DoorOpen className="w-3.5 h-3.5" />
            <span>EXIT</span>
          </button>
        </Html>
      </group>

      <Character mode="interior" />
      <CompanionOrb />

      <EffectComposer multisampling={0}>
        <Bloom luminanceThreshold={1} intensity={0.75} mipmapBlur />
      </EffectComposer>
    </>
  );
}
