# Architecture reference

## Contents
1. Folder tree
2. Pinned versions and config
3. World layout and coordinates
4. Zustand store
5. Component specs (StreetWorld, Character, InteriorRoom, AiCompanion, StationModal, HUD, ReaderView)
6. Accessibility, mobile, performance

## 1. Folder tree

```
<project>/
├── start.sh
├── README.md
├── .gitignore
├── shared/
│   └── portfolio.json              # single source of truth
├── backend/
│   ├── main.py
│   ├── requirements.txt            # fastapi, uvicorn[standard], pydantic, openai
│   └── .env.example                # LLM_BASE_URL, LLM_API_KEY, LLM_MODEL
└── frontend/
    ├── package.json
    ├── index.html
    ├── vite.config.ts              # proxy /api -> http://localhost:8000, server.fs.allow ['..']
    ├── tsconfig.json
    ├── public/models/              # optional character.glb goes here (add a README.txt)
    └── src/
        ├── main.tsx
        ├── index.css               # @import "tailwindcss"; plus glass utility classes
        ├── App.tsx
        ├── types.ts
        ├── data/portfolioData.ts
        ├── store/useWorldStore.ts
        ├── lib/api.ts
        ├── lib/actions.ts
        ├── lib/useReducedMotion.ts
        ├── lib/webgl.ts            # supportsWebGL()
        └── components/
            ├── StreetWorld.tsx
            ├── Buildings.tsx       # five exterior components + signs
            ├── Character.tsx
            ├── InteriorRoom.tsx
            ├── AiCompanion.tsx     # CompanionOrb + ChatDrawer
            ├── StationModal.tsx
            ├── Hud.tsx
            ├── ReaderView.tsx
            ├── TouchControls.tsx
            └── LoadingOverlay.tsx
```

`Buildings.tsx` is an allowed addition to keep `StreetWorld.tsx` readable; `StreetWorld.tsx` must still be the file that composes the whole street scene.

## 2. Pinned versions and config

Use these majors; they are mutually compatible (R3F 9 needs React 19).

```json
"dependencies": {
  "react": "^19.0.0",
  "react-dom": "^19.0.0",
  "three": "^0.171.0",
  "@react-three/fiber": "^9.0.0",
  "@react-three/drei": "^10.0.0",
  "@react-three/postprocessing": "^3.0.0",
  "postprocessing": "^6.36.0",
  "zustand": "^5.0.0",
  "lucide-react": "^0.460.0"
},
"devDependencies": {
  "typescript": "~5.6.0",
  "vite": "^6.0.0",
  "@vitejs/plugin-react": "^4.3.0",
  "tailwindcss": "^4.0.0",
  "@tailwindcss/vite": "^4.0.0",
  "@types/react": "^19.0.0",
  "@types/react-dom": "^19.0.0",
  "@types/three": "^0.171.0"
}
```

Scripts: `dev`, `build` (`tsc -b && vite build`), `preview`. `tsconfig.json` needs `"resolveJsonModule": true`, `"jsx": "react-jsx"`, `"strict": true`, `"moduleResolution": "bundler"`.

Vite: plugins `[react(), tailwindcss()]`; `server: { port: 5173, proxy: { '/api': 'http://localhost:8000' }, fs: { allow: ['..'] } }` (the `fs.allow` is required so the frontend can import `../../shared/portfolio.json`).

## 3. World layout and coordinates

Street runs along the Z axis. Units are meters. Camera looks toward -Z.

- Road: x in [-4, 4], z in [-34, 34]. Dashed center line. Crosswalks (white stripes) at z = 12, -9, -19.
- Sidewalks: x in [-6.5, -4] and [4, 6.5]; curbs slightly raised.
- Trees: along sidewalk edges every ~7 m, alternating sides; instanced spheres on cylinders.
- Streetlights: every ~9 m both sides; emissive bulb material with `toneMapped={false}` and emissive intensity > 1 so Bloom picks it up; a few real `pointLight`s only (max ~4, near the camera) for performance.
- Sky: `<color attach="background">` deep indigo plus drei `<Sky>` or a large gradient sphere in cyber-twilight tones; `<fog attach="fog" args={['#1b1038', 18, 60]} />`; a few drei `<Stars>`.
- Post-processing: `<EffectComposer><Bloom luminanceThreshold={1} intensity={0.9} mipmapBlur /></EffectComposer>`; keep `multisampling={0}` for mobile.

Buildings (footprint ~9 x 9, door on the street-facing side):

