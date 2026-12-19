import { getCliClient } from "sanity/cli";

type Span = { _key: string; _type: string; text?: string; marks?: string[] };
type Block = { _key: string; _type: string; style?: string; listItem?: string; level?: number; markDefs?: unknown[]; children?: Span[] };
type Project = { _id: string; _rev: string; slug: { current: string }; body?: Block[] };

// Exact text matches keep code samples, media, formatting, and unrelated content unchanged.
const corrections: Record<string, Record<string, string>> = {
  "aa-mvc": {
    "Description: Java application for XCP communication.": "Description: A Java application for XCP communication.",
    "Elements like Buttons, Charts, PWM etc.": "Elements such as buttons, charts, PWM, etc.",
    "Little/Big Endian target ECU": "Little-endian and big-endian target ECUs",
  },
  "aa-toolset": {
    "Modification of the existing code to the new toolchain (IAR RH850-Toolchain, modifications: IRQ routines, RTOS traps, RTOS context switching functions, CPU scratch register, linker script, make file etc.)": "Adaptation of the existing code to the IAR RH850 toolchain, including IRQ routines, RTOS traps and context switching, CPU scratch registers, the linker script and the makefile",
    "Modification of Flash Code Layers (FCL) – base for ECU flash over CAN support": "Modification of the Flash Code Layers (FCL) to support ECU flashing over CAN",
    "Modification of Flash Data Layer (FDL) – base for UDS diagnosis, error memory of ECU": "Modification of the Flash Data Layer (FDL) to support UDS diagnostics and ECU error memory",
    "Modification of Compiler-Syntax Differences (Compiler flags etc.)": "Adaptation to compiler syntax differences, including compiler flags",
    "Modifications of MCU-Layer, ECU-Abstraction-Layer, Service-Layer": "Modifications to the MCU, ECU abstraction and service layers",
    "New Simulink blocks for on-board HW like High-Side switches control, ADC measurements": "New Simulink blocks for onboard hardware, including high-side switch control and ADC measurements",
    "Integration of OLED display for quick system state visualization (MATLAB Simulink Custom Control Block)": "Integration of an OLED display for quick system-state visualization using a custom MATLAB Simulink control block",
    "Originally based on AKKA GT Toolchain (written for Renesas V850 and Greenhills GHS)": "Originally based on the AKKA GT toolchain, written for Renesas V850 and Green Hills GHS",
  },
  "anchor-watch": {
    "Purpose: Development and construction of a prototype system for safe anchoring of a sailing": "Purpose: Development and construction of a prototype system for safely anchoring a sailing ship in open seas.",
    "ship in open seas. System monitors ship position and triggers an alarm if a sailing": "The system monitors the ship's position and triggers an alarm if it leaves a predefined radius.",
    "ship leaves predefined radius. Besides that, system provides ship tracking, tracking recording": "It also provides position tracking, track recording and visualization with Google Maps.",
    "and visualization (Google maps). Android-App was developed which uses": "An Android app communicates with the system over Bluetooth",
    "Bluetooth to communicate with the system and control it.": "and allows the user to control it.",
    "Development and Construction of a Hardware-Prototype": "Development and construction of a hardware prototype",
    "Development of System-Software": "Development of system software",
    "Development of Android-App": "Development of an Android app",
    "Anroid App for Control and Visualization": "Android app for control and visualization",
  },
  "aos": {
    "Purpose: Operating system for ARM Cortex M3/M4 based MCUs. Initial version was written": "Purpose: An operating system for ARM Cortex-M3/M4-based MCUs. The initial version was written in C and C++.",
    "in C and C++. It includes Threads, Thread-Synchronization (mutex, semaphores,": "It includes threads, thread synchronization (mutexes, semaphores and condition variables),",
    "condition variables . . . ), Round Robin-Scheduling, Memory-Management, FAT32 File-": "round-robin scheduling, memory management and a FAT32 file system",
    "System (loader for loading small apps from SD-card etc). Later I developed real time": "with a loader for small applications on an SD card. I later developed a real-time version",
    "version of it with priority based scheduling. Ass.Prof. Dipl.-Ing. Dr.techn. BSc Daniel": "with priority-based scheduling. Ass.Prof. Dipl.-Ing. Dr.techn. BSc Daniel",
    "Gruss used it his master’s thesis “Multi-platform Operating System Kernels” see": "Gruss used it in his master's thesis, “Multi-platform Operating System Kernels”:",
    "Thread-Synchronization (Semaphores, Mutexes, Queues)": "Thread synchronization (semaphores, mutexes and queues)",
    "Dynamic-Application-Loader at Runtime (from SD-Card)": "Dynamic application loading at runtime from an SD card",
    "Network (Small TCP/IP-Stack written by me)": "Network support (a small TCP/IP stack written by me)",
    "Dynamic Application Loader at Runtime (from SD-Card)": "Dynamic application loading at runtime from an SD card",
  },
  "echarger": {
    "Purpose: The first Bring-Up of the three-phase automotive charger (B0 Model)": "Purpose: Initial bring-up of the three-phase automotive charger (B0 model)",
    "Create test protocols": "Creation of test protocols",
    "System tests (isolation testing, calibration, basis function testing)": "System tests (isolation testing, calibration and basic function testing)",
    "High-Voltage Generator, Oscilloscope, DC-Loads, 3-Phase Labor Generator, Current-": "High-voltage generator, oscilloscope, DC loads, three-phase laboratory generator, current",
    "Clamp, Multimeter, Soldering tools, Vector-Informatik Tools.": "clamp, multimeter, soldering tools and Vector Informatik tools.",
  },
  "educational-ecus": {
    "One ECU runs on my own Operating System called AOS and controls the H-BRIDGE": "One ECU runs my own operating system, AOS, and controls the H-bridge.",
    "Other ECU is based on ATMEL Tiny MCU and has CAN-SPI Moule, which controls sensor interface": "The other ECU is based on an Atmel Tiny MCU and has a CAN-SPI module that controls the sensor interface.",
    "Both ECUs communicat over CAN-Bus": "Both ECUs communicate over the CAN bus.",
  },
  "electric-gokart": {
    "All ECU are programmed and constructed by myself": "I constructed and programmed all the ECUs.",
    "CAN-Bus Communication Matrix": "CAN bus communication matrix",
    "CAN-Bus DBC File with all CAN signals (Vector CANdb++)": "CAN bus DBC file with all CAN signals (Vector CANdb++)",
    "HMI (based od rapid prototyping ECU H)": "HMI (based on Rapid Prototyping ECU H)",
    "Human Machine Interface ECU": "Human-machine interface ECU",
    "Application logic is generated by Simulink model": "Application logic is generated by a Simulink model.",
    "Condition for sleep (Ignition key off and wheel speed is ZERO)": "Sleep condition: the ignition is off and wheel speed is zero",
    "LM (based on LGM )": "LM (based on LGM)",
    "Indicators control logic": "Indicator control logic",
    "Lights control logic": "Light control logic",
  },
  "eosys-ecu": {
    "Purpose: Electronic-Control-Unit for military vehicle (Daimler BR464)": "Purpose: Electronic control unit for a military vehicle (Daimler BR464)",
    "System Concept&Design": "System concept and design",
    "System Implementation (Schematic, PCB Layout, BOM, Components etc.)": "System implementation (schematic, PCB layout, BOM, components, etc.)",
    "Coordination with manufacturing company (SVI Austria GmbH)": "Coordination with the manufacturing company (SVI Austria GmbH)",
    "Low level drivers for system testing": "Low-level drivers for system testing",
    "6 x SENT Interface": "6 x SENT interfaces",
    "Duty Cycle Measurement of PWM Signal": "Duty cycle measurement of a PWM signal",
    "6 Layer PCB": "6-layer PCB",
    "Altium Designer, PSPICE, GIT, JIRA, Confluence, diverse electrical measurements": "Altium Designer, PSpice, Git, Jira, Confluence, various electrical measurement",
    "equipment, AURIX Tricore Tasking Toolchain etc.": "equipment and the AURIX TriCore TASKING toolchain.",
    "Supports HIGHTEC GCC (orginal code was written for TASKING)": "Supports HIGHTEC GCC (the original code was written for TASKING)",
    "Application Logic can be generated by MATLAB Simulink": "Application logic can be generated by MATLAB Simulink.",
    "Software Toolchain ( Ported/Modified version of original code )": "Software toolchain (ported and modified version of the original code)",
    "Divers": "Miscellaneous",
  },
  "eosys-evaluation-system": {
    "2021-2021": "2021",
    "Purpose: Evaluation System for EOSys OEM ECU": "Purpose: Evaluation system for the EOSys OEM ECU",
    "System SW/HW Concept&Design": "System software and hardware concept and design",
    "System Implementation (Python PC Tool, Python XCP Libs, VHDL , Evaluation Board Schematic, PCB Layout, BOM, Components etc.)": "System implementation (Python PC tool and XCP libraries, VHDL, evaluation board schematic, PCB layout, BOM, components, etc.)",
    "Power Supply for 6 EOSys [SMART High Side Switches with current limiter etc.]": "Power supply for 6 EOSys units (smart high-side switches with current limiting, etc.)",
    "Precision Current Measurement per EOSys": "Precision current measurement per EOSys unit",
    "Clamp 30 is passed through (unregulated beacuse of Voltage-Sweep Test)": "Clamp 30 is passed through unregulated for the voltage-sweep test.",
    "Automated Reporting System [interval can be specified]": "Automated reporting system with a configurable interval",
    "CAN GATEWAY/REPEATER (1- CAN to 6 -CAN)": "CAN gateway/repeater (1 CAN channel to 6 CAN channels)",
    "Messages with a period of 2ms:": "Messages with a period of 2 ms:",
    "Gateway runs stable!": "The gateway runs reliably.",
    "EOSys reports 1kHz; duty cycle 25%": "EOSys reports 1 kHz; duty cycle: 25%",
    "OVERCURRENT STATUS LED & OVERCURRENT CHANNEL INDEPENDENCY": "Overcurrent status LED and independence between overcurrent channels",
  },
  "fpga-xcp": {
    "This example demonstrates usage of a XCP in combination with a FPGA": "This example demonstrates the use of XCP with an FPGA.",
    "Buzzer Driver (for VHDL generated HW)": "Buzzer driver for VHDL-generated hardware",
    "This simple App can enable/disable Buzzer signal generator. Signal frequency can be also specified. Written in Java.": "This Java application enables or disables the buzzer signal generator and allows its frequency to be specified.",
  },
  "hmc": {
    "Purpose: Diagnostic Equipment for HMC-ECU as a replacement for Vector Informatik Tools": "Purpose: Diagnostic equipment for the HMC ECU as a replacement for Vector Informatik tools",
    "(Restbus Simulation, UDS etc.)": "(restbus simulation, UDS, etc.)",
    "Driver integration into existing Beo-Toolset (AUTOSAR based toolset)": "Driver integration into the existing Beo toolset (an AUTOSAR-based toolset)",
    "Implementation of \"Ethernet CAN-FD\" gateways into AKKA GT Toolset (based on TCP)": "Implementation of TCP-based Ethernet-to-CAN-FD gateways in the AKKA GT toolset",
    "Design and implementation of Python-Gateway API (Desktop Application)": "Design and implementation of a Python gateway API (desktop application)",
    "Integration of Ethernet-CAN-FD into Python-CAN library": "Integration of Ethernet-to-CAN-FD into the Python-CAN library",
    "Integration of Ethernet-CAN-FD into Python-UDS library": "Integration of Ethernet-to-CAN-FD into the Python-UDS library",
    "Integration of Ethernet-CAN-FD into Python-XCP library": "Integration of Ethernet-to-CAN-FD into the Python-XCP library",
    "Implementation of customer’s UDS functions": "Implementation of the customer's UDS functions",
    "All features inherited from AKKA Beo Box + CAN-FD interface": "All features inherited from the AKKA Beo Box, plus a CAN-FD interface",
    "Supports TraceTronic ECU-TEST automated testing and verification of a target ECU (HMC)": "Supports automated testing and verification of a target ECU (HMC) with TraceTronic ECU-TEST",
    "Supports UDS diagnostic": "Supports UDS diagnostics",
    "XCP to BEO CANF-FD": "XCP to BEO CAN-FD",
  },
  "hmi": {
    "HMI-Gateway- Prototype ECU": "HMI gateway prototype ECU",
    "Purpose: Prototype Electronic-Control-Unit for military vehicle (“Daimler Baureihe 464”) according to the customer’s requirements": "Purpose: Prototype electronic control unit for a military vehicle (Daimler Baureihe 464), developed according to the customer's requirements",
    "System design based on LGM-ECU": "System design based on the LGM ECU",
    "Different light (interior, fog etc.) control circuits and corresponding Simulink models": "Control circuits for interior lights, fog lights, etc., and corresponding Simulink models",
    "Control logic according to the customer’s requirements, implemented and generated by MATLAB Simulink AA-Toolset": "Control logic based on the customer's requirements, implemented and generated with the MATLAB Simulink AA-Toolset",
    "System covers parts of HMI-ECU functionality (ECU in development)": "The system covers parts of the HMI ECU's functionality while the ECU is in development.",
    "Early vehicle system integration and verification possible": "Enables early vehicle system integration and verification",
  },
  "internet-radio": {
    "Purpose: Shoutcast (MP3 stream) compatible internet radio player": "Purpose: A Shoutcast-compatible internet radio player for MP3 streams",
    "Construction of a prototype system with STM32F3 MCU, Microchip ENC28J60": "Construction of a prototype system with an STM32F3 MCU, Microchip ENC28J60",
    "Ethernet controller and VS1011-MP3 decoder": "Ethernet controller and VS1011 MP3 decoder",
    "Development and implementation of an own TCP/IP-Protocol (not perfect but it worked)": "Development and implementation of my own TCP/IP protocol (not perfect, but it worked)",
    "Based on STM32F3 MCU": "Based on an STM32F3 MCU",
    "Shoutcast compatible": "Shoutcast-compatible",
    "Volume-Level, Station-List, Play/Stop is controllable from custom android-app": "Volume, station list and play/stop controls are available through a custom Android app.",
    "Controllable from UDP-Shell": "Controllable from a UDP shell",
    "Payer Control App": "Player Control App",
    "Play List": "Playlist",
  },
  "lgm": {
    "Purpose: Prototype Electronic-Control-Unit for military vehicle (“Daimler Baureihe 464”) according to the customer’s requirements": "Purpose: Prototype electronic control unit for a military vehicle (Daimler Baureihe 464), developed according to the customer's requirements",
    "Bring-Up of Evaluation Equipment for Hardware-in-the-loop (HIL) simulation and End-of-Line Test (EOL)": "Bring-up of evaluation equipment for hardware-in-the-loop (HIL) simulation and end-of-line (EOL) testing",
    "Development of special ECU-Software for the \"Lifetime and Reliability\" Test": "Development of specialized ECU software for lifetime and reliability testing",
    "Evaluation of High-Side Switches (Current, Temperature, Heavy-Load etc.)": "Evaluation of high-side switches (current, temperature, heavy load, etc.)",
    "Evaluation of Automotive-Buses CAN/LIN (Workload etc.)": "Evaluation of CAN and LIN automotive buses (workload, etc.)",
    "Automation of Test-Routines and Test-Equipment for the \"Lifetime and Reliability\" Test": "Automation of test routines and equipment for lifetime and reliability testing",
    "3 CAN Interfaces, acting as CAN-Gateway": "3 CAN interfaces, acting as a CAN gateway",
    "1 LIN Master and 1 LIN Slave Interface, acting as LIN-Gateway": "1 LIN master and 1 LIN slave interface, acting as a LIN gateway",
    "4 x High-Side Switch": "4 x high-side switches",
    "Software Features (orginal)": "Software Features (original)",
    "Software Toolset ( Ported/Modified version of original code )": "Software toolset (ported and modified version of the original code)",
  },
  "php-framework": {
    "Purpose: Development of PHP Framework which follows Model-View-Controller (MVC) pattern.": "Purpose: Development of a PHP framework following the Model-View-Controller (MVC) pattern.",
    "Development of a community portal on the same framework with many different": "I also developed a community portal using the same framework.",
    "modules like: registration and user management system, user communication system": "Its modules included registration and user management, communication",
    "(chat), private blog system, commenting system, gallery, forum etc.": "(chat), private blogs, comments, a gallery and a forum.",
    "Framework was similar to CodeIgniter PHP framework at the time.": "The framework was similar to the CodeIgniter PHP framework at the time.",
    "Active-Record (MySQL)": "Active Record (MySQL)",
  },
  "rapid-prototyping-ecu-h": {
    "Multipurpose Compact ECU for Prototyping, Testing and Verification in Automotive Industry (AA-H)": "Multipurpose compact ECU for prototyping, testing and verification in the automotive industry (AA-H)",
    "Purpose: Multipurpose (Gateway) Electronic-Control-Unit based on TI TMS570 Arm® Cortex®-R Safety MCU.": "Purpose: A multipurpose gateway ECU based on the TI TMS570 Arm® Cortex®-R safety MCU.",
    "ECU-Concept and System-Design": "ECU concept and system design",
    "Identification of functions and components (electrical parts etc.)": "Identification of functions and components (electrical parts, etc.)",
    "PCB-Design": "PCB design",
    "Integration of AA-Toolchain (Software + Matlab/Simulink)": "Integration of the AA-Toolchain (software and MATLAB/Simulink)",
    "MATLAB Simulink Support (Fully auto-": "MATLAB Simulink support (fully",
    "mated firmware generation)": "automated firmware generation)",
    "Python Gateway ovet TCP/IP": "Python gateway over TCP/IP",
    "UDS Diagnostic (Python Eth GW)": "UDS diagnostics (Python Ethernet gateway)",
    "Data Visualization with XCP and Java Tool": "Data visualization with XCP and a Java tool",
    "Vector Canape": "Vector CANape",
  },
  "rapid-prototyping-ecu-s": {
    "Multipurpose Electronic Control Unit for Prototyping, Testing and Verification in Automotive Industry (AA-S)": "Multipurpose electronic control unit for prototyping, testing and verification in the automotive industry (AA-S)",
    "Purpose: Part of my master’s thesis. Construction of ECU which is used to build quick prototype": "Purpose: Developed as part of my master's thesis, this ECU enables rapid prototyping",
    "system, decrease expenses and development time. Other benefits are “proof": "to reduce costs and development time. It supports proof-of-concept work",
    "of concept” for a new product, finding possible hidden issues at early": "for new products and helps identify potential issues early",
    "stage of product development cycle. Equipment is also used in an automated testing": "in the product development cycle. The equipment is also used for automated",
    "and verification HIL/EOL.": "HIL/EOL testing and verification.",
    "System passed ESD (Immunity test IEC 61000-4-2) and EMI (EN55022) qualifications.": "The system passed ESD (IEC 61000-4-2 immunity test) and EMI (EN 55022) qualifications.",
    "ECU-Concept and System design": "ECU concept and system design",
    "Identification of functions and components (electrical parts etc.)": "Identification of functions and components (electrical parts, etc.)",
    "Schematic design, schematic review, PSpice simulations (concerning EMI/ESD/EMC": "Schematic design, schematic review and PSpice simulations (concerning EMI/ESD/EMC",
    "requirements)": "requirements)",
    "Integration of AA-Toolset (Software + Matlab/Simulink)": "Integration of the AA-Toolset (software and MATLAB/Simulink)",
    "Java Desktop application for ECU control and visualization of measurements": "Java desktop application for ECU control and visualization of measurements",
    "2 x HS CAN Interface": "2 x high-speed CAN interfaces",
    "1 x CAN FD Interface": "1 x CAN FD interface",
    "5V External Power Supply (controllable either from": "5 V external power supply (controllable from",
    "Simulink or C-Code)": "Simulink or C code)",
    "Automotive Load-Dump Protection-Circuit": "Automotive load-dump protection circuit",
    "AA-Toolset (IAR RH850) (AUTOSAR based)": "AA-Toolset (IAR RH850; AUTOSAR-based)",
    "Data Visualization with Vektor CANape or custom App": "Data visualization with Vector CANape or a custom app",
    "Data Visualization (Custom Application written in JAVA)": "Data visualization (custom application written in Java)",
    "HighSide Switch": "High-side switch",
    "Control from CAN BUS with Vektor CANoe": "Control over the CAN bus with Vector CANoe",
    "Control with Vektor CANape": "Control with Vector CANape",
  },
  "sigfox": {
    "Purpose: Analyze and research of Sigfox test network in Graz with TD1208 module. The focus was on capabilities of Sigfox network and communication with network backend.": "Purpose: Research and analysis of the Sigfox test network in Graz using a TD1208 module, focusing on network capabilities and communication with the backend.",
    "Construction of a prototype hardware (based on TDS1208)": "Construction of prototype hardware based on the TDS1208",
    "System test software for controlling ePaper-Display, measuring distance and reporting over SigFox network": "System test software for controlling an e-paper display, measuring distance and reporting over the Sigfox network",
  },
  "usb2can": {
    "Emulating PEAK CAN Dongle DLL": "Emulating the PEAK CAN dongle DLL",
    "Peak Dongle DLL integrated into Gigabox Target Analyser": "PEAK dongle DLL integrated into the Gigabox Target Analyser",
    "Flash programming through CAN bus": "Flash programming over the CAN bus",
    "Bootloader Flash progress LED": "Bootloader flash progress LED",
  },
  "virtual-vehicle": {
    "Purpose: Virtual Vehicle for different kind of testing": "Purpose: A virtual vehicle for different kinds of testing",
    "Verification newly integrated parts/ECUs work correctly": "Verification that newly integrated parts and ECUs work correctly",
    "Integration of divers ECUs": "Integration of various ECUs",
  },
  "water-detection-sensor": {
    "Water-Detection Sensor Interface for AKKA Gigabox Beo (“Kaltluftansaugung”) - Prototyp ECU ": "Water-detection sensor interface for AKKA Gigabox Beo (“Kaltluftansaugung”) - prototype ECU",
    "Customer:Mercedes-Benz G GmbH, Raaba-Graz": "Customer: Mercedes-Benz G GmbH, Raaba-Graz",
    "Purpose: Part of a prototype Electronic-Control-Unit for Daimler vehicle (“Series 463”). Air-Intake Cowl flaps control (LIN bus) depending on water-detection sensors. Goal is to find an optimal sensor position (6 possible positions in test vehicle)": "Purpose: Part of a prototype ECU for a Daimler Series 463 vehicle. Water-detection sensors control air-intake cowl flaps over LIN. The goal is to find the optimal sensor position among six possible positions in the test vehicle.",
    "System Hardware/Softwarefeatures:": "System hardware/software features:",
    "Sensor had to be fed with square wave signal in order to have electrolysis free water detection system": "The sensor required a square-wave signal to provide electrolysis-free water detection.",
  },
};

