import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { htmlToBlocks, type TypedObject } from "@portabletext/block-tools";
import { Schema } from "@sanity/schema";
import { JSDOM } from "jsdom";
import { getCliClient } from "sanity/cli";

type SourceProject = {
  _id: string;
  _rev: string;
  title: string;
  sourceKey: string;
  sourceUrl: string;
  body?: unknown[];
};

type MigrationBlock = TypedObject & Record<string, unknown> & {
  source?: string;
  sourcePage?: string;
  alt?: string;
  provider?: string;
  videoId?: string;
};

const overviewUrl = "https://sites.google.com/view/referencesharbas/professional-projects";
const overviewTitles: Record<string, string> = {
  "abb": "ABB",
  "eosys-ecu": "ECU EOSys",
  "eosys-evaluation-system": "EOSys Evaluation System",
  "hmc": "HMC",
  "hmi": "HMI",
  "rapid-prototyping-ecu-s": "Rapid Prototyping ECU S",
  "rapid-prototyping-ecu-h": "Rapid Prototyping ECU H",
  "lgm": "LGM",
  "virtual-vehicle": "Virtual Vehicle",
  "water-detection-sensor": "WSENSOR",
  "echarger": "eCharger",
  "aa-toolset": "AA-Toolset",
  "aa-mvc": "AA-MVC",
  "anchor-watch": "Anchor-Watch",
  "sigfox": "SigFox",
  "aos": "AOS",
  "internet-radio": "Internet Radio",
  "php-framework": "PHP-MVC",
};
const evaluationPages = [
  { key: "eval-can-gateway", title: "EVAL-CAN-GATEWAY", url: "https://sites.google.com/view/referencesharbas/eosys-ecu-eval-hw/eval-can-gateway" },
  { key: "eval-pwm-generator", title: "EVAL-PWM-GENERATOR", url: "https://sites.google.com/view/referencesharbas/eosys-ecu-eval-hw/eval-pwm-generator" },
  { key: "eval-hs", title: "EVAL-HS", url: "https://sites.google.com/view/referencesharbas/eosys-ecu-eval-hw/eval-hs" },
  { key: "eval-sw", title: "EOSys ECU Evaluation Software", url: "https://sites.google.com/view/referencesharbas/eosys-ecu-eval-sw" },
];
const availableDriveVideos = new Set([
  "1Qdlw_OXiI_xoFYF2_p75PJfWvDV9AGZy",
  "1lQCrXghPYhUWI2mg2i95KG-07giB1y_D",
]);
const unavailableDriveVideos = new Set([
  "13MzOE7aKXw79z3OIG1iCkFioEJHD9beG",
  "1EexR9YacxyMNHobkMPuaC7lh3EE1tzMR",
  "14yqiEAzra6w_ygRWSkocfuBeHEOI-tjV",
  "16kJyM6WDCYNwis2pnmuezyBHnYnUTCBO",
  "14s2eobostLS_xGP0sQE71GBqpy9K3HrF",
  "12--Gmiw1A1MtYZzElD3lr_CYtEKWnKCP",
  "1lJ0m-wIeTj90qrJCLmVQGiN5OT9f6XrY",
  "14ObgHxaUBPA-aMoZefHMne8y557BakD8",
  "16Um3muU7mJ34XRA7PY7Uu-_NqL_-52Gc",
]);
const schema = Schema.compile({
  name: "migration",
  types: [{
    name: "projectBody",
    type: "array",
    of: [
      { type: "block" },
      {
        name: "importedImage",
        type: "object",
        fields: [
          { name: "source", type: "string" },
          { name: "sourcePage", type: "string" },
          { name: "alt", type: "string" },
        ],
      },
      {
        name: "projectVideo",
        type: "object",
        fields: [
          { name: "provider", type: "string" },
          { name: "videoId", type: "string" },
          { name: "title", type: "string" },
        ],
      },
    ],
  }],
}).get("projectBody");
if (!schema || schema.jsonType !== "array") throw new Error("Unable to compile project body schema.");

const snapshotFlag = process.argv.indexOf("--snapshot-dir");
const snapshotDirectory = snapshotFlag >= 0 ? process.argv[snapshotFlag + 1] : undefined;
if (!snapshotDirectory || !path.isAbsolute(snapshotDirectory)) {
  throw new Error("Provide an absolute --snapshot-dir outside the project.");
}
const shouldSnapshot = process.argv.includes("--snapshot");
const shouldDownload = process.argv.includes("--download");
const execute = process.argv.includes("--execute");
const allowMissingImages = process.argv.includes("--allow-missing-images");
const client = getCliClient({ apiVersion: "2025-02-19" }).withConfig({ useCdn: false, perspective: "raw" });
const warnings: string[] = [];