| id | Side | Center (x, z) | Door point (x, z) | Exterior identity |
|---|---|---|---|---|
| `home-info` | left | (-11, 22) | (-6.2, 22) | Cozy residence: pitched roof, chimney, warm window glow, porch, picket fence |
| `projects-hub` | right | (11, 10) | (6.2, 10) | Innovation Lab: glass-and-steel, rooftop dish/antenna, neon cyan trim, holographic ring above entrance |
| `experience-tower` | left | (-11, -4) | (-6.2, -4) | Corporate tower: tall (~18 m), stacked window grid with lit floors, rooftop beacon |
| `skills-lab` | right | (11, -16) | (6.2, -16) | Cyber and Tech Academy: dark facade with magenta grid lines, server-rack windows, satellite array |
| `contact-hub` | left | (-11, -27) | (-6.2, -27) | Post Office / Cafe: awning, striped canopy, mailbox, outdoor cafe tables |

Each building: a `<group>` with `onPointerOver/Out` (set hover id, `document.body.style.cursor = 'pointer'`), `onClick` (calls `walkToBuilding(id)`), an emissive outline or brighter trim material when hovered, and a drei `<Html center distanceFactor={14} position={[x, topY + 1.5, z]} occlude={false}>` sign: glass pill with icon (lucide), title, subtitle. The sign is also clickable and keyboard-focusable (`<button>`).

## 4. Zustand store (`useWorldStore.ts`)

```ts
type Scene = 'street' | 'interior';
interface WorldState {
  scene: Scene;
  activeBuildingId: BuildingId | null;       // building whose interior is shown
  lastStreetBuildingId: BuildingId | null;   // where to place the character on exit
  hoveredBuildingId: BuildingId | null;
  walkPath: [number, number, number][] | null; // click-to-navigate waypoints (street) or station approach (interior)
  walkTarget: { kind: 'building'; id: BuildingId } | { kind: 'station'; id: string } | null;
  pendingStationId: string | null;           // open after entering/arriving
  openStationId: string | null;              // drives StationModal
  characterPos: [number, number, number];    // updated at low frequency (not every frame) for orb/HUD
  readerMode: boolean;
  chatOpen: boolean;
  messages: ChatMessage[];
  // actions
  walkToBuilding(id: BuildingId, opts?: { stationId?: string }): void;
  enterBuilding(id: BuildingId): void;
  exitBuilding(): void;
  focusStation(stationId: string): void;     // building lookup via STATION_TO_BUILDING, then walk + enter + open
  openStation(id: string | null): void;
  cancelWalk(): void;
  setReaderMode(v: boolean): void; toggleChat(): void; pushMessage(m: ChatMessage): void;
}
```

Rules: per-frame character position lives in a `useRef` inside `Character.tsx`, not in the store (avoid re-render storms). Only write `characterPos` when the character stops or every ~150 ms. Selectors must be granular (`useWorldStore(s => s.scene)`), never the whole store.

## 5. Component specs

### StreetWorld.tsx
Composes lights (ambient low-blue, one warm directional "dusk" light, a few point lights), sky, fog, road, sidewalks, crosswalks, trees, streetlights, the five buildings, `<Character />`, `<CompanionOrb />`, and the `EffectComposer`. Rendered inside the app's single `<Canvas>`; `App.tsx` switches between `<StreetWorld />` and `<InteriorRoom />` based on `scene`, so only one world is mounted at a time.

