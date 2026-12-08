# AI assistant contract

## Contents
1. Endpoints
2. Request/response schema
3. LLM call and system prompt
4. Validation and repair
5. Deterministic fallback responder
6. Frontend: client and action handling
7. Environment variables

## 1. Endpoints

- `GET /api/health` -> `{ "status": "ok", "llm": "up" | "down" | "unknown", "model": "...", "mode": "llm" | "fallback" }`. Probe the LLM with a cheap `models.list()` call under a 1.5 s timeout, cache the result for ~15 s.
- `GET /api/portfolio` -> the dataset (useful for debugging; the frontend imports the JSON directly).
- `POST /api/chat` -> chat response (below).

## 2. Request/response schema

```python
class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str

class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=1000)
    history: list[ChatTurn] = Field(default_factory=list, max_length=12)
    scene: Literal["street", "interior", "reader"] | None = None
    currentBuildingId: str | None = None   # lets the assistant say "this room" and answer in context

class ChatResponse(BaseModel):
    reply: str
    action: Literal["NONE", "ENTER_BUILDING", "FOCUS_STATION"]
    buildingId: str | None = None
    stationId: str | None = None
```

Response invariants (enforce in code, not just in the prompt):
- `NONE` -> `buildingId` and `stationId` are both `null`.
- `ENTER_BUILDING` -> `buildingId` is a valid building ID, `stationId` is `null`.
- `FOCUS_STATION` -> `stationId` is a valid station ID and `buildingId` is its owning building (always fill it from the mapping).

## 3. LLM call and system prompt

```python
client = AsyncOpenAI(base_url=LLM_BASE_URL, api_key=LLM_API_KEY, timeout=LLM_TIMEOUT)  # default timeout 20s
resp = await client.chat.completions.create(
    model=LLM_MODEL, temperature=0.2, max_tokens=500,
    messages=[{"role": "system", "content": SYSTEM_PROMPT}, *history, {"role": "user", "content": message}],
    response_format={"type": "json_object"},   # if the server rejects this, retry once without it
)
```

Build `SYSTEM_PROMPT` once at startup. It must contain:

1. Role: "You are the AI guide drone of <owner name>'s 3D neighborhood portfolio."
2. Grounding rule: answer ONLY from the PORTFOLIO DATA below; if the answer is not there, say you don't have that information and suggest the Post Office (contact-hub); never invent employers, dates, links, metrics or credentials; keep replies under ~120 words, friendly, first person plural or third person about the owner (pick one and stay consistent).
3. Output rule: respond with a single JSON object and nothing else: `{"reply": string, "action": "NONE"|"ENTER_BUILDING"|"FOCUS_STATION", "buildingId": string|null, "stationId": string|null}`.
4. Action rules: use `FOCUS_STATION` when the question is about one specific project, job, degree, certification, publication, skill category or contact method; use `ENTER_BUILDING` when about a whole area ("show me your projects", "what's your experience") or when asked to go somewhere; use `NONE` for greetings, general chat, or out-of-scope questions. When taking an action, the reply says where you are heading ("Let's head to the Innovation Lab...").
5. The list of valid building IDs and station IDs with their titles (compact, one per line).
6. The PORTFOLIO DATA as compact JSON.

Parse the model output defensively: strip code fences, find the first `{` and last `}`, `json.loads`, then validate with pydantic. Any failure -> fallback responder.

## 4. Validation and repair

After parsing:
- If `stationId` is unknown but `buildingId` is valid -> downgrade to `ENTER_BUILDING`.
- If `stationId` is valid -> set `buildingId = station_building(stationId)` and action `FOCUS_STATION`.
- If `buildingId` is unknown and `stationId` is null -> action `NONE`.
- Trim `reply`; if empty -> fallback.
- Never return HTTP 5xx for LLM problems; return the fallback with 200.

## 5. Deterministic fallback responder

Pure function `fallback_reply(message, ctx) -> ChatResponse`, no network, fully deterministic.

