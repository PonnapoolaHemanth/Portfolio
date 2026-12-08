---
name: 3d-neighborhood-ai-portfolio
description: Generates a complete, runnable full-stack project for a 3D interactive "neighborhood" portfolio with an embedded AI guide - React 19 + TypeScript + Vite + Tailwind + react-three-fiber frontend, FastAPI + OpenAI-SDK (Ollama-compatible) backend, five clickable buildings with interior rooms, a walkable character, and a grounded AI assistant that can walk the user to buildings and open stations. Make sure to use this skill whenever the user invokes 3d-neighborhood-ai-portfolio or asks to build, scaffold, customize, extend, or regenerate a 3D / interactive / street-style / town-style / game-like portfolio website, a portfolio with an AI assistant or drone/orb guide, or a three.js / react-three-fiber portfolio with a FastAPI or Ollama backend - even if they never say "skill" or name every feature.
---

# 3D Neighborhood AI Portfolio

Produce one unified, runnable repo: a 3D street with five clickable buildings, enterable interior rooms, a playable character, and an AI guide that answers strictly from the owner's portfolio data and can drive the 3D world (walk to a building, enter it, open a station).

The user wants this to work on the first run. That is why the instructions below are strict about completeness (no truncation, no `// TODO`) and about a single source of truth for the portfolio data: most bugs in this kind of project come from two copies of the data drifting apart, or from a component referencing an ID that does not exist.

## Reference files (read before writing code)

| File | Read it when |
|---|---|
| `references/architecture.md` | Always, before Step 3. Folder tree, pinned versions, world layout coordinates, store shape, component specs. |
| `references/data-template.md` | Step 1 and 2. The `portfolio.json` schema, ID conventions, and placeholder defaults. |
| `references/ai-contract.md` | Step 4 and 5. `/api/chat` contract, system prompt, fallback responder, frontend action handling. |
| `references/quality-checklist.md` | Step 8, and whenever something fails. Known pitfalls and verification commands. |

## Workflow

### Step 1 - Collect the owner's details

Read the conversation first; take whatever the user already gave (resume text, links, a pasted bio). Then ask once, in a single short message, for anything missing across these groups: personal info and education, projects, experience / training / certifications / publications, skills, contact links. Tell the user they can skip anything - skipped fields get clean placeholder entries (see `references/data-template.md`) so the project runs out of the box and is easy to find-and-replace later.

If the user says "just generate it" or gives nothing, do not block: use the placeholder dataset in full and say so at the end. Never invent real-sounding facts (employers, degrees, publications) as if they were true; placeholders must be obviously placeholders (e.g. "Your Name", "Project One").

Also confirm only if unclear: project folder name (default `neighborhood-portfolio`) and the Ollama model name (default `llama3.2`).

### Step 2 - Build the single shared dataset

Create `shared/portfolio.json` from the collected details using the schema in `references/data-template.md`. Every building, section item and station gets a stable kebab-case `id`. This one file is consumed by both sides:

- `frontend/src/data/portfolioData.ts` imports it and exports typed accessors plus `BUILDINGS`, `STATION_TO_BUILDING`, and quick-prompt chips.
- `backend/main.py` loads it at startup for the LLM system prompt, for the deterministic fallback responder, and for validating IDs in responses.

This satisfies "grounded in one dataset, synced between portfolioData.ts and main.py" by construction: there is nothing to sync. Mention this in the final summary.

### Step 3 - Scaffold the repo

Follow the tree and pinned versions in `references/architecture.md`. Write config files first (`package.json`, `vite.config.ts` with the `/api` proxy to port 8000, `tsconfig*.json`, `index.html`, Tailwind entry CSS, `requirements.txt`, `.env.example`), because later files depend on them.

### Step 4 - Backend (`backend/main.py`)

Implement per `references/ai-contract.md`: FastAPI app, CORS for `http://localhost:5173`, `GET /api/health`, `GET /api/portfolio`, `POST /api/chat`. Use the `openai` SDK's `AsyncOpenAI` with `LLM_BASE_URL` (default `http://localhost:11434/v1`), `LLM_API_KEY` (default `ollama`), `LLM_MODEL`. Use a short timeout, and on any failure (server down, bad JSON, invalid IDs) return the deterministic fallback reply instead of an error, so the assistant always works. Validate every returned `buildingId` / `stationId` against the dataset and repair or null them.

