import Link from "next/link";
import { ProjectCard } from "@/app/components/project-card";
import { sanityFetch } from "@/sanity/lib/live";
import { projectsQuery, type Project } from "@/sanity/lib/projects";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const { data } = await sanityFetch({ query: projectsQuery });
  const projects = data as Project[];

  return (
    <main className="shell project-page">
      <Link className="back-link" href="/">← Back to home</Link>
      <header className="project-page-header">
        <p className="eyebrow"><span className="eyebrow-line" /> Portfolio</p>
        <h1>Projects and references.</h1>
        <p>Explore work across embedded systems, electronics and software.</p>
      </header>
      {projects.length > 0 && (
        <section className="project-group">
          <div className="project-group-heading">
            <h2>Projects</h2><span>{String(projects.length).padStart(2, "0")}</span>
          </div>
          <div className="project-list">
            {projects.map((project) => <ProjectCard key={project._id} project={project} />)}
          </div>
        </section>
      )}
      {projects.length === 0 && <p>No projects have been published yet.</p>}
    </main>
  );
}
