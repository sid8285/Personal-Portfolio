import { useEffect, useRef, type ReactNode } from "react";
import { education, profile, skillGroups } from "@/data/portfolio";
import { rooms } from "@/data/rooms";
import type { Exhibit } from "../exhibitLayout";
import GuestbookPanel from "./GuestbookPanel";

// The slide-in detail panel for an exhibit. Real DOM: selectable text, working links, and
// readable by screen readers. Everything comes from portfolio.ts.

const Chips = ({ items, accent }: { items: string[]; accent: string }) => (
  <ul className="flex flex-wrap gap-[0.4em]">
    {items.map((item) => (
      <li
        key={item}
        className="rounded-full border-2 px-[0.7em] py-[0.15em] text-[0.8em] font-semibold text-arcade-ink"
        style={{ borderColor: accent, background: `${accent}1F` }}
      >
        {item}
      </li>
    ))}
  </ul>
);

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="mt-[1.4em]">
    <h3 className="mb-[0.5em] text-[0.72em] font-bold uppercase tracking-[0.14em] text-arcade-slate">{title}</h3>
    {children}
  </section>
);

const LinkButton = ({ href, children, accent }: { href: string; children: ReactNode; accent: string }) => {
  const external = href.startsWith("http");
  return (
    <a
      href={href}
      target={external ? "_blank" : undefined}
      rel={external ? "noreferrer" : undefined}
      className="inline-flex items-center rounded-[0.6em] border-2 border-arcade-ink px-[0.9em] py-[0.35em] text-[0.85em] font-semibold text-arcade-ink shadow-[0_0.2em_0_#1B1F33] transition-transform hover:-translate-y-0.5"
      style={{ background: `${accent}33` }}
    >
      {children}
    </a>
  );
};

