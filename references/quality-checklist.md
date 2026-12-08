# Quality checklist

Run through this before delivering. Each item exists because it is a common way for this kind of project to fail on first run.

## Contents
1. Completeness
2. Known pitfalls
3. Cross-file consistency checks
4. start.sh and README requirements
5. Verification commands

## 1. Completeness

- Every file in the tree in `architecture.md` exists and is fully written. Search your output for `TODO`, `...`, `rest of`, `omitted`, `similar to above`: none may appear.
- Every import resolves to a file or an installed package listed in `package.json` / `requirements.txt`.
- Each of the five buildings has: unique exterior, floating sign, hover glow, click-to-walk, themed interior, at least one station, working exit.

## 2. Known pitfalls

- **R3F 9 requires React 19.** Do not mix R3F 8 with React 19.
- **Missing GLB.** Vite returns `index.html` with status 200 for missing public files, so checking `res.ok` alone is not enough; also check the content-type is not `text/html`. Never call `useGLTF` on a path that may not exist outside an error boundary.
- **Per-frame React state.** Updating zustand or `useState` every frame freezes the UI. Keep transient values in refs and mutate object transforms in `useFrame`.
- **Html signs and Bloom.** `<Html>` is DOM, so Bloom does not affect it; use emissive materials (`toneMapped={false}`, `emissiveIntensity` > 1) for glow, and keep `luminanceThreshold` near 1 so only intended objects bloom.
- **Pointer events through DOM overlays.** HUD, loading overlay and touch controls sit above the canvas: set `pointer-events-none` on full-screen wrappers and `pointer-events-auto` only on actual controls, or building clicks will die.
- **Click vs drag.** Do not use OrbitControls on the street (it competes with click-to-walk). If used in interiors, disable pan and clamp polar/azimuth angles.
- **Fog hides far buildings.** Keep fog far >= the distance from camera to the farthest building (~60).
- **Unmounting worlds.** Dispose is automatic in R3F, but the character's ref state must be re-seeded on scene swap: on `exitBuilding` place it at the previous building's door point; on `enterBuilding` place it at the interior door.
- **Keyboard capture.** Ignore WASD/arrows while typing in the chat input or a modal form, and call `preventDefault` on arrows only when the 3D view is focused.
- **Strict mode double effects.** Effects that start a walk or open a modal must be idempotent (consume `pendingStationId` by setting it to `null`).
- **StrictMode + HEAD fetch.** Cancel the in-flight fetch on cleanup with `AbortController`.
- **Tailwind 4.** Use `@import "tailwindcss";` in CSS and the `@tailwindcss/vite` plugin; there is no `tailwind.config.js` or PostCSS config needed.
- **JSON import.** `resolveJsonModule` on, and `server.fs.allow: ['..']` in Vite, or the dev server refuses to serve `../shared/portfolio.json`.
- **CORS.** The Vite proxy makes browser calls same-origin, but still configure FastAPI CORS so direct calls to port 8000 work.
- **Ollama JSON mode.** Some models ignore `response_format`; the parser must still extract JSON from noisy text.
- **Pydantic v2.** Use `model_validate`, `Field(max_length=...)` on lists, no deprecated `.dict()`.
- **start.sh portability.** Use `#!/usr/bin/env bash`, `set -euo pipefail`, `trap 'kill 0' EXIT INT TERM`, and compute paths from `$(cd "$(dirname "$0")" && pwd)`. Check `python3`, `node`, `npm` exist and print a clear message if not. Do not fail if Ollama is absent; print "LLM server not detected, using built-in fallback responder".

## 3. Cross-file consistency checks

Run as a script if tools allow, else by reading carefully:

1. `portfolio.json` parses; every `id` is unique; every id matches its prefix rule (`data-template.md`).
2. Every `buildings[].id` is one of the five literals, and all five exist.
3. For each station in `portfolio.json`, the TypeScript prefix rules and the Python `station_building` helper give the same building.
4. Every station referenced by an interior component comes from `STATIONS` (no hard-coded station IDs in components).
5. The chat response shape in `main.py` (`ChatResponse`) equals the `ChatResponse` type in `types.ts`, field for field.
6. Every quick-prompt chip passes the backend self-test and results in a valid action.
7. The five building door points in `Buildings.tsx` match the table in `architecture.md`, and the character's walk path ends at them.

## 4. start.sh and README requirements

`start.sh`:
1. Resolve root dir.
2. Backend: create `backend/.venv` if missing, activate, `pip install -q -r requirements.txt`, start `uvicorn main:app --port 8000 --reload` in the background.
3. Frontend: `npm install` if `node_modules` is missing, then `npm run dev -- --port 5173 --host` in the background.
4. Print URLs (`http://localhost:5173` and `http://localhost:8000/docs`), LLM mode, and how to stop.
5. `wait`; the trap kills both servers on exit.

`README.md` sections: What it is (with feature list), Quick start (`./start.sh`), Manual start for both servers, Configure the LLM (Ollama steps: `ollama pull llama3.2`, env vars, using other OpenAI-compatible providers), Edit your portfolio data (`shared/portfolio.json` and the ID rules), Optional custom character (`frontend/public/models/character.glb`, expected clip names), Controls (WASD/arrows, click, touch), Accessibility (2D Reader View, reduced motion), Project structure, Troubleshooting (blank canvas / WebGL, port in use, CORS, chat shows "fallback", GLB not loading), Verification commands.

## 5. Verification commands

Python/data (usually runnable in the sandbox):

```bash
python3 -c "import json;json.load(open('shared/portfolio.json'));print('portfolio.json OK')"
python3 -m py_compile backend/main.py && echo "main.py compiles"
cd backend && python3 main.py --selftest      # needs fastapi, pydantic, openai importable
```

Full (user's machine):

```bash
cd backend && python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
curl -s http://localhost:8000/api/health
curl -s -X POST http://localhost:8000/api/chat -H 'Content-Type: application/json' \
  -d '{"message":"Show me your projects"}'
# expect: {"reply": "...", "action": "ENTER_BUILDING", "buildingId": "projects-hub", "stationId": null}

cd ../frontend && npm install && npx tsc --noEmit && npm run build && npm run dev
# open http://localhost:5173
```

Manual smoke test (give these to the user): click each of the five buildings and confirm the character walks to the door and the interior opens; open one station in each room; press "Back to Street" and confirm the character is back outside that building; ask the chat "Tell me about <project title>" and confirm it walks, enters, and opens the modal; toggle 2D Reader View and confirm chat still works; enable OS reduced-motion and reload to confirm Reader View is the default.

State clearly in the final message which of these were actually run in the sandbox and which are for the user to run.
