import raw from '../../../shared/portfolio.json';
import type {
  BuildingConfig,
  BuildingId,
  Portfolio,
  StationRef,
} from '../types';

export const portfolio = raw as unknown as Portfolio;

export const BUILDING_IDS: BuildingId[] = [
  'home-info',
  'projects-hub',
  'experience-tower',
  'skills-lab',
  'contact-hub',
];

export function isBuildingId(id: string | null | undefined): id is BuildingId {
  return typeof id === 'string' && (BUILDING_IDS as string[]).includes(id);
}

export function stationBuilding(stationId: string): BuildingId | null {
  if (stationId.startsWith('home-')) return 'home-info';
  if (stationId.startsWith('project-')) return 'projects-hub';
  if (
    stationId.startsWith('exp-') ||
    stationId.startsWith('training-') ||
    stationId.startsWith('cert-') ||
    stationId.startsWith('pub-')
  ) {
    return 'experience-tower';
  }
  if (stationId.startsWith('skills-')) return 'skills-lab';
  if (stationId.startsWith('contact-')) return 'contact-hub';
  return null;
}

export interface BuildingPlacement {
  side: 'left' | 'right';
  center: [number, number, number];
  door: [number, number, number];
  signY: number;
  accent: string;
}

export const BUILDING_COORDS: Record<BuildingId, BuildingPlacement> = {
  'home-info': {
    side: 'left',
    center: [-11, 0, 22],
    door: [-6.2, 0, 22],
    signY: 8.6,
    accent: '#fbbf24',
  },
  'projects-hub': {
    side: 'right',
    center: [11, 0, 10],
    door: [6.2, 0, 10],
    signY: 9.8,
    accent: '#22d3ee',
  },
  'experience-tower': {
    side: 'left',
    center: [-11, 0, -4],
    door: [-6.2, 0, -4],
    signY: 19.5,
    accent: '#818cf8',
  },
  'skills-lab': {
    side: 'right',
    center: [11, 0, -16],
    door: [6.2, 0, -16],
    signY: 9.5,
    accent: '#e879f9',
  },
  'contact-hub': {
    side: 'left',
    center: [-11, 0, -27],
    door: [-6.2, 0, -27],
    signY: 7.4,
    accent: '#34d399',
  },
};

export const BUILDINGS: BuildingConfig[] = portfolio.buildings;

export function getBuilding(id: BuildingId): BuildingConfig {
  return (
    BUILDINGS.find((b) => b.id === id) ?? {
      id,
      name: id,
      subtitle: '',
      theme: '',
      keywords: [],
    }
  );
}