const wrappedParagraphs: Record<string, string[][]> = {
  "anchor-watch": [[
    "Purpose: Development and construction of a prototype system for safe anchoring of a sailing",
    "ship in open seas. System monitors ship position and triggers an alarm if a sailing",
    "ship leaves predefined radius. Besides that, system provides ship tracking, tracking recording",
    "and visualization (Google maps). Android-App was developed which uses",
    "Bluetooth to communicate with the system and control it.",
  ]],
  "aos": [[
    "Purpose: Operating system for ARM Cortex M3/M4 based MCUs. Initial version was written",
    "in C and C++. It includes Threads, Thread-Synchronization (mutex, semaphores,",
    "condition variables . . . ), Round Robin-Scheduling, Memory-Management, FAT32 File-",
    "System (loader for loading small apps from SD-card etc). Later I developed real time",
    "version of it with priority based scheduling. Ass.Prof. Dipl.-Ing. Dr.techn. BSc Daniel",
    "Gruss used it his master’s thesis “Multi-platform Operating System Kernels” see",
  ]],
  "echarger": [[
    "High-Voltage Generator, Oscilloscope, DC-Loads, 3-Phase Labor Generator, Current-",
    "Clamp, Multimeter, Soldering tools, Vector-Informatik Tools.",
  ]],
  "eosys-ecu": [[
    "Altium Designer, PSPICE, GIT, JIRA, Confluence, diverse electrical measurements",
    "equipment, AURIX Tricore Tasking Toolchain etc.",
  ]],
  "hmc": [[
    "Purpose: Diagnostic Equipment for HMC-ECU as a replacement for Vector Informatik Tools",
    "(Restbus Simulation, UDS etc.)",
  ]],
  "internet-radio": [[
    "Construction of a prototype system with STM32F3 MCU, Microchip ENC28J60",
    "Ethernet controller and VS1011-MP3 decoder",
  ]],
  "php-framework": [[
    "Development of a community portal on the same framework with many different",
    "modules like: registration and user management system, user communication system",
    "(chat), private blog system, commenting system, gallery, forum etc.",
  ]],
  "rapid-prototyping-ecu-h": [[
    "MATLAB Simulink Support (Fully auto-",
    "mated firmware generation)",
  ]],
  "rapid-prototyping-ecu-s": [[
    "Purpose: Part of my master’s thesis. Construction of ECU which is used to build quick prototype",
    "system, decrease expenses and development time. Other benefits are “proof",
    "of concept” for a new product, finding possible hidden issues at early",
    "stage of product development cycle. Equipment is also used in an automated testing",
    "and verification HIL/EOL.",
  ], [
    "Schematic design, schematic review, PSpice simulations (concerning EMI/ESD/EMC",
    "requirements)",
  ], [
    "5V External Power Supply (controllable either from",
    "Simulink or C-Code)",
  ]],
};

