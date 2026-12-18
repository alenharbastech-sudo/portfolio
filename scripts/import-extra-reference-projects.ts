import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { htmlToBlocks, type TypedObject } from "@portabletext/block-tools";
import { Schema } from "@sanity/schema";
import { JSDOM } from "jsdom";
import { getCliClient } from "sanity/cli";

type ImportBlock = TypedObject & Record<string, unknown> & {
  source?: string;
  sourcePage?: string;
  alt?: string;
  children?: { _type?: string; _key?: string; marks?: string[]; text?: string }[];
};

const source = "https://sites.google.com/view/referencesharbas";
const availableDriveVideos = new Set([
  "1X0nGYjKOq8d8q-GPXzz_M22BGMwxBiTb",
  "1WzVHd_H783Drd8h_6KAqqQ3p7GPt9LXm",
  "1_-4PG66Tv1tZEpBgaQ9ie5sxYrjx-97g",
  "1RImBaNeaNV5ZJ8HHIdyHCrzN1OIS--oB",
  "1wcMpGTGJr2MbNnZNhIfCva2PSzcryh56",
  "1YBB5DC7Y7VJYHqyn94WOf1gCM30ii48m",
  "1iMcWrJW3qGcABenlx3SSu-fgZMpRX6d_",
]);
const projects = [
  {
    key: "electric-gokart",
    title: "Electric Go Kart",
    summary: "An electric go-kart built with custom automotive ECUs and a CAN bus.",
    pages: [{ key: "electric-gokart", path: "electric-gokart" }, { key: "gokart-mechanics", path: "electric-gokart/mechanics", heading: "Mechanics" }],
  },
  {
    key: "educational-ecus",
    title: "Educational ECUs",
    summary: "Two educational ECUs communicating over CAN to control a motor and a sensor interface.",
    pages: [{ key: "educational-ecus", path: "ecu" }],
  },
  {
    key: "usb2can",
    title: "Experimental USB - CAN-FD",
    summary: "An experimental USB-to-CAN-FD interface using the FT2232HL and TCAN4550.",
    pages: [{ key: "usb2can", path: "usb2can" }],
  },
  {
    key: "fpga-xcp",
    title: "Experimental FPGA XCP",
    summary: "An experiment combining XCP with an FPGA-based buzzer controller.",
    pages: [{ key: "fpga-xcp", path: "fpgaxcp" }],
  },
];

