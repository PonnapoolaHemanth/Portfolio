from __future__ import annotations

import json
import os
import re
import sys
import time
from pathlib import Path
from typing import Any, Literal

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from openai import AsyncOpenAI
from pydantic import BaseModel, Field

ROOT_DIR = Path(__file__).resolve().parent.parent
PORTFOLIO_PATH = ROOT_DIR / "shared" / "portfolio.json"
ENV_PATH = Path(__file__).resolve().parent / ".env"


def _load_dotenv(path: Path) -> None:
    """Load simple KEY=VALUE lines from backend/.env if present without extra dependencies."""
    if not path.is_file():
        return
    for raw_line in path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip().strip('"').strip("'")
        if key and key not in os.environ:
            os.environ[key] = value


_load_dotenv(ENV_PATH)

LLM_BASE_URL = os.getenv("LLM_BASE_URL", "http://localhost:11434/v1")
LLM_API_KEY = os.getenv("LLM_API_KEY", "ollama")
LLM_MODEL = os.getenv("LLM_MODEL", "llama3.2")
LLM_TIMEOUT = float(os.getenv("LLM_TIMEOUT", "20"))
ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",")
    if origin.strip()
]

BUILDING_IDS: tuple[str, ...] = (
    "home-info",
    "projects-hub",
    "experience-tower",
    "skills-lab",
    "contact-hub",
)

STOPWORDS = {
    "a", "an", "and", "are", "as", "at", "be", "by", "for", "from", "has",
    "how", "i", "in", "is", "it", "me", "my", "of", "on", "or", "our", "show",
    "tell", "that", "the", "their", "this", "to", "what", "where", "who",
    "with", "you", "your", "sample", "placeholder",
}

GENERIC_KIND_WORDS = {
    "project", "projects", "skill", "skills", "experience", "training",
    "certification", "certifications", "publication", "publications",
    "contact", "links", "form", "bio", "resume", "education",
}


def station_building(station_id: str) -> str | None:
    """Map a station ID to its owning building ID using the shared prefix contract."""
    if station_id.startswith("home-"):
        return "home-info"
    if station_id.startswith("project-"):
        return "projects-hub"
    if station_id.startswith(("exp-", "training-", "cert-", "pub-")):
        return "experience-tower"
    if station_id.startswith("skills-"):
        return "skills-lab"
    if station_id.startswith("contact-"):
        return "contact-hub"
    return None


def _tokenize(text: str) -> list[str]:
    cleaned = re.sub(r"[^a-z0-9\s]+", " ", text.lower())
    return [tok for tok in cleaned.split() if tok]


def _load_portfolio() -> dict[str, Any]:
    with PORTFOLIO_PATH.open("r", encoding="utf-8") as fh:
        return json.load(fh)


PORTFOLIO: dict[str, Any] = _load_portfolio()
BUILDINGS: list[dict[str, Any]] = PORTFOLIO.get("buildings", [])
BUILDING_BY_ID: dict[str, dict[str, Any]] = {b["id"]: b for b in BUILDINGS if b.get("id") in BUILDING_IDS}