function buildStations(data: Portfolio): StationRef[] {
  const stations: StationRef[] = [];

  stations.push({
    id: 'home-bio',
    kind: 'bio',
    buildingId: 'home-info',
    title: `${data.owner.name} — Bio`,
    subtitle: data.owner.title,
    keywords: [data.owner.name, data.owner.title, data.owner.location, 'bio', 'profile'],
    summary: `${data.owner.name}: ${data.owner.title}. ${data.owner.bio}`,
    payload: { kind: 'bio', data: data.owner },
  });

  for (const edu of data.education) {
    stations.push({
      id: edu.id,
      kind: 'education',
      buildingId: stationBuilding(edu.id) ?? 'home-info',
      title: `${edu.degree} — ${edu.institution}`,
      subtitle: edu.period,
      keywords: [edu.institution, edu.degree, edu.field, 'education', 'degree', 'university'],
      summary: `${edu.degree} in ${edu.field} at ${edu.institution} (${edu.period}).`,
      payload: { kind: 'education', data: edu },
    });
  }

  if (data.resumeSummary) {
    stations.push({
      id: data.resumeSummary.id,
      kind: 'resume',
      buildingId: stationBuilding(data.resumeSummary.id) ?? 'home-info',
      title: data.resumeSummary.headline,
      subtitle: 'Resume Snapshot',
      keywords: ['resume', 'cv', 'summary', 'highlights'],
      summary: data.resumeSummary.summary,
      payload: { kind: 'resume', data: data.resumeSummary },
    });
  }

  for (const proj of data.projects) {
    stations.push({
      id: proj.id,
      kind: 'project',
      buildingId: stationBuilding(proj.id) ?? 'projects-hub',
      title: proj.title,
      subtitle: proj.tagline,
      keywords: [...proj.tech, proj.role, proj.year, 'project'],
      summary: `${proj.title}: ${proj.tagline}. Tech: ${proj.tech.slice(0, 4).join(', ')}.`,
      payload: { kind: 'project', data: proj },
    });
  }

  for (const exp of data.experience) {
    stations.push({
      id: exp.id,
      kind: 'experience',
      buildingId: stationBuilding(exp.id) ?? 'experience-tower',
      title: `${exp.role} @ ${exp.company}`,
      subtitle: exp.period,
      keywords: [exp.company, exp.role, ...exp.tech, 'job', 'work', 'experience'],
      summary: `${exp.role} at ${exp.company} (${exp.period}). ${exp.summary}`,
      payload: { kind: 'experience', data: exp },
    });
  }

  for (const tr of data.training) {
    stations.push({
      id: tr.id,
      kind: 'training',
      buildingId: stationBuilding(tr.id) ?? 'experience-tower',
      title: tr.title,
      subtitle: `${tr.provider} · ${tr.period}`,
      keywords: [tr.provider, 'training', 'workshop', 'bootcamp'],
      summary: `${tr.title} via ${tr.provider} (${tr.period}).`,
      payload: { kind: 'training', data: tr },
    });
  }

  for (const cert of data.certifications) {
    stations.push({
      id: cert.id,
      kind: 'certification',
      buildingId: stationBuilding(cert.id) ?? 'experience-tower',
      title: cert.title,
      subtitle: `${cert.issuer} · ${cert.year}`,
      keywords: [cert.issuer, cert.year, 'certificate', 'certification', 'cert'],
      summary: `${cert.title} issued by ${cert.issuer} (${cert.year}).`,
      payload: { kind: 'certification', data: cert },
    });
  }

  for (const pub of data.publications) {
    stations.push({
      id: pub.id,
      kind: 'publication',
      buildingId: stationBuilding(pub.id) ?? 'experience-tower',
      title: pub.title,
      subtitle: `${pub.venue} · ${pub.year}`,
      keywords: [pub.venue, pub.year, 'paper', 'publication', 'research'],
      summary: `${pub.title} (${pub.venue}, ${pub.year}).`,
      payload: { kind: 'publication', data: pub },
    });
  }

  for (const cat of data.skills) {
    const names = cat.items.map((item) => item.name);
    stations.push({
      id: cat.id,
      kind: 'skillCategory',
      buildingId: stationBuilding(cat.id) ?? 'skills-lab',
      title: cat.category,
      subtitle: `${cat.items.length} skills`,
      keywords: [...names, 'skill', 'skills', 'stack'],
      summary: `${cat.category}: ${names.join(', ')}.`,
      payload: { kind: 'skillCategory', data: cat },
    });
  }

  for (const link of data.contact.links) {
    stations.push({
      id: link.id,
      kind: 'contactLink',
      buildingId: stationBuilding(link.id) ?? 'contact-hub',
      title: link.label,
      subtitle: link.kind.toUpperCase(),
      keywords: [link.kind, link.label, 'contact', 'link'],
      summary: `${link.label}: ${link.url}`,
      payload: { kind: 'contactLink', data: link },
    });
  }

  if (data.contact.formEnabled) {
    stations.push({
      id: 'contact-form',
      kind: 'contactForm',
      buildingId: 'contact-hub',
      title: 'Send a Message',
      subtitle: data.owner.email,
      keywords: ['message', 'send', 'form', 'reach', 'hire', 'email'],
      summary: `Direct email: ${data.owner.email}. ${data.contact.availability}`,
      payload: {
        kind: 'contactForm',
        data: { ...data.contact, email: data.owner.email },
      },
    });
  }

  return stations;
}

export const STATIONS: StationRef[] = buildStations(portfolio);

export const STATION_TO_BUILDING: Record<string, BuildingId> = Object.fromEntries(
  STATIONS.map((s) => [s.id, s.buildingId])
) as Record<string, BuildingId>;

export function getStation(id: string | null | undefined): StationRef | null {
  if (!id) return null;
  return STATIONS.find((s) => s.id === id) ?? null;
}

export function getStationsForBuilding(buildingId: BuildingId): StationRef[] {
  return STATIONS.filter((s) => s.buildingId === buildingId);
}

export const QUICK_PROMPTS: string[] = [
  'Who are you?',
  'Show me your projects',
  'What is your experience?',
  'What skills do you have?',
  'Tell me about your education',
  'How can I contact you?',
];
