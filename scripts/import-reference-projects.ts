import { getCliClient } from "sanity/cli";

const source = "https://sites.google.com/view/referencesharbas";
const overview = `${source}/professional-projects`;

const projects: {
  key: string;
  title: string;
  year: string;
  summary: string;
  path?: string;
  responsibilities?: string[];
  tools?: string;
}[] = [
  {
    key: "abb",
    title: "ABB HES 580",
    year: "2022",
    summary: "A project for ABB. Project details are confidential.",
    path: "abb",
  },
  {
    key: "eosys-ecu",
    title: "EOSys ECU",
    year: "2019–2021",
    summary: "A production ECU for a Daimler military vehicle, developed from requirements and hardware design through bring-up and verification.",
    path: "eosys-ecu",
    responsibilities: ["Hardware development and team leadership", "Requirements, design, implementation, bring-up, verification and test planning"],
    tools: "Aurix TriCore, CAN, LIN and SENT",
  },
  {
    key: "eosys-evaluation-system",
    title: "EOSys Evaluation System",
    year: "2021",
    summary: "An evaluation system for the EOSys OEM ECU, combining evaluation hardware and software.",
    path: "eosys-ecu-eval-hw",
    responsibilities: ["Hardware and software development and team leadership", "Evaluation-board implementation, Python tooling and XCP libraries"],
    tools: "Python, XCP, VHDL and Xilinx Spartan 6 FPGA",
  },
  {
    key: "hmc",
    title: "HMC",
    year: "2019",
    summary: "A diagnostic and restbus-simulation tool for the HMC/NIA ECU, designed as a replacement for Vector tools.",
    path: "hmc-virtual-vehicle",
    tools: "CAN-FD, Simulink, Python, UDS, XCP and ECU-TEST",
  },
  {
    key: "hmi",
    title: "HMI",
    year: "2018",
    summary: "A prototype gateway ECU for a military vehicle, based on the LGM ECU.",
    path: "hmi",
    responsibilities: ["Vehicle light and central-locking control circuits", "Simulink models, CAN communication, integration and verification"],
  },
  {
    key: "rapid-prototyping-ecu-s",
    title: "Rapid Prototyping ECU S (AA-S)",
    year: "2018–2019",
    summary: "A multipurpose prototyping and testing ECU developed as part of a master's thesis.",
    path: "rapid-prototyping-ecu-s",
    responsibilities: ["System design and compliance testing", "Toolchain, Simulink and XCP integration, bootloader and control applications"],
  },
  {
    key: "rapid-prototyping-ecu-h",
    title: "Rapid Prototyping ECU H (AA-H)",
    year: "2019",
    summary: "A compact multipurpose ECU based on the TI TMS570, developed for rapid prototyping.",
    path: "rapid-prototyping-ecu-h",
    responsibilities: ["Requirements, hardware design and bring-up", "Toolchain and XCP-over-IP integration and system testing"],
  },
  {
    key: "lgm",
    title: "LGM",
    year: "2016–2017",
    summary: "A Light-Gateway-Module production ECU project involving evaluation and testing.",
    path: "lgm",
    responsibilities: ["ECU evaluation and HIL/EOL equipment", "Lifetime and reliability testing, bus and high-side-switch evaluation"],
    tools: "Renesas RH850",
  },
  {
    key: "virtual-vehicle",
    title: "Virtual Vehicle",
    year: "2015",
    summary: "A test bench for integrating and verifying new ECUs and vehicle components.",
    path: "virtual-vehicle",
    tools: "HIL, EOL and concept verification",
  },
  {
    key: "water-detection-sensor",
    title: "Water-Detection Sensor (WSENSOR)",
    year: "2016",
    summary: "A prototype sensor interface for water-detection-based control of an air-intake cowl flap.",
    path: "kaltluftansaugung",
    responsibilities: ["Sensor positioning, galvanic isolation and square-wave excitation to avoid electrolysis"],
  },
  {
    key: "echarger",
    title: "eCharger",
    year: "2017",
    summary: "First bring-up of a three-phase automotive charger prototype.",
    path: "echarger",
    responsibilities: ["Module and system tests, test protocols and documentation"],
  },
  {
    key: "aa-toolset",
    title: "AA-Toolset",
    year: "2017–2018",
    summary: "A rapid-prototyping toolchain with Simulink support, hardware blocks and drivers.",
    responsibilities: ["Toolchain and flash-layer adaptation", "Simulink integration, FreeRTOS+TCP and debugging tools"],
  },
  {
    key: "aa-mvc",
    title: "AA-MVC",
    year: "2019",
    summary: "A Java application for XCP communication, measurement, control and visualization.",
    tools: "Java, XCP, TCP/IP and A2L",
  },
  {
    key: "anchor-watch",
    title: "Anchor Watch",
    year: "2015",
    summary: "A boat-anchoring prototype that monitors position and raises an alarm when the boat moves outside a configured radius.",
    path: "anchor-watch",
    responsibilities: ["Position tracking, recording and map visualization", "Android application and Bluetooth communication"],
  },
  {
    key: "sigfox",
    title: "Sigfox",
    year: "2014",
    summary: "An IoT prototype exploring the Graz Sigfox test network and backend communication.",
    path: "sigfox",
    responsibilities: ["Prototype hardware and test software"],
    tools: "TD1208 module",
  },
  {
    key: "aos",
    title: "AOS",
    year: "2011",
    summary: "An operating system for ARM Cortex-M3 and Cortex-M4, including a later priority-based real-time version.",
    path: "aos",
    responsibilities: ["Threads, synchronization, scheduling and memory management", "FAT32 and application loading"],
    tools: "C and C++",
  },
  {
    key: "internet-radio",
    title: "Internet Radio",
    year: "2009",
    summary: "A standalone Shoutcast and MP3 internet-radio player with Ethernet connectivity.",
    path: "internet-radio-mp3",
    responsibilities: ["Custom TCP/IP implementation", "Android and UDP-shell control"],
    tools: "STM32F3 and MP3 decoder",
  },
  {
    key: "php-framework",
    title: "PHP Framework (PHP-MVC)",
    year: "2005–2009",
    summary: "A PHP MVC framework and community portal with user management, chat, blogs, comments, a gallery and a forum.",
    tools: "PHP, AJAX, long polling, Active Record and XML transformation",
  },
];

const client = getCliClient({ apiVersion: "2025-02-19" }).withConfig({ useCdn: false, perspective: "raw" });
const execute = process.argv.includes("--execute");
const documents = projects.map(({ key, path, ...project }) => ({
  _id: `google-reference-${key}`,
  _type: "project",
  ...project,
  slug: { _type: "slug", current: key },
  category: "Project",
  sourceKey: key,
  sourceUrl: path ? `${source}/${path}` : overview,
}));

async function main() {
  const existing = await client.fetch<{ _id: string; sourceKey: string }[]>(
    '*[_type == "project" && defined(sourceKey)]{_id, sourceKey}',
  );
  for (const document of documents) {
    const conflict = existing.find((item) => item.sourceKey === document.sourceKey && item._id !== document._id);
    if (conflict) throw new Error(`Source key ${document.sourceKey} already belongs to ${conflict._id}`);
  }

  console.log(`${execute ? "Importing" : "Ready to import"} ${documents.length} projects.`);
  if (!execute) return;

  const transaction = client.transaction();
  for (const document of documents) transaction.createIfNotExists(document);
  await transaction.commit();
  console.log("Import complete. Existing imported projects were not overwritten.");
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