def _build_station_index(data: dict[str, Any]) -> list[dict[str, Any]]:
    stations: list[dict[str, Any]] = []
    owner = data.get("owner", {})
    stations.append({
        "id": "home-bio",
        "kind": "bio",
        "buildingId": "home-info",
        "title": f"{owner.get('name', 'Owner')} — Bio",
        "keywords": [owner.get("name", ""), owner.get("title", ""), owner.get("location", ""), "bio", "profile"],
        "summary": f"{owner.get('name', '')}: {owner.get('title', '')}. {owner.get('bio', '')}".strip(),
    })

    for edu in data.get("education", []):
        sid = edu.get("id", "home-education")
        stations.append({
            "id": sid,
            "kind": "education",
            "buildingId": station_building(sid) or "home-info",
            "title": f"{edu.get('degree', 'Education')} at {edu.get('institution', '')}".strip(),
            "keywords": [edu.get("institution", ""), edu.get("degree", ""), edu.get("field", ""), "education", "degree", "university"],
            "summary": f"{edu.get('degree', '')} in {edu.get('field', '')} at {edu.get('institution', '')} ({edu.get('period', '')}).",
        })

    resume = data.get("resumeSummary")
    if resume:
        sid = resume.get("id", "home-resume")
        stations.append({
            "id": sid,
            "kind": "resume",
            "buildingId": station_building(sid) or "home-info",
            "title": resume.get("headline", "Resume Summary"),
            "keywords": ["resume", "cv", "summary", "highlights"],
            "summary": resume.get("summary", ""),
        })

    for proj in data.get("projects", []):
        sid = proj["id"]
        metrics_str = ", ".join(f"{m['label']}: {m['value']}" for m in proj.get("metrics", [])[:2])
        tech_str = ", ".join(proj.get("tech", [])[:4])
        stations.append({
            "id": sid,
            "kind": "project",
            "buildingId": station_building(sid) or "projects-hub",
            "title": proj.get("title", sid),
            "keywords": [*proj.get("tech", []), proj.get("role", ""), proj.get("year", ""), "project"],
            "summary": f"{proj.get('title', '')}: {proj.get('tagline', '')}. Tech: {tech_str}."
            + (f" Metrics: {metrics_str}." if metrics_str else ""),
        })

    for exp in data.get("experience", []):
        sid = exp["id"]
        stations.append({
            "id": sid,
            "kind": "experience",
            "buildingId": station_building(sid) or "experience-tower",
            "title": f"{exp.get('role', '')} at {exp.get('company', '')}".strip(),
            "keywords": [exp.get("company", ""), exp.get("role", ""), *exp.get("tech", []), "job", "work", "experience"],
            "summary": f"{exp.get('role', '')} at {exp.get('company', '')} ({exp.get('period', '')}). {exp.get('summary', '')}",
        })

    for tr in data.get("training", []):
        sid = tr["id"]
        stations.append({
            "id": sid,
            "kind": "training",
            "buildingId": station_building(sid) or "experience-tower",
            "title": tr.get("title", sid),
            "keywords": [tr.get("provider", ""), "training", "workshop", "bootcamp"],
            "summary": f"{tr.get('title', '')} via {tr.get('provider', '')} ({tr.get('period', '')}).",
        })

    for cert in data.get("certifications", []):
        sid = cert["id"]
        stations.append({
            "id": sid,
            "kind": "certification",
            "buildingId": station_building(sid) or "experience-tower",
            "title": cert.get("title", sid),
            "keywords": [cert.get("issuer", ""), cert.get("year", ""), "certificate", "certification", "cert"],
            "summary": f"{cert.get('title', '')} issued by {cert.get('issuer', '')} ({cert.get('year', '')}).",
        })

    for pub in data.get("publications", []):
        sid = pub["id"]
        stations.append({
            "id": sid,
            "kind": "publication",
            "buildingId": station_building(sid) or "experience-tower",
            "title": pub.get("title", sid),
            "keywords": [pub.get("venue", ""), pub.get("year", ""), "paper", "publication", "research"],
            "summary": f"{pub.get('title', '')} ({pub.get('venue', '')}, {pub.get('year', '')}).",
        })

    for cat in data.get("skills", []):
        sid = cat["id"]
        item_names = [it.get("name", "") for it in cat.get("items", [])]
        stations.append({
            "id": sid,
            "kind": "skillCategory",
            "buildingId": station_building(sid) or "skills-lab",
            "title": cat.get("category", sid),
            "keywords": [*item_names, "skill", "skills", "stack"],
            "summary": f"{cat.get('category', '')}: {', '.join(item_names)}.",
        })

    contact = data.get("contact", {})
    for link in contact.get("links", []):
        sid = link["id"]
        stations.append({
            "id": sid,
            "kind": "contactLink",
            "buildingId": station_building(sid) or "contact-hub",
            "title": link.get("label", sid),
            "keywords": [link.get("kind", ""), link.get("label", ""), "contact", "link"],
            "summary": f"{link.get('label', '')}: {link.get('url', '')}",
        })

    if contact.get("formEnabled", True):
        stations.append({
            "id": "contact-form",
            "kind": "contactForm",
            "buildingId": "contact-hub",
            "title": "Send a Message",
            "keywords": ["message", "send", "form", "reach", "hire", "email"],
            "summary": f"Message form (direct email: {owner.get('email', '')}). {contact.get('availability', '')}".strip(),
        })

    return stations


