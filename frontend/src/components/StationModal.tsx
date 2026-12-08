import {
  Award,
  BookOpen,
  Briefcase,
  Check,
  Copy,
  ExternalLink,
  FileText,
  GraduationCap,
  Mail,
  Send,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { getStation, portfolio } from '../data/portfolioData';
import { useWorldStore } from '../store/useWorldStore';
import type { StationPayload } from '../types';

function ContactFormBody({
  email,
  availability,
}: {
  email: string;
  availability: string;
}) {
  const [name, setName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [copied, setCopied] = useState(false);

  const mailtoHref = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(
    `Portfolio Inquiry from ${name || 'Visitor'}`
  )}&body=${encodeURIComponent(
    `${message}\n\nFrom: ${name} (${senderEmail})`
  )}`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email: senderEmail, message }),
      });
    } catch {
      // Fallback still builds mailto cleanly without requiring a mail server
    }
    setSubmitted(true);
    window.location.href = mailtoHref;
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-300">{availability}</p>

      <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-950/60 border border-white/10">
        <div className="flex items-center gap-2 text-sm text-emerald-300 truncate">
          <Mail className="w-4 h-4 shrink-0" />
          <span className="truncate">{email}</span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-xs text-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>

      {submitted ? (
        <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-100 text-sm space-y-2">
          <p className="font-semibold">Message ready in your mail client!</p>
          <p className="text-xs text-emerald-200">
            If your email app didn&apos;t open automatically, use{' '}
            <a href={mailtoHref} className="underline font-medium">
              this direct mailto link
            </a>{' '}
            or copy <code className="text-white">{email}</code> above.
          </p>
          <button
            type="button"
            onClick={() => setSubmitted(false)}
            className="text-xs px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            Compose another
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block text-xs text-slate-300 space-y-1">
              <span>Your Name</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                className="w-full rounded-xl bg-slate-950/70 border border-white/15 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
              />
            </label>
            <label className="block text-xs text-slate-300 space-y-1">
              <span>Your Email</span>
              <input
                type="email"
                required
                value={senderEmail}
                onChange={(e) => setSenderEmail(e.target.value)}
                placeholder="jane@example.com"
                className="w-full rounded-xl bg-slate-950/70 border border-white/15 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
              />
            </label>
          </div>
          <label className="block text-xs text-slate-300 space-y-1">
            <span>Message</span>
            <textarea
              required
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write a short note..."
              className="w-full rounded-xl bg-slate-950/70 border border-white/15 px-3 py-2 text-sm text-white focus:outline-none focus:ring-2 focus:ring-emerald-400"
            />
          </label>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
          >
            <Send className="w-4 h-4" />
            <span>Open Email Draft</span>
          </button>
        </form>
      )}
    </div>
  );
}

function PayloadContent({ payload }: { payload: StationPayload }) {
  switch (payload.kind) {
    case 'bio': {
      const o = payload.data;
      return (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            {o.avatarEmoji && (
              <span className="text-3xl p-2.5 rounded-2xl bg-white/10 border border-white/15">
                {o.avatarEmoji}
              </span>
            )}
            <div>
              <h3 className="text-xl font-bold text-white">{o.name}</h3>
              <p className="text-sm text-amber-300">{o.title}</p>
              <p className="text-xs text-slate-300">{o.location}</p>
            </div>
          </div>
          <p className="text-sm text-slate-200 leading-relaxed">{o.bio}</p>
          <p className="text-xs text-slate-300 italic">{o.tagline}</p>
        </div>
      );
    }

    case 'education': {
      const e = payload.data;
      return (
        <div className="space-y-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-amber-300 font-semibold">
              {e.period}
            </p>
            <h3 className="text-xl font-bold text-white">{e.degree}</h3>
            <p className="text-sm text-slate-200">
              {e.institution} · {e.field}
            </p>
          </div>
          <p className="text-sm text-slate-200 leading-relaxed">{e.details}</p>
          {e.highlights.length > 0 && (
            <ul className="space-y-1.5 text-sm text-slate-200 list-disc list-inside">
              {e.highlights.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
          )}
        </div>
      );
    }

    case 'resume': {
      const r = payload.data;
      return (
        <div className="space-y-4">
          <h3 className="text-xl font-bold text-white">{r.headline}</h3>
          <p className="text-sm text-slate-200 leading-relaxed">{r.summary}</p>
          <ul className="space-y-1.5 text-sm text-slate-200 list-disc list-inside">
            {r.highlights.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
          {r.resumeUrl && (
            <a
              href={r.resumeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm"
            >
              <FileText className="w-4 h-4" />
              <span>View Full Resume</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      );
    }

    case 'project': {
      const p = payload.data;
      return (
        <div className="space-y-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-cyan-300 font-semibold">
              {p.year} · {p.role}
            </p>
            <h3 className="text-xl font-bold text-white">{p.title}</h3>
            <p className="text-sm text-cyan-200">{p.tagline}</p>
          </div>

          <p className="text-sm text-slate-200 leading-relaxed">{p.description}</p>

          {p.metrics.length > 0 && (
            <div className="grid grid-cols-2 gap-2.5">
              {p.metrics.map((m) => (
                <div
                  key={m.label}
                  className="p-3 rounded-xl bg-slate-950/60 border border-cyan-400/25"
                >
                  <div className="text-lg font-bold text-cyan-300">{m.value}</div>
                  <div className="text-xs text-slate-300">{m.label}</div>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-1.5">
            {p.tech.map((t) => (
              <span
                key={t}
                className="px-2.5 py-1 rounded-full text-xs bg-cyan-500/15 border border-cyan-400/30 text-cyan-200"
              >
                {t}
              </span>
            ))}
          </div>

          {p.links.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {p.links.map((l) => (
                <a
                  key={l.label}
                  href={l.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-cyan-500/25 border border-white/15 text-xs font-medium text-white transition-colors"
                >
                  <span>{l.label}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              ))}
            </div>
          )}
        </div>
      );
    }

    case 'experience': {
      const ex = payload.data;
      return (
        <div className="space-y-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-indigo-300 font-semibold">
              {ex.period} · {ex.location}
            </p>
            <h3 className="text-xl font-bold text-white">{ex.role}</h3>
            <p className="text-sm text-indigo-200">{ex.company}</p>
          </div>
          <p className="text-sm text-slate-200 leading-relaxed">{ex.summary}</p>
          {ex.achievements.length > 0 && (
            <ul className="space-y-1.5 text-sm text-slate-200 list-disc list-inside">
              {ex.achievements.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap gap-1.5">
            {ex.tech.map((t) => (
              <span
                key={t}
                className="px-2.5 py-1 rounded-full text-xs bg-indigo-500/20 border border-indigo-400/30 text-indigo-200"
              >
                {t}
              </span>
            ))}
          </div>
        </div>
      );
    }

    case 'training': {
      const tr = payload.data;
      return (
        <div className="space-y-3">
          <p className="text-xs uppercase tracking-wider text-indigo-300 font-semibold">
            {tr.period} · {tr.provider}
          </p>
          <h3 className="text-xl font-bold text-white">{tr.title}</h3>
          <p className="text-sm text-slate-200 leading-relaxed">{tr.details}</p>
        </div>
      );
    }

    case 'certification': {
      const c = payload.data;
      return (
        <div className="space-y-3">
          <p className="text-xs uppercase tracking-wider text-violet-300 font-semibold">
            Certification · {c.year}
          </p>
          <h3 className="text-xl font-bold text-white">{c.title}</h3>
          <p className="text-sm text-slate-200">Issued by {c.issuer}</p>
          {c.credentialUrl && (
            <a
              href={c.credentialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs text-white"
            >
              <span>Verify Credential</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      );
    }

    case 'publication': {
      const pub = payload.data;
      return (
        <div className="space-y-3">
          <p className="text-xs uppercase tracking-wider text-sky-300 font-semibold">
            {pub.venue} · {pub.year}
          </p>
          <h3 className="text-xl font-bold text-white">{pub.title}</h3>
          <p className="text-xs text-slate-300">Authors: {pub.authors}</p>
          <p className="text-sm text-slate-200 leading-relaxed">{pub.abstract}</p>
          {pub.url && (
            <a
              href={pub.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs text-white"
            >
              <span>Read Paper</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      );
    }

    case 'skillCategory': {
      const cat = payload.data;
      return (
        <div className="space-y-4">
          <h3 className="text-xl font-bold text-white">{cat.category}</h3>
          <div className="flex flex-wrap gap-2">
            {cat.items.map((item) => (
              <div
                key={item.name}
                className="px-3 py-1.5 rounded-xl bg-fuchsia-500/15 border border-fuchsia-400/35 text-sm text-fuchsia-100 flex items-center gap-2"
              >
                <span>{item.name}</span>
                {item.level && (
                  <span className="text-[11px] text-fuchsia-300">
                    ({item.level})
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      );
    }

    case 'contactLink': {
      const link = payload.data;
      return (
        <div className="space-y-4">
          <div>
            <p className="text-xs uppercase tracking-wider text-emerald-300 font-semibold">
              {link.kind}
            </p>
            <h3 className="text-xl font-bold text-white">{link.label}</h3>
          </div>
          <p className="text-sm text-slate-300 break-all">{link.url}</p>
          <a
            href={link.url}
            target={link.kind === 'email' ? undefined : '_blank'}
            rel={link.kind === 'email' ? undefined : 'noopener noreferrer'}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm"
          >
            <span>Open {link.kind}</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      );
    }

    case 'contactForm': {
      return (
        <ContactFormBody
          email={portfolio.owner.email}
          availability={payload.data.availability}
        />
      );
    }
  }
}

function StationKindIcon({ kind }: { kind: StationPayload['kind'] }) {
  switch (kind) {
    case 'bio':
      return <User className="w-4 h-4 text-amber-300" />;
    case 'education':
      return <GraduationCap className="w-4 h-4 text-amber-300" />;
    case 'resume':
      return <FileText className="w-4 h-4 text-amber-300" />;
    case 'project':
      return <Sparkles className="w-4 h-4 text-cyan-300" />;
    case 'experience':
      return <Briefcase className="w-4 h-4 text-indigo-300" />;
    case 'training':
    case 'certification':
      return <Award className="w-4 h-4 text-violet-300" />;
    case 'publication':
      return <BookOpen className="w-4 h-4 text-sky-300" />;
    case 'skillCategory':
      return <Sparkles className="w-4 h-4 text-fuchsia-300" />;
    case 'contactLink':
    case 'contactForm':
      return <Mail className="w-4 h-4 text-emerald-300" />;
  }
}

export function StationModal() {
  const openStationId = useWorldStore((s) => s.openStationId);
  const openStation = useWorldStore((s) => s.openStation);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  const station = getStation(openStationId);

  useEffect(() => {
    if (!station) return;
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        openStation(null);
        return;
      }
      if (e.key === 'Tab' && modalRef.current) {
        const focusables = modalRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [station, openStation]);

  if (!station) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm"
      onClick={() => openStation(null)}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="station-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[85vh] flex flex-col rounded-2xl backdrop-blur-xl bg-slate-900/90 border border-white/20 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-slate-950/50">
          <div className="flex items-center gap-2 min-w-0">
            <StationKindIcon kind={station.payload.kind} />
            <h2
              id="station-modal-title"
              className="text-sm font-semibold text-white truncate"
            >
              {station.title}
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={() => openStation(null)}
            aria-label="Close station details"
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto">
          <PayloadContent payload={station.payload} />
        </div>
      </div>
    </div>
  );
}
