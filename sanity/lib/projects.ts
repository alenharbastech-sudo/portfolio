import { urlFor } from "./image";
import type { PortableTextBlock } from "@portabletext/types";

type ProjectImage = {
  _type: "image";
  asset: { _type: "reference"; _ref: string };
  alt?: string;
};

export type ProjectBodyImage = {
  _type: "image";
  _key: string;
  asset: { _type: "reference"; _ref: string };
  alt?: string;
  caption?: string;
  dimensions?: { width: number; height: number };
};

export type ProjectBodyVideo = {
  _type: "projectVideo";
  _key: string;
  provider: "youtube" | "drive" | "local";
  videoId: string;
  title: string;
};

export type Project = {
  _id: string;
  title: string;
  slug?: string;
  summary: string;
  year: string;
  category: string;
  projectGroup?: "professional" | "other";
  responsibilities?: string[];
  tools?: string;
  technologies?: string[];
  projectUrl?: string;
  repositoryUrl?: string;
  body?: (PortableTextBlock | ProjectBodyImage | ProjectBodyVideo)[];
  image?: ProjectImage;
  thumbnail?: ProjectImage | null;
};

export const projectFields = `
  _id, title, "slug": slug.current, summary, year, category, projectGroup,
  responsibilities, tools, technologies, projectUrl, repositoryUrl, image
`;

export const projectsQuery = `*[_type == "project" && hiddenFromSite != true] | order(
  select(year == "Not specified" => 1, 0) asc,
  select(slug.current == "ah-uds-flash-tool" => *[_id == "google-reference-abb"][0].featured, featured) desc,
  select(slug.current == "ah-uds-flash-tool" => coalesce(*[_id == "google-reference-abb"][0].year, year), year) desc,
  select(slug.current == "abb" => 0, slug.current == "ah-uds-flash-tool" => 1, 2) asc
) {
  ${projectFields},
  "thumbnail": coalesce(select(defined(image.asset._ref) => image), body[_type == "image" && defined(asset._ref)][0])
}`;

export const projectQuery = `*[_type == "project" && hiddenFromSite != true && slug.current == $slug][0] {
  ${projectFields},
  body[]{..., "dimensions": asset->metadata.dimensions}
}`;

export function projectImageUrl(image: NonNullable<Project["image"]>) {
  return urlFor(image).width(960).height(600).fit("crop").url();
}