STATIONS: list[dict[str, Any]] = _build_station_index(PORTFOLIO)
STATION_BY_ID: dict[str, dict[str, Any]] = {s["id"]: s for s in STATIONS}


def _build_system_prompt(data: dict[str, Any]) -> str:
    owner_name = data.get("owner", {}).get("name", "the owner")
    building_lines = "\n".join(
        f"- {b['id']}: {b['name']} ({b['subtitle']})" for b in BUILDINGS
    )
    station_lines = "\n".join(
        f"- {s['id']} [{s['buildingId']}]: {s['title']}" for s in STATIONS
    )
    compact_json = json.dumps(data, separators=(",", ":"), ensure_ascii=False)
    return (
        f"You are the AI guide drone of {owner_name}'s 3D neighborhood portfolio.\n\n"
        "GROUNDING RULES:\n"
        "- Answer ONLY from the PORTFOLIO DATA below.\n"
        "- If the answer is not in PORTFOLIO DATA, say you do not have that information and suggest visiting the Post Office (contact-hub).\n"
        "- Never invent employers, dates, links, metrics, degrees, or credentials.\n"
        "- Keep replies friendly, concise (under 120 words), and consistently refer to the owner in third person.\n\n"
        "OUTPUT FORMAT:\n"
        "Respond with a single JSON object and nothing else:\n"
        '{"reply": string, "action": "NONE"|"ENTER_BUILDING"|"FOCUS_STATION", "buildingId": string|null, "stationId": string|null}\n\n'
        "ACTION RULES:\n"
        "- Use FOCUS_STATION when the question asks about one specific project, job, degree, certification, publication, skill category, or contact link.\n"
        "- Use ENTER_BUILDING when the question is about a whole area (e.g. 'show me your projects', 'what is your experience') or asks to go to a building.\n"
        "- Use NONE for greetings, general help, or out-of-scope questions.\n"
        "- When taking an action, mention where you are heading in the reply.\n\n"
        f"VALID BUILDINGS:\n{building_lines}\n\n"
        f"VALID STATIONS:\n{station_lines}\n\n"
        f"PORTFOLIO DATA:\n{compact_json}"
    )


SYSTEM_PROMPT: str = _build_system_prompt(PORTFOLIO)


class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(max_length=2000)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=1000)
    history: list[ChatTurn] = Field(default_factory=list, max_length=12)
    scene: Literal["street", "interior", "reader"] | None = None
    currentBuildingId: str | None = None


class ChatResponse(BaseModel):
    reply: str
    action: Literal["NONE", "ENTER_BUILDING", "FOCUS_STATION"]
    buildingId: str | None = None
    stationId: str | None = None


