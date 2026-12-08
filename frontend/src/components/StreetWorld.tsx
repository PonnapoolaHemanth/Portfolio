import { Stars } from '@react-three/drei';
import { Bloom, EffectComposer } from '@react-three/postprocessing';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { CompanionOrb } from './AiCompanion';
import { Buildings } from './Buildings';
import { Character } from './Character';

function InstancedTrees() {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const crownRef = useRef<THREE.InstancedMesh>(null);

  const positions = useMemo<[number, number, number][]>(() => {
    const pts: [number, number, number][] = [];
    for (let z = -30, idx = 0; z <= 30; z += 7, idx++) {
      const side = idx % 2 === 0 ? -6.9 : 6.9;
      // Leave clear entry gaps right in front of doors
      if (Math.abs(z - 22) < 2.2 || Math.abs(z - 10) < 2.2 || Math.abs(z + 4) < 2.2 || Math.abs(z + 16) < 2.2 || Math.abs(z + 27) < 2.2) {
        pts.push([-side, 0, z]);
      } else {
        pts.push([side, 0, z]);
      }
    }
    return pts;
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    positions.forEach(([x, y, z], i) => {
      if (trunkRef.current) {
        dummy.position.set(x, y + 1.0, z);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        trunkRef.current.setMatrixAt(i, dummy.matrix);
      }
      if (crownRef.current) {
        dummy.position.set(x, y + 2.7, z);
        dummy.scale.set(1, 1.15, 1);
        dummy.updateMatrix();
        crownRef.current.setMatrixAt(i, dummy.matrix);
      }
    });
    if (trunkRef.current) trunkRef.current.instanceMatrix.needsUpdate = true;
    if (crownRef.current) crownRef.current.instanceMatrix.needsUpdate = true;
  }, [positions]);

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, positions.length]}>
        <cylinderGeometry args={[0.18, 0.24, 2.0, 8]} />
        <meshStandardMaterial color="#5c4033" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={crownRef} args={[undefined, undefined, positions.length]}>
        <dodecahedronGeometry args={[1.15, 1]} />
        <meshStandardMaterial color="#166534" roughness={0.8} />
      </instancedMesh>
    </group>
  );
}

function InstancedStreetlights() {
  const poleRef = useRef<THREE.InstancedMesh>(null);
  const armRef = useRef<THREE.InstancedMesh>(null);
  const bulbRef = useRef<THREE.InstancedMesh>(null);

  const lamps = useMemo(() => {
    const list: { x: number; z: number; dir: number }[] = [];
    for (let z = -27; z <= 27; z += 9) {
      list.push({ x: -4.4, z, dir: 1 });
      list.push({ x: 4.4, z, dir: -1 });
    }
    return list;
  }, []);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    lamps.forEach((l, i) => {
      if (poleRef.current) {
        dummy.position.set(l.x, 2.5, l.z);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        poleRef.current.setMatrixAt(i, dummy.matrix);
      }
      if (armRef.current) {
        dummy.position.set(l.x + l.dir * 0.45, 4.9, l.z);
        dummy.rotation.set(0, 0, Math.PI / 2);
        dummy.updateMatrix();
        armRef.current.setMatrixAt(i, dummy.matrix);
      }
      if (bulbRef.current) {
        dummy.position.set(l.x + l.dir * 0.85, 4.78, l.z);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        bulbRef.current.setMatrixAt(i, dummy.matrix);
      }
    });
    if (poleRef.current) poleRef.current.instanceMatrix.needsUpdate = true;
    if (armRef.current) armRef.current.instanceMatrix.needsUpdate = true;
    if (bulbRef.current) bulbRef.current.instanceMatrix.needsUpdate = true;
  }, [lamps]);

  return (
    <group>
      <instancedMesh ref={poleRef} args={[undefined, undefined, lamps.length]}>
        <cylinderGeometry args={[0.08, 0.11, 5.0, 8]} />
        <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
      </instancedMesh>
      <instancedMesh ref={armRef} args={[undefined, undefined, lamps.length]}>
        <cylinderGeometry args={[0.05, 0.05, 1.0, 6]} />
        <meshStandardMaterial color="#475569" metalness={0.7} />
      </instancedMesh>
      <instancedMesh ref={bulbRef} args={[undefined, undefined, lamps.length]}>
        <sphereGeometry args={[0.18, 10, 10]} />
        <meshStandardMaterial
          color="#fef08a"
          emissive="#fde047"
          emissiveIntensity={2.2}
          toneMapped={false}
        />
      </instancedMesh>
    </group>
  );
}

