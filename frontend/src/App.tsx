import { Canvas } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { ChatDrawer } from './components/AiCompanion';
import { Hud } from './components/Hud';
import { InteriorRoom } from './components/InteriorRoom';
import { LoadingOverlay } from './components/LoadingOverlay';
import { ReaderView } from './components/ReaderView';
import { StationModal } from './components/StationModal';
import { StreetWorld } from './components/StreetWorld';
import { TouchControls } from './components/TouchControls';
import { useReducedMotion } from './lib/useReducedMotion';
import { supportsWebGL } from './lib/webgl';
import { useWorldStore } from './store/useWorldStore';

export function App() {
  const scene = useWorldStore((s) => s.scene);
  const readerMode = useWorldStore((s) => s.readerMode);
  const setReaderMode = useWorldStore((s) => s.setReaderMode);

  const reducedMotion = useReducedMotion();
  const initializedRef = useRef(false);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    if (reducedMotion || !supportsWebGL()) {
      setReaderMode(true);
    }
  }, [reducedMotion, setReaderMode]);

  if (readerMode) {
    return <ReaderView />;
  }

  return (
    <div className="relative w-full h-screen overflow-hidden bg-slate-950 select-none">
      <Canvas
        dpr={[1, 2]}
        shadows={false}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        camera={{ fov: 52, near: 0.1, far: 160, position: [0, 5, 36] }}
      >
        {scene === 'street' ? <StreetWorld /> : <InteriorRoom />}
      </Canvas>

      <Hud />
      <TouchControls />
      <LoadingOverlay />
      <StationModal />
      <ChatDrawer />
    </div>
  );
}

export default App;
