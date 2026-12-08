import { useAnimations, useGLTF } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import {
  Component,
  type ReactNode,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { characterInput } from '../lib/characterInput';
import { useReducedMotion } from '../lib/useReducedMotion';
import { useWorldStore } from '../store/useWorldStore';

interface CharacterProps {
  mode: 'street' | 'interior';
}

interface ErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class ModelErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) return this.props.fallback;
    return this.props.children;
  }
}

function shortestAngleLerp(current: number, target: number, alpha: number): number {
  let diff = ((target - current + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * alpha;
}

function ProceduralHumanoid({
  isMovingRef,
  speedRatioRef,
  reducedMotion,
}: {
  isMovingRef: React.MutableRefObject<boolean>;
  speedRatioRef: React.MutableRefObject<number>;
  reducedMotion: boolean;
}) {
  const bodyRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const phaseRef = useRef(0);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const moving = isMovingRef.current;
    const ratio = speedRatioRef.current;

    if (reducedMotion) {
      if (leftArmRef.current) leftArmRef.current.rotation.x = 0;
      if (rightArmRef.current) rightArmRef.current.rotation.x = 0;
      if (leftLegRef.current) leftLegRef.current.rotation.x = 0;
      if (rightLegRef.current) rightLegRef.current.rotation.x = 0;
      if (bodyRef.current) bodyRef.current.position.y = 0;
      return;
    }

    if (moving) {
      phaseRef.current += dt * 9.5 * Math.max(0.45, ratio);
      const swing = Math.sin(phaseRef.current) * 0.65 * Math.min(1, ratio);
      if (leftArmRef.current) leftArmRef.current.rotation.x = swing;
      if (rightArmRef.current) rightArmRef.current.rotation.x = -swing;
      if (leftLegRef.current) leftLegRef.current.rotation.x = -swing * 1.1;
      if (rightLegRef.current) rightLegRef.current.rotation.x = swing * 1.1;
      if (bodyRef.current) {
        bodyRef.current.position.y = Math.abs(Math.sin(phaseRef.current)) * 0.06;
      }
    } else {
      phaseRef.current += dt * 2.2;
      const damp = 1 - Math.exp(-10 * dt);
      if (leftArmRef.current) leftArmRef.current.rotation.x *= 1 - damp;
      if (rightArmRef.current) rightArmRef.current.rotation.x *= 1 - damp;
      if (leftLegRef.current) leftLegRef.current.rotation.x *= 1 - damp;
      if (rightLegRef.current) rightLegRef.current.rotation.x *= 1 - damp;
      if (bodyRef.current) {
        bodyRef.current.position.y = Math.sin(phaseRef.current) * 0.02;
      }
    }
  });

  return (
    <group ref={bodyRef}>
      {/* Torso */}
      <mesh position={[0, 1.05, 0]}>
        <boxGeometry args={[0.52, 0.66, 0.28]} />
        <meshStandardMaterial color="#0284c7" roughness={0.45} />
      </mesh>
      {/* Jacket accent stripe */}
      <mesh position={[0, 1.05, 0.145]}>
        <boxGeometry args={[0.14, 0.56, 0.02]} />
        <meshStandardMaterial
          color="#67e8f9"
          emissive="#22d3ee"
          emissiveIntensity={1.15}
          toneMapped={false}
        />
      </mesh>

      {/* Head */}
      <mesh position={[0, 1.62, 0]}>
        <boxGeometry args={[0.36, 0.36, 0.36]} />
        <meshStandardMaterial color="#fde68a" roughness={0.6} />
      </mesh>
      {/* Visor */}
      <mesh position={[0, 1.64, 0.185]}>
        <boxGeometry args={[0.28, 0.1, 0.02]} />
        <meshStandardMaterial
          color="#a5f3fc"
          emissive="#06b6d4"
          emissiveIntensity={1.2}
          toneMapped={false}
        />
      </mesh>

      {/* Left Arm (pivoted at shoulder) */}
      <group ref={leftArmRef} position={[-0.36, 1.32, 0]}>
        <mesh position={[0, -0.26, 0]}>
          <boxGeometry args={[0.16, 0.56, 0.18]} />
          <meshStandardMaterial color="#38bdf8" roughness={0.5} />
        </mesh>
      </group>

      {/* Right Arm */}
      <group ref={rightArmRef} position={[0.36, 1.32, 0]}>
        <mesh position={[0, -0.26, 0]}>
          <boxGeometry args={[0.16, 0.56, 0.18]} />
          <meshStandardMaterial color="#38bdf8" roughness={0.5} />
        </mesh>
      </group>

      {/* Left Leg (pivoted at hip) */}
      <group ref={leftLegRef} position={[-0.14, 0.72, 0]}>
        <mesh position={[0, -0.34, 0]}>
          <boxGeometry args={[0.2, 0.68, 0.22]} />
          <meshStandardMaterial color="#1e293b" roughness={0.7} />
        </mesh>
      </group>

      {/* Right Leg */}
      <group ref={rightLegRef} position={[0.14, 0.72, 0]}>
        <mesh position={[0, -0.34, 0]}>
          <boxGeometry args={[0.2, 0.68, 0.22]} />
          <meshStandardMaterial color="#1e293b" roughness={0.7} />
        </mesh>
      </group>
    </group>
  );
}

