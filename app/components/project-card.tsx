import Link from "next/link";
import Image from "next/image";
import { urlFor } from "@/sanity/lib/image";
import type { Project } from "@/sanity/lib/projects";

export function ProjectCard({ project }: { project: Project }) {
  return (
    <article className="project">
      <div className="project-top">
        <span>{project.category}</span>
        <span>{project.year}</span>
      </div>
      <div className="project-heading">
        <div className="project-thumbnail">
          {project.thumbnail?.asset?._ref ? (
            <Image src={urlFor(project.thumbnail).width(128).height(128).fit("max").url()} alt="" width={64} height={64} sizes="64px" />
          ) : (
            <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <rect x="5" y="5" width="14" height="14" rx="2" />
              <path d="M9 9h6v6H9zM9 2v3m6-3v3M9 19v3m6-3v3M2 9h3m-3 6h3m14-6h3m-3 6h3" />
            </svg>
          )}
        </div>
        <h3>{project.title}</h3>
      </div>
      <p className="project-summary">{project.summary}</p>
      {project.technologies && project.technologies.length > 0 && (
        <ul className="tags" aria-label="Technologies">
          {project.technologies.map((technology) => <li key={technology}>{technology}</li>)}
        </ul>
      )}
      <div className="project-links">
        {project.slug && <Link href={`/projects/${encodeURIComponent(project.slug)}`}>Learn more <span aria-hidden="true">→</span></Link>}
        {project.projectUrl && <a href={project.projectUrl} target="_blank" rel="noopener noreferrer">Visit project <span aria-hidden="true">↗</span></a>}
        {project.repositoryUrl && <a href={project.repositoryUrl} target="_blank" rel="noopener noreferrer">View code <span aria-hidden="true">↗</span></a>}
      </div>
    </article>
  );
}
