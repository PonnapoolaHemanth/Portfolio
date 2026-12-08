import {
  BUILDINGS,
  STATIONS,
  portfolio,
} from '../data/portfolioData';
import type {
  BuildingId,
  ChatResponse,
  ChatTurn,
  HealthStatus,
} from '../types';

const STOPWORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'has',
  'how', 'i', 'in', 'is', 'it', 'me', 'my', 'of', 'on', 'or', 'our', 'show',
  'tell', 'that', 'the', 'their', 'this', 'to', 'what', 'where', 'who',
  'with', 'you', 'your', 'sample', 'placeholder',
]);

const GENERIC_KIND_WORDS = new Set([
  'project', 'projects', 'skill', 'skills', 'experience', 'training',
  'certification', 'certifications', 'publication', 'publications',
  'contact', 'links', 'form', 'bio', 'resume', 'education',
]);

const EXTRA_BUILDING_KEYWORDS: Record<BuildingId, string[]> = {
  'home-info': ['who', 'about', 'bio', 'education', 'school', 'degree', 'university', 'resume', 'cv', 'owner'],
  'projects-hub': ['project', 'projects', 'built', 'build', 'portfolio', 'demo', 'apps', 'app'],
  'experience-tower': ['experience', 'research', 'paper', 'papers', 'publication', 'publications', 'cert', 'certificate', 'certification', 'certifications', 'work', 'job', 'jobs', 'career', 'train', 'training'],
  'skills-lab': ['skill', 'skills', 'language', 'languages', 'framework', 'frameworks', 'security', 'systems', 'stack', 'tools', 'tech'],
  'contact-hub': ['contact', 'email', 'reach', 'hire', 'message', 'linkedin', 'github', 'connect', 'links'],
};

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function summarizeBuilding(id: BuildingId): string {
  const b = BUILDINGS.find((item) => item.id === id);
  const name = b?.name ?? id;
  if (id === 'home-info') {
    const degrees = portfolio.education.map((e) => e.degree).join(', ');
    return `Let's head to ${name}! ${portfolio.owner.name} is a ${portfolio.owner.title}. Inside you'll find the bio, education (${degrees}), and resume summary.`;
  }
  if (id === 'projects-hub') {
    const titles = portfolio.projects.map((p) => p.title).join(', ');
    return `Heading to the ${name}! Featured projects include: ${titles}.`;
  }
  if (id === 'experience-tower') {
    const roles = portfolio.experience.map((e) => `${e.role} at ${e.company}`).join(', ');
    return `Let's visit ${name}! Highlights include ${roles}, ${portfolio.certifications.length} certification(s), and ${portfolio.publications.length} publication(s).`;
  }
  if (id === 'skills-lab') {
    const cats = portfolio.skills.map((s) => s.category).join(', ');
    return `Welcome to ${name}! Explore consoles covering ${cats}.`;
  }
  return `Let's walk over to ${name}! Reach ${portfolio.owner.name} via email (${portfolio.owner.email}), GitHub, LinkedIn, or the message terminal.`;
}

export function offlineFallbackReply(message: string): ChatResponse {
  const tokens = tokenize(message);
  const tokenSet = new Set(tokens);
  const meaningful = new Set(tokens.filter((t) => !STOPWORDS.has(t)));

  if (
    (tokenSet.has('hi') || tokenSet.has('hello') || tokenSet.has('hey')) &&
    meaningful.size <= 2
  ) {
    const areas = BUILDINGS.map((b) => `${b.name} (${b.subtitle})`).join(', ');
    return {
      reply: `Hello! I'm the AI guide drone for ${portfolio.owner.name}'s 3D neighborhood. Ask me about any area: ${areas}.`,
      action: 'NONE',
      buildingId: null,
      stationId: null,
    };
  }

  const broadPlural =
    tokenSet.has('projects') ||
    tokenSet.has('skills') ||
    tokenSet.has('experience') ||
    tokenSet.has('certifications') ||
    tokenSet.has('publications');

  let bestStation = null as (typeof STATIONS)[number] | null;
  let bestStationScore = 0;

  for (const st of STATIONS) {
    let score = 0;
    const titleTokens = new Set(
      tokenize(st.title).filter((t) => !STOPWORDS.has(t) && !GENERIC_KIND_WORDS.has(t))
    );
    const kwTokens = new Set(
      st.keywords
        .flatMap((k) => tokenize(k))
        .filter((t) => !STOPWORDS.has(t) && !GENERIC_KIND_WORDS.has(t))
    );

    for (const tok of meaningful) {
      if (titleTokens.has(tok)) score += 3;
      if (kwTokens.has(tok)) score += 2;
    }

    if (broadPlural && score < 3) {
      score = Math.min(score, 2);
    }

    if (score > bestStationScore) {
      bestStationScore = score;
      bestStation = st;
    }
  }

  if (bestStation && bestStationScore >= 3) {
    const bName = BUILDINGS.find((b) => b.id === bestStation.buildingId)?.name ?? bestStation.buildingId;
    return {
      reply: `${bestStation.summary} Let me take you to ${bestStation.title} in ${bName}.`,
      action: 'FOCUS_STATION',
      buildingId: bestStation.buildingId,
      stationId: bestStation.id,
    };
  }

  let bestBuilding: BuildingId | null = null;
  let bestBuildingScore = 0;

  for (const b of BUILDINGS) {
    const kws = new Set([
      ...b.keywords.flatMap((k) => tokenize(k)),
      ...EXTRA_BUILDING_KEYWORDS[b.id],
    ]);
    let score = 0;
    for (const tok of tokenSet) {
      if (kws.has(tok)) score += 2;
    }
    if (score > bestBuildingScore) {
      bestBuildingScore = score;
      bestBuilding = b.id;
    }
  }

  if (bestBuilding && bestBuildingScore >= 1) {
    return {
      reply: summarizeBuilding(bestBuilding),
      action: 'ENTER_BUILDING',
      buildingId: bestBuilding,
      stationId: null,
    };
  }

  return {
    reply:
      'I only know what is in this portfolio. Try asking about projects, experience, skills, education, or how to get in touch.',
    action: 'NONE',
    buildingId: null,
    stationId: null,
  };
}

export async function getHealth(): Promise<HealthStatus> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch('/api/health', { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as HealthStatus;
    return data;
  } catch {
    return {
      status: 'offline',
      llm: 'down',
      model: 'local-fallback',
      mode: 'offline',
    };
  } finally {
    window.clearTimeout(timer);
  }
}

export async function sendChat(
  message: string,
  history: ChatTurn[],
  ctx: { scene: 'street' | 'interior' | 'reader'; currentBuildingId: string | null }
): Promise<{ response: ChatResponse; source: 'llm' | 'fallback' | 'offline' }> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 25000);
  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        message,
        history: history.slice(-12),
        scene: ctx.scene,
        currentBuildingId: ctx.currentBuildingId,
      }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as ChatResponse;
    return { response: data, source: 'llm' };
  } catch {
    return { response: offlineFallbackReply(message), source: 'offline' };
  } finally {
    window.clearTimeout(timer);
  }
}
