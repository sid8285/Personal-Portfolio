import { Link } from "react-router-dom";
import { education, experiences, profile, projects, skillGroups } from "@/data/portfolio";
import { setViewPreference } from "@/gallery/viewPreference";

// The simple version: a plain, single-column page in the style of an academic homepage. Black
// serif text, blue links, no animation. Everything comes from src/data/portfolio.ts.

const linkClass = "text-[#1a4fb4] hover:underline";

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="mt-10">
    <h2 className="mb-3 border-b border-[#ddd] pb-1 text-[1.3rem] font-normal">{title}</h2>
    {children}
  </section>
);

const Classic = () => (
  <div className="min-h-screen bg-white text-[#222]" style={{ fontFamily: "Georgia, 'Times New Roman', serif" }}>
    <main className="mx-auto max-w-[780px] px-5 py-10 text-[17px] leading-relaxed sm:py-14">
      <header className="flex flex-col-reverse gap-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="sm:max-w-[430px]">
          <h1 className="text-[2rem] font-normal leading-tight">{profile.name}</h1>
          <p className="mt-4">
            I'm a master's student in Computer Science (Computing Systems) at{" "}
            <a className={linkClass} href="https://www.gatech.edu" target="_blank" rel="noreferrer">
              Georgia Tech
            </a>
            , where I also did my bachelor's in AI. I've interned as a software engineer at NCR Voyix, Centene and World Wide Technology, and I do research
            on computer vision for maternal health and on capacity in LEO satellite networks.
          </p>
          <p className="mt-4">
            <a className={linkClass} href={`mailto:${profile.email}`}>
              Email
            </a>
            {" / "}
            <a className={linkClass} href={profile.resume} target="_blank" rel="noreferrer">
              Resume
            </a>
            {" / "}
            <a className={linkClass} href={profile.github} target="_blank" rel="noreferrer">
              GitHub
            </a>
            {" / "}
            <a className={linkClass} href={profile.linkedin} target="_blank" rel="noreferrer">
              LinkedIn
            </a>
            {" / "}
            <Link className={linkClass} to="/" onClick={() => setViewPreference("gallery")}>
              Interactive version
            </Link>
          </p>
          <p className="mt-2 text-[15px] text-[#555]">
            {profile.location} · {profile.email} ·{" "}
            <a className={linkClass} href={profile.phone.href}>
              {profile.phone.display}
            </a>
          </p>
        </div>
        <img
          src={profile.simplePhoto}
          alt={`${profile.name} sitting on the Georgia Tech GT sign in graduation robes`}
          className="w-full max-w-[300px] self-start rounded-sm sm:w-[280px]"
          onError={(event) => {
            event.currentTarget.src = profile.headshot;
          }}
        />
      </header>

      <Section title="Projects">
        <ul className="space-y-4">
          {projects.map((project) => (
            <li key={project.title}>
              <a className={`${linkClass} font-bold`} href={project.liveUrl ?? project.githubUrl} target="_blank" rel="noreferrer">
                {project.title}
              </a>
              <span className="text-[15px] text-[#666]"> · {project.technologies.join(", ")}</span>
              <br />
              {project.description}
              {project.liveUrl && (
                <>
                  {" "}
                  <a className={linkClass} href={project.githubUrl} target="_blank" rel="noreferrer">
                    [code]
                  </a>
                </>
              )}
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Experience">
        <ul className="space-y-5">
          {experiences.map((job) => (
            <li key={`${job.company}-${job.period}`}>
              <b>{job.company}</b>, {job.title}
              <span className="text-[15px] text-[#666]">
                {" "}
                · {job.location} · {job.period}
              </span>
              <ul className="mt-1 list-disc space-y-1 pl-6 text-[16px]">
                {job.achievements.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Education">
        <ul className="space-y-2">
          {education.map((school) => (
            <li key={school.degree}>
              <b>{school.degree}</b>, {school.focus}
              <br />
              <span className="text-[15px] text-[#666]">
                {school.school} · {school.graduation} · GPA {school.gpa}
              </span>
            </li>
          ))}
        </ul>
      </Section>

      <Section title="Skills">
        <ul className="space-y-1">
          {skillGroups.map((group) => (
            <li key={group.title}>
              <b>{group.title}:</b> {group.tech.join(", ")}
            </li>
          ))}
        </ul>
      </Section>

      <footer className="mt-12 text-[14px] text-[#888]">
        Want something more fun?{" "}
        <Link className={linkClass} to="/" onClick={() => setViewPreference("gallery")}>
          Walk through the interactive gallery
        </Link>
        .
      </footer>
    </main>
  </div>
);

export default Classic;