async function main() {
  const client = getCliClient({ apiVersion: "2025-02-19" }).withConfig({ useCdn: false, perspective: "raw" });
  const slugs = Object.keys(corrections);
  const projects = await client.fetch<Project[]>(
    '*[_type == "project" && slug.current in $slugs]{_id, _rev, slug, body}',
    { slugs },
  );
  const transaction = client.transaction();
  for (const slug of slugs) {
    const matches = projects.filter((project) => project.slug.current === slug);
    if (matches.length !== 1 || matches[0]._id.startsWith("drafts.") || matches[0]._id.startsWith("versions.")) {
      throw new Error(`Expected exactly one published project and no draft or release version for ${slug}.`);
    }
    const project = matches[0];
    if (process.argv.includes("--verify")) {
      const texts = new Set((project.body ?? []).flatMap((block) =>
        block._type === "block" ? (block.children ?? []).map((span) => span.text) : [],
      ));
      const merged = new Set((wrappedParagraphs[slug] ?? []).flat());
      for (const [original, replacement] of Object.entries(corrections[slug])) {
        if (texts.has(original) && original !== replacement) throw new Error(`${slug}: original text remains: ${original}`);
        if (!merged.has(original) && !texts.has(replacement)) throw new Error(`${slug}: correction missing: ${replacement}`);
      }
      for (const group of wrappedParagraphs[slug] ?? []) {
        const paragraph = group.map((text) => corrections[slug][text]).join(" ");
        if (!texts.has(paragraph)) throw new Error(`${slug}: corrected paragraph missing: ${paragraph}`);
      }
      console.log(`${slug}: corrections verified`);
      continue;
    }
    const remaining = new Set(Object.keys(corrections[slug]));
    const changes: Record<string, string> = {};
    const removals: string[] = [];
    for (const block of project.body ?? []) {
      if (block._type !== "block") continue;
      for (const span of block.children ?? []) {
        if (span._type !== "span" || span.text === undefined || !Object.hasOwn(corrections[slug], span.text)) continue;
        const replacement = corrections[slug][span.text];
        remaining.delete(span.text);
        if (replacement !== span.text) {
          changes[`body[_key==${JSON.stringify(block._key)}].children[_key==${JSON.stringify(span._key)}].text`] = replacement;
        }
      }
    }
    if (remaining.size) throw new Error(`${slug}: expected text not found: ${[...remaining].join(" | ")}`);
    for (const group of wrappedParagraphs[slug] ?? []) {
      const body = project.body ?? [];
      const start = body.findIndex((block) => block._type === "block" && block.children?.[0]?.text === group[0]);
      const blocks = body.slice(start, start + group.length);
      if (start < 0 || blocks.length !== group.length || blocks.some((block, index) =>
        block._type !== "block" || block.style !== blocks[0].style || block.listItem !== blocks[0].listItem ||
        block.level !== blocks[0].level || (block.markDefs?.length ?? 0) > 0 ||
        block.children?.length !== 1 || block.children[0]._type !== "span" ||
        (block.children[0].marks?.length ?? 0) > 0 || block.children[0].text !== group[index]
      )) {
        throw new Error(`${slug}: wrapped paragraph structure changed.`);
      }
      const firstPath = `body[_key==${JSON.stringify(blocks[0]._key)}].children[_key==${JSON.stringify(blocks[0].children![0]._key)}].text`;
      changes[firstPath] = group.map((text) => corrections[slug][text]).join(" ");
      for (const block of blocks.slice(1)) {
        delete changes[`body[_key==${JSON.stringify(block._key)}].children[_key==${JSON.stringify(block.children![0]._key)}].text`];
        removals.push(`body[_key==${JSON.stringify(block._key)}]`);
      }
    }
    if (!Object.keys(changes).length) throw new Error(`${slug}: no changes found.`);
    console.log(`${slug}: ${Object.keys(changes).length} text corrections`);
    if (process.argv.includes("--verbose")) {
      for (const text of Object.values(changes)) console.log(`  ${text}`);
    }
    transaction.patch(project._id, (patch) => {
      const updated = patch.ifRevisionId(project._rev).set(changes);
      return removals.length ? updated.unset(removals) : updated;
    });
  }
  if (process.argv.includes("--verify")) {
    console.log("Published corrections verified.");
  } else if (process.argv.includes("--execute")) {
    await transaction.commit();
    console.log("Published corrections.");
  } else {
    console.log("Dry run only. Pass --execute to publish.");
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
