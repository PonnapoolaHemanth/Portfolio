import { Html } from '@react-three/drei';
import { ThreeEvent } from '@react-three/fiber';
import {
  Briefcase,
  Cpu,
  Home,
  Mail,
  Rocket,
} from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { BUILDING_COORDS, BUILDINGS } from '../data/portfolioData';
import { useWorldStore } from '../store/useWorldStore';
import type { BuildingConfig, BuildingId } from '../types';

function BuildingIcon({ id }: { id: BuildingId }) {
  switch (id) {
    case 'home-info':
      return <Home className="w-4 h-4 text-amber-300 shrink-0" />;
    case 'projects-hub':
      return <Rocket className="w-4 h-4 text-cyan-300 shrink-0" />;
    case 'experience-tower':
      return <Briefcase className="w-4 h-4 text-indigo-300 shrink-0" />;
    case 'skills-lab':
      return <Cpu className="w-4 h-4 text-fuchsia-300 shrink-0" />;
    case 'contact-hub':
      return <Mail className="w-4 h-4 text-emerald-300 shrink-0" />;
  }
}

interface BuildingShellProps {
  config: BuildingConfig;
  hovered: boolean;
  onHover: (hover: boolean) => void;
  onSelect: () => void;
  children: React.ReactNode;
}

function BuildingShell({
  config,
  hovered,
  onHover,
  onSelect,
  children,
}: BuildingShellProps) {
  const placement = BUILDING_COORDS[config.id];
  const [cx, cy, cz] = placement.center;

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    onHover(true);
    document.body.style.cursor = 'pointer';
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    onHover(false);
    document.body.style.cursor = 'auto';
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    onSelect();
  };

  return (
    <group
      position={[cx, cy, cz]}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    >
      {children}

      {/* Door threshold glow pad facing the street */}
      <mesh
        position={[placement.side === 'left' ? 4.6 : -4.6, 0.04, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[1.6, 2.2]} />
        <meshStandardMaterial
          color={placement.accent}
          emissive={placement.accent}
          emissiveIntensity={hovered ? 2.2 : 1.05}
          toneMapped={false}
          transparent
          opacity={0.75}
        />
      </mesh>

      {/* Floating glass sign */}
      <Html
        center
        distanceFactor={14}
        position={[0, placement.signY, 0]}
        occlude={false}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect();
          }}
          onMouseEnter={() => onHover(true)}
          onMouseLeave={() => onHover(false)}
          className={`group flex items-center gap-2.5 px-3.5 py-2 rounded-full text-left transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
            hovered
              ? 'bg-slate-900/95 border border-cyan-300/80 shadow-[0_0_24px_rgba(34,211,238,0.45)] scale-105'
              : 'bg-slate-900/80 border border-white/25 shadow-xl hover:border-white/50'
          } backdrop-blur-md`}
        >
          <span className="p-1.5 rounded-full bg-white/10">
            <BuildingIcon id={config.id} />
          </span>
          <span className="leading-tight whitespace-nowrap">
            <span className="block text-xs font-semibold text-white">
              {config.name}
            </span>
            <span className="block text-[10px] text-slate-300">
              {config.subtitle}
            </span>
          </span>
        </button>
      </Html>
    </group>
  );
}