function Body({ exhibit }: { exhibit: Exhibit }) {
  const { content, accent } = exhibit;
  switch (content.kind) {
    case "experience": {
      const { experience } = content;
      return (
        <>
          <p className="text-[0.85em] text-arcade-slate">
            {experience.period} · {experience.location}
          </p>
          <Section title="What I did">
            <ul className="space-y-[0.7em]">
              {experience.achievements.map((item) => (
                <li key={item} className="flex gap-[0.6em] text-[0.9em] leading-relaxed text-arcade-ink">
                  <span className="mt-[0.55em] h-[0.45em] w-[0.45em] shrink-0 rounded-full" style={{ background: accent }} />
                  {item}
                </li>
              ))}
            </ul>
          </Section>
          <Section title="Tech">
            <Chips items={experience.technologies} accent={accent} />
          </Section>
        </>
      );
    }
    case "education": {
      const photo = rooms.find((room) => room.id === exhibit.roomId)?.photos?.[0];
      return (
        <>
          {photo && (
            <img
              src={photo.src}
              alt={`${profile.name} in a graduation gown at Georgia Tech`}
              className="mx-auto mt-[0.4em] h-[22em] w-auto rounded-[0.8em] border-2 border-arcade-ink"
            />
          )}
          {education.map((entry) => (
            <Section key={entry.degree} title={entry.graduation}>
              <p className="font-display text-[1.05em] font-bold text-arcade-ink">{entry.degree}</p>
              <p className="text-[0.88em] text-arcade-slate">
                {entry.focus} · GPA {entry.gpa}
              </p>
              {entry.coursework && (
                <div className="mt-[0.6em]">
                  <Chips items={entry.coursework} accent={accent} />
                </div>
              )}
            </Section>
          ))}
        </>
      );
    }
    case "skills":
      return (
        <>
          {skillGroups.map((group) => (
            <Section key={group.title} title={group.title}>
              <p className="mb-[0.5em] text-[0.85em] text-arcade-slate">{group.description}</p>
              <Chips items={group.tech} accent={accent} />
            </Section>
          ))}
        </>
      );
    case "contact":
      return (
        <>
          <p className="text-[0.9em] leading-relaxed text-arcade-ink">
            Thanks for walking around! I'm always happy to talk about internships, full-time roles, or anything
            you saw in here.
          </p>
          <Section title="Reach me">
            <dl className="space-y-[0.5em] text-[0.9em]">
              <div>
                <dt className="text-arcade-slate">Email</dt>
                <dd>
                  <a className="font-semibold text-arcade-ink underline" href={`mailto:${profile.email}`}>
                    {profile.email}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-arcade-slate">Phone</dt>
                <dd>
                  <a className="font-semibold text-arcade-ink underline" href={profile.phone.href}>
                    {profile.phone.display}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-arcade-slate">Based in</dt>
                <dd className="font-semibold text-arcade-ink">{profile.location}</dd>
              </div>
            </dl>
          </Section>
          <Section title="Elsewhere">
            <div className="flex flex-wrap gap-[0.6em]">
              <LinkButton href={profile.linkedin} accent={accent}>LinkedIn</LinkButton>
              <LinkButton href={profile.github} accent={accent}>GitHub</LinkButton>
              <LinkButton href={profile.resume} accent={accent}>Résumé (PDF)</LinkButton>
            </div>
          </Section>
        </>
      );
    case "guestbook":
      return <GuestbookPanel accent={accent} />;
    case "project": {
      const { project } = content;
      return (
        <>
          {project.featured && (
            <img
              src={project.featured.image}
              alt={`Screenshot of ${project.title}`}
              className="mt-[0.4em] w-full rounded-[0.8em] border-2 border-arcade-ink"
            />
          )}
          <p className="mt-[1em] text-[0.92em] leading-relaxed text-arcade-ink">{project.description}</p>
          {project.featured && (
            <Section title="Highlights">
              <Chips items={project.featured.features} accent={accent} />
            </Section>
          )}
          <Section title="Built with">
            <Chips items={project.technologies} accent={accent} />
          </Section>
          <Section title="Links">
            <div className="flex flex-wrap gap-[0.6em]">
              <LinkButton href={project.githubUrl} accent={accent}>Source on GitHub</LinkButton>
              {project.liveUrl && <LinkButton href={project.liveUrl} accent={accent}>Live demo</LinkButton>}
            </div>
          </Section>
        </>
      );
    }
  }
}

const ExhibitPanel = ({ exhibit, onClose }: { exhibit: Exhibit; onClose: () => void }) => {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => close.current?.focus(), [exhibit.id]);

  return (
    <aside
      role="dialog"
      aria-label={exhibit.title}
      className="pointer-events-auto absolute bottom-[5em] right-[1.4em] top-[1.4em] flex w-[min(30em,calc(100vw-3em))] flex-col overflow-hidden rounded-[1.2em] border-2 border-arcade-ink bg-[#FFFDF8] font-arcade shadow-[0_0.3em_0_#1B1F33] animate-in slide-in-from-right-8 fade-in duration-300"
    >
      <header className="px-[1.4em] pb-[1em] pt-[1.1em]" style={{ background: exhibit.accent }}>
        <div className="flex items-start justify-between gap-[1em]">
          <span className="text-[0.72em] font-bold uppercase tracking-[0.18em] text-white">{exhibit.label}</span>
          <button
            ref={close}
            type="button"
            onClick={onClose}
            className="rounded-[0.5em] border-2 border-arcade-ink bg-white px-[0.6em] py-[0.1em] text-[0.8em] font-bold text-arcade-ink"
          >
            Close · Esc
          </button>
        </div>
        <h2 className="mt-[0.3em] font-display text-[1.7em] font-bold leading-tight text-white">{exhibit.title}</h2>
        <p className="text-[0.95em] font-semibold text-white/90">{exhibit.subtitle}</p>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto px-[1.4em] pb-[1.6em] pt-[0.8em]">
        <Body exhibit={exhibit} />
      </div>
    </aside>
  );
};

export default ExhibitPanel;