const schema = Schema.compile({
  name: "extraReferenceMigration",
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
const directory = snapshotFlag >= 0 ? process.argv[snapshotFlag + 1] : undefined;
if (!directory || !path.isAbsolute(directory)) throw new Error("Provide an absolute --snapshot-dir outside the project.");
const snapshotDirectory: string = directory;
const shouldSnapshot = process.argv.includes("--snapshot");
const shouldDownload = process.argv.includes("--download");
const execute = process.argv.includes("--execute");
const client = getCliClient({ apiVersion: "2025-02-19" }).withConfig({ useCdn: false, perspective: "raw" });

function imageFile(url: string) {
  return path.join(snapshotDirectory, "images", createHash("sha256").update(url).digest("hex"));
}

function cleanSection(section: Element) {
  const copy = section.cloneNode(true) as Element;
  copy.querySelectorAll("script, style, button").forEach((item) => item.remove());
  copy.querySelectorAll('img[src^="https://www.gstatic.com/images/icons/"]').forEach((item) => item.remove());
  copy.querySelectorAll("a[href]").forEach((item) => {
    const href = item.getAttribute("href") ?? "";
    try {
      const url = new URL(href, copy.ownerDocument.URL);
      if (!["http:", "https:", "mailto:", "tel:"].includes(url.protocol) || url.hostname === "sites.google.com" || href.startsWith("#")) {
        item.removeAttribute("href");
      } else {
        item.setAttribute("href", url.href);
      }
    } catch {
      item.removeAttribute("href");
      console.warn(`Removed invalid link: ${href}`);
    }
  });
  copy.querySelectorAll("iframe").forEach((frame) => {
    const url = new URL(frame.getAttribute("src") || frame.getAttribute("data-src") || "", copy.ownerDocument.URL);
    const drive = url.hostname === "drive.google.com" && url.pathname.match(/^\/file\/d\/([\w-]+)\/preview/);
    if (drive && availableDriveVideos.has(drive[1])) return;
    const title = frame.getAttribute("aria-label") || frame.getAttribute("title");
    const message = copy.ownerDocument.createElement("p");
    message.textContent = title ? `Media unavailable: ${title}` : "Embedded media unavailable.";
    frame.replaceWith(message);
  });
  return copy.outerHTML;
}

function convert(html: string, page: string): ImportBlock[] {
  const document = new JSDOM(html, { url: page }).window.document;
  const sections = [...document.querySelectorAll("section.yaqOZd[id]")];
  if (!sections.length) throw new Error(`No project sections found at ${page}`);
  let index = 0;
  return htmlToBlocks(sections.map(cleanSection).join(""), schema!, {
    parseHtml: (value) => new JSDOM(value, { url: page }).window.document,
    keyGenerator: () => createHash("sha256").update(`${page}:${index++}`).digest("hex").slice(0, 12),
    rules: [{
      deserialize(node, _next, block) {
        if (node.nodeType !== 1) return undefined;
        const element = node as Element;
        if (element.tagName.toLowerCase() === "iframe") {
          const url = new URL(element.getAttribute("src") || element.getAttribute("data-src") || "", page);
          const drive = url.hostname === "drive.google.com" && url.pathname.match(/^\/file\/d\/([\w-]+)\/preview/);
          if (!drive || !availableDriveVideos.has(drive[1])) throw new Error(`Unexpected video source at ${page}: ${url.href}`);
          return block({ _type: "projectVideo", provider: "drive", videoId: drive[1], title: element.getAttribute("aria-label") || element.getAttribute("title") || "Project video" });
        }
        if (element.tagName.toLowerCase() !== "img") return undefined;
        const source = element.getAttribute("src") || element.getAttribute("data-src");
        if (!source) throw new Error(`Image without source at ${page}`);
        const url = new URL(source, page);
        if (url.protocol !== "https:" || url.hostname !== "sites.google.com" || !url.pathname.startsWith("/sitesv-images-rt/")) {
          throw new Error(`Unexpected image source at ${page}: ${url.href}`);
        }
        return block({ _type: "importedImage", source: url.href, sourcePage: page, alt: element.getAttribute("alt") ?? "" });
      },
    }],
  }) as ImportBlock[];
}

async function downloadImage(url: string, page: string) {
  const response = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0", Referer: page }, signal: AbortSignal.timeout(30000) });
  if (!response.ok || !(response.headers.get("content-type") ?? "").startsWith("image/")) {
    throw new Error(`Unable to download image from ${page}: HTTP ${response.status}`);
  }
  const data = Buffer.from(await response.arrayBuffer());
  if (!data.length || data.length > 25 * 1024 * 1024) throw new Error(`Invalid image size from ${page}: ${data.length}`);
  await writeFile(imageFile(url), data);
}

async function main() {
  await mkdir(path.join(snapshotDirectory, "images"), { recursive: true });
  const ids = projects.flatMap((project) => [`google-reference-${project.key}`, `drafts.google-reference-${project.key}`]);
  const existing = await client.fetch<{ _id: string; sourceKey: string }[]>(
    '*[_id in $ids || (_type == "project" && sourceKey in $keys)]{_id,sourceKey}',
    { ids, keys: projects.map((project) => project.key) },
  );
  if (existing.length) throw new Error(`Projects already exist; refusing to overwrite: ${existing.map((item) => item._id).join(", ")}`);

  const bodies = new Map<string, ImportBlock[]>();
  const images = new Map<string, string>();
  for (const project of projects) {
    const body: ImportBlock[] = [];
    for (const page of project.pages) {
      const url = `${source}/${page.path}`;
      const file = path.join(snapshotDirectory, `${page.key}.html`);
      if (shouldSnapshot) {
        const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
        if (!response.ok) throw new Error(`Unable to snapshot ${url}: HTTP ${response.status}`);
        await writeFile(file, await response.text(), "utf8");
      }
      if ("heading" in page && page.heading) {
        body.push({ _type: "block", _key: "gokart-mechanics-heading", style: "h2", markDefs: [], children: [{ _type: "span", _key: "heading", marks: [], text: page.heading }] });
      }
      body.push(...convert(await readFile(file, "utf8"), url));
    }
    if (!body.length) throw new Error(`No content found for ${project.title}`);
    const text = body.flatMap((item) => item.children?.map((child) => child.text ?? "") ?? []).join(" ");
    if (/\b(switzerland|schweiz|suisse|svizzera)\b/i.test(text)) throw new Error(`${project.title} contains content requiring review.`);
    for (const item of body) {
      if (item._type === "importedImage") {
        if (!item.source || !item.sourcePage) throw new Error(`Image source missing in ${project.title}`);
        images.set(item.source, item.sourcePage);
      }
    }
    bodies.set(project.key, body);
    console.log(`${project.title}: ${body.length} blocks, ${text.length} text characters, ${body.filter((item) => item._type === "importedImage").length} images.`);
  }
  await writeFile(path.join(snapshotDirectory, "converted-preview.json"), JSON.stringify(Object.fromEntries(bodies), null, 2), "utf8");
  if (shouldDownload) {
    let index = 0;
    for (const [url, page] of images) {
      await downloadImage(url, page);
      console.log(`Downloaded image ${++index}/${images.size}`);
    }
  }
  console.log(`Prepared ${projects.length} projects and ${images.size} distinct images.`);
  if (!execute) return;

  const assets = new Map<string, string>();
  for (const [url] of images) {
    const asset = await client.assets.upload("image", await readFile(imageFile(url)), { filename: `reference-${path.basename(imageFile(url))}` });
    assets.set(url, asset._id);
    console.log(`Uploaded image ${assets.size}/${images.size}`);
  }
  const conflicts = await client.fetch<{ _id: string }[]>(
    '*[_id in $ids || (_type == "project" && sourceKey in $keys)]{_id}',
    { ids, keys: projects.map((project) => project.key) },
  );
  if (conflicts.length) throw new Error(`Projects appeared during import; refusing to overwrite: ${conflicts.map((item) => item._id).join(", ")}`);
  const transaction = client.transaction();
  for (const project of projects) {
    const body = bodies.get(project.key)!.map((item) => {
      if (item._type !== "importedImage") return item;
      const asset = item.source && assets.get(item.source);
      if (!asset) throw new Error(`Missing uploaded image in ${project.title}`);
      return { _type: "image", _key: item._key, alt: item.alt, asset: { _type: "reference", _ref: asset } };
    });
    transaction.create({
      _id: `google-reference-${project.key}`,
      _type: "project",
      title: project.title,
      slug: { _type: "slug", current: project.key },
      summary: project.summary,
      year: "Not specified",
      category: "Project",
      sourceKey: project.key,
      sourceUrl: `${source}/${project.pages[0].path}`,
      body,
    });
  }
  await transaction.commit();
  console.log(`Imported ${projects.length} projects.`);
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