function HomeInfoBuilding({ hovered }: { hovered: boolean }) {
  const glow = hovered ? 2.2 : 1.15;
  const fencePosts = useMemo(() => [-3.2, -1.6, 0, 1.6, 3.2], []);

  return (
    <group>
      {/* Main house body */}
      <mesh position={[0, 2.4, 0]}>
        <boxGeometry args={[7.6, 4.8, 7.6]} />
        <meshStandardMaterial color="#3b2f4a" roughness={0.75} />
      </mesh>

      {/* Pitched roof */}
      <mesh position={[0, 6.2, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[6.1, 3.2, 4]} />
        <meshStandardMaterial color="#7c2d12" roughness={0.65} />
      </mesh>

      {/* Chimney */}
      <mesh position={[-2.1, 6.9, -1.8]}>
        <boxGeometry args={[0.9, 2.2, 0.9]} />
        <meshStandardMaterial color="#57534e" roughness={0.8} />
      </mesh>

      {/* Street-facing porch (+X side) */}
      <mesh position={[4.2, 0.25, 0]}>
        <boxGeometry args={[1.6, 0.5, 4.6]} />
        <meshStandardMaterial color="#78350f" roughness={0.8} />
      </mesh>
      <mesh position={[4.8, 1.8, -1.9]}>
        <cylinderGeometry args={[0.1, 0.1, 3.1, 8]} />
        <meshStandardMaterial color="#f5f5f4" />
      </mesh>
      <mesh position={[4.8, 1.8, 1.9]}>
        <cylinderGeometry args={[0.1, 0.1, 3.1, 8]} />
        <meshStandardMaterial color="#f5f5f4" />
      </mesh>
      <mesh position={[4.2, 3.35, 0]}>
        <boxGeometry args={[1.8, 0.25, 4.8]} />
        <meshStandardMaterial color="#9a3412" />
      </mesh>

      {/* Front Door */}
      <mesh position={[3.85, 1.5, 0]}>
        <boxGeometry args={[0.16, 2.4, 1.3]} />
        <meshStandardMaterial
          color="#f59e0b"
          emissive="#f59e0b"
          emissiveIntensity={hovered ? 1.5 : 0.45}
          toneMapped={false}
        />
      </mesh>

      {/* Warm glowing windows */}
      {[-2.1, 2.1].map((zOff) => (
        <mesh key={zOff} position={[3.84, 2.8, zOff]}>
          <boxGeometry args={[0.12, 1.2, 1.2]} />
          <meshStandardMaterial
            color="#fde68a"
            emissive="#fbbf24"
            emissiveIntensity={glow}
            toneMapped={false}
          />
        </mesh>
      ))}
      <mesh position={[0, 2.9, 3.84]}>
        <boxGeometry args={[1.4, 1.2, 0.12]} />
        <meshStandardMaterial
          color="#fde68a"
          emissive="#fbbf24"
          emissiveIntensity={glow}
          toneMapped={false}
        />
      </mesh>

      {/* Picket fence */}
      {fencePosts.map((z) => (
        <mesh key={z} position={[4.9, 0.55, z]}>
          <boxGeometry args={[0.12, 1.1, 0.2]} />
          <meshStandardMaterial color="#e7e5e4" />
        </mesh>
      ))}
    </group>
  );
}

function ProjectsHubBuilding({ hovered }: { hovered: boolean }) {
  const cyanIntensity = hovered ? 2.6 : 1.35;

  return (
    <group>
      {/* Steel & glass lab core */}
      <mesh position={[0, 3.3, 0]}>
        <boxGeometry args={[8.2, 6.6, 8.2]} />
        <meshStandardMaterial
          color="#0f172a"
          metalness={0.75}
          roughness={0.2}
        />
      </mesh>

      {/* Glass facade bands */}
      <mesh position={[-4.15, 3.5, 0]}>
        <boxGeometry args={[0.1, 4.4, 6.6]} />
        <meshStandardMaterial
          color="#083344"
          emissive="#06b6d4"
          emissiveIntensity={hovered ? 0.9 : 0.35}
          metalness={0.5}
          roughness={0.15}
        />
      </mesh>

      {/* Neon cyan roof & base trim */}
      <mesh position={[0, 6.72, 0]}>
        <boxGeometry args={[8.5, 0.22, 8.5]} />
        <meshStandardMaterial
          color="#67e8f9"
          emissive="#22d3ee"
          emissiveIntensity={cyanIntensity}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, 0.15, 0]}>
        <boxGeometry args={[8.4, 0.2, 8.4]} />
        <meshStandardMaterial
          color="#67e8f9"
          emissive="#22d3ee"
          emissiveIntensity={cyanIntensity * 0.7}
          toneMapped={false}
        />
      </mesh>

      {/* Rooftop dish / antenna */}
      <mesh position={[1.4, 7.6, -1.2]}>
        <cylinderGeometry args={[0.12, 0.18, 1.8, 8]} />
        <meshStandardMaterial color="#64748b" metalness={0.8} />
      </mesh>
      <mesh position={[1.4, 8.5, -1.2]} rotation={[0.45, 0, 0.35]}>
        <coneGeometry args={[1.2, 0.7, 16, 1, true]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.8} side={2} />
      </mesh>

      {/* Holographic ring above street-facing entrance (-X side) */}
      <mesh position={[-4.4, 3.6, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[1.15, 0.08, 12, 32]} />
        <meshStandardMaterial
          color="#a5f3fc"
          emissive="#22d3ee"
          emissiveIntensity={cyanIntensity}
          toneMapped={false}
        />
      </mesh>

      {/* Entrance glass door */}
      <mesh position={[-4.16, 1.4, 0]}>
        <boxGeometry args={[0.14, 2.5, 1.8]} />
        <meshStandardMaterial
          color="#22d3ee"
          emissive="#06b6d4"
          emissiveIntensity={hovered ? 1.8 : 0.9}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

function ExperienceTowerBuilding({ hovered }: { hovered: boolean }) {
  const glow = hovered ? 2.4 : 1.25;
  const floors = useMemo(() => [2.5, 5, 7.5, 10, 12.5, 15], []);
  const cols = useMemo(() => [-2.2, 0, 2.2], []);

  return (
    <group>
      {/* Tall corporate tower (~18m) */}
      <mesh position={[0, 8.8, 0]}>
        <boxGeometry args={[7.8, 17.6, 7.8]} />
        <meshStandardMaterial color="#1e1b4b" metalness={0.65} roughness={0.3} />
      </mesh>

      {/* Crown */}
      <mesh position={[0, 17.85, 0]}>
        <boxGeometry args={[6.4, 0.6, 6.4]} />
        <meshStandardMaterial color="#312e81" metalness={0.7} />
      </mesh>

      {/* Rooftop beacon */}
      <mesh position={[0, 18.8, 0]}>
        <cylinderGeometry args={[0.12, 0.25, 1.5, 10]} />
        <meshStandardMaterial color="#4f46e5" />
      </mesh>
      <mesh position={[0, 19.65, 0]}>
        <sphereGeometry args={[0.35, 12, 12]} />
        <meshStandardMaterial
          color="#a5b4fc"
          emissive="#818cf8"
          emissiveIntensity={glow * 1.2}
          toneMapped={false}
        />
      </mesh>

      {/* Stacked window grid on street-facing +X facade */}
      {floors.map((y, fi) =>
        cols.map((z, ci) => {
          const lit = (fi + ci) % 2 === 0 || hovered;
          return (
            <mesh key={`${y}-${z}`} position={[3.94, y, z]}>
              <boxGeometry args={[0.08, 1.2, 1.4]} />
              <meshStandardMaterial
                color={lit ? '#c7d2fe' : '#1e293b'}
                emissive={lit ? '#6366f1' : '#000000'}
                emissiveIntensity={lit ? glow : 0}
                toneMapped={false}
              />
            </mesh>
          );
        })
      )}

      {/* Lobby entrance */}
      <mesh position={[3.95, 1.4, 0]}>
        <boxGeometry args={[0.18, 2.6, 2.0]} />
        <meshStandardMaterial
          color="#818cf8"
          emissive="#6366f1"
          emissiveIntensity={hovered ? 1.8 : 0.85}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

function SkillsLabBuilding({ hovered }: { hovered: boolean }) {
  const glow = hovered ? 2.6 : 1.3;
  const gridY = useMemo(() => [1.8, 3.6, 5.4], []);

  return (
    <group>
      {/* Dark academy shell */}
      <mesh position={[0, 3.6, 0]}>
        <boxGeometry args={[8.2, 7.2, 8.2]} />
        <meshStandardMaterial color="#18181b" metalness={0.55} roughness={0.35} />
      </mesh>

      {/* Magenta cyber grid strips */}
      {gridY.map((y) => (
        <mesh key={y} position={[-4.14, y, 0]}>
          <boxGeometry args={[0.08, 0.14, 7.8]} />
          <meshStandardMaterial
            color="#f0abfc"
            emissive="#e879f9"
            emissiveIntensity={glow}
            toneMapped={false}
          />
        </mesh>
      ))}

      {/* Server-rack style vertical windows */}
      {[-2.2, 2.2].map((z) => (
        <mesh key={z} position={[-4.14, 3.8, z]}>
          <boxGeometry args={[0.1, 4.2, 1.1]} />
          <meshStandardMaterial
            color="#a21caf"
            emissive="#d946ef"
            emissiveIntensity={hovered ? 1.8 : 0.8}
            toneMapped={false}
          />
        </mesh>
      ))}

      {/* Satellite array on roof */}
      {[-1.8, 1.8].map((z) => (
        <group key={z} position={[0.5, 7.7, z]}>
          <mesh>
            <cylinderGeometry args={[0.08, 0.08, 1.1, 8]} />
            <meshStandardMaterial color="#52525b" />
          </mesh>
          <mesh position={[0, 0.75, 0]} rotation={[0.3, 0, 0.3]}>
            <torusGeometry args={[0.55, 0.06, 8, 20]} />
            <meshStandardMaterial
              color="#f0abfc"
              emissive="#e879f9"
              emissiveIntensity={glow}
              toneMapped={false}
            />
          </mesh>
        </group>
      ))}

      {/* Entrance */}
      <mesh position={[-4.16, 1.4, 0]}>
        <boxGeometry args={[0.14, 2.5, 1.7]} />
        <meshStandardMaterial
          color="#f0abfc"
          emissive="#e879f9"
          emissiveIntensity={hovered ? 2.0 : 1.0}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

function ContactHubBuilding({ hovered }: { hovered: boolean }) {
  const glow = hovered ? 2.3 : 1.2;

  return (
    <group>
      {/* Post office / cafe body */}
      <mesh position={[0, 2.3, 0]}>
        <boxGeometry args={[7.6, 4.6, 7.6]} />
        <meshStandardMaterial color="#1f2937" roughness={0.65} />
      </mesh>

      {/* Roof parapet */}
      <mesh position={[0, 4.8, 0]}>
        <boxGeometry args={[8.0, 0.45, 8.0]} />
        <meshStandardMaterial
          color="#34d399"
          emissive="#10b981"
          emissiveIntensity={hovered ? 1.8 : 0.85}
          toneMapped={false}
        />
      </mesh>

      {/* Striped canopy / awning facing +X street */}
      <mesh position={[4.5, 3.0, 0]} rotation={[0, 0, -0.25]}>
        <boxGeometry args={[1.9, 0.16, 6.2]} />
        <meshStandardMaterial color="#059669" />
      </mesh>
      {[-2.0, 0, 2.0].map((z) => (
        <mesh key={z} position={[4.55, 3.08, z]} rotation={[0, 0, -0.25]}>
          <boxGeometry args={[1.92, 0.08, 0.65]} />
          <meshStandardMaterial color="#ecfdf5" />
        </mesh>
      ))}

      {/* Mailbox */}
      <group position={[4.8, 0.7, -2.5]}>
        <mesh>
          <boxGeometry args={[0.55, 1.3, 0.55]} />
          <meshStandardMaterial color="#2563eb" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.75, 0]}>
          <cylinderGeometry args={[0.28, 0.28, 0.55, 12]} />
          <meshStandardMaterial color="#1d4ed8" />
        </mesh>
      </group>

      {/* Outdoor cafe tables */}
      {[2.1, 3.2].map((z) => (
        <group key={z} position={[4.8, 0, z]}>
          <mesh position={[0, 0.42, 0]}>
            <cylinderGeometry args={[0.06, 0.06, 0.82, 8]} />
            <meshStandardMaterial color="#9ca3af" />
          </mesh>
          <mesh position={[0, 0.84, 0]}>
            <cylinderGeometry args={[0.52, 0.52, 0.08, 14]} />
            <meshStandardMaterial color="#d97706" />
          </mesh>
        </group>
      ))}

      {/* Glowing cafe windows & door */}
      <mesh position={[3.84, 1.4, 0]}>
        <boxGeometry args={[0.14, 2.4, 1.4]} />
        <meshStandardMaterial
          color="#6ee7b7"
          emissive="#10b981"
          emissiveIntensity={glow}
          toneMapped={false}
        />
      </mesh>
      {[-2.1, 2.1].map((z) => (
        <mesh key={z} position={[3.84, 2.0, z]}>
          <boxGeometry args={[0.12, 1.2, 1.3]} />
          <meshStandardMaterial
            color="#a7f3d0"
            emissive="#34d399"
            emissiveIntensity={glow}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

function BuildingArtwork({ id, hovered }: { id: BuildingId; hovered: boolean }) {
  switch (id) {
    case 'home-info':
      return <HomeInfoBuilding hovered={hovered} />;
    case 'projects-hub':
      return <ProjectsHubBuilding hovered={hovered} />;
    case 'experience-tower':
      return <ExperienceTowerBuilding hovered={hovered} />;
    case 'skills-lab':
      return <SkillsLabBuilding hovered={hovered} />;
    case 'contact-hub':
      return <ContactHubBuilding hovered={hovered} />;
  }
}

export function Buildings() {
  const hoveredBuildingId = useWorldStore((s) => s.hoveredBuildingId);
  const setHoveredBuilding = useWorldStore((s) => s.setHoveredBuilding);
  const walkToBuilding = useWorldStore((s) => s.walkToBuilding);

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  return (
    <group>
      {BUILDINGS.map((config) => {
        const isHovered = hoveredBuildingId === config.id;
        return (
          <BuildingShell
            key={config.id}
            config={config}
            hovered={isHovered}
            onHover={(hover) =>
              setHoveredBuilding(hover ? config.id : null)
            }
            onSelect={() => walkToBuilding(config.id)}
          >
            <BuildingArtwork id={config.id} hovered={isHovered} />
          </BuildingShell>
        );
      })}
    </group>
  );
}