### Character.tsx
- Procedural humanoid: torso, head, two arms, two legs as groups pivoted at shoulder/hip; walk cycle = sinusoidal opposite-phase swing scaled by current speed, plus slight body bob; idle = subtle breathing.
- Optional model: on mount, `fetch('/models/character.glb', { method: 'HEAD' })`; only if `ok` and the content-type is not `text/html` (Vite's SPA fallback returns index.html for missing files) render a `GLTFCharacter` using `useGLTF` and `useAnimations` (map clips named like `Walk`/`Idle` if present). Otherwise render the procedural one. Wrap in `<Suspense>` and an error boundary that falls back to procedural.
- Input: WASD and arrow keys (`keydown/keyup` set held-key refs; ignore when focus is in an input/textarea). Move along the street, clamped to x in [-6, 6], z in [-32, 32]; turn smoothly toward movement direction (lerp the yaw using shortest angle).
- Click-to-navigate: when `walkPath` is set, follow waypoints at ~4.5 m/s with smooth turning and ease-out near the final point. Path for a building: current position -> (current x clamped to sidewalk or road, z) -> road lane x = 0 at current z -> (0, door z) -> door point. On arrival, call `enterBuilding(id)`. Any manual key press calls `cancelWalk()`.
- Camera: third-person chase; camera target = character position + (0, 5, 10), lerped (`1 - Math.exp(-4 * dt)`), `lookAt` character + (0, 1.5, 0). On street entry after exit, snap camera to avoid a long fly-through.
- Interior mode: same component, but bounds are the room, speed is lower, and `walkPath` is used for station approach; on arrival at a station approach point, call `openStation(id)`.

### InteriorRoom.tsx
Room shell ~12 x 4.5 x 12 with floor, walls, ceiling, ambient + themed point lights, an exit door on the back-facing wall (clickable, with a glowing "EXIT" sign) calling `exitBuilding()`. Character spawns just inside the door facing the room. Camera: chase as above but with the camera pulled inside walls' limits (clamp), or fixed three-quarter view if clamping is complex - it must never show the outside of the room. One themed layout per building:

| Building | Theme and stations |
|---|---|
| `home-info` | Study room: desk + laptop (station: bio/personal info), bookshelf (education), framed certificate wall or pinboard (resume summary) |
| `projects-hub` | Holographic pedestals in a ring, one per project (rotating wireframe shape + glowing base); each pedestal is a station `project-<slug>` |
| `experience-tower` | Timeline gallery: a long wall of numbered frames, one per experience/training/certification/publication, each a station |
| `skills-lab` | Server racks and consoles, one per skill category (languages, frameworks, security/systems, ...), blinking LEDs; each a station |
| `contact-hub` | Lounge with terminal (station: message form), a mail-slot wall or poster for each contact link, couch and coffee table |

Station component: a mesh group with hover glow, a floating label (`<Html>`), `onClick` -> walk character near it -> `openStation(id)`. Stations are generated by mapping over the dataset so adding data adds stations.

### AiCompanion.tsx
- `CompanionOrb` (inside Canvas): glowing sphere core + two thin rotating rings + point light, `<Float>` bobbing; follows the character at offset (1.2, 2.2, 0.5) with damped lerp and a slow orbit; shows a small "..." indicator while a request is pending; rendered in both scenes.
- `ChatDrawer` (DOM, exported): collapsible glass drawer, bottom-right on desktop and bottom sheet on mobile; header with status dot (LLM vs fallback, taken from `/api/health`), scrollable messages with `aria-live="polite"`, quick-prompt chips (from `portfolioData.ts`), text input with send button, Enter to send. On response: push the reply, then `runAction(response)` from `lib/actions.ts`.

### StationModal.tsx
DOM overlay driven by `openStationId`. Glassmorphic panel (`backdrop-blur-xl bg-white/10 border border-white/20 rounded-2xl`), focus trap, Escape to close, close button, `role="dialog" aria-modal`. Renders by station `kind`: `bio`, `education`, `resume`, `project`, `experience`, `training`, `certification`, `publication`, `skillCategory`, `contactLink`, `contactForm`. Shows tech badges, metric tiles, and external links (`target="_blank" rel="noopener noreferrer"`). The contact form posts to `POST /api/contact` if the backend has it, otherwise builds a `mailto:` link from the dataset email (the default; do not require a mail server) and shows a success state.

### Hud.tsx
Top bar: five quick-jump buttons (icon + short label) that call `walkToBuilding(id)`; reader-view toggle; chat toggle. Persistent "<- Back to Street" button visible only when `scene === 'interior'` (also bound to Escape when no modal is open). Active building highlighted. All controls are real `<button>`s with accessible names.

### ReaderView.tsx
Plain semantic HTML (`<header>`, `<main>`, `<section id=...>`, headings, lists, `<a>`) rendering every section in the dataset, a sticky section nav, the same `ChatDrawer`, and a "Switch to 3D" button. In reader mode, `runAction` scrolls to and focuses the matching `<section>` instead of 3D navigation. No `<Canvas>` is mounted.

## 6. Accessibility, mobile, performance

- `useReducedMotion` reads `matchMedia('(prefers-reduced-motion: reduce)')` and subscribes to changes; `readerMode` initializes to `true` when it matches, or when `supportsWebGL()` is false. A 3D toggle stays available.
- Also respect reduced motion inside 3D if the user switches to it: no bobbing, instant camera moves.
- `<Canvas dpr={[1, 2]} gl={{ antialias: true, powerPreference: 'high-performance' }} shadows={false}>` (use baked-looking emissive materials instead of shadow maps; at most one shadow-casting light if shadows are enabled).
- Use `<Instances>` or `InstancedMesh` for trees, lamp posts and windows. Avoid creating geometries/materials inside render loops; memoize.
- `TouchControls.tsx`: shown only when `matchMedia('(pointer: coarse)')`; a virtual joystick (pointer events, `touch-action: none`) writing into the same input ref the keyboard uses; tapping buildings and stations already works through R3F pointer events.
- `LoadingOverlay.tsx`: uses drei `useProgress` only for a thin progress bar and a hint card; `pointer-events-none`, fades out at 100%, never blocks input or the HUD.
- Keyboard: Tab reaches HUD, chat, and sign buttons; focus rings visible (`focus-visible:ring-2`).
- Contrast: body text on glass panels >= 4.5:1 (use `bg-slate-900/70` under light text).
