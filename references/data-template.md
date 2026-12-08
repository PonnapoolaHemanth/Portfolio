# Portfolio dataset reference

`shared/portfolio.json` is the only place portfolio facts live. Both `portfolioData.ts` and `backend/main.py` read it.

## Contents
1. ID conventions
2. Schema
3. Placeholder defaults (use for any field the user skips)
4. TypeScript side (`portfolioData.ts`)
5. Station-to-building mapping

## 1. ID conventions

- Building IDs are fixed: `home-info`, `projects-hub`, `experience-tower`, `skills-lab`, `contact-hub`.
- Station IDs are `kebab-case`, globally unique, and prefixed by kind:
  `home-bio`, `home-education`, `home-resume`, `project-<slug>`, `exp-<slug>`, `training-<slug>`, `cert-<slug>`, `pub-<slug>`, `skills-<category-slug>`, `contact-links`, `contact-form`.
- Slugs come from the title (lowercase, spaces to hyphens, strip punctuation). Ensure no two items collide; append `-2` if they do.

## 2. Schema

```jsonc
{
  "owner": {
    "name": "string", "title": "string", "tagline": "string",
    "location": "string", "bio": "string (2-4 sentences)",
    "email": "string", "avatarEmoji": "string (optional)"
  },
  "education": [
    { "id": "home-education", "institution": "", "degree": "", "field": "", "period": "", "details": "", "highlights": ["string"] }
  ],
  "resumeSummary": {
    "id": "home-resume", "headline": "", "summary": "", "highlights": ["string"], "resumeUrl": "string or null"
  },
  "projects": [
    {
      "id": "project-<slug>", "title": "", "tagline": "", "description": "",
      "tech": ["string"], "metrics": [{ "label": "", "value": "" }],
      "links": [{ "label": "", "url": "" }], "year": "", "role": ""
    }
  ],
  "experience": [
    { "id": "exp-<slug>", "company": "", "role": "", "period": "", "location": "", "summary": "", "achievements": ["string"], "tech": ["string"] }
  ],
  "training": [
    { "id": "training-<slug>", "title": "", "provider": "", "period": "", "details": "" }
  ],
  "certifications": [
    { "id": "cert-<slug>", "title": "", "issuer": "", "year": "", "credentialUrl": "string or null" }
  ],
  "publications": [
    { "id": "pub-<slug>", "title": "", "venue": "", "year": "", "authors": "", "abstract": "", "url": "string or null" }
  ],
  "skills": [
    { "id": "skills-<category-slug>", "category": "Programming Languages | Frameworks & Libraries | Security & Systems | ...",
      "items": [{ "name": "", "level": "string (optional)" }] }
  ],
  "contact": {
    "links": [{ "id": "contact-<slug>", "label": "", "url": "", "kind": "email | github | linkedin | website | other" }],
    "formEnabled": true,
    "availability": "string"
  },
  "buildings": [
    { "id": "home-info", "name": "Home", "subtitle": "Personal Info", "theme": "Residence",
      "keywords": ["about", "bio", "education", "resume", "who", "personal"] }
    // one entry per fixed building ID, with routing keywords used by the fallback responder
  ]
}
```

Experience, training, certifications and publications all live in `experience-tower`; the tower interior lists them chronologically in one timeline gallery. Skills categories are `skills-lab` stations. Contact links and the form are `contact-hub` stations.

## 3. Placeholder defaults

Use for omitted fields. Placeholders must be obviously placeholders so the owner can find and replace them; never fabricate plausible real-world credentials.

- owner: name `Your Name`, title `Your Title`, tagline `Edit shared/portfolio.json to make this portfolio yours.`, location `Your City, Country`, email `you@example.com`.
- education: one entry, `Your University`, `Your Degree`, period `20XX - 20XX`.
- projects: three entries - `Project One`, `Project Two`, `Project Three` - each with a one-line description, 3 tech badges, 2 metrics (e.g. `Users: 1,000`), and a link to `https://github.com/your-username`.
- experience: two entries - `Your Company`, role `Your Role`.
- training: one entry; certifications: two entries; publications: one entry titled `Your Research Paper Title`.
- skills: three categories - Programming Languages (e.g. Python, TypeScript, C++), Frameworks & Libraries (e.g. React, FastAPI, Node.js), Security & Systems (e.g. Linux, Networking, Cryptography basics) - these are generic categories, mark levels as omitted.
- contact: email, GitHub `https://github.com/your-username`, LinkedIn `https://www.linkedin.com/in/your-username`.

Every list needs at least one entry so each room has at least one station; the street must never contain an empty room.

## 4. TypeScript side

`types.ts` declares interfaces matching the schema, plus `BuildingId` as a union of the five literals and `StationKind`.

`portfolioData.ts`:

```ts
import raw from '../../../shared/portfolio.json';
import type { Portfolio, BuildingId, StationRef } from '../types';

export const portfolio = raw as unknown as Portfolio;
export const BUILDING_IDS: BuildingId[] = ['home-info','projects-hub','experience-tower','skills-lab','contact-hub'];
export const BUILDINGS = portfolio.buildings;
export const STATIONS: StationRef[] = buildStations(portfolio);   // flat list: { id, kind, buildingId, title, subtitle, payload }
export const STATION_TO_BUILDING: Record<string, BuildingId> = Object.fromEntries(STATIONS.map(s => [s.id, s.buildingId]));
export const getStation = (id: string) => STATIONS.find(s => s.id === id) ?? null;
export const QUICK_PROMPTS = [
  'Who are you?', 'Show me your projects', 'What is your experience?',
  'What skills do you have?', 'Tell me about your education', 'How can I contact you?'
];
```

`buildStations` is the single function that decides which station IDs exist; the interiors, the modal, the reader view and the chat action handler all use `STATIONS`, so they can never disagree.

## 5. Station-to-building mapping

| Station kinds | Building |
|---|---|
| bio, education, resume | `home-info` |
| project | `projects-hub` |
| experience, training, certification, publication | `experience-tower` |
| skillCategory | `skills-lab` |
| contactLink, contactForm | `contact-hub` |

The backend rebuilds the same mapping from `portfolio.json` using the ID prefixes above; keep the prefix rules identical on both sides (a short `station_building(station_id)` helper in `main.py`, and a matching assertion in the quality checklist).