function pageUrl(value: string) {
  const url = new URL(value);
  if (url.protocol !== "https:" || url.hostname !== "sites.google.com" || !url.pathname.startsWith("/view/referencesharbas/")) {
    throw new Error(`Unexpected project source URL: ${value}`);
  }
  return url.href;
}

function imageUrl(value: string, base: string) {
  const url = new URL(value, base);
  if (url.protocol !== "https:" || url.hostname !== "sites.google.com" || !url.pathname.startsWith("/sitesv-images-rt/")) {
    throw new Error(`Unexpected image source: ${url.href}`);
  }
  return url.href;
}

function imageFile(source: string) {
  return path.join(snapshotDirectory!, "images", createHash("sha256").update(source).digest("hex"));
}

async function fetchChecked(url: string, isImage: boolean, redirects = 0, referer?: string): Promise<Response> {
  const parsed = new URL(url);
  const allowedImageHost = parsed.hostname === "sites.google.com" || parsed.hostname.endsWith(".googleusercontent.com");
  if (parsed.protocol !== "https:" || (isImage ? !allowedImageHost : parsed.hostname !== "sites.google.com")) {
    throw new Error(`Blocked unexpected ${isImage ? "image" : "page"} host: ${parsed.hostname}`);
  }
  const headers = isImage && referer ? { "User-Agent": "Mozilla/5.0", Referer: referer } : undefined;
  const response = await fetch(parsed, { headers, redirect: "manual", signal: AbortSignal.timeout(30000) });
  if (response.status >= 300 && response.status < 400) {
    const location = response.headers.get("location");
    if (!location || redirects >= 4) throw new Error(`Unable to follow redirect for ${url}`);
    return fetchChecked(new URL(location, parsed).href, isImage, redirects + 1, referer);
  }
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
  return response;
}

async function downloadImage(source: string, referer: string) {
  const response = await fetchChecked(source, true, 0, referer);
  const type = response.headers.get("content-type") ?? "";
  if (!type.startsWith("image/")) throw new Error(`Unexpected content type ${type} for ${source}`);
  const maximum = 25 * 1024 * 1024;
  const declared = Number(response.headers.get("content-length") ?? 0);
  if (declared > maximum) throw new Error(`Image is too large: ${source}`);
  if (!response.body) throw new Error(`Image response has no body: ${source}`);
  const chunks: Uint8Array[] = [];
  let length = 0;
  const reader = response.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.length;
    if (length > maximum) throw new Error(`Image is too large: ${source}`);
    chunks.push(value);
  }
  await writeFile(imageFile(source), Buffer.concat(chunks));
}

function cleanedHtml(section: Element) {
  const copy = section.cloneNode(true) as Element;
  copy.querySelectorAll("script, style, button").forEach((item) => item.remove());
  copy.querySelectorAll('img[src^="https://www.gstatic.com/images/icons/"]').forEach((item) => item.remove());
  copy.querySelectorAll("a[href]").forEach((link) => {
    const href = link.getAttribute("href") ?? "";
    try {
      const url = new URL(href, overviewUrl);
      if (!["http:", "https:", "mailto:", "tel:"].includes(url.protocol) || url.hostname === "sites.google.com" || (["http:", "https:"].includes(url.protocol) && !url.hostname.includes(".")) || href.startsWith("#")) {
        link.removeAttribute("href");
      } else {
        link.setAttribute("href", url.href);
      }
    } catch {
      link.removeAttribute("href");
      warnings.push(`Removed invalid link: ${href}`);
    }
  });
  return copy.outerHTML;
}

