# 3D Neighborhood AI Portfolio

An interactive full-stack 3D street portfolio powered by **React 19 + TypeScript + Vite + Tailwind CSS v4 + React Three Fiber** on the frontend and **FastAPI + OpenAI-compatible SDK (Ollama or cloud LLM + deterministic fallback)** on the backend.

## Features

- **5 Distinct 3D Buildings & Interiors**
  - `home-info` (**Home**): Cozy residence with study desk (Bio), bookshelf (Education), and pinboard (Resume Summary).
  - `projects-hub` (**Innovation Lab**): Glass-and-steel lab with rotating holographic pedestals for each project.
  - `experience-tower` (**Experience Tower**): Tall corporate tower housing a numbered timeline gallery for work experience, training, certifications, and publications.
  - `skills-lab` (**Skills Lab**): Cyber academy with glowing server racks for every skill category.
  - `contact-hub` (**Post Office**): Post/cafe lounge with mail-slot link cards and a direct message terminal (`mailto:` ready).
- **Playable Character**: Procedural rigged humanoid (or drop-in custom `/models/character.glb`) with WASD / Arrow keys, click-to-navigate street pathfinding, and mobile virtual joystick.
- **Grounded AI Guide Drone**: Floating 3D orb + collapsible `ChatDrawer` that answers strictly from `shared/portfolio.json` and can walk the character to buildings (`ENTER_BUILDING`) or open specific stations (`FOCUS_STATION`). Always works via deterministic keyword fallback even when no LLM server is running.
- **Single Source of Truth**: Both the 3D frontend and the FastAPI backend read dynamically from `shared/portfolio.json` — zero duplicate portfolio facts in components or API code.
- **2D Accessible Reader View**: Semantic HTML view with sticky section navigation and AI chat; automatically enabled when `prefers-reduced-motion: reduce` matches or WebGL is unavailable.

---

## Quick Start

```bash
chmod +x start.sh && ./start.sh
```

Then open **http://localhost:5173** (API Swagger docs at **http://localhost:8000/docs**).

---

## Manual Start (Both Servers)

**Backend (port 8000):**
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

**Frontend (port 5173):**
```bash
cd frontend
npm install
npm run dev
```

---

## How to Replace Dummy Data with Your Real Portfolio

Everything shown in the 3D buildings, interior stations, modals, 2D Reader View, and AI assistant answers comes from a **single file**: `shared/portfolio.json`. Its TypeScript contract lives in `frontend/src/types/portfolio.ts`.

### 1. Keep the 5 Fixed Building IDs Intact
Do **not** rename or delete the five `buildings[].id` values in `shared/portfolio.json`, because 3D world placement and AI routing depend on them:
- `home-info`
- `projects-hub`
- `experience-tower`
- `skills-lab`
- `contact-hub`

You *can* customize each building's `name`, `subtitle`, `theme`, and `keywords` freely.

### 2. Follow the Station ID Prefixes
Every item inside `shared/portfolio.json` needs a unique `kebab-case` `id` starting with its required prefix so both TypeScript (`frontend/src/data/portfolioData.ts`) and Python (`backend/main.py`) route it to the right building:

| Section in `shared/portfolio.json` | Required `id` prefix | Owning 3D Building |
|---|---|---|
| `education[]` | `home-` (e.g. `home-education`) | `home-info` |
| `resumeSummary` | `home-` (e.g. `home-resume`) | `home-info` |
| `projects[]` | `project-` (e.g. `project-my-app`) | `projects-hub` |
| `experience[]` | `exp-` (e.g. `exp-acme-eng`) | `experience-tower` |
| `training[]` | `training-` (e.g. `training-k8s`) | `experience-tower` |
| `certifications[]` | `cert-` (e.g. `cert-aws-saa`) | `experience-tower` |
| `publications[]` | `pub-` (e.g. `pub-llm-paper`) | `experience-tower` |
| `skills[]` | `skills-` (e.g. `skills-languages`) | `skills-lab` |
| `contact.links[]` | `contact-` (e.g. `contact-github`) | `contact-hub` |

### 3. Fields to Edit
Open `shared/portfolio.json` and replace the placeholder entries:
- **`owner`**: `name`, `title`, `tagline`, `location`, `bio`, `email`, `avatarEmoji`
- **`education[]`**: `institution`, `degree`, `field`, `period`, `details`, `highlights`
- **`resumeSummary`**: `headline`, `summary`, `highlights`, `resumeUrl` (`null` or URL string)
- **`projects[]`**: add/edit objects with `id` (`project-...`), `title`, `tagline`, `description`, `tech`, `metrics` (`label`, `value`), `links` (`label`, `url`), `year`, `role`
- **`experience[]` / `training[]` / `certifications[]` / `publications[]`**: keep at least one item across the tower (and keep each list non-empty if you want every section populated)
- **`skills[]`**: `id` (`skills-...`), `category`, and `items` (`{ "name": "...", "level": "optional" }`)
- **`contact`**: `links[]` (`id`, `label`, `url`, `kind`), `formEnabled` (`true`/`false`), `availability`

