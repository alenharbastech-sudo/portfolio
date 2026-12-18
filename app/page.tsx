import { sanityFetch } from "@/sanity/lib/live";
import { projectsQuery, type Project } from "@/sanity/lib/projects";
import { ProjectCard } from "@/app/components/project-card";
import Image from "next/image";
import Link from "next/link";

export const dynamic = "force-dynamic";

type Profile = {
  name: string;
  email?: string;
  socialLinks?: { label: string; url: string }[];
};

const portfolioQuery = `{
  "profile": *[_type == "profile"][0]{
    name, email,
    socialLinks[]{label, url}
  },
  "projects": ${projectsQuery}
}`;

export default async function Home() {
  const { data } = await sanityFetch({ query: portfolioQuery });
  const portfolio = data as { profile?: Profile | null; projects?: Project[] } | null;
  const profile = portfolio?.profile ?? null;
  const projects = portfolio?.projects ?? [];

  return (
    <>
      <a className="skip-link" href="#content">Skip to content</a>
      <header className="site-header">
        <nav className="nav shell" aria-label="Main navigation">
          <a className="brand" href="#top" aria-label="Harbas Embedded Solutions, back to top">
            <span className="brand-name">Harbas<span className="brand-dot">.</span></span>
            <span className="brand-description">Embedded Solutions</span>
          </a>
          <div className="nav-links">
            <a href="#work">Projects</a>
            <a href="#about">About</a>
            {profile?.email && <a className="nav-contact" href={`mailto:${profile.email}`}>Get in touch <span aria-hidden="true">↗</span></a>}
          </div>
        </nav>
      </header>

      <main id="content">
        <section className="hero shell" id="top">
          <div className="hero-copy">
            <p className="eyebrow"><span className="eyebrow-line" /> Embedded solutions</p>
            <h1 className="sr-only">Harbas Embedded Solutions</h1>
            <p className="hero-description">
              Developing embedded solutions that bring hardware and software together — from early concepts to tested systems.
            </p>
            <div className="hero-actions">
              <a className="button button-primary" href="#work">Explore projects <span aria-hidden="true">→</span></a>
              {profile?.email && <a className="button button-secondary" href={`mailto:${profile.email}`}>Get in touch <span aria-hidden="true">↗</span></a>}
            </div>
          </div>
          <figure className="hero-visual">
            <Image src="/ah-logo.webp" alt="AH Embedded Solutions Portfolio — Hardware and Software" width={1728} height={576} sizes="(max-width: 800px) calc(100vw - 40px), (max-width: 1264px) calc(100vw - 64px), 1200px" priority />
          </figure>
        </section>

        <section className="work shell" id="work">
          <div className="section-heading">
            <div>
              <p className="eyebrow"><span className="eyebrow-line" /> Selected work</p>
              <h2>Ideas made tangible.</h2>
              <p>A selection of projects across different areas of engineering and development.</p>
            </div>
            <span className="project-count">{String(projects.length).padStart(2, "0")} / PROJECTS</span>
          </div>
          {projects.length > 0 ? (
            <div className="project-list">
              {projects.map((project) => (
                <ProjectCard key={project._id} project={project} />
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <p>No projects yet.</p>
              <Link href="/studio">Add your first project in Sanity Studio →</Link>
            </div>
          )}
          {projects.length > 0 && <Link className="button button-secondary all-projects-link" href="/projects">View all projects <span aria-hidden="true">→</span></Link>}
        </section>

        <section className="about" id="about">
          <div className="shell about-inner">
            <div>
              <p className="eyebrow"><span className="eyebrow-line" /> About</p>
              <h2>A practical approach to complex problems.</h2>
            </div>
            <div className="about-copy">
              <p>My work spans electronics, embedded systems and software, with an interest in turning ideas into solutions that work in the real world.</p>
              <div className="social-links">
                {profile?.socialLinks?.filter((link) => link.url.replace(/\/+$/, "") !== "https://github.com/alenharbastech-sudo").map((link) => (
                  <a key={link.url} href={link.url} target="_blank" rel="noopener noreferrer">{link.label} <span aria-hidden="true">↗</span></a>
                ))}
              </div>
            </div>
          </div>
        </section>

        {profile?.email && (
          <section className="contact shell">
            <div>
              <p className="eyebrow"><span className="eyebrow-line" /> Get in touch</p>
              <h2>Let&apos;s start a conversation.</h2>
            </div>
            <a className="button button-primary" href={`mailto:${profile.email}`}>Contact me <span aria-hidden="true">↗</span></a>
          </section>
        )}
      </main>

      <footer className="footer shell">
        <p>© {new Date().getFullYear()} Harbas</p>
        {profile?.email && <a href={`mailto:${profile.email}`}>{profile.email}</a>}
      </footer>
    </>
  );
}