function convert(sections: Element[], page: string): MigrationBlock[] {
  let key = 0;
  return htmlToBlocks(sections.map(cleanedHtml).join(""), schema, {
    parseHtml: (html) => new JSDOM(html, { url: page }).window.document,
    keyGenerator: () => createHash("sha256").update(`${page}:${key++}`).digest("hex").slice(0, 12),
    rules: [{
      deserialize(node, _next, block) {
        if (node.nodeType !== 1) return undefined;
        const element = node as Element;
        if (element.tagName.toLowerCase() === "img") {
          const src = element.getAttribute("src") || element.getAttribute("data-src");
          if (!src) throw new Error(`Image without a source on ${page}`);
          return block({ _type: "importedImage", source: imageUrl(src, page), sourcePage: page, alt: element.getAttribute("alt") ?? "" });
        }
        if (element.tagName.toLowerCase() === "iframe") {
          const source = element.getAttribute("data-src") || element.getAttribute("src");
          if (!source) {
            warnings.push(`Embedded media without a source on ${page}`);
            return undefined;
          }
          const url = new URL(source, page);
          const title = element.getAttribute("aria-label") || element.getAttribute("title") || "Project video";
          const youtube = /^(?:www\.)?(?:youtube(?:-nocookie)?\.com)$/.test(url.hostname) && url.pathname.match(/^\/embed\/([\w-]+)/);
          if (youtube) return block({ _type: "projectVideo", provider: "youtube", videoId: youtube[1], title });
          const drive = url.hostname === "drive.google.com" && url.pathname.match(/^\/file\/d\/([\w-]+)\/preview/);
          if (drive && availableDriveVideos.has(drive[1])) return block({ _type: "projectVideo", provider: "drive", videoId: drive[1], title });
          if (drive && unavailableDriveVideos.has(drive[1])) {
            warnings.push(`Unavailable Drive video on ${page}: ${title}`);
            return undefined;
          }
          throw new Error(`Unrecognized embedded media on ${page}: ${url.href}`);
        }
        return undefined;
      },
    }],
  }) as MigrationBlock[];
}

function sections(html: string, url: string) {
  const document = new JSDOM(html, { url }).window.document;
  return [...document.querySelectorAll("section.yaqOZd[id]")];
}

function heading(text: string, key: string): MigrationBlock {
  return { _type: "block", _key: key, style: "h2", markDefs: [], children: [{ _type: "span", _key: `${key}-text`, marks: [], text }] };
}