After saving `shared/portfolio.json`, restart the FastAPI backend so `SYSTEM_PROMPT` reloads your updated data (Vite hot-reloads the frontend automatically).

---

## Configure the AI / LLM (Optional)

The app works immediately without an LLM using the built-in grounded fallback responder. To enable a local Ollama model or any OpenAI-compatible provider:

1. **With Ollama:**
   ```bash
   ollama pull llama3.2
   ollama serve
   ```
2. **Custom endpoint / model (`backend/.env`):**
   Copy `backend/.env.example` to `backend/.env`:
   ```env
   LLM_BASE_URL=http://localhost:11434/v1
   LLM_API_KEY=ollama
   LLM_MODEL=llama3.2
   LLM_TIMEOUT=20
   ALLOWED_ORIGINS=http://localhost:5173
   ```
   You can point `LLM_BASE_URL`, `LLM_API_KEY`, and `LLM_MODEL` to any OpenAI-compatible API.

---

## Optional Custom 3D Character

Drop a rigged `.glb` file at `frontend/public/models/character.glb`.
- Recognized animation clip names (case-insensitive substring): `Walk` and `Idle`.
- When `character.glb` is not present, the built-in procedural humanoid renders automatically.

---

## Controls & Accessibility

- **Walk:** `W A S D` or Arrow keys (`↑ ↓ ← →`)
- **Click-to-Navigate:** Click any building or floating sign on the street, or click any station inside a room
- **Exit Building:** Click the glowing **EXIT** door, press **Back to Street** in the HUD, or press `Esc` (when no modal is open)
- **Mobile:** On touch devices, a virtual joystick appears in the bottom-left corner
- **2D Reader View:** Toggle in the top-right HUD; defaults to ON automatically when `prefers-reduced-motion: reduce` is enabled or WebGL is unsupported

---

## Project Structure

```text
3d-neighborhood-ai-portfolio/
├── start.sh
├── README.md
├── .gitignore
├── shared/
│   └── portfolio.json                  # Single source of truth
├── backend/
│   ├── main.py                         # FastAPI + OpenAI SDK + grounded fallback
│   ├── requirements.txt
│   └── .env.example
└── frontend/
    ├── package.json
    ├── vite.config.ts
    ├── tsconfig.json
    ├── index.html
    ├── public/models/README.txt
    └── src/
        ├── types/portfolio.ts          # Portfolio JSON TypeScript schema
        ├── types.ts                    # Re-exports + chat/store types
        ├── data/portfolioData.ts       # Typed accessors + STATIONS builder
        ├── store/useWorldStore.ts      # Zustand navigation & UI store
        ├── lib/
        │   ├── api.ts                  # /api/health, /api/chat + offline fallback
        │   ├── actions.ts              # Translates AI actions into 3D/Reader moves
        │   ├── characterInput.ts       # Shared keyboard + joystick input ref
        │   ├── useReducedMotion.ts
        │   └── webgl.ts
        └── components/
            ├── StreetWorld.tsx
            ├── Buildings.tsx
            ├── Character.tsx
            ├── InteriorRoom.tsx
            ├── AiCompanion.tsx         # CompanionOrb + ChatDrawer
            ├── StationModal.tsx
            ├── Hud.tsx
            ├── ReaderView.tsx
            ├── TouchControls.tsx
            └── LoadingOverlay.tsx
```

---

## Troubleshooting

- **Blank canvas / WebGL error:** Switch to **Reader View** in the top-right, or check hardware acceleration in your browser.
- **Port 8000 or 5173 already in use:** Stop the conflicting process (`lsof -i :8000` / `lsof -i :5173`) and re-run `./start.sh`.
- **Chat shows "Grounded Fallback" or "Offline Fallback":** Normal when Ollama isn't running or the backend is stopped; all quick prompts and portfolio queries still work deterministically.
- **CORS issues on direct API calls:** Set `ALLOWED_ORIGINS` in `backend/.env` to match your frontend origin.
- **Custom `character.glb` doesn't load:** Check browser DevTools Network tab to ensure `/models/character.glb` returns `model/gltf-binary` (not `text/html`).

---

## Verification Commands

```bash
python3 -c "import json; json.load(open('shared/portfolio.json')); print('portfolio.json OK')"
python3 -m py_compile backend/main.py && echo "main.py compiles"
cd backend && source .venv/bin/activate && python3 main.py --selftest
cd ../frontend && npx tsc --noEmit && npm run build
```
