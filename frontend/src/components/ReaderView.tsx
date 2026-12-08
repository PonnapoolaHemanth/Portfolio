import {
  Bot,
  Box,
  ExternalLink,
  Mail,
} from 'lucide-react';
import { BUILDINGS, getStation, portfolio } from '../data/portfolioData';
import { supportsWebGL } from '../lib/webgl';
import { useWorldStore } from '../store/useWorldStore';
import { ChatDrawer } from './AiCompanion';
import { StationModal } from './StationModal';

export function ReaderView() {
  const setReaderMode = useWorldStore((s) => s.setReaderMode);
  const openStation = useWorldStore((s) => s.openStation);
  const toggleChat = useWorldStore((s) => s.toggleChat);
  const chatOpen = useWorldStore((s) => s.chatOpen);

  const webglAvailable = supportsWebGL();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Sticky header & navigation */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-slate-950/90 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            {portfolio.owner.avatarEmoji && (
              <span className="text-xl">{portfolio.owner.avatarEmoji}</span>
            )}
            <div className="min-w-0">
              <p className="font-bold text-sm text-white truncate">
                {portfolio.owner.name}
              </p>
              <p className="text-xs text-slate-400 truncate">
                {portfolio.owner.title}
              </p>
            </div>
          </div>

          <nav aria-label="Portfolio sections" className="flex flex-wrap gap-2">
            {BUILDINGS.map((b) => (
              <a
                key={b.id}
                href={`#section-${b.id}`}
                className="px-2.5 py-1 rounded-full text-xs text-slate-200 bg-white/5 hover:bg-white/15 border border-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
              >
                {b.name}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleChat}
              aria-expanded={chatOpen}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-cyan-500/20 text-cyan-200 border border-cyan-400/40 hover:bg-cyan-500/30 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
            >
              <Bot className="w-3.5 h-3.5" />
              <span>AI Guide</span>
            </button>

            {webglAvailable && (
              <button
                type="button"
                onClick={() => setReaderMode(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-indigo-500 hover:bg-indigo-400 text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
              >
                <Box className="w-3.5 h-3.5" />
                <span>Switch to 3D</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-12 pb-28">
        {/* Home: Bio, Education, Resume */}
        <section
          id="section-home-info"
          tabIndex={-1}
          className="scroll-mt-24 space-y-6 focus:outline-none"
        >
          <div className="rounded-2xl p-6 bg-slate-900/80 border border-white/10 space-y-3">
            <p className="text-xs uppercase tracking-wider text-amber-300 font-semibold">
              {portfolio.owner.location}
            </p>
            <h1 className="text-3xl font-bold text-white">
              {portfolio.owner.name}
            </h1>
            <p className="text-base text-amber-200">{portfolio.owner.title}</p>
            <p className="text-sm text-slate-300 leading-relaxed max-w-3xl">
              {portfolio.owner.bio}
            </p>
            <p className="text-xs text-slate-400">{portfolio.owner.tagline}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {portfolio.education.map((edu) => (
              <article
                key={edu.id}
                className="rounded-2xl p-5 bg-slate-900/70 border border-white/10 space-y-2"
              >
                <p className="text-xs text-amber-300 font-semibold">
                  Education · {edu.period}
                </p>
                <h2 className="text-lg font-semibold text-white">
                  {edu.degree}
                </h2>
                <p className="text-sm text-slate-300">
                  {edu.institution} — {edu.field}
                </p>
                <p className="text-sm text-slate-300">{edu.details}</p>
                <ul className="text-xs text-slate-300 list-disc list-inside space-y-1 pt-1">
                  {edu.highlights.map((h) => (
                    <li key={h}>{h}</li>
                  ))}
                </ul>
              </article>
            ))}

            <article className="rounded-2xl p-5 bg-slate-900/70 border border-white/10 space-y-2">
              <p className="text-xs text-amber-300 font-semibold">
                Resume Summary
              </p>
              <h2 className="text-lg font-semibold text-white">
                {portfolio.resumeSummary.headline}
              </h2>
              <p className="text-sm text-slate-300">
                {portfolio.resumeSummary.summary}
              </p>
              <ul className="text-xs text-slate-300 list-disc list-inside space-y-1 pt-1">
                {portfolio.resumeSummary.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </article>
          </div>
        </section>

        {/* Projects Hub */}
        <section
          id="section-projects-hub"
          tabIndex={-1}
          className="scroll-mt-24 space-y-4 focus:outline-none"
        >
          <h2 className="text-2xl font-bold text-white">Projects</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {portfolio.projects.map((proj) => (
              <article
                key={proj.id}
                className="rounded-2xl p-5 bg-slate-900/70 border border-cyan-500/20 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <p className="text-xs text-cyan-300 font-semibold">
                    {proj.year} · {proj.role}
                  </p>
                  <h3 className="text-lg font-bold text-white">{proj.title}</h3>
                  <p className="text-sm text-slate-300">{proj.description}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {proj.tech.map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 rounded-full text-xs bg-cyan-500/15 border border-cyan-400/25 text-cyan-200"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                  <div className="flex gap-3 text-xs text-slate-300">
                    {proj.metrics.map((m) => (
                      <span key={m.label}>
                        <strong className="text-cyan-300">{m.value}</strong>{' '}
                        {m.label}
                      </span>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => openStation(proj.id)}
                    className="text-xs font-medium text-cyan-300 hover:text-cyan-200 cursor-pointer"
                  >
                    Inspect details →
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Experience Tower */}
        <section
          id="section-experience-tower"
          tabIndex={-1}
          className="scroll-mt-24 space-y-4 focus:outline-none"
        >
          <h2 className="text-2xl font-bold text-white">
            Experience, Certifications & Research
          </h2>
          <div className="space-y-3">
            {portfolio.experience.map((exp) => (
              <article
                key={exp.id}
                className="rounded-2xl p-5 bg-slate-900/70 border border-indigo-500/20 space-y-2"
              >
                <div className="flex flex-wrap justify-between gap-2">
                  <h3 className="text-lg font-semibold text-white">
                    {exp.role} — {exp.company}
                  </h3>
                  <span className="text-xs text-indigo-300 font-medium">
                    {exp.period} · {exp.location}
                  </span>
                </div>
                <p className="text-sm text-slate-300">{exp.summary}</p>
                <ul className="text-xs text-slate-300 list-disc list-inside space-y-1">
                  {exp.achievements.map((a) => (
                    <li key={a}>{a}</li>
                  ))}
                </ul>
              </article>
            ))}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {portfolio.training.map((tr) => (
                <article
                  key={tr.id}
                  className="rounded-2xl p-4 bg-slate-900/70 border border-white/10 space-y-1.5"
                >
                  <p className="text-xs text-indigo-300">Training · {tr.period}</p>
                  <h3 className="text-sm font-semibold text-white">{tr.title}</h3>
                  <p className="text-xs text-slate-400">{tr.provider}</p>
                  <p className="text-xs text-slate-300">{tr.details}</p>
                </article>
              ))}
              {portfolio.certifications.map((cert) => (
                <article
                  key={cert.id}
                  className="rounded-2xl p-4 bg-slate-900/70 border border-white/10 space-y-1.5"
                >
                  <p className="text-xs text-violet-300">
                    Certification · {cert.year}
                  </p>
                  <h3 className="text-sm font-semibold text-white">
                    {cert.title}
                  </h3>
                  <p className="text-xs text-slate-400">{cert.issuer}</p>
                </article>
              ))}
              {portfolio.publications.map((pub) => (
                <article
                  key={pub.id}
                  className="rounded-2xl p-4 bg-slate-900/70 border border-white/10 space-y-1.5"
                >
                  <p className="text-xs text-sky-300">
                    Publication · {pub.venue} ({pub.year})
                  </p>
                  <h3 className="text-sm font-semibold text-white">
                    {pub.title}
                  </h3>
                  <p className="text-xs text-slate-300">{pub.abstract}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Skills Lab */}
        <section
          id="section-skills-lab"
          tabIndex={-1}
          className="scroll-mt-24 space-y-4 focus:outline-none"
        >
          <h2 className="text-2xl font-bold text-white">Skills</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {portfolio.skills.map((cat) => (
              <article
                key={cat.id}
                className="rounded-2xl p-5 bg-slate-900/70 border border-fuchsia-500/20 space-y-3"
              >
                <h3 className="text-base font-semibold text-fuchsia-200">
                  {cat.category}
                </h3>
                <div className="flex flex-wrap gap-2">
                  {cat.items.map((item) => (
                    <span
                      key={item.name}
                      className="px-2.5 py-1 rounded-lg text-xs bg-fuchsia-500/15 border border-fuchsia-400/25 text-fuchsia-100"
                    >
                      {item.name}
                      {item.level ? ` (${item.level})` : ''}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Contact Hub */}
        <section
          id="section-contact-hub"
          tabIndex={-1}
          className="scroll-mt-24 space-y-4 focus:outline-none"
        >
          <h2 className="text-2xl font-bold text-white">Contact & Links</h2>
          <div className="rounded-2xl p-5 bg-slate-900/70 border border-emerald-500/25 space-y-4">
            <p className="text-sm text-slate-300">
              {portfolio.contact.availability}
            </p>
            <div className="flex flex-wrap gap-2.5">
              {portfolio.contact.links.map((link) => (
                <a
                  key={link.id}
                  href={link.url}
                  target={link.kind === 'email' ? undefined : '_blank'}
                  rel={link.kind === 'email' ? undefined : 'noopener noreferrer'}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-emerald-500/25 border border-white/15 text-xs font-medium text-white"
                >
                  <span>{link.label}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ))}
              {portfolio.contact.formEnabled && getStation('contact-form') && (
                <button
                  type="button"
                  onClick={() => openStation('contact-form')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs cursor-pointer"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Open Message Form</span>
                </button>
              )}
            </div>
          </div>
        </section>
      </main>

      <StationModal />
      <ChatDrawer />
    </div>
  );
}