function validateLinks(value: unknown): void {
  if (Array.isArray(value)) {
    value.forEach(validateLinks);
  } else if (value && typeof value === "object") {
    for (const [key, item] of Object.entries(value)) {
      if (key === "href" && typeof item === "string" && /^https?:\/\/sites\.google\.com(?:[/:?#]|$)/i.test(item)) {
        throw new Error("A Google Sites link remains in the extracted content.");
      }
      validateLinks(item);
    }
  }
}

async function main() {
  const projects = await client.fetch<SourceProject[]>(
    '*[_type == "project" && defined(sourceKey)]{_id,_rev,title,sourceKey,sourceUrl,body}',
  );
  const published = projects.filter((project) => !project._id.startsWith("drafts."));
  if (published.length !== Object.keys(overviewTitles).length) throw new Error(`Expected 18 source projects, found ${published.length}.`);
  const drafts = projects.filter((project) => project._id.startsWith("drafts."));
  if (drafts.length) throw new Error(`Publish or discard existing project drafts before importing: ${drafts.map((item) => item.title).join(", ")}`);
  for (const project of published) {
    if (!overviewTitles[project.sourceKey]) throw new Error(`Unknown source project: ${project.sourceKey}`);
    if (project.body !== undefined && project.body !== null) throw new Error(`${project.title} already has project details; refusing to overwrite them.`);
    pageUrl(project.sourceUrl);
  }

  const pages = new Map<string, string>([["overview", overviewUrl]]);
  for (const project of published) if (project.sourceUrl !== overviewUrl) pages.set(project.sourceKey, project.sourceUrl);
  for (const page of evaluationPages) pages.set(page.key, page.url);
  await mkdir(snapshotDirectory!, { recursive: true });
  if (shouldSnapshot) {
    for (const [key, url] of pages) {
      const response = await fetchChecked(pageUrl(url), false);
      await writeFile(path.join(snapshotDirectory!, `${key}.html`), await response.text(), "utf8");
      console.log(`Saved source page: ${key}`);
    }
  }

  const html = new Map<string, string>();
  for (const key of pages.keys()) html.set(key, await readFile(path.join(snapshotDirectory!, `${key}.html`), "utf8"));
  const overviewSections = sections(html.get("overview")!, overviewUrl);
  const bodies = new Map<string, MigrationBlock[]>();
  for (const project of published) {
    const expected = overviewTitles[project.sourceKey].toLowerCase();
    const matching = overviewSections.filter((section) =>
      [...section.querySelectorAll(".tyJCtd.N0neUc")].some((title) => title.textContent?.trim().toLowerCase() === expected),
    );
    if (matching.length !== 1) throw new Error(`Expected one overview section for ${project.title}, found ${matching.length}.`);
    const body = convert(matching, overviewUrl);
    if (project.sourceUrl !== overviewUrl) body.push(...convert(sections(html.get(project.sourceKey)!, project.sourceUrl), project.sourceUrl));
    if (project.sourceKey === "eosys-evaluation-system") {
      for (const page of evaluationPages) {
        body.push(heading(page.title, page.key), ...convert(sections(html.get(page.key)!, page.url), page.url));
      }
    }
    if (!body.length) throw new Error(`No project details found for ${project.title}.`);
    const text = body.flatMap((item) => Array.isArray(item.children)
      ? item.children.flatMap((child: { text?: unknown }) => typeof child.text === "string" ? [child.text] : [])
      : []).join(" ");
    if (/\b(switzerland|schweiz|suisse|svizzera)\b/i.test(text)) throw new Error(`${project.title} contains Switzerland; review the text before publishing.`);
    validateLinks(body);
    for (const item of body.filter((entry) => entry._type === "projectVideo")) {
      if (!["youtube", "drive"].includes(item.provider ?? "") || !item.videoId) {
        throw new Error(`Unrecognized video block in ${project.title}: ${JSON.stringify(item)}`);
      }
      console.log(`  Video: ${project.title} — ${item.provider}/${item.videoId}`);
    }
    console.log(`${project.title}: ${body.length} blocks, ${text.length} text characters, ${body.filter((item) => item._type === "importedImage").length} images, ${body.filter((item) => item._type === "projectVideo").length} videos.`);
    bodies.set(project.sourceKey, body);
  }
  const imagesBySource = new Map<string, string>();
  for (const body of bodies.values()) {
    for (const item of body) {
      if (item._type === "importedImage") {
        if (!item.source || !item.sourcePage) throw new Error("An extracted image is missing its source page.");
        imagesBySource.set(item.source, item.sourcePage);
      }
    }
  }
  const images = [...imagesBySource.keys()];
  if (process.argv.includes("--preview")) {
    await writeFile(path.join(snapshotDirectory!, "converted-preview.json"), JSON.stringify(Object.fromEntries(bodies), null, 2), "utf8");
  }
  for (const warning of warnings) console.warn(warning);
  console.log(`Prepared ${bodies.size} projects with ${images.length} distinct images and ${warnings.length} media/link warnings.`);
  if (shouldDownload) {
    await mkdir(path.join(snapshotDirectory!, "images"), { recursive: true });
    const failures: { source: string; error: string }[] = [];
    let next = 0;
    await Promise.all(Array.from({ length: 4 }, async () => {
      for (;;) {
        const index = next++;
        if (index >= images.length) return;
        const source = images[index];
        try {
          await downloadImage(source, imagesBySource.get(source)!);
          console.log(`Downloaded image ${index + 1}/${images.length}`);
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          failures.push({ source, error: message });
          console.error(`Image ${index + 1}/${images.length} could not be downloaded: ${message}`);
        }
      }
    }));
    await writeFile(path.join(snapshotDirectory!, "image-failures.json"), JSON.stringify(failures, null, 2), "utf8");
    if (failures.length) {
      console.error(`${failures.length} of ${images.length} images could not be downloaded.`);
      process.exitCode = 1;
      return;
    }
  }
  if (!execute) return;

  const failures: { source: string; error: string }[] = JSON.parse(await readFile(path.join(snapshotDirectory!, "image-failures.json"), "utf8"));
  if (failures.length && !allowMissingImages) {
    throw new Error(`${failures.length} images are unavailable; import stopped without changing projects.`);
  }
  const missingImages = new Set(failures.map((failure) => failure.source));
  if (missingImages.size) console.warn(`Importing without ${missingImages.size} unavailable images.`);
  const availableImages = images.filter((source) => !missingImages.has(source));
  const assets = new Map<string, string>();
  for (const [index, source] of availableImages.entries()) {
    const buffer = await readFile(imageFile(source));
    const asset = await client.assets.upload("image", buffer, { filename: `reference-${index + 1}` });
    assets.set(source, asset._id);
    console.log(`Uploaded image ${index + 1}/${availableImages.length}`);
  }

  const transaction = client.transaction();
  for (const project of published) {
    const body = bodies.get(project.sourceKey)!;
    const items = body.flatMap((item) => {
      if (item._type !== "importedImage") return [item];
      if (item.source && missingImages.has(item.source)) return [];
      if (!item.source || !assets.has(item.source)) throw new Error(`Missing uploaded image for ${project.title}.`);
      return [{ _type: "image", _key: item._key, alt: item.alt, asset: { _type: "reference", _ref: assets.get(item.source)! } }];
    });
    transaction.patch(project._id, (patch) => patch.ifRevisionId(project._rev).setIfMissing({ body: items }));
  }
  await transaction.commit();
  console.log(`Published project details for ${published.length} projects.`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
