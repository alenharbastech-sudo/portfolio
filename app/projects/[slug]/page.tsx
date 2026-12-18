import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PortableText, type PortableTextComponents } from "next-sanity";
import { sanityFetch } from "@/sanity/lib/live";
import { urlFor } from "@/sanity/lib/image";
import { projectImageUrl, projectQuery, type Project } from "@/sanity/lib/projects";

export const dynamic = "force-dynamic";

const localDriveVideos: Record<string, string> = {
  "1Qdlw_OXiI_xoFYF2_p75PJfWvDV9AGZy": "/videos/eosys-ecu-vid-20220529-141452.mp4",
  "1lQCrXghPYhUWI2mg2i95KG-07giB1y_D": "/videos/rapid-prototyping-ecu-s-bayern-mp3.mp4",
  "13MzOE7aKXw79z3OIG1iCkFioEJHD9beG": "/videos/hmi-test.mp4",
  "1EexR9YacxyMNHobkMPuaC7lh3EE1tzMR": "/videos/hmi-poti.mp4",
  "1lJ0m-wIeTj90qrJCLmVQGiN5OT9f6XrY": "/videos/ecu-h-sine.mp4",
  "14ObgHxaUBPA-aMoZefHMne8y557BakD8": "/videos/ecu-h-python2.mp4",
  "16Um3muU7mJ34XRA7PY7Uu-_NqL_-52Gc": "/videos/ecu-h-xcp-test.mp4",
  "14yqiEAzra6w_ygRWSkocfuBeHEOI-tjV": "/videos/ecu-s-custom-app.mp4",
  "16kJyM6WDCYNwis2pnmuezyBHnYnUTCBO": "/videos/ecu-s-canoe-control.mp4",
  "14s2eobostLS_xGP0sQE71GBqpy9K3HrF": "/videos/ecu-s-lin-master-test.mp4",
  "12--Gmiw1A1MtYZzElD3lr_CYtEKWnKCP": "/videos/ecu-s-stream-player.mp4",
  "1X0nGYjKOq8d8q-GPXzz_M22BGMwxBiTb": "/videos/gokart-implementation.mp4",
  "1WzVHd_H783Drd8h_6KAqqQ3p7GPt9LXm": "/videos/gokart-dashboard.mp4",
  "1_-4PG66Tv1tZEpBgaQ9ie5sxYrjx-97g": "/videos/gokart-calibration.mp4",
  "1RImBaNeaNV5ZJ8HHIdyHCrzN1OIS--oB": "/videos/gokart-test-drive.mp4",
  "1wcMpGTGJr2MbNnZNhIfCva2PSzcryh56": "/videos/usb2can-flash-uds.mp4",
  "1YBB5DC7Y7VJYHqyn94WOf1gCM30ii48m": "/videos/usb2can-flashing-led.mp4",
  "1iMcWrJW3qGcABenlx3SSu-fgZMpRX6d_": "/videos/fpga-xcp-buzzer.mp4",
};

const bodyComponents: PortableTextComponents = {
  types: {
    image: ({ value }) => {
      if (!value?.asset?._ref) return null;
      const width = value.dimensions?.width ?? 960;
      const height = value.dimensions?.height ?? 600;
      return (
        <figure className="project-body-image">
          <Image src={urlFor(value).width(Math.min(width, 1600)).url()} alt={value.alt ?? ""} width={width} height={height} sizes="(max-width: 800px) 100vw, 760px" />
          {value.caption && <figcaption>{value.caption}</figcaption>}
        </figure>
      );
    },
    projectVideo: ({ value }) => {
      if (!/^[\w-]+$/.test(value?.videoId ?? "")) return null;
      const localSource = value.provider === "local"
        ? `/videos/${value.videoId}.mp4`
        : value.provider === "drive" ? localDriveVideos[value.videoId] : undefined;
      if (localSource) {
        return (
          <div className="project-body-video">
            <video controls preload="none" playsInline aria-label={value.title}>
              <source src={localSource} type="video/mp4" />
              Your browser does not support video playback.
            </video>
          </div>
        );
      }
      const src = value.provider === "youtube"
        ? `https://www.youtube-nocookie.com/embed/${value.videoId}`
        : value.provider === "drive"
          ? `https://drive.google.com/file/d/${value.videoId}/preview`
          : null;
      if (!src) return null;
      return (
        <div className="project-body-video">
          <iframe src={src} title={value.title} loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowFullScreen />
        </div>
      );
    },
  },
  marks: {
    link: ({ value, children }) => {
      const href = typeof value?.href === "string" ? value.href : "";
      if (!/^(https?:|mailto:|tel:|\/(?!\/))/i.test(href) || /^https?:\/\/sites\.google\.com(?:[/:?#]|$)/i.test(href)) return <>{children}</>;
      return <a href={href}>{children}</a>;
    },
  },
};

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { data } = await sanityFetch({ query: projectQuery, params: { slug } });
  const project = data as Project | null;
  if (!project) notFound();

  return (
    <main className="shell project-page">
      <Link className="back-link" href="/projects">← All projects</Link>
      <header className="project-page-header">
        <p className="eyebrow"><span className="eyebrow-line" /> {project.category} <span className="eyebrow-divider">/</span> {project.year}</p>
        <h1>{project.title}</h1>
        <p>{project.summary}</p>
      </header>
      {project.image?.asset?._ref && (
        <Image className="detail-image" src={projectImageUrl(project.image)} alt={project.image.alt ?? ""} width={960} height={600} sizes="(max-width: 800px) 100vw, 960px" />
      )}
      <div className="project-detail">
        {project.body && project.body.length > 0 && (
          <section className="project-body">
            <PortableText value={project.body} components={bodyComponents} />
          </section>
        )}
        {project.responsibilities && project.responsibilities.length > 0 && (
          <section>
            <h2>My contribution</h2>
            <ul>{project.responsibilities.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}</ul>
          </section>
        )}
        {project.tools && <section><h2>Tools and technologies</h2><p>{project.tools}</p></section>}
        {project.technologies && project.technologies.length > 0 && (
          <section>
            <h2>Technologies</h2>
            <ul className="tags">{project.technologies.map((item) => <li key={item}>{item}</li>)}</ul>
          </section>
        )}
        {(project.projectUrl || project.repositoryUrl) && (
          <section>
            <h2>Links</h2>
            <div className="detail-links">
              {project.projectUrl && <a href={project.projectUrl} target="_blank" rel="noopener noreferrer">Visit project ↗</a>}
              {project.repositoryUrl && <a href={project.repositoryUrl} target="_blank" rel="noopener noreferrer">View code ↗</a>}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