Algorithm:
1. Normalize message (lowercase, strip punctuation).
2. Score each station: +3 for each word of the station title appearing in the message, +2 for each tech/skill/keyword match (tech badges, skill item names, company, issuer, venue), +1 for kind keywords (`project`, `job`, `degree`, `certificate`, `paper`...). If the best station score >= 3 -> `FOCUS_STATION` with a reply built from that station's data (title, 1-2 key facts, "Let me take you there.").
3. Else score buildings via the `keywords` lists in `buildings` (plus: `contact`, `email`, `reach`, `hire`, `message` -> contact-hub; `research`, `paper`, `publication`, `certif`, `work`, `job`, `career`, `train` -> experience-tower; `skill`, `language`, `framework`, `security`, `stack` -> skills-lab; `project`, `built`, `portfolio`, `demo` -> projects-hub; `who`, `about`, `bio`, `education`, `school`, `degree`, `resume`, `cv` -> home-info). Best score >= 1 -> `ENTER_BUILDING` with a reply summarizing that section from the data (names of items, not just a pointer).
4. Greetings (`hi`, `hello`, `hey`) and "help"/"what can you do" -> `NONE` with a short intro and the list of areas.
5. Otherwise -> `NONE` with: "I only know what is in this portfolio. Try asking about projects, experience, skills, education, or how to get in touch."

Required behaviors: every quick-prompt chip maps to the expected building/action; ties break by building order; replies use real values from the dataset (so placeholders echo as placeholders, never invented facts).

Include a small self-test in `backend/main.py` behind `if __name__ == "__main__" and "--selftest" in sys.argv`, that asserts each chip yields a valid response; this is what the quality checklist runs.

## 6. Frontend: client and action handling

`lib/api.ts`:
- `sendChat(message, history, ctx)` -> `fetch('/api/chat', ...)` with an 25 s `AbortController` timeout; on network error or non-2xx, run a lightweight client-side fallback (the same keyword scoring over `portfolioData`) so reader mode still answers when the backend is down, and flag the message as `source: 'offline'`.
- `getHealth()` for the status dot.

`lib/actions.ts`:

```ts
export function runAction(res: ChatResponse) {
  const s = useWorldStore.getState();
  if (s.readerMode) return scrollToSection(res);          // focus the matching <section>, open nothing in 3D
  if (res.action === 'ENTER_BUILDING' && res.buildingId && isBuildingId(res.buildingId)) {
    s.walkToBuilding(res.buildingId);
  } else if (res.action === 'FOCUS_STATION' && res.stationId && getStation(res.stationId)) {
    s.focusStation(res.stationId);                        // building comes from STATION_TO_BUILDING, not from the response
  }
}
```

Behavior of `focusStation(stationId)`:
1. Resolve `buildingId = STATION_TO_BUILDING[stationId]`.
2. If already inside that building -> walk the character to the station and open its modal on arrival.
3. If inside a different building -> `exitBuilding()` instantly (no animation), then continue as below.
4. On the street -> set `pendingStationId`, start `walkToBuilding(buildingId, { stationId })`; on arrival `enterBuilding` runs, the interior mounts, and the interior's effect consumes `pendingStationId`: walk to the station, then `openStation(stationId)`.

Edge cases to handle: a new chat action while a walk is in progress replaces the walk (`cancelWalk` then start); an action for the building the user is already in goes straight to the station; modal open + new action closes the modal first.

## 7. Environment variables

| Variable | Default | Meaning |
|---|---|---|
| `LLM_BASE_URL` | `http://localhost:11434/v1` | OpenAI-compatible endpoint (Ollama default) |
| `LLM_API_KEY` | `ollama` | Ollama ignores it, other providers need a real key |
| `LLM_MODEL` | `llama3.2` | Model name served by the endpoint |
| `LLM_TIMEOUT` | `20` | Seconds before falling back |
| `ALLOWED_ORIGINS` | `http://localhost:5173` | Comma-separated CORS origins |

Load with `os.getenv`; optionally read `backend/.env` via a tiny manual loader (avoid adding a dependency beyond the four named). `.env.example` documents these; do not commit a real `.env`.