function GLTFCharacter({
  isMovingRef,
}: {
  isMovingRef: React.MutableRefObject<boolean>;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const gltf = useGLTF('/models/character.glb');
  const { actions } = useAnimations(gltf.animations, groupRef);

  const { walkName, idleName } = useMemo(() => {
    const names = Object.keys(actions);
    const walk =
      names.find((n) => n.toLowerCase().includes('walk')) ?? names[0] ?? null;
    const idle =
      names.find((n) => n.toLowerCase().includes('idle')) ?? names[0] ?? null;
    return { walkName: walk, idleName: idle };
  }, [actions]);

  const currentClipRef = useRef<string | null>(null);

  useFrame(() => {
    const targetClip = isMovingRef.current ? walkName : idleName;
    if (!targetClip || targetClip === currentClipRef.current) return;
    if (currentClipRef.current && actions[currentClipRef.current]) {
      actions[currentClipRef.current]?.fadeOut(0.2);
    }
    actions[targetClip]?.reset().fadeIn(0.2).play();
    currentClipRef.current = targetClip;
  });

  return (
    <group ref={groupRef}>
      <primitive object={gltf.scene} />
    </group>
  );
}

export function Character({ mode }: CharacterProps) {
  const { camera } = useThree();
  const reducedMotion = useReducedMotion();

  const groupRef = useRef<THREE.Group>(null);
  const posRef = useRef<THREE.Vector3>(new THREE.Vector3(0, 0, 26));
  const yawRef = useRef<number>(Math.PI);
  const isMovingRef = useRef<boolean>(false);
  const speedRatioRef = useRef<number>(0);
  const waypointIndexRef = useRef<number>(0);
  const lastWalkPathRef = useRef<[number, number, number][] | null>(null);
  const lastSyncTimeRef = useRef<number>(0);
  const wasMovingRef = useRef<boolean>(false);

  const [hasCustomGlb, setHasCustomGlb] = useState(false);

  const activeBuildingId = useWorldStore((s) => s.activeBuildingId);
  const openStationId = useWorldStore((s) => s.openStationId);
  const chatOpen = useWorldStore((s) => s.chatOpen);

  // Check optional custom GLB once on mount without letting Vite SPA HTML fallback trigger useGLTF
  useEffect(() => {
    const controller = new AbortController();
    fetch('/models/character.glb', { method: 'HEAD', signal: controller.signal })
      .then((res) => {
        const ct = res.headers.get('content-type') ?? '';
        if (res.ok && !ct.toLowerCase().includes('text/html')) {
          setHasCustomGlb(true);
        }
      })
      .catch(() => {
        // Silent fallback to procedural character
      });
    return () => controller.abort();
  }, []);

  // Re-seed character position & snap camera whenever scene or room changes
  useEffect(() => {
    const storePos = useWorldStore.getState().characterPos;
    posRef.current.set(storePos[0], storePos[1], storePos[2]);
    yawRef.current = Math.PI; // face toward -Z (down the street / into the room)
    waypointIndexRef.current = 0;
    lastWalkPathRef.current = useWorldStore.getState().walkPath;

    if (groupRef.current) {
      groupRef.current.position.copy(posRef.current);
      groupRef.current.rotation.y = yawRef.current;
    }

    if (mode === 'street') {
      camera.position.set(storePos[0], storePos[1] + 5, storePos[2] + 10);
      camera.lookAt(storePos[0], storePos[1] + 1.5, storePos[2]);
    } else {
      camera.position.set(
        Math.max(-5, Math.min(5, storePos[0])),
        3.4,
        Math.min(5.2, storePos[2] + 5.2)
      );
      camera.lookAt(storePos[0], 1.1, storePos[2]);
    }
  }, [mode, activeBuildingId, camera]);

  // Keyboard bindings (WASD / Arrow keys)
  useEffect(() => {
    const setKey = (code: string, pressed: boolean) => {
      switch (code) {
        case 'KeyW':
        case 'ArrowUp':
          characterInput.forward = pressed;
          break;
        case 'KeyS':
        case 'ArrowDown':
          characterInput.backward = pressed;
          break;
        case 'KeyA':
        case 'ArrowLeft':
          characterInput.left = pressed;
          break;
        case 'KeyD':
        case 'ArrowRight':
          characterInput.right = pressed;
          break;
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (isTyping || openStationId) return;

      if (
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight'
      ) {
        if (!chatOpen) {
          e.preventDefault();
        }
      }

      if (
        e.code === 'KeyW' ||
        e.code === 'KeyA' ||
        e.code === 'KeyS' ||
        e.code === 'KeyD' ||
        e.code.startsWith('Arrow')
      ) {
        setKey(e.code, true);
        if (useWorldStore.getState().walkPath) {
          useWorldStore.getState().cancelWalk();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      setKey(e.code, false);
    };

    const onBlur = () => {
      characterInput.forward = false;
      characterInput.backward = false;
      characterInput.left = false;
      characterInput.right = false;
      characterInput.joyX = 0;
      characterInput.joyZ = 0;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      onBlur();
    };
  }, [openStationId, chatOpen]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const store = useWorldStore.getState();

    // Detect newly assigned walkPath
    if (store.walkPath !== lastWalkPathRef.current) {
      lastWalkPathRef.current = store.walkPath;
      waypointIndexRef.current = 0;
    }

    let moveX =
      (characterInput.right ? 1 : 0) -
      (characterInput.left ? 1 : 0) +
      characterInput.joyX;
    let moveZ =
      (characterInput.backward ? 1 : 0) -
      (characterInput.forward ? 1 : 0) +
      characterInput.joyZ;

    const hasManualInput = Math.hypot(moveX, moveZ) > 0.08;
    let moving = false;
    let speedRatio = 0;

    if (hasManualInput && !store.openStationId) {
      const len = Math.hypot(moveX, moveZ);
      moveX /= len;
      moveZ /= len;
      const maxSpeed = mode === 'street' ? 5.6 : 3.6;
      posRef.current.x += moveX * maxSpeed * dt;
      posRef.current.z += moveZ * maxSpeed * dt;

      const targetYaw = Math.atan2(moveX, moveZ);
      yawRef.current = reducedMotion
        ? targetYaw
        : shortestAngleLerp(yawRef.current, targetYaw, 1 - Math.exp(-12 * dt));
      moving = true;
      speedRatio = 1;
    } else if (store.walkPath && store.walkPath.length > 0) {
      const wpIdx = Math.min(
        waypointIndexRef.current,
        store.walkPath.length - 1
      );
      const wp = store.walkPath[wpIdx];
      const dx = wp[0] - posRef.current.x;
      const dz = wp[2] - posRef.current.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.35) {
        if (wpIdx < store.walkPath.length - 1) {
          waypointIndexRef.current = wpIdx + 1;
          moving = true;
          speedRatio = 0.7;
        } else {
          // Arrived at final destination
          const target = store.walkTarget;
          posRef.current.set(wp[0], 0, wp[2]);
          store.setCharacterPos([wp[0], 0, wp[2]]);
          if (target?.kind === 'building') {
            store.enterBuilding(target.id);
            return;
          }
          if (target?.kind === 'station') {
            store.openStation(target.id);
          } else {
            store.cancelWalk();
          }
          moving = false;
          speedRatio = 0;
        }
      } else {
        const baseSpeed = mode === 'street' ? 4.6 : 3.4;
        const isLast = wpIdx === store.walkPath.length - 1;
        const ease = isLast && dist < 1.2 ? Math.max(0.4, dist / 1.2) : 1;
        const step = Math.min(dist, baseSpeed * ease * dt);
        posRef.current.x += (dx / dist) * step;
        posRef.current.z += (dz / dist) * step;

        const targetYaw = Math.atan2(dx, dz);
        yawRef.current = reducedMotion
          ? targetYaw
          : shortestAngleLerp(yawRef.current, targetYaw, 1 - Math.exp(-10 * dt));
        moving = true;
        speedRatio = ease;
      }
    }

    // Clamp inside world bounds
    if (mode === 'street') {
      posRef.current.x = Math.max(-6, Math.min(6, posRef.current.x));
      posRef.current.z = Math.max(-32, Math.min(32, posRef.current.z));
    } else {
      posRef.current.x = Math.max(-5.1, Math.min(5.1, posRef.current.x));
      posRef.current.z = Math.max(-5.1, Math.min(5.1, posRef.current.z));
    }

    isMovingRef.current = moving;
    speedRatioRef.current = speedRatio;

    if (groupRef.current) {
      groupRef.current.position.copy(posRef.current);
      groupRef.current.rotation.y = yawRef.current;
    }

    // Low-frequency store sync (~150 ms) or on stop
    const elapsed = state.clock.elapsedTime;
    if (
      (moving && elapsed - lastSyncTimeRef.current >= 0.15) ||
      (!moving && wasMovingRef.current)
    ) {
      lastSyncTimeRef.current = elapsed;
      store.setCharacterPos([
        posRef.current.x,
        posRef.current.y,
        posRef.current.z,
      ]);
    }
    wasMovingRef.current = moving;

    // Chase camera
    const desiredCam = new THREE.Vector3();
    const lookTarget = new THREE.Vector3();

    if (mode === 'street') {
      desiredCam.set(
        posRef.current.x * 0.7,
        posRef.current.y + 5,
        posRef.current.z + 10
      );
      lookTarget.set(posRef.current.x, posRef.current.y + 1.5, posRef.current.z);
    } else {
      desiredCam.set(
        Math.max(-5.0, Math.min(5.0, posRef.current.x * 0.65)),
        3.4,
        Math.max(-4.6, Math.min(5.3, posRef.current.z + 5.2))
      );
      lookTarget.set(posRef.current.x, 1.1, posRef.current.z - 0.5);
    }

    if (reducedMotion) {
      camera.position.copy(desiredCam);
    } else {
      camera.position.lerp(desiredCam, 1 - Math.exp(-4 * dt));
    }
    camera.lookAt(lookTarget);
  });

  const proceduralFallback = (
    <ProceduralHumanoid
      isMovingRef={isMovingRef}
      speedRatioRef={speedRatioRef}
      reducedMotion={reducedMotion}
    />
  );

  return (
    <group ref={groupRef}>
      {hasCustomGlb ? (
        <ModelErrorBoundary fallback={proceduralFallback}>
          <Suspense fallback={proceduralFallback}>
            <GLTFCharacter isMovingRef={isMovingRef} />
          </Suspense>
        </ModelErrorBoundary>
      ) : (
        proceduralFallback
      )}
    </group>
  );
}