export function StreetWorld() {
  const dashes = useMemo(() => {
    const arr: number[] = [];
    for (let z = -32; z <= 32; z += 4) arr.push(z);
    return arr;
  }, []);

  const crosswalks = useMemo(() => [12, -9, -19], []);
  const stripes = useMemo(() => [-3, -1.8, -0.6, 0.6, 1.8, 3], []);

  return (
    <>
      <color attach="background" args={['#1b1038']} />
      <fog attach="fog" args={['#1b1038', 18, 62]} />

      <Stars radius={75} depth={35} count={1400} factor={3.2} saturation={0.3} fade />

      {/* Dusk sky gradient sphere */}
      <mesh>
        <sphereGeometry args={[90, 24, 16]} />
        <meshBasicMaterial color="#1b1038" side={THREE.BackSide} />
      </mesh>

      {/* Scene Lights (kept sparse for smooth performance) */}
      <ambientLight intensity={0.45} color="#818cf8" />
      <directionalLight position={[18, 28, 14]} intensity={1.1} color="#fdba74" />
      <pointLight position={[0, 6, 20]} intensity={18} distance={26} decay={2} color="#fde68a" />
      <pointLight position={[0, 6, 4]} intensity={16} distance={26} decay={2} color="#38bdf8" />
      <pointLight position={[0, 6, -12]} intensity={16} distance={26} decay={2} color="#c084fc" />
      <pointLight position={[0, 6, -26]} intensity={14} distance={24} decay={2} color="#34d399" />

      {/* Ground / grass lawn outside sidewalks */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.04, 0]}>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial color="#0f172a" roughness={0.95} />
      </mesh>

      {/* Road: x in [-4, 4], z in [-34, 34] */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[8, 68]} />
        <meshStandardMaterial color="#1e293b" roughness={0.85} />
      </mesh>

      {/* Sidewalks: x in [-6.5, -4] and [4, 6.5] */}
      <mesh position={[-5.25, 0.06, 0]}>
        <boxGeometry args={[2.5, 0.12, 68]} />
        <meshStandardMaterial color="#334155" roughness={0.8} />
      </mesh>
      <mesh position={[5.25, 0.06, 0]}>
        <boxGeometry args={[2.5, 0.12, 68]} />
        <meshStandardMaterial color="#334155" roughness={0.8} />
      </mesh>

      {/* Dashed road center line */}
      {dashes.map((z) => (
        <mesh key={z} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.015, z]}>
          <planeGeometry args={[0.18, 1.8]} />
          <meshStandardMaterial color="#facc15" roughness={0.6} />
        </mesh>
      ))}

      {/* Crosswalks at z = 12, -9, -19 */}
      {crosswalks.map((cz) =>
        stripes.map((sx) => (
          <mesh
            key={`${cz}-${sx}`}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[sx, 0.015, cz]}
          >
            <planeGeometry args={[0.55, 2.4]} />
            <meshStandardMaterial color="#e2e8f0" roughness={0.7} />
          </mesh>
        ))
      )}

      <InstancedTrees />
      <InstancedStreetlights />
      <Buildings />
      <Character mode="street" />
      <CompanionOrb />

      <EffectComposer multisampling={0}>
        <Bloom luminanceThreshold={1} intensity={0.9} mipmapBlur />
      </EffectComposer>
    </>
  );
}