### Step 5 - Frontend state, data layer and AI client

Write in this order so imports always resolve: `types.ts`, `data/portfolioData.ts`, `store/useWorldStore.ts` (zustand: scene, active building, walk path, pending station, open station, reader mode, chat), `lib/api.ts` (chat client with a client-side fallback if the backend is unreachable), `lib/actions.ts` (turns a chat action into store transitions).

### Step 6 - 3D world and interiors

Write per `references/architecture.md`:

1. `StreetWorld.tsx` - road, sidewalks, crosswalks, trees, glowing streetlights, dusk sky, fog, `<Bloom>`, five distinct building exteriors with `<Html>` signs and hover glow.
2. `Character.tsx` - procedural rigged character with limb-swing walk cycle, optional `/models/character.glb` (only loaded if the file exists), WASD/arrows and click-to-navigate along waypoints, auto-enter on arrival.
3. `InteriorRoom.tsx` - five themed rooms, clickable stations, interior exit door.
4. `AiCompanion.tsx` - exports the 3D `CompanionOrb` and the `ChatDrawer`.
5. `StationModal.tsx` - glassmorphic modal rendering any station type.

### Step 7 - HUD, reader view, accessibility, mobile

`Hud.tsx` (quick-jump building bar, "Back to Street", reader-view toggle, chat toggle), `ReaderView.tsx` (every section as semantic HTML plus the same `ChatDrawer`, no WebGL), `TouchControls.tsx` (virtual joystick on coarse pointers), `LoadingOverlay.tsx` (non-blocking, `pointer-events: none`), `App.tsx` (reduced-motion and WebGL-support detection, `<Canvas dpr={[1, 2]}>`).

### Step 8 - Root files, then verify

Write `start.sh` (executable; creates the venv, installs deps, starts uvicorn on 8000 and Vite on 5173, kills both on Ctrl-C), root `README.md`, `.gitignore`. Then walk through `references/quality-checklist.md`.

Run whatever checks the environment allows (JSON validity of `portfolio.json`, `python -m py_compile backend/main.py`, a cross-check that every ID referenced in TS exists in the JSON). If the sandbox has no network, you cannot run `npm install` or `npm run build`; say so plainly and give the user the exact commands instead of claiming they passed.

### Step 9 - Deliver

Write the project under `/mnt/user-data/outputs/<project-name>/`, create a `.zip` of it, and present the zip (plus nothing else needed). In the closing message give, briefly:

- the exact setup commands for both servers (see below),
- how to edit `shared/portfolio.json` to replace placeholders,
- which fields were placeholders,
- anything not verified in the sandbox.

Exact commands to include:

```bash
# one command
chmod +x start.sh && ./start.sh

# or manually
cd backend && python -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt && uvicorn main:app --reload --port 8000
cd frontend && npm install && npm run dev        # http://localhost:5173

# verify
curl http://localhost:8000/api/health
curl -X POST http://localhost:8000/api/chat -H 'Content-Type: application/json' -d '{"message":"Show me your projects"}'
cd frontend && npx tsc --noEmit && npm run build
```

## Non-negotiables

- **Complete files only.** No truncation, no `// TODO`, no "rest of the code here". If a file is long, write it fully; split into more files rather than abbreviating.
- **One dataset.** No portfolio facts hard-coded in components or in the backend outside `shared/portfolio.json`.
- **Grounded answers.** The assistant answers portfolio questions only from the dataset; for anything not in it, it says it does not have that information and points to the contact building.
- **Always runnable without an LLM.** The deterministic fallback must handle every quick-prompt chip and every building and station by keyword.
- **Respect the stack.** Only the libraries named in `references/architecture.md`; do not swap in other state, UI, or 3D libraries.
- **Don't surprise the user.** The backend only calls the configured LLM endpoint; no telemetry, no external calls, no secrets in the repo.
