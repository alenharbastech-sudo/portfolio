import { sanityFetch } from "@/sanity/lib/live";

type Profile = {
  name: string;
  role: string;
  headline: string;
  location?: string;
  email?: string;
  availability: string;
  socialLinks?: { label: string; url: string }[];
};

type Project = {
  _id: string;
  title: string;
  summary: string;
  year: string;
  category: string;
  technologies?: string[];
  projectUrl?: string;
  repositoryUrl?: string;
};

const portfolioQuery = `{
  "profile": *[_type == "profile"][0]{
    name, role, headline, location, email, availability,
    socialLinks[]{label, url}
  },
  "projects": *[_type == "project"] | order(featured desc, year desc){
    _id, title, summary, year, category, technologies, projectUrl, repositoryUrl
  }
}`;

export default async function Home() {
  const { data } = await sanityFetch({ query: portfolioQuery });
  const portfolio = data as { profile?: Profile | null; projects?: Project[] } | null;
  const profile = portfolio?.profile ?? null;
  const projects = portfolio?.projects ?? [];

  return (
    <main>
      <nav className="nav shell" aria-label="Main navigation">
        <a className="brand" href="#top" aria-label="Back to top">
          <span>AH</span>
        </a>
        <div className="nav-links">
          <a href="#work">Work</a>
          <a href="#about">About</a>
          {profile?.email && <a href={`mailto:${profile.email}`}>Contact</a>}
        </div>
      </nav>

      <section className="hero shell" id="top">
        <div className="status"><span /> {profile?.availability ?? "Available for opportunities"}</div>
        <h1>{profile?.headline ?? "I build thoughtful digital products."}</h1>
        <div className="hero-footer">
          <p>{profile?.role ?? "Developer"}<br /><span>{profile?.location ?? "Remote"}</span></p>
          <a className="circle-link" href="#work" aria-label="View selected work">
            <span>View work</span>
            <b>↓</b>
          </a>
        </div>
      </section>

      <section className="work shell" id="work">
        <div className="section-heading">
          <p>Selected work</p>
          <span>{String(projects.length).padStart(2, "0")}</span>
        </div>
        {projects.length > 0 ? (
          <div className="project-list">
            {projects.map((project, index) => (
              <article className="project" key={project._id}>
                <div className="project-number">{String(index + 1).padStart(2, "0")}</div>
                <div className="project-main">
                  <p className="project-category">{project.category} · {project.year}</p>
                  <h2>{project.title}</h2>
                  <p className="project-summary">{project.summary}</p>
                  {project.technologies && (
                    <ul className="tags" aria-label="Technologies">
                      {project.technologies.map((technology) => <li key={technology}>{technology}</li>)}
                    </ul>
                  )}
                </div>
                <div className="project-links">
                  {project.projectUrl && <a href={project.projectUrl} target="_blank" rel="noreferrer">Live ↗</a>}
                  {project.repositoryUrl && <a href={project.repositoryUrl} target="_blank" rel="noreferrer">Code ↗</a>}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <p>No projects yet.</p>
            <a href="/studio">Add your first project in Sanity Studio →</a>
          </div>
        )}
      </section>

      <section className="about shell" id="about">
        <p className="eyebrow">About</p>
        <div>
          <h2>{profile?.name ?? "Alen Harbas"}.</h2>
          <p>I’m a developer focused on building clear, reliable experiences for the web.</p>
          <div className="social-links">
            {profile?.socialLinks?.map((link) => (
              <a key={link.url} href={link.url} target="_blank" rel="noreferrer">{link.label} ↗</a>
            ))}
          </div>
        </div>
      </section>

      <footer className="footer shell">
        <p>© {new Date().getFullYear()} {profile?.name ?? "Alen Harbas"}</p>
        {profile?.email && <a href={`mailto:${profile.email}`}>{profile.email}</a>}
      </footer>
    </main>
  );
}