class ContactSubmission(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: str = Field(min_length=3, max_length=200)
    message: str = Field(min_length=1, max_length=2000)


def _building_summary_reply(building_id: str) -> str:
    b = BUILDING_BY_ID.get(building_id, {})
    name = b.get("name", building_id)
    owner = PORTFOLIO.get("owner", {})
    if building_id == "home-info":
        edus = ", ".join(e.get("degree", "") for e in PORTFOLIO.get("education", []))
        return (
            f"Let's head to {name}! {owner.get('name', '')} is a {owner.get('title', '')}. "
            f"Inside you'll find the bio, education ({edus}), and resume summary."
        )
    if building_id == "projects-hub":
        titles = ", ".join(p.get("title", "") for p in PORTFOLIO.get("projects", [])[:4])
        return f"Heading to the {name}! Featured projects include: {titles}. Click any pedestal inside to inspect tech stack and metrics."
    if building_id == "experience-tower":
        roles = ", ".join(f"{e.get('role', '')} at {e.get('company', '')}" for e in PORTFOLIO.get("experience", [])[:2])
        pub_count = len(PORTFOLIO.get("publications", []))
        cert_count = len(PORTFOLIO.get("certifications", []))
        return (
            f"Let's visit the {name}! It showcases {roles}, plus {cert_count} certification(s) "
            f"and {pub_count} publication(s) along the timeline gallery."
        )
    if building_id == "skills-lab":
        cats = ", ".join(s.get("category", "") for s in PORTFOLIO.get("skills", []))
        return f"Welcome to the {name}! Explore skill consoles covering {cats}."
    if building_id == "contact-hub":
        links = ", ".join(l.get("kind", "") for l in PORTFOLIO.get("contact", {}).get("links", []))
        avail = PORTFOLIO.get("contact", {}).get("availability", "")
        return f"Let's walk over to the {name}! You can reach {owner.get('name', '')} via {links} or the message terminal. {avail}".strip()
    return f"Heading to {name}."


_EXTRA_BUILDING_KEYWORDS: dict[str, set[str]] = {
    "home-info": {"who", "about", "bio", "education", "school", "degree", "university", "resume", "cv", "owner", "person"},
    "projects-hub": {"project", "projects", "built", "build", "portfolio", "demo", "apps", "app"},
    "experience-tower": {"experience", "research", "paper", "papers", "publication", "publications", "cert", "certif", "certificate", "certification", "certifications", "work", "job", "jobs", "career", "train", "training"},
    "skills-lab": {"skill", "skills", "language", "languages", "framework", "frameworks", "security", "systems", "stack", "tools", "tech"},
    "contact-hub": {"contact", "email", "reach", "hire", "message", "linkedin", "github", "connect", "links"},
}

_KIND_KEYWORDS: dict[str, set[str]] = {
    "bio": {"bio", "profile", "biography"},
    "education": {"education", "degree", "university", "college", "school"},
    "resume": {"resume", "cv"},
    "project": {"project"},
    "experience": {"job", "work", "company", "internship", "role"},
    "training": {"training", "bootcamp", "workshop", "course"},
    "certification": {"certificate", "certification", "cert", "credential"},
    "publication": {"paper", "publication", "research", "abstract", "venue"},
    "skillCategory": {"skill", "skills"},
    "contactLink": {"link", "github", "linkedin", "website"},
    "contactForm": {"message", "form", "hire"},
}


def fallback_reply(message: str, ctx: ChatRequest | None = None) -> ChatResponse:
    """Deterministic grounded responder that works with zero LLM connectivity."""
    tokens = _tokenize(message)
    token_set = set(tokens)
    meaningful_tokens = token_set - STOPWORDS

    # Broad greetings & help
    if token_set & {"hi", "hello", "hey", "greetings"} and len(meaningful_tokens) <= 2:
        area_list = ", ".join(f"{b['name']} ({b['subtitle']})" for b in BUILDINGS)
        owner_name = PORTFOLIO.get("owner", {}).get("name", "the owner")
        return ChatResponse(
            reply=(
                f"Hello! I'm the AI guide drone for {owner_name}'s 3D neighborhood. "
                f"Ask me about any area and I'll walk you there: {area_list}."
            ),
            action="NONE",
        )

    if "help" in token_set or (
        {"what", "can", "do"}.issubset(token_set) and len(meaningful_tokens) <= 4
    ):
        return ChatResponse(
            reply=(
                "I can guide you to any building or station in this portfolio: Home (bio, education, resume), "
                "Innovation Lab (projects), Experience Tower (work, training, certifications, publications), "
                "Skills Lab (tech stack), and Post Office (contact links and message form)."
            ),
            action="NONE",
        )

    # Check if the query is explicitly plural/broad for an entire building category
    broad_building_queries = {"projects", "skills", "experience", "certifications", "publications"}
    is_broad_plural = bool(token_set & broad_building_queries)

    # 1. Score stations
    best_station: dict[str, Any] | None = None
    best_station_score = 0

    for st in STATIONS:
        score = 0
        title_tokens = set(_tokenize(st["title"])) - STOPWORDS - GENERIC_KIND_WORDS
        kw_tokens = set()
        for kw in st.get("keywords", []):
            kw_tokens.update(_tokenize(str(kw)))
        kw_tokens = kw_tokens - STOPWORDS - GENERIC_KIND_WORDS

        score += 3 * len(meaningful_tokens & title_tokens)
        score += 2 * len(meaningful_tokens & kw_tokens)
        kind_words = _KIND_KEYWORDS.get(st["kind"], set())
        if token_set & kind_words:
            score += 1

        # Prefer specific item matches over generic broad queries
        if is_broad_plural and len(meaningful_tokens & title_tokens) == 0 and len(meaningful_tokens & kw_tokens) == 0:
            score = min(score, 2)

        if score > best_station_score:
            best_station_score = score
            best_station = st

    if best_station is not None and best_station_score >= 3:
        b_id = best_station["buildingId"]
        b_name = BUILDING_BY_ID.get(b_id, {}).get("name", b_id)
        return ChatResponse(
            reply=f"{best_station['summary']} Let me take you to {best_station['title']} in {b_name}.",
            action="FOCUS_STATION",
            buildingId=b_id,
            stationId=best_station["id"],
        )

    # 2. Score buildings
    best_building_id: str | None = None
    best_building_score = 0

    for b in BUILDINGS:
        b_id = b["id"]
        b_keywords = set()
        for kw in b.get("keywords", []):
            b_keywords.update(_tokenize(str(kw)))
        b_keywords |= _EXTRA_BUILDING_KEYWORDS.get(b_id, set())

        score = 0
        for tok in token_set:
            if tok in b_keywords:
                score += 2
            elif any(tok.startswith(k) or k.startswith(tok) for k in b_keywords if len(tok) >= 4 and len(k) >= 4):
                score += 1

        if ctx and ctx.currentBuildingId == b_id and "here" in token_set:
            score += 2

        if score > best_building_score:
            best_building_score = score
            best_building_id = b_id

    if best_building_id is not None and best_building_score >= 1:
        return ChatResponse(
            reply=_building_summary_reply(best_building_id),
            action="ENTER_BUILDING",
            buildingId=best_building_id,
            stationId=None,
        )

    return ChatResponse(
        reply=(
            "I only know what is in this portfolio. Try asking about projects, experience, "
            "skills, education, or how to get in touch — or visit the Post Office to reach out directly."
        ),
        action="NONE",
    )


def _repair_response(raw: ChatResponse, original_message: str, ctx: ChatRequest | None) -> ChatResponse:
    """Enforce all response invariants against PORTFOLIO."""
    reply = raw.reply.strip()
    if not reply:
        return fallback_reply(original_message, ctx)

    action = raw.action
    building_id = raw.buildingId
    station_id = raw.stationId

    if action == "FOCUS_STATION":
        if station_id and station_id in STATION_BY_ID:
            owner_building = station_building(station_id)
            return ChatResponse(
                reply=reply,
                action="FOCUS_STATION",
                buildingId=owner_building,
                stationId=station_id,
            )
        if building_id and building_id in BUILDING_BY_ID:
            return ChatResponse(
                reply=reply,
                action="ENTER_BUILDING",
                buildingId=building_id,
                stationId=None,
            )
        return ChatResponse(reply=reply, action="NONE", buildingId=None, stationId=None)

    if action == "ENTER_BUILDING":
        if building_id and building_id in BUILDING_BY_ID:
            return ChatResponse(
                reply=reply,
                action="ENTER_BUILDING",
                buildingId=building_id,
                stationId=None,
            )
        if station_id and station_id in STATION_BY_ID:
            return ChatResponse(
                reply=reply,
                action="FOCUS_STATION",
                buildingId=station_building(station_id),
                stationId=station_id,
            )
        return ChatResponse(reply=reply, action="NONE", buildingId=None, stationId=None)

    return ChatResponse(reply=reply, action="NONE", buildingId=None, stationId=None)


def _extract_json_object(text: str) -> dict[str, Any]:
    cleaned = text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```[a-zA-Z0-9_-]*\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    start = cleaned.find("{")
    end = cleaned.rfind("}")
    if start == -1 or end == -1 or end <= start:
        raise ValueError("No JSON object found in LLM output")
    return json.loads(cleaned[start : end + 1])


client = AsyncOpenAI(base_url=LLM_BASE_URL, api_key=LLM_API_KEY, timeout=LLM_TIMEOUT)
_health_cache: dict[str, Any] = {"ts": 0.0, "llm": "unknown"}


async def _probe_llm() -> str:
    now = time.monotonic()
    if now - _health_cache["ts"] < 15.0:
        return _health_cache["llm"]
    probe_client = AsyncOpenAI(base_url=LLM_BASE_URL, api_key=LLM_API_KEY, timeout=1.5)
    try:
        await probe_client.models.list()
        state = "up"
    except Exception:
        state = "down"
    _health_cache["ts"] = now
    _health_cache["llm"] = state
    return state


app = FastAPI(title="3D Neighborhood AI Portfolio API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS or ["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
async def health() -> dict[str, str]:
    llm_state = await _probe_llm()
    return {
        "status": "ok",
        "llm": llm_state,
        "model": LLM_MODEL,
        "mode": "llm" if llm_state == "up" else "fallback",
    }


@app.get("/api/portfolio")
async def get_portfolio() -> dict[str, Any]:
    return PORTFOLIO


@app.post("/api/contact")
async def submit_contact(payload: ContactSubmission) -> dict[str, str]:
    owner_email = PORTFOLIO.get("owner", {}).get("email", "you@example.com")
    return {
        "status": "ok",
        "mode": "mailto",
        "recipient": owner_email,
        "message": f"Prepared message from {payload.name} for {owner_email}.",
    }


@app.post("/api/chat", response_model=ChatResponse)
async def chat(req: ChatRequest) -> ChatResponse:
    context_note = ""
    if req.scene:
        context_note += f"[Context: user is in {req.scene} view"
        if req.currentBuildingId:
            context_note += f", inside building {req.currentBuildingId}"
        context_note += "]\n"

    history_msgs = [{"role": t.role, "content": t.content} for t in req.history[-12:]]
    messages = [
        {"role": "system", "content": SYSTEM_PROMPT},
        *history_msgs,
        {"role": "user", "content": f"{context_note}{req.message}"},
    ]

    try:
        try:
            completion = await client.chat.completions.create(
                model=LLM_MODEL,
                temperature=0.2,
                max_tokens=500,
                messages=messages,
                response_format={"type": "json_object"},
            )
        except Exception:
            # Some OpenAI-compatible servers / models reject response_format
            completion = await client.chat.completions.create(
                model=LLM_MODEL,
                temperature=0.2,
                max_tokens=500,
                messages=messages,
            )

        raw_content = completion.choices[0].message.content or ""
        parsed = _extract_json_object(raw_content)
        validated = ChatResponse.model_validate(parsed)
        return _repair_response(validated, req.message, req)
    except Exception:
        return fallback_reply(req.message, req)


def _run_selftest() -> None:
    quick_prompts = [
        ("Who are you?", "home-info"),
        ("Show me your projects", "projects-hub"),
        ("What is your experience?", "experience-tower"),
        ("What skills do you have?", "skills-lab"),
        ("Tell me about your education", "home-info"),
        ("How can I contact you?", "contact-hub"),
    ]
    for prompt, expected_building in quick_prompts:
        res = fallback_reply(prompt)
        assert res.reply.strip(), f"Empty reply for {prompt}"
        assert res.buildingId == expected_building, (
            f"Prompt {prompt!r} routed to {res.buildingId!r}, expected {expected_building!r}"
        )
        if res.action == "FOCUS_STATION":
            assert res.stationId in STATION_BY_ID
            assert station_building(res.stationId) == res.buildingId
        elif res.action == "ENTER_BUILDING":
            assert res.stationId is None

    # Verify specific project & station consistency
    first_project = PORTFOLIO["projects"][0]
    proj_res = fallback_reply(f"Tell me about {first_project['title']}")
    assert proj_res.action == "FOCUS_STATION", f"Expected FOCUS_STATION, got {proj_res}"
    assert proj_res.stationId == first_project["id"]
    assert proj_res.buildingId == "projects-hub"

    for st in STATIONS:
        assert station_building(st["id"]) == st["buildingId"], f"Mismatch for {st['id']}"

    print(f"Selftest passed: {len(quick_prompts)} quick prompts + {len(STATIONS)} stations verified.")


if __name__ == "__main__" and "--selftest" in sys.argv:
    _run_selftest()
