export type BuildingId =
  | 'home-info'
  | 'projects-hub'
  | 'experience-tower'
  | 'skills-lab'
  | 'contact-hub';

export type StationKind =
  | 'bio'
  | 'education'
  | 'resume'
  | 'project'
  | 'experience'
  | 'training'
  | 'certification'
  | 'publication'
  | 'skillCategory'
  | 'contactLink'
  | 'contactForm';

export interface OwnerInfo {
  name: string;
  title: string;
  tagline: string;
  location: string;
  bio: string;
  email: string;
  avatarEmoji?: string;
}

export interface EducationItem {
  id: string;
  institution: string;
  degree: string;
  field: string;
  period: string;
  details: string;
  highlights: string[];
}

export interface ResumeSummary {
  id: string;
  headline: string;
  summary: string;
  highlights: string[];
  resumeUrl: string | null;
}

export interface ProjectMetric {
  label: string;
  value: string;
}

export interface ProjectLink {
  label: string;
  url: string;
}

export interface ProjectItem {
  id: string;
  title: string;
  tagline: string;
  description: string;
  tech: string[];
  metrics: ProjectMetric[];
  links: ProjectLink[];
  year: string;
  role: string;
}

export interface ExperienceItem {
  id: string;
  company: string;
  role: string;
  period: string;
  location: string;
  summary: string;
  achievements: string[];
  tech: string[];
}

export interface TrainingItem {
  id: string;
  title: string;
  provider: string;
  period: string;
  details: string;
}

export interface CertificationItem {
  id: string;
  title: string;
  issuer: string;
  year: string;
  credentialUrl: string | null;
}

export interface PublicationItem {
  id: string;
  title: string;
  venue: string;
  year: string;
  authors: string;
  abstract: string;
  url: string | null;
}

export interface SkillItem {
  name: string;
  level?: string;
}

export interface SkillCategory {
  id: string;
  category: string;
  items: SkillItem[];
}

export type ContactLinkKind = 'email' | 'github' | 'linkedin' | 'website' | 'other';

export interface ContactLink {
  id: string;
  label: string;
  url: string;
  kind: ContactLinkKind;
}

export interface ContactInfo {
  links: ContactLink[];
  formEnabled: boolean;
  availability: string;
}

export interface BuildingConfig {
  id: BuildingId;
  name: string;
  subtitle: string;
  theme: string;
  keywords: string[];
}

export interface Portfolio {
  owner: OwnerInfo;
  education: EducationItem[];
  resumeSummary: ResumeSummary;
  projects: ProjectItem[];
  experience: ExperienceItem[];
  training: TrainingItem[];
  certifications: CertificationItem[];
  publications: PublicationItem[];
  skills: SkillCategory[];
  contact: ContactInfo;
  buildings: BuildingConfig[];
}

export type StationPayload =
  | { kind: 'bio'; data: OwnerInfo }
  | { kind: 'education'; data: EducationItem }
  | { kind: 'resume'; data: ResumeSummary }
  | { kind: 'project'; data: ProjectItem }
  | { kind: 'experience'; data: ExperienceItem }
  | { kind: 'training'; data: TrainingItem }
  | { kind: 'certification'; data: CertificationItem }
  | { kind: 'publication'; data: PublicationItem }
  | { kind: 'skillCategory'; data: SkillCategory }
  | { kind: 'contactLink'; data: ContactLink }
  | { kind: 'contactForm'; data: ContactInfo & { email: string } };

export interface StationRef {
  id: string;
  kind: StationKind;
  buildingId: BuildingId;
  title: string;
  subtitle: string;
  keywords: string[];
  summary: string;
  payload: StationPayload;
}
