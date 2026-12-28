# Solar Power Plant Monitoring, Analytics & AI Operations Platform
## Comprehensive Client Technical & Business Proposal

**Prepared by:** HanuAI (H-AI) × aeconet  
**Project Scope:** Utility-Scale & Commercial Solar PV Power Plants *(Exclusively Solar PV — Hydrogen Plant excluded from this document)*  
**Prepared for:** Client Executive Leadership, Plant Owners, Operations & Engineering Teams  
**Baseline Assumption:** The client currently operates physical solar plant hardware with **no centralized monitoring dashboard, no unified Maintenance Management System (CMMS), and no AI/ML analytics layer**. This proposal details the end-to-end solution built from scratch.  

> **Document Navigation:** Every section begins in plain, non-technical language so management and decision-makers can grasp the business value immediately, followed by engineering-grade specifications, parameter tables, and architecture diagrams for technical teams. All technical abbreviations are expanded on first use and summarized in **Appendix B**.

---

## Table of Contents

1. [Project Understanding and Introduction](#1-project-understanding-and-introduction)
2. [Proposed Solution: Complete Solar Plant Monitoring System](#2-proposed-solution-complete-solar-plant-monitoring-system)
3. [Solar Plant Components and Their Monitoring Parameters](#3-solar-plant-components-and-their-monitoring-parameters)
4. [Dashboard Modules and Features](#4-dashboard-modules-and-features)
5. [Factors That Degrade Solar Power Plant Performance](#5-factors-that-degrade-solar-power-plant-performance)
6. [AI/ML Opportunities in Solar Power Plant Monitoring](#6-aiml-opportunities-in-solar-power-plant-monitoring)
7. [Complete System Architecture and Data Flow](#7-complete-system-architecture-and-data-flow)
8. [Project Implementation Roadmap (Phases 1–9)](#8-project-implementation-roadmap-phases-19)
9. [Key Performance Indicators (KPIs)](#9-key-performance-indicators-kpis)
10. [Discovery Questions to Ask the Client](#10-discovery-questions-to-ask-the-client)
11. [Project Deliverables and Scope of Work](#11-project-deliverables-and-scope-of-work)
12. [Challenges, Risks, and Dependencies](#12-challenges-risks-and-dependencies)
- [Appendix A: Qualified Equipment & Supplier Reference](#appendix-a-qualified-equipment--supplier-reference)
- [Appendix B: Glossary of Terms & Acronyms](#appendix-b-glossary-of-terms--acronyms)

---

## 1. Project Understanding and Introduction

### 1.1 What Is a Solar Power Plant? (Plain-Language Overview)

A **solar power plant** (also called a **Solar Photovoltaic [PV] Plant** or **Solar Park**) is an outdoor electricity-generating facility that converts sunlight directly into grid-ready electrical power—without moving turbines, fuel combustion, or emissions.

Unlike a rooftop installation on a home that powers a single building, a commercial or utility-scale solar power plant spans **tens to hundreds of hectares** and contains **tens of thousands of solar panels** working together as a coordinated power station. It feeds electricity directly into the local or national **utility grid** (at Medium Voltage [MV] or High Voltage [HV]) to supply industries, businesses, and households, or to fulfill Power Purchase Agreements (PPAs).

![Aerial view of a utility-scale solar farm](images/01_solar_farm_aerial.png)
*Figure 1.1: Representative utility-scale solar PV plant layout showing panel rows, inverter stations, step-up transformers, and grid substation.*

### 1.2 How a Solar Power Plant Generates Electricity

Electricity generation in a solar plant happens in four simple steps:

1. **Capturing Sunlight (The Photovoltaic Effect):** Each solar panel contains silicon **photovoltaic (PV) cells**. When photons from sunlight strike these cells, they knock electrons loose, creating a flow of **Direct Current (DC)** electricity—the same type of electricity stored in batteries.
2. **Combining Power Safely:** Individual panels are wired together in series to form **strings** (raising voltage to 600–1,500 V DC), and multiple strings are gathered in **combiner boxes** or routed directly into **inverters**.
3. **Converting DC to AC:** Because the electricity grid operates on **Alternating Current (AC)** rather than DC, **solar inverters** convert the DC electricity into synchronized, grid-compliant AC power. Inside each inverter, **Maximum Power Point Trackers (MPPTs)** continuously adjust electrical load to extract the maximum possible energy as sunlight and temperature change throughout the day.
4. **Stepping Up Voltage & Exporting to the Grid:** **Step-up transformers** boost the inverter output from Low Voltage (LV, e.g., 400 V or 800 V AC) to Medium or High Voltage (e.g., 11 kV, 33 kV, or 132 kV) so it can travel efficiently over power lines. At the **Point of Common Coupling (PCC)**—the physical boundary with the utility—a **Revenue Meter** measures every kilowatt-hour exported, while a **Plant Power Controller (PPC)** ensures voltage, frequency, and power factor comply with utility grid codes.

```mermaid
flowchart LR
    A["☀️ Sunlight\n(Irradiance W/m²)"] --> B["PV Modules & Strings\n(DC Power: 600–1500 V)"]
    B --> C["Combiner Boxes\n(Fuses & Surge Protection)"]
    C --> D["Solar Inverters + MPPT\n(DC → LV AC Conversion)"]
    D --> E["Step-Up Transformers\n(LV AC → MV/HV AC)"]
    E --> F["Switchgear, Protection\n& Revenue Meter (PCC)"]
    F --> G["⚡ Utility Grid\n(11 / 33 / 132 kV)"]
    H["🌤️ Weather Station\n(POA, Temp, Wind)"] -.->|"Normalized Benchmark"| I["SCADA & Monitoring\nPlatform"]
    D -.->|"Modbus / SunSpec"| I
    F -.->|"IEC 61850 / DNP3"| I
```
*Figure 1.2: End-to-end solar power plant working principle—from sunlight capture to grid export and telemetry.*

### 1.3 Major Components and How They Communicate

A modern solar plant consists of **power-producing hardware** (PV modules, strings, combiner boxes, inverters, transformers, switchgear, cables, and optionally Battery Energy Storage Systems [BESS] and solar trackers) and **monitoring & control hardware** (weather stations, revenue meters, data loggers, Programmable Logic Controllers [PLCs], Supervisory Control and Data Acquisition [SCADA] systems, and the PPC).

**How components talk to each other:**
* **Field-to-Inverter / Combiner:** DC power flows over heavy-duty solar cables (`H1Z2Z2-K`), while string-level current/voltage sensors report via RS-485 (`Modbus RTU`) or wireless/PLC links.
* **Inverters, Weather Stations & Meters to Data Logger / Local SCADA:** Equipment exposes live operational registers over industrial protocols such as **Modbus TCP**, **SunSpec**, **OPC-UA** (Open Platform Communications Unified Architecture), or **IEC 61850** (for substation relays and switchgear) over fiber-optic or shielded Ethernet rings.
* **PPC to Inverters (Closed-Loop Grid Control):** The local PPC reads the PCC meter at sub-second intervals and sends active power (`P`) or reactive power (`Q`) setpoints to inverters to keep the plant within utility grid-code limits.
* **Plant to Cloud Dashboard (Read-Only Telemetry):** A hardened **Edge Gateway** (`LOG-01` / `GW-01`) inside a network **Demilitarized Zone (DMZ)** collects readings from all local devices, buffers them locally if internet drops, and pushes encrypted outbound telemetry (`HTTPS / mTLS`) to the centralized monitoring platform.

### 1.4 Why Real-Time Monitoring and Analytics Are Essential

Without a centralized monitoring platform, a solar plant operates "in the dark." Unlike a mechanical engine that makes noise when it breaks, a solar panel or string fails **silently**.

* **Hidden Revenue Loss:** A utility-scale solar farm without unified monitoring silently loses **10% to 25% of its annual energy output** due to partial inverter derating, blown string fuses, panel soiling (dust), shading, and unaddressed sensor drift.
* **Delayed Discovery:** Without real-time alerts, minor faults go unnoticed for 3 to 6 weeks—until the monthly utility billing statement reveals a revenue shortfall with no clue which of the thousands of strings caused it.
* **Example from Project Reference (*Serra Azul Solar*, 32 MWp composite case):** On a 32 MWp plant, one string (`STR-A17`) loses 14% of its current and one inverter (`INV-07`) thermally derates at noon. Because the plant still exports power, nothing appears broken at the gate—until month-end billing shows **4,380 MWh instead of 4,600 MWh (−€13,860 lost in a single month)**.

![Hidden energy losses by category in unmonitored solar plants](images/02_hidden_losses_bar.png)
*Figure 1.3: Breakdown of typical hidden annual energy losses (~20% cumulative) in solar plants operating without centralized monitoring and analytics.*

### 1.5 Typical Challenges Faced by Solar Power Plants

| Challenge Area | Real-World Impact |
| :--- | :--- |
| **Multi-Vendor Silos** | Different inverter brands (e.g., Sungrow, SMA, Huawei, Fronius, GoodWe), weather stations, and meters use proprietary fault codes and portals, forcing engineers to stitch spreadsheets manually. |
| **No Weather Normalization** | Without comparing generation against Plane-of-Array (POA) irradiance and module temperature, operators cannot tell whether low output is caused by clouds or a broken inverter. |
| **Manual Maintenance (WhatsApp / Excel)** | Alarms acknowledged over phone calls or chat are forgotten, repeat faults are never analyzed, and technicians arrive on site without the right spare part or manual. |
| **Dirty or Frozen Sensor Data** | Stuck pyranometers, duplicate logger timestamps, and meter counter rollovers trigger false alarms or mask real underperformance. |
| **Grid Code & Curtailment Blindness** | Without PPC/PCC visibility, plants risk utility penalties for reactive power (`Q`) or power factor (`cos φ`) violations, or misattribute grid-ordered curtailment to equipment failure. |
| **Lack of Lifecycle & Financial Linkage** | Asset owners struggle to connect daily equipment faults and repair costs to 10-year asset valuation, warranty claims, and upgrade decisions. |

---

## 2. Proposed Solution: Complete Solar Plant Monitoring System

Because the client currently has **no centralized monitoring dashboard, no unified CMMS, and no intelligent analytics platform**, we propose building a complete, production-grade **Solar Operations & AI Intelligence Platform** from scratch.

### 2.1 Four-Layer Solution Overview

Think of building this platform from zero like setting up a modern commercial kitchen: first you secure clean raw ingredients (**Data Acquisition**), then you organize the workstations (**SCADA & Dashboards**), then you equip the staff (**Maintenance, Helpdesk & Security**), and finally you add smart decision support (**AI/ML & Optimization**).

| Layer | Product Module | Core Purpose | What We Build From Scratch |
| :--- | :--- | :--- | :--- |
| **Layer 1: Edge & Data Acquisition** | **H-AI Edge** | Safely extract clean data from physical hardware | Read-only industrial gateway (`LOG-01`/`GW-01`) inside a Telemetry DMZ; protocol adapters (Modbus TCP, SunSpec, OPC-UA, IEC 61850, DNP3); local store-and-forward buffering; automated data quality gates. |
| **Layer 2: Core SCADA & Monitoring** | **H-AI SCADA** | Real-time visibility & performance tracking | Centralized cloud/on-prem time-series historian; unified 5-level asset hierarchy (`Site → Block → Inverter/MPPT → String → Module`); real-time generation, PR, Specific Yield, availability, and PCC grid-code monitoring. |
| **Layer 3: Maintenance, Helpdesk & Security** | **H-AI Asset** | Turn alarms into verified repairs & protect the site | 6-stage alarm-to-repair CMMS; SLA timers (`P1/P2/P3`); anti-double-counting downtime & cost math; omnichannel Helpdesk; offline Knowledge Library (`KB-*`); Remote Visual Assistance (`VAR`) photo pinning; spare parts & warranty tracker; gate access (`AC-*`) & perimeter security desk. |
| **Layer 4: AI/ML, EMS & Digital Twin** | **H-AI Intelligence / EMS / Digital Twin** | Predict faults, rank losses & optimize revenue | Data healing & sensor drift detection; peer-based inverter/string fault detection; €-ranked loss triage; solar/irradiance forecasting; drone thermal/RGB computer vision; predictive maintenance & RUL; advisory BESS dispatch; 10-year financial DCF & ERP reconciliation. |

![Four-layer Solar Operations Platform stack](images/03_four_layer_stack.png)
*Figure 2.1: The four-layer H-AI Solar Operations Platform—progressing from physical OT connectivity to executive AI intelligence.*

### 2.2 End-to-End Capabilities Built Into the Solution

1. **Centralized Multi-Site & Single-Site Dashboard:** Unified single pane of glass showing live kW, daily/monthly/annual MWh, Performance Ratio (PR), Specific Yield, Capacity Utilization Factor (CUF), and equipment health across one or multiple solar parks.
2. **Real-Time Data Acquisition & IoT/SCADA Integration:** Continuous polling at industry-standard cadences—**1 minute** for BESS BMS/PCS, **5 minutes** for inverters, strings, and weather stations, **15 minutes** for revenue meters, and **instant push** for critical alarms/trips.
3. **OEM Normalization ("Golden Rule"):** All inverter brands are normalized into one common dashboard layout, **while always preserving the manufacturer's exact original fault code** alongside the normalized alarm so OEM warranty claims are never rejected.
4. **Data Storage & Historical Analysis:** High-resolution time-series database (e.g., TimescaleDB / InfluxDB) retaining raw immutable telemetry alongside cleaned/validated series, paired with relational PostgreSQL for asset hierarchies, work orders, and financial records, plus S3-compatible object storage for drone imagery and inspection photos.
5. **Equipment Health, Fault Diagnostics & Alarm Management:** Automated threshold, peer-comparison, and AI-driven anomaly detection feeding a strict 6-stage alarm workflow (`Reported → Acknowledged → Dispatched → Repair in Progress → Restored → Verified Closed`) where alarms cannot close until live neighbor telemetry confirms restoration.
6. **AI/ML Predictive Analytics with Human-in-the-Loop Governance:** Every AI finding follows a mandatory governance loop—`Validate Data → Generate Finding → Present Options + € Impact → Human Approval Gate → Enact & Measure`—ensuring AI never dispatches crews or alters grid controls autonomously.

![Six H-AI commercial product modules](images/23_six_products.png)
*Figure 2.2: Modular H-AI product suite enabling phased deployment from core monitoring to full Digital Twin and Energy Management.*

### 2.3 High-Level Solution Data Journey (Equipment to Dashboard)

```mermaid
flowchart TB
    subgraph OT["1. Physical Plant (OT Layer)"]
        PV["PV Modules & Strings"]
        INV["Inverters & MPPTs"]
        WX["Weather Station (POA, Temp, Wind)"]
        MTR["Revenue Meter & PPC (PCC)"]
        BESS["BESS BMS/PCS (Optional)"]
    end

    subgraph EDGE["2. Telemetry DMZ (H-AI Edge Gateway)"]
        GW["Protocol Adapters\n(Modbus TCP / IEC 61850 / OPC-UA / SunSpec)\nLocal Store-and-Forward Buffer\nUTC Timestamping & Normalization"]
    end

    subgraph CORE["3. Cloud / On-Premises Core Platform"]
        ING["Secure Ingest (mTLS HTTPS) & Data Quality Engine\n(Dedup, Flatline, Rollover, POA Drift Check)"]
        DB[("Time-Series DB + Asset Registry DB + Object Store")]
        AI["AI/ML & Analytics Engine\n(Peer Benchmark, Forecasting, Loss Ranking, RUL)"]
        UI["Centralized Dashboard, CMMS, Helpdesk, Alerts & Reports"]
    end

    PV & INV & WX & MTR & BESS -->|"Read-Only Polling"| GW
    GW -->|"Outbound Encrypted Stream"| ING
    ING --> DB
    DB --> AI
    DB --> UI
    AI --> UI
```
*Figure 2.3: End-to-end solution architecture showing one-way read-only extraction from plant hardware through the Telemetry DMZ to the dashboard and AI layer.*

---

## 3. Solar Plant Components and Their Monitoring Parameters

This section details **every major physical and digital component** of a solar power plant, how it works, why it matters, and the exact electrical, environmental, operational, and performance parameters that our system monitors.

---

### 3.1 Solar PV Modules / Panels

* **Purpose & Functionality:** The primary energy-harvesting units that convert solar radiation directly into DC electricity. Utility plants typically use high-efficiency monocrystalline PERC or N-type TOPCon/back-contact bifacial modules (e.g., JinkoSolar *Tiger Neo 3.0*, LONGi *Hi-MO 9*, Trinasolar *Vertex N*, JA Solar *DeepBlue 4.0 Pro*, Canadian Solar *TOPBiHiKu7*).
* **How It Works:** Sunlight strikes semiconductor junctions inside individual PV cells, generating a DC voltage (~0.6 V per cell). Cells are wired in series with bypass diodes in a junction box so shaded cells do not block the entire panel. Note that individual modules are typically **inspection-only** (monitored via thermal/RGB drones and string averages rather than per-panel meters).

![PV Module Anatomy](images/07_pv_module.png)
*Figure 3.1: Utility-scale PV module showing cells, busbars, frame, junction box, and bypass diodes.*

| Parameter | Unit | Explanation & Importance | Normal / Expected | Abnormal Indication | Impact on Plant & Problems If Out of Range |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Module ID & Serial / BOM** | Text | Links physical asset to factory batch & OEM warranty. | Registered in Asset Registry | Missing / mismatch | Invalidates OEM warranty claims during mass defects. |
| **Nominal Power ($P_{max}$ STC)** | Wp | Rated DC output under Standard Test Conditions ($1000\text{ W/m}^2, 25^\circ\text{C}$). | 550 – 720 Wp (utility class) | — | Baseline for Performance Ratio (PR) and Specific Yield. |
| **Operational $P_{max}$ (Est.)** | W | Estimated live power per module derived from string/IV curves. | Matches peer row within ±3% | >5% below peer row | Direct energy loss; indicates soiling, cracking, or PID. |
| **Back-of-Module Temperature** | °C | Cell operating temperature proxy; power drops ~0.3–0.45% per °C above 25 °C. | Ambient + 15–30 °C under sun | > 75 °C or localized +10 °C hotspot | Thermal derating reduces voltage; hotspots cause permanent cell burn/fire risk. |
| **Annual Degradation Rate** | %/yr | Natural chemical/material aging of silicon cells over time. | 0.4% – 0.7% / year (N-type/PERC) | > 1.0% / year | Accelerated revenue erosion; triggers warranty claim against OEM curve. |
| **Soiling Loss Index** | % | Estimated transmittance loss from dust, pollen, or bird droppings. | < 2% | > 4–5% | Blocks sunlight; causes uneven heating and hotspots; triggers smart cleaning. |
| **Thermal Anomaly ($\Delta T$)** | °C | Temperature difference between a cell/module and neighbors (via drone IR). | $\Delta T < 5^\circ\text{C}$ | $\Delta T > 10\text{–}20^\circ\text{C}$ | Indicates failed bypass diode, cracked cell, snail trails, or loose solder joint. |
| **Tilt & Azimuth Angles** | ° | Physical orientation toward the sun (fixed-tilt or tracker). | Design spec (e.g., 15–30° tilt) | Row misalignment | Causes row-to-row shading and lower POA irradiance capture. |

---

### 3.2 PV Strings & String Monitoring Systems

* **Purpose & Functionality:** A **PV String** wires 20–30 modules in series to build high DC voltage (up to 1,500 V DC) and minimize resistive cable losses. **String Monitoring Systems** (either inside smart combiner boxes or inverter MPPT inputs) measure current and voltage per string.
* **How It Works:** Because panels in a string are in series, current (`A`) is identical through all modules—meaning one shaded or damaged panel drags down the entire string. Comparing string currents side-by-side is the fastest way to isolate field faults.

![PV String Wiring Diagram](images/08_string_wiring.png)
*Figure 3.2: Series-wired PV string feeding into a combiner box and inverter MPPT input.*

| Parameter | Unit | Explanation & Importance | Normal / Expected | Abnormal Indication | Impact on Plant & Problems If Out of Range |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **String DC Current ($I_{dc}$)** | A | Electrical current flowing from the string; primary health indicator. | 10 – 15 A (at peak sun, peer-matched) | 0 A (open) or >10% below peer | 0 A = blown fuse/open MC4; −13% to −33% = bypassed diode, shading, or dirty panel. |
| **String DC Voltage ($V_{dc}$)** | V | Cumulative voltage of series modules; varies inversely with temperature. | 900 – 1,400 V DC (1,500 V system) | < 800 V or > 1,500 V (cold morning) | Low $V_{dc}$ = shorted/bypassed modules or PID; >1,500 V risks inverter overvoltage damage. |
| **String Power ($P_{dc}$)** | kW | $V_{dc} \times I_{dc}$; total DC power delivered by the string. | Matches peer strings within ±5% | > 10% deviation | Direct reduction in plant kWh output. |
| **String Current Imbalance** | % | Deviation of one string's current from its peer group median. | < 3% | > 10% during daylight (POA > 200 W/m²) | Pinpoints exact failing string (`STR-A17`) without walking rows. |
| **Insulation Resistance ($R_{iso}$)** | MΩ | Electrical isolation between live DC conductors and ground. | > 1 – 10 MΩ | < 0.5 MΩ (or OEM trip limit) | Indicates moisture ingress, damaged cable insulation, or PID; safety/fire hazard that trips inverters. |

---

### 3.3 Combiner Boxes

* **Purpose & Functionality:** Weatherproof enclosures (typically IP65/IP66) in the PV field that aggregate 8 to 24 individual PV strings onto a single heavier DC feeder cable running to a central or string inverter.
* **How It Works:** Each incoming string passes through a dedicated **DC fuse** (or breaker) and a **Surge Protection Device (SPD)** to protect downstream inverters from lightning or reverse-current faults. Smart combiner boxes include Hall-effect current sensors and a Modbus RTU/RS-485 transmitter.

| Parameter | Unit | Explanation & Importance | Normal / Expected | Abnormal Indication | Impact on Plant & Problems If Out of Range |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **String Fuse Status** | Binary (OK/Blown) | Detects overcurrent/short-circuit protection trip on a string. | OK (Closed) | Blown / Open | Entire string drops to 0 kW until fuse is replaced. |
| **DC Bus Voltage & Total Current** | V / A | Aggregate output leaving the combiner box to the inverter. | Sum of connected strings | Sudden step-drop | Indicates multiple string loss or main DC isolator trip. |
| **SPD (Surge Arrestor) Status** | Binary (OK/Fail) | Indicates whether lightning/surge protection cartridge has sacrificed itself. | OK (Green) | Tripped / Fault | Leaves inverter exposed to catastrophic lightning/surge damage. |
| **Internal Enclosure Temp** | °C | Heat inside the sealed box from busbars and sun exposure. | < 55 – 60 °C | > 70 °C | Loose terminal lugs or failing fuse holder—high risk of DC arc fire. |
| **Door Open / Tamper Switch** | Binary | Security and safety contact on enclosure door. | Closed | Open (without active WO) | Unauthorized access, theft risk, or technician left door unsealed to rain. |
| **Moisture / Humidity Sensor** | % RH / Binary | Detects condensation or water ingress inside the box. | < 70% RH, Dry | Water detected | Causes corrosion, ground faults ($R_{iso}$ drop), and arc flash. |

---

### 3.4 DC Cables, AC/MV Cables, and Connectors

* **Purpose & Functionality:** Specialized solar DC cables (e.g., `H1Z2Z2-K` 1,500 V from Prysmian, Nexans, LAPP, HELUKABEL, Top Cable) carry power from modules to combiners/inverters via **MC4 connectors**; Medium-Voltage (MV) AC cables carry power from transformers to the substation.
* **How It Works:** Cables must withstand 25+ years of UV radiation, thermal cycling, and soil moisture. Poorly crimped connectors or nicked insulation create high resistance (heat) or earth leakage.

| Parameter | Unit | Explanation & Importance | Normal / Expected | Abnormal Indication | Impact on Plant & Problems If Out of Range |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **DC & AC Voltage Drop** | % / V | Difference between string/inverter voltage and combiner/transformer voltage. | < 1.5% DC, < 2% AC | > 3% drop | Excessive $I^2R$ ohmic losses wasted as heat; indicates undersized or degraded cable/joint. |
| **Connector / Joint Temp** | °C | Measured via periodic thermal drone/handheld IR at MC4 & lugs. | Within 5 °C of cable | > 15 °C hotspot at joint | Loose or mismatched MC4 crimp—leading cause of solar DC arc fires. |
| **Sheath / Earth Fault Status** | MΩ / Alarm | Insulation integrity monitored by inverter/relay ground-fault detectors. | > 1 MΩ | Ground fault alarm | Triggers protective shutdown; safety hazard for maintenance crews. |

---

### 3.5 Solar Inverters & MPPT Channels

* **Purpose & Functionality:** The core power-electronics heart of the plant. Converts variable DC from PV strings into grid-synchronized 3-phase AC power while managing **MPPT (Maximum Power Point Tracking)** and grid-support functions.
* **How It Works:** Inside the inverter, MPPT boost converters track the optimal voltage/current point on each string group, and **IGBT (Insulated-Gate Bipolar Transistor)** bridges switch at high frequency to synthesize a clean AC sine wave.
* **Standardized Benchmark Models:** Sungrow `SG350HX` (350 kW string), SMA `Sunny Central UP` (up to 4,600 kVA central), Fronius `Tauro ECO 100-3-D` (100 kW), GoodWe `GW225K/250K-HT` (225–250 kW), Huawei `SUN2000-330KTL-H1` (300 kW / 330 kVA).

![Open solar inverter cabinet showing MPPT inputs and cooling](images/09_inverter_cabinet.png)
*Figure 3.3: Utility string/central inverter architecture highlighting MPPT input channels, IGBT power stage, and cooling fans.*

| Parameter | Unit | Explanation & Importance | Normal / Expected | Abnormal Indication | Impact on Plant & Problems If Out of Range |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Operating State & OEM Fault Code** | Enum / Code | Current mode (Running, Standby, Derating, Fault) + **exact preserved OEM code**. | Running (during daylight) | Fault / Derate / Offline | Immediate generation halt or partial loss; OEM code is mandatory for warranty. |
| **DC Input Voltage ($V_{dc}$) & Current ($I_{dc}$) per MPPT** | V / A | Electrical input on each MPPT channel (6–20 channels per string inverter). | Balanced across sibling MPPTs | > 10% MPPT imbalance | Isolates which group of strings has a fault, fuse blow, or shading. |
| **AC Active Power ($P_{ac}$)** | kW | Useful electricity exported by the inverter to the transformer. | Peer-matched to POA | < 85% of peer expected | Direct revenue loss; triggers peer-deviation alarm. |
| **AC Reactive Power ($Q$) & Power Factor ($\cos\phi$)** | kVAR / — | Non-working power used to regulate grid voltage per PPC command. | $\cos\phi$ 0.95 lead–0.95 lag | Out of utility band | Causes utility grid-code penalties or inverter trip. |
| **Inverter Conversion Efficiency** | % | Ratio of $P_{ac} / P_{dc}$. | 98.0% – 99.0% | < 96% | Internal component aging, filter degradation, or low-load operation. |
| **Internal Cabinet & IGBT Temp** | °C | Thermal stress on power electronics. | Cabinet < 65 °C; IGBT < 90 °C | Cabinet > 70 °C; IGBT > 100 °C | Causes **thermal derating** (inverter intentionally cuts power at noon) and premature IGBT failure. |
| **Cooling Fan Speed / Status** | RPM / OK-Fail | Health of active air-cooling fans and air filters. | OK / Normal RPM | Fan fault / Blocked filter | Leads to noon overheating and midday power clipping/shutdown. |
| **AC Grid Voltage & Frequency** | V / Hz | Grid conditions seen at inverter terminals. | ±5% $V_{nom}$; 49.8–50.2 Hz (50 Hz grid) | Over/under voltage or freq | Inverter disconnects automatically per anti-islanding protection. |
| **DC/AC Clipping Events** | # / day | Hours when DC array exceeds inverter AC rating and power flat-lines. | 0 – few hours in peak spring | Frequent sustained clipping | Expected in high DC/AC designs, but excessive clipping signals BESS/curtailment opportunity. |
| **Total Operating Hours & Daily Yield** | h / kWh | Cumulative runtime and daily energy counter. | Peer-matched | Divergent trend | Schedules preventive fan/capacitor maintenance. |

---

### 3.6 Step-Up Transformers

* **Purpose & Functionality:** Elevates Low-Voltage AC from inverters (e.g., 400 V or 800 V) to Medium Voltage (e.g., 11 kV or 33 kV) for efficient collection across the solar park, and a main power transformer at the substation steps MV up to High Voltage (e.g., 132 kV) for grid injection.
* **How It Works:** Uses electromagnetic induction across copper/aluminum windings immersed in insulating mineral/ester oil (or dry-type resin) for cooling and dielectric strength.

![Oil-filled step-up transformer with monitoring gauges](images/11_transformer.png)
*Figure 3.4: Step-up transformer with oil/winding temperature indicators, Buchholz relay, and conservator tank.*

| Parameter | Unit | Explanation & Importance | Normal / Expected | Abnormal Indication | Impact on Plant & Problems If Out of Range |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Oil Temperature (OTI)** | °C | Temperature of insulating cooling oil. | < 65 – 75 °C | > 85 °C (Alarm), > 95 °C (Trip) | Accelerates insulation paper aging; risks catastrophic transformer failure. |
| **Winding Temperature (WTI)** | °C | Hot-spot temperature of internal copper/aluminum coils. | < 80 – 90 °C | > 105 °C (Alarm), > 115 °C (Trip) | High load or cooling failure; trips main breaker and takes entire block offline for weeks. |
| **Oil Level & Pressure** | % / bar | Ensures windings remain submerged and tank isn't over-pressurized. | Normal band | Low level / High pressure | Oil leak compromises insulation; high pressure signals internal arcing. |
| **Buchholz Relay (Gas/Surge)** | Binary | Mechanical relay detecting gas bubbles from internal arcing or oil surge. | Normal (0) | Alarm or Trip | **Critical:** Immediate trip required to prevent explosion/fire. |
| **Tap Changer Position** | Step # | On-load or off-circuit tap setting adjusting turns ratio. | Nominal tap | Out of sync / Stuck | Causes plant-wide over/under-voltage at inverter terminals. |
| **Dissolved Gas Analysis (DGA)** | ppm | Periodic/online oil gas check ($H_2, CH_4, C_2H_2$). | Below IEC 60599 limits | Rising acetylene/hydrogen | Early warning of incipient internal arcing months before failure. |

---

### 3.7 AC Distribution Panels (LV/MV Panels)

* **Purpose & Functionality:** Collects AC outputs from multiple string inverters into a common LV busbar before the step-up transformer, and distributes auxiliary power (`Aux Power`) to trackers, weather stations, CCTV, lighting, and control room HVAC.
* **How It Works:** Houses busbars, Molded Case Circuit Breakers (MCCBs), surge arresters, and multifunction power meters.

| Parameter | Unit | Explanation & Importance | Normal / Expected | Abnormal Indication | Impact on Plant & Problems If Out of Range |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **3-Phase Voltage ($V_{L1,L2,L3}$) & Unbalance** | V / % | Phase-to-phase and phase-to-neutral voltages. | Within ±5% of nominal; <2% unbalance | > 10% deviation or phase loss | Trips inverters; damages auxiliary motors/HVAC. |
| **Busbar / Panel Temp** | °C | Thermal monitoring of busbar joints. | < 60 °C | > 75 °C | Loose bolted joints causing arcing and panel burnout. |
| **Aux Power Consumption** | kW / kWh | Parasitic load used by plant itself (lighting, cooling, trackers). | 0.5% – 1.5% of plant capacity | Spike in night-time draw | Reduces net exported energy; signals stuck HVAC or faulted heater. |

---

### 3.8 Switchgear and Circuit Breakers (LV & MV/HV)

* **Purpose & Functionality:** Mechanical switching and protection devices (Vacuum Circuit Breakers [VCBs], Air Circuit Breakers [ACBs], Ring Main Units [RMUs], Protection Relays) that isolate faulted sections safely under load or short-circuit conditions.
* **How It Works:** Numerical protection relays continuously sample current/voltage via CTs and PTs; if a short circuit, earth fault, or grid disturbance occurs, they trip the breaker within milliseconds.

| Parameter | Unit | Explanation & Importance | Normal / Expected | Abnormal Indication | Impact on Plant & Problems If Out of Range |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Breaker Status (Open/Closed/Tripped)** | Enum | Live position of each feeder and incomer breaker. | Closed (during operation) | Tripped | Instantaneous loss of entire inverter block or whole plant export. |
| **Protection Relay Fault Flags** | Code | Overcurrent (`50/51`), Earth Fault (`50N/51N`), Over/Under Voltage (`59/27`), Frequency (`81`). | Clear | Active trip flag | Pinpoints whether outage was an internal cable fault or external grid disturbance. |
| **SF6 Gas Pressure / Vacuum** | bar / OK | Insulating medium integrity in MV/HV switchgear. | Nominal pressure | Low pressure alarm | Breaker cannot safely extinguish arc—unsafe to operate. |
| **Trip Coil & Spring Charge Health** | Binary | Readiness of breaker mechanism to trip on command. | Healthy / Charged | Fault | **Safety risk:** Breaker may fail to clear a short circuit. |

---

### 3.9 Energy / Revenue Meters (`MTR-01`)

* **Purpose & Functionality:** High-accuracy utility-grade bidirectional meters (e.g., IEC 62053-22 Class 0.2S) installed at the PCC and inverter block incomers.
* **How It Works:** Measures imported and exported active/reactive energy in 15-minute settlement intervals. **The PCC Revenue Meter is the sole legal source of truth for billing.**

![Utility-grade revenue meter](images/13_revenue_meter.png)
*Figure 3.5: Sealed Class 0.2S revenue meter installed at the Point of Common Coupling (PCC).*

| Parameter | Unit | Explanation & Importance | Normal / Expected | Abnormal Indication | Impact on Plant & Problems If Out of Range |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Active Energy Export / Import** | kWh / MWh | Cumulative energy sold to grid vs. auxiliary energy drawn at night. | Matches inverter sum minus ~1–2% losses | > 3% discrepancy vs. inverters | Indicates meter CT/PT error, theft, or unmonitored transformer loss. |
| **Reactive Energy (Lead/Lag)** | kVARh | Cumulative reactive power exchanged with grid. | Within utility contract limits | High reactive import/export | Triggers utility power-factor financial penalties. |
| **Total Harmonic Distortion (THD)** | % | Waveform distortion injected into the grid. | < 5% (IEEE 519 / IEC) | > 5% | Degrades grid power quality; can cause utility disconnection. |
| **Counter Rollover & Seal Status** | Flag | Tracks when cumulative register resets to zero and tamper seal integrity. | Sealed; smooth monotonic count | Rollover without handler / Tamper | Naive subtraction causes massive negative energy spikes if unhandled. |

---

### 3.10 Weather Monitoring Stations

* **Purpose & Functionality:** The reference yardstick for the entire solar plant. Without accurate weather data, it is impossible to calculate Performance Ratio (PR) or separate weather drops from equipment faults.

![Mast-mounted solar weather station](images/12_weather_station.png)
*Figure 3.6: Solar weather monitoring station with POA/GHI pyranometers, module temperature sensors, anemometer, and rain gauge.*

| Sub-Sensor & Parameter | Unit | Explanation & Importance | Normal / Expected | Abnormal Indication | Impact on Plant & Problems If Out of Range |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **POA Pyranometer (Plane-of-Array Irradiance)** | W/m² | Sunlight hitting the exact tilt angle of the panels. **Primary PR denominator.** | 0 (night) to 1,200 W/m² (peak) | Non-zero at night (frozen) or >10% drift vs. satellite | **The "Fake-Healthy" Trap:** Dust on POA makes it read low, artificially inflating PR and hiding panel losses. |
| **GHI Pyranometer (Global Horizontal)** | W/m² | Total sunlight on a horizontal surface; used for satellite validation & bifacial albedo. | 0 – 1,100 W/m² | Flatline / discrepancy vs. POA | Corrupts solar resource benchmarking and forecasting models. |
| **Back-of-Module Temp Sensor (PT100/PT1000)** | °C | Measures cell temperature on representative panels. | Ambient to Ambient + 30 °C | Stuck value / >80 °C | Corrupts temperature-corrected PR; masks thermal derating. |
| **Ambient Air Temp & Relative Humidity** | °C / % RH | Site climate conditions affecting inverter cooling & PID/corrosion risk. | Site climate range | >85% RH sustained | High humidity accelerates moisture ingress, PID, and junction corrosion. |
| **Wind Speed & Direction** | m/s / ° | Cools panels naturally; **critical safety trigger for solar trackers**. | 0 – 15 m/s normal | > 15–20 m/s (Gust) | If wind sensor fails on a tracker site, trackers may fail to stow and suffer structural wind destruction. |
| **Rain Gauge / Soiling Station** | mm / % | Measures natural rainfall cleaning events and optical soiling rate. | 0 – 50 mm/hr | Sensor clogged | Misguides smart cleaning schedules (cleaning right before rain). |

---

### 3.11 Data Loggers & Communication Gateways (`LOG-01`, `GW-01`)

* **Purpose & Functionality:** Rugged, fanless DIN-rail industrial edge computers/loggers that poll field devices, normalize timestamps to UTC, buffer data locally during internet outages, and push encrypted batches to the platform.

| Parameter | Unit | Explanation & Importance | Normal / Expected | Abnormal Indication | Impact on Plant & Problems If Out of Range |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Heartbeat & Sync Status** | Timestamp | Confirms gateway is alive and connected. | Updated < 5 min ago | Gap > 15 min | Blindness to live faults; triggers `Communication Outage` alarm. |
| **Local Buffer Occupancy** | % | Disk/RAM ring-buffer usage during internet loss. | < 10% | > 80% | Risk of overwriting oldest buffered telemetry before cloud recovery. |
| **Duplicate Timestamp / Packet Loss Rate** | # / % | Detects flaky cellular/fiber links causing retries. | 0% packet loss; 0 duplicates | > 2% loss or repeated timestamps | Inflates energy totals if not deduplicated by Data Quality Engine. |
| **CPU / RAM / Internal Temp** | % / °C | Health of the edge appliance itself. | CPU < 60%, Temp < 60 °C | CPU > 90% or Temp > 75 °C | Risk of logger crash/freeze. |

---

### 3.12 SCADA & PLC Systems

* **Purpose & Functionality:** **Level 1 (OEM SCADA)** monitors single-brand inverters locally; **Level 2 (Integrated SCADA — what we build)** unifies all OEMs, substations, and weather stations. **PLCs (Programmable Logic Controllers)** execute deterministic local automation (tracker control, breaker interlocking, cooling fans).

| Parameter | Unit | Explanation & Importance | Normal / Expected | Abnormal Indication | Impact on Plant & Problems If Out of Range |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **PLC / RTU Scan Cycle & CPU Health** | ms / % | Execution speed of local control logic. | < 50 ms scan; CPU < 50% | Watchdog timeout | Delayed protection or failed PPC setpoint execution. |
| **Protocol Poll Success Rate** | % | % of Modbus/IEC 61850/OPC-UA reads succeeding without timeout. | > 99% | < 95% | Stale dashboard values and missed transient alarms. |
| **Clock Sync (NTP/PTP) Offset** | ms | Time alignment across all devices for accurate sequence-of-events. | < 100 ms | > 5 sec drift | Impossible to correlate cause-and-effect during grid trips. |

---

### 3.13 Grid Connection & Power Evacuation (`PPC` & `PCC`)

* **Purpose & Functionality:** The **Plant Power Controller (PPC)** is the local grid-compliance brain that regulates all inverters and BESS to meet utility rules at the **Point of Common Coupling (PCC)**—the physical handover point to the utility grid.

![Single-line diagram showing PPC and PCC](images/14_single_line_diagram.png)
*Figure 3.7: Plant electrical single-line diagram from inverters through transformers to the PCC utility boundary, with PPC closed-loop control.*

| Parameter | Unit | Explanation & Importance | Normal / Expected | Abnormal Indication | Impact on Plant & Problems If Out of Range |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Active Power ($P$) & Curtailment Setpoint** | MW / % | Real power exported vs. utility/SLDC dispatch cap. | Matches available solar or setpoint | Unexplained gap vs. setpoint | Distinguishes utility-ordered curtailment from actual plant faults. |
| **Reactive Power ($Q$) & Power Factor ($\cos\phi$)** | MVAR / — | Voltage support at PCC per grid code. | Meets utility Q(V) or $\cos\phi$ curve | Out of deadband | Utility fines or forced disconnection from grid. |
| **Apparent Power ($S$)** | MVA | Total vector load ($\sqrt{P^2+Q^2}$) sizing substation capacity. | ≤ Transformer/PCC MVA rating | > Rated MVA | Overheats substation transformer and MV feeders. |
| **PCC Voltage & Frequency** | kV / Hz | Grid stability at interconnection point. | ±5% $V_{nom}$; 49.8–50.2 Hz | Grid sag/swell or trip | Triggers anti-islanding protection; plant shuts down safely. |
| **Ramp Rate** | MW/min | Speed at which plant output increases/decreases. | ≤ Grid-code limit (e.g., 10%/min) | Ramp violation | Grid instability; utility penalties. |

---

### 3.14 Battery Energy Storage Systems (`BESS` — If Applicable)

* **Purpose & Functionality:** Containerized Li-ion (typically LFP) battery banks (e.g., CATL *TENER*, BYD *MC Cube*, Sungrow *PowerTitan 2.0*, Fluence *Gridstack Pro*, Tesla *Megapack*) paired with a **Battery Management System (BMS)**, **Power Conversion System (PCS)**, **HVAC**, and **Fire/Gas Suppression**. Used for peak shaving, PV energy shifting, and grid services.

![BESS containers with PCS and HVAC](images/15_bess_diagram.png)
*Figure 3.8: Containerized BESS block showing battery racks, BMS, bidirectional PCS inverter, HVAC cooling, and fire suppression.*

| Parameter | Unit | Explanation & Importance | Normal / Expected | Abnormal Indication | Impact on Plant & Problems If Out of Range |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **State of Charge (SoC)** | % | Usable stored energy remaining (polled every **1 min**). | 10% – 90% (reserve floor respected) | < 5% or stuck | Prevents deep-discharge damage; ensures dispatch readiness. |
| **State of Health (SoH)** | % | Remaining capacity relative to factory nameplate. | > 85% – 90% early life | Rapid drop (>3%/yr) | Tracks warranty throughput limits and 10-year replacement CapEx. |
| **Cell Voltage Spread ($\Delta V$)** | mV | Difference between highest and lowest cell voltage in a rack. | < 30 – 50 mV | > 100 mV | Signals cell imbalance or weak cell—limits usable rack capacity. |
| **Cell & Rack Temp ($\Delta T$)** | °C | Thermal uniformity across battery modules. | 15 – 35 °C; $\Delta T < 5^\circ\text{C}$ | > 45 °C or rapid rise | **Thermal runaway risk**; triggers BMS derating or emergency shutdown. |
| **Round-Trip Efficiency (RTE)** | % | Energy discharged / Energy charged. | > 86% – 90% | < 82% | High HVAC parasitic load or PCS inefficiency eroding arbitrage profit. |
| **HVAC & Fire/Gas Alarm** | Status / Bit | Cooling availability and smoke/H2/CO gas detection. | HVAC OK; Fire = 0 | HVAC fault or Gas = 1 | **Critical safety:** Triggers immediate container isolation and fire response. |

---

### 3.15 Other Supporting Electrical & Monitoring Equipment

| Component | Purpose & How It Works | Key Parameters Monitored | Normal vs. Abnormal |
| :--- | :--- | :--- | :--- |
| **Solar Trackers (If Installed)** | Motorized steel torque tubes rotate panels East→West to follow the sun (+15–25% yield). | Actual vs. Target Tilt Angle (°), Motor Current (A), Wind Stow Status, Backtracking State, Encoder Health. | Angle error < 2°; stows flat when wind > 15–20 m/s. Stuck tracker causes massive row shading. |
| **Earthing & Lightning Protection** | Grounding grid and lightning masts divert fault currents and strikes safely into the earth. | Earth pit resistance (Ω, periodic test), Surge counter hits (#), Ground-fault relay alarms. | Resistance < 1–5 Ω. High resistance risks equipment destruction and personnel shock. |
| **Perimeter Security & CCTV** | Perimeter radar (`RAD-02`), IP cameras (`CAM-01…04`), Video Management System (`VMS-01`), and Gate Controllers (`GATE-01`). | Device heartbeat, Intrusion alerts, Gate pass validity (`AC-*`), Video loss/tamper flags. | Heartbeat 100% online. Faulty cameras auto-create CMMS tickets *without* exposing CCTV feeds to O&M crews. |


---

## 4. Dashboard Modules and Features

The centralized web and mobile platform replaces scattered OEM portals, Excel sheets, and WhatsApp threads with a cohesive suite of **16 functional modules** organized across executive, engineering, maintenance, and administrative views.

![Portfolio Overview Dashboard Mockup](images/17_portfolio_dashboard.png)
*Figure 4.1: Portfolio Overview screen showing multi-site KPIs, Performance Ratio, forecast variance, and site health status.*

### 4.1 Plant Overview Dashboard (Portfolio & Single-Site)
* **What It Does:** Aggregates real-time and daily operational status across all solar parks (Portfolio View) and drills down into any single site (Project View).
* **Why the Client Needs It:** Gives executives and plant managers an instant "health check" in 10 seconds without opening spreadsheets.
* **Information & KPIs Displayed:** Installed DC capacity (MWp), live AC output (MW), Today's / MTD / YTD generation (MWh), Actual vs. Forecast delta (%), Portfolio Performance Ratio (PR %), Availability (%), Data Coverage (%), active P1/P2/P3 alarm counts, and BESS State of Charge (%).
* **User Interaction:** Click any site tile (traffic-light status: Green/Amber/Red) to open the Site View; toggle date ranges (Today / 7D / 30D / 12M); filter underperformers (> ±2% variance).
* **Client Insights:** Immediately highlights which site is underperforming (*e.g., Serra Azul at −4.8% vs. forecast*) and whether the cause is weather, curtailment, or equipment.
* **Screen Example:** Top KPI ribbon (5 cards) + Site Status Tiles + "Underperformers Watchlist" table + Live Generation vs. Forecast area chart.

### 4.2 Real-Time Generation Monitoring
* **What It Does:** Streams live power curves (5-min inverter / 1-min BESS / 15-min meter) and overlays them against weather-expected generation.
* **Why the Client Needs It:** Detects sudden midday drops, inverter trips, or grid curtailment as they happen—not weeks later.
* **Information & KPIs Displayed:** Live Active Power ($P$, MW), Reactive Power ($Q$, MVAR), Apparent Power ($S$, MVA), Power Factor ($\cos\phi$), PCC Export Limit line, and Irradiance overlay ($\text{W/m}^2$).
* **User Interaction:** Hover over any 5-minute interval to inspect exact kW, POA, and PPC setpoint; toggle individual inverter blocks on/off the chart.
* **Client Insights:** Confirms whether a midday flat-line is normal DC/AC clipping, a utility curtailment order, or an inverter thermal derate.

### 4.3 Inverter Monitoring
* **What It Does:** Provides a standardized, brand-agnostic comparison of every inverter on site while preserving original OEM fault codes.
* **Why the Client Needs It:** Inverters are the most fault-prone active asset; comparing identical neighbors isolates partial derating instantly.
* **Information & KPIs Displayed:** Inverter state, AC power (kW), DC power (kW), Conversion Efficiency (%), Output Ratio vs. Matched Peer, Cabinet/IGBT Temp (°C), Cooling Fan status, OEM Fault Code + Normalized Category, and Lifetime Failures.
* **User Interaction:** View color-coded **Inverter Heatmap**; sort by lowest Output Ratio; click an inverter to inspect its MPPT channels and launch a CMMS alarm.
* **Client Insights:** Spots "silent" partial faults—such as `INV-07` running at `0.722` output ratio while identical neighbor `INV-08` runs at `0.963`.

![Inverter and Equipment Heatmap](images/18_equipment_heatmap.png)
*Figure 4.2: Equipment Heatmap coloring inverters green, amber, or red based on peer-normalized output ratio.*

### 4.4 Solar Panel / String Monitoring
* **What It Does:** Implements a **5-level asset hierarchy** (`Site → PV Block → Inverter/MPPT → String → Module/Cell`) to isolate DC field losses.
* **Why the Client Needs It:** Stops field technicians from walking kilometers of rows blindly; tells them the exact string (`STR-A17`) before they leave the office.
* **Information & KPIs Displayed:** Per-MPPT voltage/current, per-string current ($I_{dc}$, A), string current imbalance (%) vs. sibling strings, insulation resistance ($R_{iso}$, MΩ), and inspection-only module thermal flags from drone flights.
* **User Interaction:** Expand tree nodes from Inverter → MPPT → String; click a red string to view historical current curves and open a fuse/connector work order.
* **Client Insights:** Identifies blown string fuses (`0 A`), bypassed diodes (`−13%` to `−33%` current), or ground faults (`Riso < 0.5 MΩ`).

### 4.5 Weather and Environmental Monitoring
* **What It Does:** Displays all meteorological sensor feeds alongside automated sensor-health validation.
* **Why the Client Needs It:** Prevents blaming hardware when clouds roll in—and prevents trusting a dirty or frozen pyranometer.
* **Information & KPIs Displayed:** POA & GHI irradiance ($\text{W/m}^2$), Back-of-Module Temp (°C), Ambient Temp (°C), Wind Speed/Direction (m/s), Humidity (% RH), Rainfall (mm), Sensor Drift Flag (`OK` / `Suspect`), and Data Coverage (%).
* **User Interaction:** Compare on-site POA against satellite irradiance or peer sensors; inspect daily sensor-health audit logs.
* **Client Insights:** Detects the "Fake-Healthy" POA drift trap and triggers wind-stow alerts on tracker sites.

### 4.6 Energy Generation and Consumption Analytics
* **What It Does:** Reconciles gross inverter generation, auxiliary site consumption, transformer/cable losses, BESS charge/discharge, and net PCC revenue meter export.
* **Why the Client Needs It:** Eliminates monthly disputes between Operations, Finance, and the utility over which energy number is right.
* **Information & KPIs Displayed:** Metered Export (MWh), Auxiliary Import (kWh), Inverter Sum vs. Meter Variance (%), Curtailed Energy (MWh), and Peak Demand (kW).
* **User Interaction:** Switch between 15-min settlement intervals, daily totals, and monthly billing reconciliation tables; export CSV/Excel.
* **Client Insights:** Quantifies technical losses between inverters and PCC and flags meter counter-rollover or CT/PT anomalies.

### 4.7 Plant Performance Analytics (PR, Specific Yield & Availability)
* **What It Does:** Tracks standardized industry efficiency metrics—**Performance Ratio (PR)**, **Temperature-Corrected PR**, **Specific Yield ($\text{kWh/kWp}$)**, **Capacity Utilization Factor (CUF)**, and **Time/Energy Availability (%)**.
* **Why the Client Needs It:** Measures true plant health independent of seasonal sunshine changes and verifies EPC/O&M contractual guarantees.
* **Information & KPIs Displayed:** Daily/Monthly/12-Month Rolling PR (%), Specific Yield, Contractual vs. Actual Availability (excluding grid outages), and Loss Waterfall breakdown.
* **User Interaction:** Drill down by month or block; toggle weather-correction and curtailment-exclusion filters.
* **Client Insights:** Separates long-term panel degradation from recoverable operational losses (soiling, inverter downtime).

### 4.8 Equipment Health Monitoring
* **What It Does:** Computes a live **0–100 Health Score** for inverters, transformers, switchgear, weather sensors, and BESS racks based on thermal stress, fault frequency, efficiency drift, and operating hours.
* **Why the Client Needs It:** Shifts O&M from reactive firefighting to proactive condition-based servicing.
* **Information & KPIs Displayed:** Health Score (0–100), Thermal Stress Index, Repeat-Fault Counter, Operating Hours since last service, and BESS Cell Voltage/Temp Spread ($\Delta V, \Delta T$).
* **User Interaction:** Filter assets by "At Risk (< 70 score)"; view component-level degradation timelines.
* **Client Insights:** Flags overheating inverter fans or aging transformer oil weeks before an outage occurs.

### 4.9 Fault Detection and Alarm Management (CMMS Core)
* **What It Does:** Manages every SCADA, AI, and human-reported fault through a strict **6-stage lifecycle** (`0. Reported → 1. Acknowledged → 2. Dispatched → 3. Repair in Progress → 4. Restored → 5. Verified Closed`).
* **Why the Client Needs It:** Guarantees no alarm is ever lost on WhatsApp and prevents premature ticket closure without verified power recovery.
* **Information & KPIs Displayed:** Alarm ID (`AL-*`), Helpdesk Case (`HD-*`), Work Order (`WO-*`), Priority (`P1/P2/P3`), Live SLA Countdown (`15 / 60 / 240 min`), Merged Asset Downtime (hrs), Lost Energy (MWh), and Repair Cost (€/$).
* **User Interaction:** Acknowledge alarm → Dispatch to Own or External Crew → Crew logs restoration → Site Operator verifies live peer telemetry before closing.
* **Client Insights:** Separates **Work Cost** (`labor + parts + travel`) from **Lost Revenue** (`MWh × tariff`) and merges overlapping outages so downtime is never double-counted.

### 4.10 Historical Data and Trend Analysis
* **What It Does:** Provides multi-year charting and year-over-year (YoY) comparison across any combination of electrical and weather tags.
* **Why the Client Needs It:** Essential for warranty claims, seasonal soiling pattern analysis, and degradation audits.
* **Information & KPIs Displayed:** Multi-axis time-series overlays (e.g., 2024 vs. 2025 PR, string current drift, transformer WTI trend).
* **User Interaction:** Drag-select time windows; overlay up to 8 tags; download raw or 15-min aggregated datasets.
* **Client Insights:** Proves whether a module batch is degrading faster than its 0.5%/yr warranty curve.

### 4.11 Predictive Maintenance
* **What It Does:** Tracks early warning signatures (e.g., rising IGBT temperature, repeat fan warnings, DGA gas trends) and links them to spare-parts inventory and OEM lead times.
* **Why the Client Needs It:** Prevents multi-week summer outages caused by waiting 15–25 business days for an out-of-stock spare part.
* **Information & KPIs Displayed:** Predicted Failure Window (days), Remaining Useful Life (RUL) estimate, Linked Spare Part SKU, Warehouse Stock, and OEM Lead Time.
* **User Interaction:** Click "Pre-Order / Reserve Spare" or "Schedule Preventive Work Order" during low-irradiance hours.
* **Client Insights:** Enables parts ordering *before* the component fails completely.

### 4.12 AI/ML-Based Analytics (AI Toolbox & Advisory EMS)
* **What It Does:** Consolidates all ML findings—revenue-ranked loss triage, drone thermal/RGB defects, smart cleaning ROI, and 24-hour BESS dispatch simulations—behind **mandatory human approval gates**.
* **Why the Client Needs It:** Turns thousands of raw data points into a prioritized daily action list ranked by **€/$ saved per hour**.
* **Information & KPIs Displayed:** Finding description, Confidence score, Recoverable MWh, Financial Impact (€/hr or €/day), Recommended Action, and Approval Status (`Pending Review / Approved / Rejected`).
* **User Interaction:** Review AI evidence → Simulate BESS/cleaning ROI → Click **Approve** to create a Work Order or Dispatch Schedule.
* **Client Insights:** Ensures crews fix the #1 revenue leak first rather than the easiest alert.

![Battery Dispatch 24-Hour Simulator](images/19_battery_dispatch.png)
*Figure 4.3: Advisory 24-hour BESS Dispatch Simulator showing State of Charge, charge/discharge bars, tariff curve, and PCC grid-limit compliance.*

### 4.13 Reports and Automated Reporting
* **What It Does:** Generates standardized Daily Operations Summaries, Weekly O&M/SLA Reports, Monthly Investor & Asset Management Packs, and Annual Yield/Degradation Audits.
* **Why the Client Needs It:** Eliminates 10–15 hours/week of manual Excel/PowerPoint reporting.
* **Information & KPIs Displayed:** Generation vs. P50/P90 budget, PR, Availability, Top 5 Losses, SLA Compliance %, and Maintenance Cost breakdown.
* **User Interaction:** Configure automated email schedules (PDF / Excel); generate ad-hoc audit exports.
* **Client Insights:** Delivers audit-ready, consistent numbers to lenders, investors, and regulators.

### 4.14 User and Role Management (Tenant & Crew Isolation)
* **What It Does:** Enforces strict Role-Based Access Control (RBAC) and multi-tenant isolation across Portfolio Managers, Operations Engineers, Helpdesk Staff, Site Operators, Security Desk, and External Service Crews.
* **Why the Client Needs It:** Protects sensitive commercial, grid, and CCTV data while letting third-party contractors work efficiently.
* **Information & KPIs Displayed:** User directory, SSO/MFA status, Tenant/Site scope, Active External Crew Work Orders, and Audit Logs.
* **User Interaction:** Admin assigns roles; External Crews automatically see *only* their assigned `WO-*` and `AC-*` gate passes—nothing else.
* **Client Insights:** Guarantees zero cross-client data leakage and full NIS2/GDPR access traceability.

### 4.15 Asset Management (Helpdesk, VAR, Spares, Warranty & Site Security)
* **What It Does:** Houses the full **H-AI Asset** operational toolkit:
  * **Omnichannel Helpdesk (`HD-*`):** App, Web, and Phone callback requests land in one queue.
  * **Offline Knowledge Library (`KB-101`–`KB-105`):** Model-specific troubleshooting checklists downloadable as `.txt` for zero-signal fields.
  * **Remote Visual Assistance (`VAR`):** Office engineers drop a **red coordinate pin `(x%, y%)`** on an equipment photo with sharing consent and export a self-contained `.json` handoff for field tablets.
  * **Spare Parts & Warranty Lookup:** Tracks warehouse stock, reservations, and installed serial numbers against OEM warranty expiry dates.
  * **Site Security & Gate Access (`AC-*`):** Issues time- and zone-limited contractor passes (`Main Gate + PV Block A`) and logs perimeter radar/camera health without exposing CCTV feeds to O&M crews.
* **Client Insights:** Increases **First-Time Fix Rate** and keeps high-voltage/BESS zones physically secure.

### 4.16 Notification and Escalation Management
* **What It Does:** Routes real-time alerts via Dashboard, Email, SMS, Push Notification, and Webhook/Teams/Slack based on severity (`P1/P2/P3`) and SLA timers.
* **Why the Client Needs It:** Ensures critical P1 outages reach the on-call engineer within seconds and escalate to management if unacknowledged after 15 minutes.
* **Information & KPIs Displayed:** Alert rules, Escalation chains, Quiet-hours / Night-suppression rules, and Delivery audit logs.
* **User Interaction:** Configure thresholds, recipients, and escalation delays per site and equipment group.

---

## 5. Factors That Degrade Solar Power Plant Performance

Every kilowatt-hour lost in a solar plant falls into one of five categories: **Environmental**, **Electrical**, **Mechanical**, **Operational**, or **Grid-Related**. Our platform monitors, classifies, and financially quantifies all 23+ degradation factors below.

![Solar Plant Loss Waterfall](images/16_loss_waterfall.png)
*Figure 5.1: Loss waterfall illustrating how theoretical solar yield is reduced across environmental, electrical, operational, and grid categories.*

### 5.1 Environmental Losses

| Factor | What It Is & Why It Occurs | Impact on Generation | Identifying Parameters | Dashboard Detection & AI/ML Role | Corrective Action |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Dust & Soiling** | Accumulation of dust, pollen, agricultural residue, or bird droppings blocking sunlight on module glass. | **2%–10%+** annual loss; localized bird droppings cause severe hotspots. | PR drop, String $I_{dc}$ drop, Soiling station %, POA vs. clean reference cell. | **Dashboard:** Tracks gradual PR decay between rain events.<br>**AI/ML:** Regression separates soiling from temp/degradation and optimizes cleaning ROI vs. rain forecast. | Trigger targeted washing only when € loss > cleaning cost. |
| **2. High Module Temperature** | Solar cells lose ~0.3–0.45% efficiency for every °C above 25 °C due to reduced open-circuit voltage ($V_{oc}$). | **3%–8%** summer/arid loss; extreme heat causes inverter thermal derating. | Back-of-module temp, Ambient temp, $V_{dc}$, Inverter IGBT temp. | **Dashboard:** Displays Temperature-Corrected PR.<br>**AI/ML:** Forecasts midday thermal derating and separates normal thermal loss from faults. | Clean inverter air filters; verify fan operation; ensure under-module airflow. |
| **3. Partial Shading** | Shadows from growing vegetation, nearby structures, tracker misalignment, or passing clouds. | Disproportionate string drop; shaded cells heat up and trigger bypass diodes. | Sudden morning/evening String $I_{dc}$ drop, $\Delta T$ hotspot on drone IR. | **Dashboard:** Compares morning/evening string curves vs. peers.<br>**AI/ML:** Computer vision detects vegetation encroachment on RGB drone maps. | Trim vegetation; adjust tracker backtracking; clear obstructions. |
| **4. Irradiance Variations & Cloud Transients** | Rapid cloud cover changes causing sharp swings in sunlight intensity. | Causes rapid power ramps, MPPT hunting, and lower daily yield. | POA & GHI ($\text{W/m}^2$), Ramp rate (MW/min). | **Dashboard:** Overlays POA curve on AC power so clouds aren't mistaken for faults.<br>**AI/ML:** Sky/satellite nowcasting predicts ramps for BESS smoothing. | Use BESS ramp-rate smoothing if installed; no hardware fix needed. |
| **5. Heavy Rainfall, Storms & Snow** | Severe weather reducing irradiance, covering panels in snow, or forcing high-wind tracker stow. | Temporary **20%–100%** drop during event; storm hail can crack glass. | Rain gauge, Wind speed (>15–20 m/s), Ambient <0 °C, Tracker stow flag. | **Dashboard:** Flags weather-induced drops and tracker stow events.<br>**AI/ML:** Post-storm drone RGB/IR scan detects hail micro-cracks. | Inspect site post-storm; clear snow if economically viable; verify tracker recovery. |
| **6. Humidity & Moisture Ingress** | High ambient humidity (>85% RH) or rain penetrating poorly sealed combiner boxes, MC4s, or module backsheets. | Causes earth leakage, inverter ground-fault trips, and accelerates PID/corrosion. | Combiner humidity sensor, Insulation resistance ($R_{iso}$ MΩ). | **Dashboard:** Triggers morning dew $R_{iso}$ trip alerts.<br>**AI/ML:** Correlates $R_{iso}$ dips with morning RH to predict failing seals. | Reseal combiner glands; replace cracked MC4 connectors; check desiccant. |

### 5.2 Electrical Losses

| Factor | What It Is & Why It Occurs | Impact on Generation | Identifying Parameters | Dashboard Detection & AI/ML Role | Corrective Action |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **7. Panel Degradation (Normal Aging)** | Gradual chemical/optical aging of silicon cells and EVA encapsulant over 25 years. | **0.4%–0.7%/year** steady reduction in $P_{max}$. | Multi-year Temp-Corrected PR trend, $I_{sc}/V_{oc}$ drift. | **Dashboard:** 12-month rolling PR trend.<br>**AI/ML:** Isolates true linear degradation from seasonal soiling/weather noise. | Track against OEM warranty curve; file warranty claim if > guaranteed rate. |
| **8. PID (Potential Induced Degradation)** | Stray leakage currents between cells and grounded frame under high voltage (1,000–1,500 V) and humidity. | Severe **5%–30%** power loss, strongest near negative string end. | Dropping $V_{oc}$, low $R_{iso}$, thermal pattern on negative-end modules. | **Dashboard:** Flags strings with simultaneous $V_{dc}$ and $R_{iso}$ decay.<br>**AI/ML:** Early pattern recognition across high-voltage blocks. | Install anti-PID night-time bias boxes; improve grounding/sealing. |
| **9. LID (Light Induced Degradation)** | Initial drop in efficiency during first hours/weeks of sun exposure (boron-oxygen defects in P-type silicon). | **1%–3%** permanent step-down in Year 1. | Year-1 PR baseline vs. flash-test nameplate. | **Dashboard:** Tracks Year-1 stabilization curve.<br>**AI/ML:** Adjusts expected baseline after initial stabilization. | Accounted for in P50 design; switch to N-type modules for future builds. |
| **10. Module Mismatch** | Combining panels with slightly different $I$-$V$ characteristics, aging rates, or partial soiling in one string. | String current is capped by the weakest module (**1%–3%** loss). | String $I_{dc}$ variance vs. nameplate, MPPT efficiency. | **Dashboard:** Highlights underperforming strings within identical blocks.<br>**AI/ML:** Clusters strings by $I$-$V$ behavior to identify outlier modules. | Re-bin or replace outlier modules during repowering. |
| **11. Inverter Efficiency & Clipping Losses** | Internal switching/filter losses (~1–2%) plus **DC/AC clipping** when array DC exceeds inverter AC rating. | **1%–3%** normal; thermal derating at high ambient temp causes steep midday losses. | $P_{ac}/P_{dc}$ ratio, Cabinet/IGBT temp, Fan status, Clipping hours. | **Dashboard:** Flags efficiency <97% or thermal derate events.<br>**AI/ML:** Distinguishes benign design clipping from fan-failure derating. | Clean fans/heatsinks; replace failing cooling fans; shift clipped DC to BESS. |
| **12. MPPT-Related Issues** | Failing DC-DC boost stage, hunting/oscillation under fast clouds, or unbalanced string allocation across MPPTs. | **1%–5%** loss on affected channel. | $V_{mppt}, I_{mppt}$, Sibling MPPT imbalance (%). | **Dashboard:** Compares MPPT 1..N on the same inverter side-by-side.<br>**AI/ML:** Detects subtle MPPT tracking lag before fault code triggers. | Rebalance strings; update inverter firmware; replace MPPT board. |
| **13. DC & AC Cable Losses** | Ohmic heating ($I^2R$) in undersized, overly long, or degraded DC/MV cables. | **1%–3%** continuous energy loss as heat. | DC/AC voltage drop ($\Delta V$), Inverter vs. Meter energy gap. | **Dashboard:** Tracks Inverter-sum vs. Revenue-meter loss ratio.<br>**AI/ML:** Models expected $I^2R$ loss vs. actual to spot hot joints. | Tighten terminations; upgrade undersized runs during retrofits. |
| **14. Connector & Wiring Faults** | Poorly crimped MC4s, blown string fuses, or rodent-chewed insulation. | **100% loss** of affected string (0 A) or dangerous DC arc-fault fire risk. | String $I_{dc} = 0$, Fuse status, Connector $\Delta T$ on IR drone. | **Dashboard:** Instant daytime zero-current string alert.<br>**AI/ML:** Thermal CV flags hot MC4s before they melt or arc. | Replace blown fuse; re-crimp with OEM-matched MC4s; repair wiring. |
| **15. Transformer Losses** | Core (no-load) iron losses 24/7 + load ($I^2R$) copper losses; worsened by high oil/winding temp. | **1%–2%** continuous plant loss. | OTI/WTI temp, Load current, Block meter vs. PCC meter. | **Dashboard:** Monitors OTI/WTI and block-to-PCC loss %.<br>**AI/ML:** Correlates temperature rise with load to predict cooling/oil failure. | Inspect cooling fans/radiators; perform DGA oil test; check tap settings. |

### 5.3 Mechanical & Material Losses

| Factor | What It Is & Why It Occurs | Impact on Generation | Identifying Parameters | Dashboard Detection & AI/ML Role | Corrective Action |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **16. Corrosion** | Oxidation of module frames, mounting structures, earthing strips, and combiner terminals from salt mist/humidity. | Increases contact resistance (heat/losses) and weakens structural integrity. | Rising joint $\Delta T$, Earth resistance ($\Omega$), Visual/drone inspection. | **Dashboard:** Logs inspection findings in GIS.<br>**AI/ML:** RGB drone inspection flags rust/corrosion hotspots. | Apply anti-corrosion coatings; replace corroded lugs and earthing straps. |
| **17. Equipment Ageing** | Wear-out of electrolytic capacitors, cooling fans, contactors, and tracker gearboxes over 10–25 years. | Rising fault rate, longer downtime, and lower availability. | Failure count/yr, MTBF, Operating hours, Health Score. | **Dashboard:** Asset Health Score trend & repeat-fault counter.<br>**AI/ML:** RUL estimation predicts end-of-life component replacements. | Schedule proactive capacitor/fan overhaul; budget repowering CapEx. |

### 5.4 Operational & Monitoring Losses

| Factor | What It Is & Why It Occurs | Impact on Generation | Identifying Parameters | Dashboard Detection & AI/ML Role | Corrective Action |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **18. Poor Maintenance** | Delayed cleaning, forgotten WhatsApp alarms, or crews arriving without the right spare part. | Extends outage MTTR from hours to days/weeks (**3%–8%** avoidable loss). | SLA breach count, Repeat-dispatch rate, MTTR (hrs). | **Dashboard:** CMMS 6-stage state machine + SLA countdowns.<br>**AI/ML:** Ranks alarms by €/hr lost so biggest leaks are fixed first. | Enforce SLA workflows, offline KB checklists, VAR photo pins, and spare-part min stock. |
| **19. Communication Failures** | Fiber cuts, cellular dropouts, or frozen edge gateways (`LOG-01`) severing telemetry. | Causes monitoring blindness—real faults go undetected during the outage. | Gateway heartbeat, Packet loss %, Buffer occupancy %. | **Dashboard:** Raises `Comms Outage` alert without creating fake generation alarms.<br>**AI/ML:** Distinguishes comms gap from power outage; backfills via edge buffer. | Inspect router/fiber/SIM; reboot watchdog; verify local store-and-forward sync. |
| **20. Sensor Failures & Inaccurate Measurements** | Frozen pyranometers, drifted POA sensors, or failed module temp probes. | Corrupts PR calculations—either triggering false alarms or masking real losses. | Flatline check, Night-time non-zero POA, Satellite vs. POA delta. | **Dashboard:** Data Quality tab flags sensor as `Suspect`.<br>**AI/ML:** Cross-validates POA against satellite & neighboring inverters to heal baseline. | Clean pyranometer dome daily/weekly; recalibrate annually per ISO 9060. |

### 5.5 Grid-Related Losses

| Factor | What It Is & Why It Occurs | Impact on Generation | Identifying Parameters | Dashboard Detection & AI/ML Role | Corrective Action |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **21. Grid Voltage & Frequency Fluctuations** | Utility grid sags, swells, or frequency excursions outside statutory deadbands. | Forces inverters to derate, inject reactive power, or trip offline (anti-islanding). | PCC Voltage (kV), Frequency (Hz), Inverter grid-fault codes. | **Dashboard:** Correlates inverter trips with PCC voltage/frequency spikes.<br>**AI/ML:** Separates grid-caused downtime from O&M contractual availability. | Tune PPC/inverter LVRT/HVRT settings with utility; adjust transformer tap. |
| **22. Grid Outages & Curtailment** | Utility substation trips or SLDC/DSO commands ordering the plant to cap export (e.g., 50%). | **100% loss** during outage; partial loss during curtailment (often compensated or tracked separately). | PCC Breaker status, PPC Curtailment Setpoint (%), Export MW. | **Dashboard:** Tags curtailed MWh separately so PR isn't unfairly penalized.<br>**AI/ML:** Recommends BESS charging during curtailed hours to capture wasted energy. | Log curtailment certificates for utility billing; dispatch BESS to absorb clipped/curtailed PV. |

---

## 6. AI/ML Opportunities in Solar Power Plant Monitoring

### 6.1 Rule-Based Logic vs. Conventional Analytics vs. AI/ML Models

To build a trustworthy, cost-effective system, we **do not use complex AI where simple math or deterministic rules work better**. Every analytical feature is placed in the right tier:

| Analytical Tier | How It Works | Best Used For (Examples in Our Platform) |
| :--- | :--- | :--- |
| **1. Rule-Based Logic** *(Deterministic)* | Explicit `IF-THEN` thresholds, state machines, and schema checks. | • Night-time false-alarm suppression (`POA < 10 W/m²`)<br>• Duplicate timestamp & meter rollover handling<br>• SLA countdown timers (`P1=15m, P2=60m, P3=240m`)<br>• Grid-limit breach checks & fail-closed privacy rules |
| **2. Conventional Analytics** *(Statistical / Physics)* | Industry formulas, KPI aggregations, peer medians, and DCF financial math. | • Performance Ratio (PR), Specific Yield, CUF, Availability<br>• Merged outage downtime & labor/parts cost math<br>• Matched-peer string current comparison (`STR-A17 vs. peer`)<br>• 10-year DCF Hold/Sell/Upgrade/BESS financial comparisons |
| **3. AI / ML Models** *(Predictive & Pattern Learning)* | Supervised/unsupervised ML, time-series forecasting, and Computer Vision. | • Solar generation & irradiance forecasting (XGBoost / LSTM)<br>• Multivariate anomaly & inverter fault prediction<br>• Drone thermal/RGB defect classification (CNN/YOLO)<br>• Soiling rate modeling, RUL estimation, and BESS dispatch optimization |

> **Governance Rule:** Every AI/ML recommendation passes through our **5-Step Human-in-the-Loop Gate**: `Validate Data → Generate Finding → Show Options & € Impact → Human Approval → Enact & Measure`.

### 6.2 Detailed AI/ML Use Cases (16 Practical Applications)

#### 1. Solar Power Generation Forecasting (Hour-Ahead & Day-Ahead)
* **Business Problem:** Unpredictable solar output causes grid-imbalance penalties and suboptimal BESS/trading schedules.
* **Inputs:** Historical MW/MWh, POA/GHI, ambient/module temp, NWP (Numerical Weather Prediction) / satellite cloud vectors, curtailment logs.
* **Model:** Gradient Boosted Trees (`XGBoost` / `LightGBM`) + Temporal Fusion Transformer / LSTM for multi-horizon intervals.
* **How It Works:** Learns plant-specific response to irradiance, sun angle, and temperature; outputs P10/P50/P90 generation curves.
* **Expected Output & Dashboard Display:** 15-min/hourly forecast curve overlaid on live Generation tab with confidence bands.
* **Business Benefits:** Reduces grid imbalance charges; powers BESS dispatch and PPA scheduling.
* **Data Requirements & Limitations:** Needs ≥ 6–12 months of clean plant + NWP data; accuracy drops during sudden convective storms.

#### 2. Irradiance-Based Generation Prediction (Digital Twin Baseline)
* **Business Problem:** Static P50 budgets fail to tell operators how much power the plant *should* produce *right now* given today's actual weather.
* **Inputs:** Live POA ($\text{W/m}^2$), Module Temp (°C), Inverter/String topology, DC capacity.
* **Model:** Physics-informed regression (`PVLib` + Ridge/XGBoost residual correction).
* **How It Works:** Computes expected AC power from live POA and temperature, adjusting for horizon shading and inverter efficiency curves.
* **Expected Output & Dashboard Display:** Live "Expected Power" reference line on Portfolio, Project, and Inverter charts.
* **Business Benefits:** Instant weather-normalized underperformance detection without waiting for month-end.
* **Data Requirements & Limitations:** Requires calibrated POA and module temp sensors (healed by Data QC if drifted).

#### 3. Multivariate Anomaly Detection
* **Business Problem:** Threshold alarms only catch total failures; subtle 5%–15% losses stay hidden for months.
* **Inputs:** Inverter AC/DC power, MPPT currents, IGBT temp, POA, Peer unit telemetry.
* **Model:** Isolation Forest / Autoencoder + Peer-Normalized Residual Scoring.
* **How It Works:** Learns normal multi-variable relationships across identical peer inverters; flags when an inverter's behavior diverges from its peers under identical sun.
* **Expected Output & Dashboard Display:** Anomaly score (0–1) and Equipment Heatmap turning amber (`INV-07 @ 0.722 vs. peer 0.963`).
* **Business Benefits:** Catches silent partial faults 3–6 weeks earlier (+3%–8% energy recovery).
* **Data Requirements & Limitations:** Needs ≥ 3 months of baseline normal operation and peer group mapping.

#### 4. Inverter Fault Prediction
* **Business Problem:** Unplanned inverter trips during peak summer sun cause high revenue loss and emergency dispatch costs.
* **Inputs:** Historical OEM fault codes, IGBT/cabinet temp gradients, fan speeds, $V_{dc}/V_{ac}$ ripple, humidity.
* **Model:** Survival Analysis / Sequence Classifier (`Random Forest` / `LightGBM` on sliding 7-day rolling features).
* **How It Works:** Identifies pre-failure signatures (e.g., rising afternoon IGBT temp + intermittent fan warnings) 3–14 days before a hard trip.
* **Expected Output & Dashboard Display:** "High Trip Risk in 7 Days" badge in Predictive Maintenance & Health tabs.
* **Business Benefits:** Enables scheduled repairs during evening/cloudy windows, slashing peak-sun downtime.
* **Data Requirements & Limitations:** Requires historical fault logs; cold-start sites use transfer learning from fleet models.

#### 5. Equipment Health Scoring
* **Business Problem:** Managers lack a single, objective metric to compare the condition of 50+ inverters, transformers, and BESS racks.
* **Inputs:** Output ratio, thermal stress hours, repeat fault count, efficiency drift, insulation resistance trend.
* **Model:** Weighted Composite ML Health Index (0–100) calibrated against historical failure probabilities.
* **How It Works:** Aggregates electrical, thermal, and reliability indicators into a daily normalized score per asset.
* **Expected Output & Dashboard Display:** 0–100 Health Score gauge and "Top 10 At-Risk Assets" table.
* **Business Benefits:** Prioritizes preventive maintenance budgets on the weakest assets.
* **Data Requirements & Limitations:** Needs consistent telemetry and maintenance history logging.

#### 6. Predictive Maintenance & Spares Optimization
* **Business Problem:** Critical spare parts (e.g., `SMA-FAN-C12` with 15–25 day OEM lead time) run out of stock, leaving inverters down for weeks.
* **Inputs:** Equipment health scores, operating hours, repeat warnings, warehouse stock levels, OEM lead times.
* **Model:** Time-to-Event Hazard Model + Inventory Reorder Optimization.
* **How It Works:** Matches rising failure probability against current stock and supplier lead time to trigger early procurement alerts.
* **Expected Output & Dashboard Display:** "Order Recommended" alert in Spare Parts & Predictive Maintenance tabs.
* **Business Benefits:** Eliminates stock-out downtime and reduces emergency air-freight costs.
* **Data Requirements & Limitations:** Requires accurate CMMS spare-parts consumption and lead-time records.

#### 7. Panel Soiling Detection & Smart Cleaning Optimization
* **Business Problem:** Fixed-calendar washing wastes money before rain or loses yield during dust storms.
* **Inputs:** Daily PR trend, rainfall history, weather rain forecast, cleaning crew cost (€), electricity tariff (€/MWh).
* **Model:** Stochastic Soiling Rate Estimator (Kimber/HSS regression) + Economic Wash Optimizer.
* **How It Works:** Estimates daily % soiling accumulation since the last rain/wash and computes the exact day when cumulative € loss exceeds wash cost.
* **Expected Output & Dashboard Display:** "Soiling Loss: 4.2% — Optimal Wash Window: Next 4 Days (Net Gain: +€2,400)".
* **Business Benefits:** Maximizes net revenue after cleaning expenses.
* **Data Requirements & Limitations:** Sensitive to POA sensor cleanliness (requires Data QC drift check).

#### 8. Long-Term Performance Degradation Analysis
* **Business Problem:** Distinguishing true irreversible silicon aging from reversible soiling or sensor drift is difficult over multi-year datasets.
* **Inputs:** 2+ years of POA, Temp-corrected PR, maintenance/wash logs, curtailment flags.
* **Model:** Year-over-Year (YoY) Seasonal-Trend Decomposition (`STL` / `RdTools` quantile regression).
* **How It Works:** Extracts clear-sky, clean-period performance trends to isolate annual degradation rate (%/yr).
* **Expected Output & Dashboard Display:** Degradation trend chart vs. OEM warranty curve (e.g., `-0.48%/yr` vs. `-0.55%/yr` guarantee).
* **Business Benefits:** Provides bankable evidence for OEM warranty claims and 10-year DCF asset valuation.
* **Data Requirements & Limitations:** Requires ≥ 18–24 months of continuous data for statistical confidence.

#### 9. Automated Fault Classification
* **Business Problem:** Different inverter brands emit cryptic, inconsistent fault codes; operators waste time decoding manuals.
* **Inputs:** Original OEM fault code, electrical state ($V_{dc}, I_{dc}, V_{ac}, R_{iso}$), weather context.
* **Model:** Hybrid Rule-Engine + Multi-Class Classifier (`XGBoost` / NLP embedding on OEM manuals).
* **How It Works:** Maps proprietary OEM codes + surrounding telemetry into standardized root categories (e.g., *Grid Overvoltage*, *DC Ground Fault*, *Thermal Derate*) **while preserving the original OEM code**.
* **Expected Output & Dashboard Display:** Clean fault category badge alongside preserved OEM code on Alarm Board.
* **Business Benefits:** Accelerates Helpdesk triage and standardizes multi-brand reporting.
* **Data Requirements & Limitations:** Requires initial OEM fault-code dictionary mapping per inverter model.

#### 10. Performance Ratio (PR) Prediction
* **Business Problem:** Asset managers need to know if the plant will meet its monthly/annual contractual PR target before the period ends.
* **Inputs:** MTD actual PR, forecasted weather, scheduled maintenance windows, current soiling & degradation rates.
* **Model:** Monte Carlo / Time-Series Forecasting (`Prophet` / `LightGBM`).
* **How It Works:** Projects end-of-month and end-of-year PR under P50/P90 weather scenarios.
* **Expected Output & Dashboard Display:** "Projected Month-End PR: 81.4% (Target: 82.0% — At Risk)" widget.
* **Business Benefits:** Gives O&M teams time to recover yield before contractual penalty deadlines.
* **Data Requirements & Limitations:** Dependent on medium-range weather forecast accuracy.

#### 11. Remaining Useful Life (RUL) Estimation
* **Business Problem:** Sudden end-of-life failures of inverter capacitors, fans, or BESS racks cause unexpected CapEx spikes.
* **Inputs:** Cumulative thermal cycles, IGBT/cell temperatures, operating hours, SoH degradation slope, fault history.
* **Model:** Weibull / Deep Survival Regression (`PyTorch` / `lifelines`).
* **How It Works:** Estimates remaining operating months/cycles before a component crosses its failure threshold.
* **Expected Output & Dashboard Display:** "Est. RUL: 14 Months" on Asset Health & 10-Year Finance tabs.
* **Business Benefits:** Aligns spare-parts budgeting and repowering CapEx with real asset wear.
* **Data Requirements & Limitations:** Requires multi-year failure history or OEM accelerated-aging curves.

#### 12. Abnormal Energy Loss Detection & Revenue Ranking
* **Business Problem:** Small O&M teams wake up to 15 alerts and fix the easiest one instead of the costliest one.
* **Inputs:** Peer-expected vs. actual kW per asset, electricity tariff (€/MWh), repair crew SLA/availability.
* **Model:** Causal Loss Attribution + Financial Impact Ranker.
* **How It Works:** Converts every active anomaly into `Recoverable MWh × Tariff = €/hour lost` and sorts the CMMS queue by financial urgency.
* **Expected Output & Dashboard Display:** Revenue-Ranked Loss Table (`#1: INV-07 losing €14.20/hr → Fix First`).
* **Business Benefits:** Directly maximizes recovered revenue per technician-hour.
* **Data Requirements & Limitations:** Requires accurate tariff/PPA pricing configuration.

#### 13. Weather-Based Performance Forecasting (BESS & Grid)
* **Business Problem:** Without linking weather forecasts to plant constraints, BESS sits idle or breaches PCC export limits.
* **Inputs:** Solar generation forecast, site load, BESS SoC/efficiency/wear cost (€/MWh), day-ahead power prices, PCC limit.
* **Model:** Mixed-Integer Linear Programming (`MILP`) / Convex Optimizer driven by ML solar forecasts.
* **How It Works:** Simulates 24-hour Peak Shaving, PV Shifting, and Trading schedules while enforcing zero PCC limit breaches.
* **Expected Output & Dashboard Display:** Interactive 24-hr Battery Dispatch Simulator awaiting human operator approval.
* **Business Benefits:** Captures peak-tariff arbitrage (+€500+/day per 12 MWh block) without voiding battery warranties.
* **Data Requirements & Limitations:** Requires 1-min BMS telemetry and live/day-ahead tariff feeds.

#### 14. Intelligent Alarm Prioritization (Noise Suppression)
* **Business Problem:** A single substation trip or comms dropout can trigger 200 cascading inverter alarms ("alarm flooding").
* **Inputs:** Real-time alarm stream, electrical topology tree (Substation → Transformer → Inverter), gateway heartbeat.
* **Model:** Graph/Topology Correlation + Alert Deduplication Engine.
* **How It Works:** Groups downstream child alarms under the single root parent event (e.g., `MV Breaker Trip`) and suppresses night-time/comms-gap noise.
* **Expected Output & Dashboard Display:** 1 Root-Cause P1 Alarm with "42 linked child events collapsed" badge.
* **Business Benefits:** Eliminates operator alarm fatigue and speeds up P1 response.
* **Data Requirements & Limitations:** Requires accurate parent-child electrical topology in the Asset Registry.

#### 15. Automated Root Cause Analysis (RCA) & Technician Assistant
* **Business Problem:** Junior technicians spend hours diagnosing unfamiliar OEM fault codes in remote fields.
* **Inputs:** Equipment model, OEM fault code, preceding 60-min telemetry, offline Knowledge Library (`KB-*`), past resolved `WO-*` notes.
* **Model:** Retrieval-Augmented Generation (RAG) + Deterministic Knowledge Graph (strictly permission-scoped, with human fallback).
* **How It Works:** Matches fault signature to probable root causes and ranks step-by-step repair checklists (`KB-101`–`KB-105`); never guesses if confidence is low.
* **Expected Output & Dashboard Display:** "Probable Cause: Cooling Fan Jam (87% match) → Download Checklist `KB-102`".
* **Business Benefits:** Cuts diagnostic time and boosts First-Time Fix Rate.
* **Data Requirements & Limitations:** Requires curated OEM manuals and historical repair logs.

#### 16. Automated Performance & Drone CV Reports
* **Business Problem:** Manual weekly/monthly reporting and post-drone-flight defect tagging take days of engineering labor.
* **Inputs:** Validated KPIs, CMMS work orders, Drone Thermal + RGB orthomosaic imagery.
* **Model:** Computer Vision (`YOLO` / `ResNet` for hotspots, cracks, soiling, vegetation) + Automated NLG Report Builder.
* **How It Works:** Scans drone imagery, pins defects onto the GIS map (`Drone Image → AI Defect → GIS Pin → String ID → Est. MWh Loss → CMMS Ticket`), and compiles executive summaries.
* **Expected Output & Dashboard Display:** Interactive GIS Defect Map + one-click PDF/Excel Executive Report.
* **Business Benefits:** Replaces days of manual row-walking and report writing with automated, geo-referenced precision.
* **Data Requirements & Limitations:** Requires contracted RGB+Thermal drone flights per IEC TS 62446-3.

![Thermal Drone Orthomosaic with AI Hotspot Detection](images/20_thermal_drone.png)
*Figure 6.1: Drone Computer Vision pipeline automatically detecting thermal hotspots and pinning them to exact strings on the GIS Digital Twin.*


---

## 7. Complete System Architecture and Data Flow

### 7.1 Plain-Language Layer Responsibilities

Our architecture separates **plant safety** (which stays 100% local on site) from **monitoring, analytics, and maintenance** (which run centrally in the cloud or client on-premises servers):

1. **Physical Equipment & Sensors (OT Layer):** Solar panels, strings, combiners, inverters, transformers, switchgear, weather stations, revenue meters, and optional BESS/trackers generate electrical and environmental measurements.
2. **Local PLC / Level 1 SCADA & PPC:** Execute real-time local safety, breaker interlocking, and utility grid-code control (`PPC` ↔ `PCC`). If the internet disconnects, the plant keeps operating and protecting itself locally.
3. **Data Loggers & Edge Gateway (`H-AI Edge` in Telemetry DMZ):** A fanless industrial computer polls all local devices over industrial protocols (**Modbus TCP**, **SunSpec**, **OPC-UA**, **IEC 61850**, **DNP3**, **MQTT**, **S7**), converts timestamps to UTC, stores data locally during internet outages (**store-and-forward**), and pushes encrypted outbound batches (`mTLS HTTPS`)—**with zero inbound open ports**.
4. **Cloud or On-Premises Infrastructure:**
   * **Cloud Deployment (Recommended Default):** Kubernetes microservices with tenant-isolated PostgreSQL, TimescaleDB/InfluxDB time-series store, Kafka/NATS message bus, and S3-compatible object storage.
   * **On-Premises / Hybrid Option:** Available for clients with strict national-grid data-residency mandates; identical containerized stack deployed inside the client's private data center.
5. **Backend Services, Data Quality & APIs:** Ingests streams, runs automated Data Quality Gates (deduplication, flatline detection, meter rollover handling, POA drift check), normalizes OEM tags while preserving original fault codes, and exposes REST/WebSocket APIs.
6. **Analytics & AI/ML Processing Layer (`H-AI Intelligence`):** Executes scheduled and event-driven ML pipelines (peer benchmarking, forecasting, anomaly detection, loss ranking, RUL, Drone CV, MILP BESS optimization).
7. **Frontend Dashboard, Alerts & Reporting:** React + Canvas/WebGL web and offline-capable mobile apps, multi-channel alert router (Email/SMS/Push/Webhook), and automated PDF/Excel report generator.

![End-to-End System Architecture](images/04_architecture.png)
*Figure 7.1: Four-zone trust-boundary architecture—OT Plant Hardware, Telemetry DMZ Edge, Tenant-Isolated Core Platform, and Pseudonymized Partner Gateway.*

### 7.2 Overall System Architecture Diagram

```mermaid
flowchart TB
    subgraph OT["Zone 1: Plant OT Network (100% Local Safety & Control)"]
        DEV["PV Strings · Inverters · Transformers · Switchgear\nWeather Station · Revenue Meter · BESS BMS/PCS"]
        L1["Level 1 OEM SCADA / PLCs / PPC"]
        DEV <--> L1
    end

    subgraph DMZ["Zone 2: Telemetry DMZ (Read-Only Outbound)"]
        EDGE["H-AI Edge Gateway (LOG-01 / GW-01)\nModbus TCP · SunSpec · OPC-UA · IEC 61850 · DNP3 · MQTT\nLocal Ring Buffer (Store-and-Forward)"]
    end

    subgraph CORE["Zone 3: Cloud / On-Premises Core Platform (Tenant-Isolated)"]
        ING["Ingest API (mTLS) + Message Bus (Kafka/NATS)"]
        DQ["Data Quality & Normalization Engine"]
        TSDB[("Time-Series DB\n(Raw + Clean Telemetry)")]
        SQL[("Relational DB\n(Asset Tree, CMMS, Users)")]
        OBJ[("Object Store\n(Drone IR/RGB, VAR Photos)")]
        AI["AI/ML & Analytics Engine\n(PyTorch, XGBoost, MILP)"]
        APP["Backend APIs + Alert Engine + Report Scheduler"]
        UI["Web & Mobile Dashboard (OIDC + PKCE + WebAuthn MFA)"]
    end

    subgraph EXT["Zone 4: External Partners (Fail-Closed)"]
        PSEUDO["Pseudonymization Gateway\n(hanuai_pseudonymized_feed.py — HMAC-SHA256)"]
        PARTNER["External AI / OEM Support / Security Desk"]
    end

    DEV -->|"Read-Only Poll"| EDGE
    L1 -->|"Read-Only Poll"| EDGE
    EDGE -->|"Outbound mTLS HTTPS"| ING
    ING --> DQ
    DQ --> TSDB & SQL
    TSDB & SQL & OBJ --> AI
    AI --> TSDB & SQL
    TSDB & SQL & OBJ --> APP
    APP <--> UI
    TSDB --> PSEUDO --> PARTNER
```
*Figure 7.2: Complete technical system architecture across OT, Telemetry DMZ, Core Platform, and External Partner zones.*

### 7.3 Level 1 vs. Level 2 SCADA Integration

![Level 1 vs Level 2 SCADA Integration](images/21_scada_levels.png)
*Figure 7.3: Consolidating closed, brand-specific Level 1 OEM SCADAs into a unified Level 2 H-AI SCADA.*

### 7.4 Data Acquisition Flow Diagram (Equipment to Storage)

```mermaid
sequenceDiagram
    participant INV as Field Device (Inverter/Meter/Weather)
    participant EDGE as H-AI Edge Gateway (DMZ)
    participant ING as Cloud Ingest & Data Quality
    participant DB as Time-Series & Asset DB

    Note over INV,EDGE: Cadence: 1m (BESS), 5m (Inverters/Weather), 15m (Meter), Instant (Alarms)
    EDGE->>INV: Poll registers (Modbus TCP / SunSpec / IEC 61850)
    INV-->>EDGE: Return raw values + OEM fault code
    EDGE->>EDGE: Stamp UTC, normalize schema, buffer locally
    EDGE->>ING: Push encrypted batch (mTLS HTTPS)
    ING->>ING: Deduplicate timestamps, check POA flatline & meter rollover
    ING->>DB: Write immutable Raw + Validated tags + QC flags
```
*Figure 7.4: Data acquisition sequence showing polling cadences, local buffering, and automated data quality gating.*

![One Minute in the Life of an Inverter](images/05_data_flow_timeline.png)
*Figure 7.5: 8-second end-to-end telemetry pipeline from field sampling to dashboard heatmap update and CMMS €-loss ranking.*

### 7.5 Data Processing Flow Diagram

```mermaid
flowchart LR
    RAW["Raw Telemetry\n(1m / 5m / 15m)"] --> DEDUP["1. Deduplication &\nTimestamp Alignment"]
    DEDUP --> ROLL["2. Meter Rollover &\nRange Validation"]
    ROLL --> POA["3. POA Drift &\nNight-Suppression Check"]
    POA --> CURT["4. Curtailment vs.\nFault Attribution (PPC)"]
    CURT --> KPI["5. KPI & Peer Ratio\nCalculation"]
    KPI --> STORE[("Validated Time-Series\n+ Audit Flags")]
```
*Figure 7.6: Five-stage data processing pipeline ensuring clean, trustworthy inputs before KPIs or AI models run.*

### 7.6 AI/ML Integration Flow Diagram

```mermaid
flowchart LR
    VAL["Validated Telemetry\n+ Weather + Drone Imagery"] --> FEAT["Feature Store\n(Rolling Windows, Peer Ratios)"]
    FEAT --> MOD["AI/ML Models\n(Forecast, Anomaly, CV, RUL, MILP)"]
    MOD --> RANK["€ Financial Impact\n& Confidence Scoring"]
    RANK --> GATE{"★ Human Approval\nGate ★"}
    GATE -->|"Approved"| ACT["Create CMMS WO /\nApprove BESS Schedule"]
    GATE -->|"Rejected"| LOG["Log Feedback to\nRetrain Model"]
    ACT --> MEAS["Measure Recovered MWh\n& Close Loop"]
```
*Figure 7.7: AI/ML integration pipeline enforcing human-in-the-loop approval before any operational or financial action.*

### 7.7 Dashboard Interaction Flow Diagram

```mermaid
flowchart TD
    LOGIN["User Login (SSO + WebAuthn MFA)"] --> RBAC{"Role & Tenant\nScope Check"}
    RBAC -->|"Portfolio / O&M Manager"| PORT["Portfolio Overview → Site → 5-Level Equipment Tree"]
    RBAC -->|"Helpdesk / Operator"| CMMS["6-Stage Alarm Board → Dispatch WO / Verify Close"]
    RBAC -->|"External Service Crew"| EXT["Isolated View: Assigned WO-* & Gate Pass AC-* Only"]
    PORT -->|"Create Alarm"| CMMS
    CMMS -->|"Request Guide / Pin"| VAR["Helpdesk Offline KB + VAR Photo Pin + Spares"]
```
*Figure 7.8: Role-gated dashboard interaction flow enforcing strict tenant and external-crew isolation.*

### 7.8 Built-In Cybersecurity, Regulatory Compliance & Privacy

* **Regulatory Baseline:** Engineered for **NIS2** (EU), **BSIG** (§§ 28–38), **EnWG** (§§ 5c–5e), **GDPR**, **NIST SP 800-82 Rev. 3** (OT security), and **OWASP ASVS/MASVS** (and adaptable to regional grid codes in India, Brazil, Kenya, etc.).
* **Six Hard Security Boundaries:** (1) SSO + OIDC/PKCE + phishing-resistant MFA; (2) Strict tenant/project isolation across DBs, caches, vector stores, and attachments; (3) Read-only OT gateway in DMZ with separate site-authorized PPC write path; (4) Signed partner callbacks & kill switches; (5) Isolated VMS zone for CCTV with EXIF-stripped VAR exports; (6) Permission-aware AI retrieval treating external inputs as untrusted.
* **Fail-Closed External Partner Feed (`hanuai_pseudonymized_feed.py`):** Whenever telemetry is shared with external AI or OEM support partners, a fail-closed Python gateway enforces a `VerifiedGrant`, strips all site names, GPS, serials, and raw kW numbers, coarsens timestamps to completed 15-minute UTC buckets, converts values to categorical bands (`zero`, `low`, `normal`, `high`), and replaces IDs with context-bound `HMAC-SHA256` tokens. Any policy violation raises `FeedPolicyError` and blocks transmission.
* **Incident Response Clocks:** 1-hour contractual supplier notice; 24-hour early warning, 72-hour incident notification (plus parallel GDPR Art. 33 check), and 1-month final report.

---

## 8. Project Implementation Roadmap (Phases 1–9)

We execute the project in **9 structured phases** over a **~52-week** horizon (starting with a fast-track **Phase 1–5 MVP pilot on 1 site in Weeks 1–16**, followed by AI/ML expansion and portfolio rollout).

![52-Week Project Implementation Gantt Chart](images/22_gantt_52w.png)
*Figure 8.1: Phased implementation roadmap progressing from site discovery and edge integration to full AI/ML optimization.*

| Phase | Activities | Deliverables | Dependencies | Client Responsibilities | Our Responsibilities | Expected Outcomes |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **1. Requirement Gathering & Site Assessment** *(Wks 1–2)* | Conduct workshops; audit existing PV hardware, SLDs, inverters, meters, weather sensors, and SCADA/PLC; identify monitoring gaps & compliance scope. | Discovery Report, Site Readiness Matrix, Finalized Requirement Spec. | NDA/DPA signed; site access & existing SLD/manuals provided. | Provide SLDs, OEM manuals, point lists, and nominate O&M/IT leads. | Lead technical workshops, document gaps, define pilot scope. | Shared understanding of plant baseline and clear project blueprint. |
| **2. Technical Feasibility & System Design** *(Wks 3–4)* | Finalize 4-layer architecture, DMZ network topology, protocol map, KPI formulas, cloud/on-prem stack, and 5-level asset hierarchy. | Solution Architecture Doc, Protocol & Tag Mapping Sheet, Security Design. | Phase 1 Discovery sign-off; IT/OT firewall policy clarity. | Review & approve network DMZ design and cloud vs. on-prem choice. | Design architecture, tag dictionary, and UI/UX wireframes. | Approved technical design ready for hardware & software build. |
| **3. Data Acquisition & Integration** *(Wks 5–8)* | Deploy read-only `H-AI Edge` gateway in DMZ; wire Modbus/OPC-UA/IEC 61850/SunSpec to inverters, meters, weather, BESS; enable store-and-forward & QC. | Installed Edge Gateway, Live Data Ingestion Pipeline, >98% Coverage Audit. | DMZ firewall rules open outbound; physical RS-485/Ethernet drops ready. | Provide rack space, power, local network drop, and OT escort. | Configure edge adapters, verify register scaling, run 14-day stability check. | Clean, validated real-time data flowing safely from plant to platform. |
| **4. Backend & Database Development** *(Wks 9–11)* | Stand up tenant-isolated PostgreSQL, Time-Series DB, Object Store; build Data Quality Engine, KPI calculators, REST/WebSocket APIs, and RBAC. | Production Backend APIs, Asset Registry, Data Quality & KPI Engine. | Live ingested telemetry from Phase 3; finalized KPI definitions. | Confirm tariff/PPA rates, SLA targets, and user role matrix. | Build scalable backend, enforce tenant isolation, preserve OEM fault codes. | Single source of truth for raw, validated, and aggregated plant data. |
| **5. Dashboard Development** *(Wks 12–16)* | Build all 16 dashboard modules (Portfolio, Site, 5-Level Equipment, Weather, CMMS 6-stage board, Helpdesk, VAR, Spares, Security, Reports, Alerts). | Live Web & Mobile Dashboard, Automated Report Engine, Alert Router. | Phase 4 APIs; client branding and user directory (SSO/IdP). | Provide SSO details, O&M checklists (`KB-*`), and spare-parts list. | Develop UI modules, configure escalation rules, load initial KB/spares. | Client replaces spreadsheets/WhatsApp with one unified operations screen. |
| **6. AI/ML Development** *(Wks 17–28)* | Prepare historical + live datasets; train & validate peer-fault, loss-ranking, forecasting, soiling, RUL, Drone CV, and BESS MILP models behind approval gates. | Production AI/ML Models, AI Toolbox UI, Drone CV & BESS Dispatch Simulator. | ≥3–6 months clean data (or transfer learning); contracted drone flight (for CV). | Provide historical SCADA exports (if any) and approve shadow-mode testing. | Train, backtest, and deploy ML models with explainable €-impact outputs. | Early detection of silent faults, smart cleaning ROI, and forecast accuracy. |
| **7. Testing and Validation** *(Wks 29–32)* | Validate sensor readings vs. local meters; run functional, integration, and load tests; verify KPIs vs. actual bills; test P1–P3 alerts, ML accuracy, and 5 Security Pilot Gates. | UAT Sign-Off Report, KPI Reconciliation Audit, Security & Penetration Test Report. | Phases 3–6 complete; test user accounts provisioned. | Participate in UAT, verify billing meter match, join cyber incident drill. | Execute end-to-end QA, fix defects, document KPI & security validation. | 100% verified data accuracy, SLA workflows, and NIS2/security readiness. |
| **8. Deployment and Commissioning** *(Wks 33–36)* | Cut over to production infrastructure; conduct role-based training for Managers, Operators, Helpdesk, Technicians, and Security; complete formal handover. | Production Go-Live, User Manuals, Training Recordings, Handover Certificate. | Phase 7 UAT & 5 Pilot Gates passed. | Attend training sessions and sign formal commissioning acceptance. | Provision prod environment, deliver training, activate live support desk. | Full operational adoption across field and office teams. |
| **9. Continuous Monitoring & Optimization** *(Wks 37–52+)* | Monitor platform uptime; retrain ML models as seasonal data grows; onboard additional portfolio sites; roll out Phase 4 DCF/ERP & new features. | Monthly Platform Health Reports, Retrained ML Models, Multi-Site Rollout. | Active support SLA; ongoing plant telemetry. | Share feedback, log field repair outcomes to improve RCA models. | Provide L2/L3 support, model drift monitoring, and continuous upgrades. | Sustained +3%–8% energy recovery and continuously improving AI accuracy. |

---

## 9. Key Performance Indicators (KPIs)

To ensure clear accountability, KPIs are organized into **Plant-Level**, **Inverter-Level**, and **Equipment-Level** metrics.

### 9.1 Plant-Level KPIs (Executive & Contractual)

| KPI | Definition & Formula | Unit | Business Significance |
| :--- | :--- | :--- | :--- |
| **Total / Daily / Monthly / Annual Generation** | Cumulative net AC energy exported at PCC revenue meter: $\sum E_{meter, t}$. | kWh / MWh | Direct measure of sellable electricity and top-line revenue. |
| **Plant Capacity (DC / AC)** | Installed nameplate DC peak capacity ($P_{DC, nom}$) vs. AC export rating ($P_{AC, nom}$). | MWp / MVA | Baseline denominator for sizing, yield, and DC/AC ratio analysis. |
| **Specific Yield** | $\text{Specific Yield} = \frac{E_{AC,\text{metered}}}{\text{DC Capacity (kWp)}}$ | kWh / kWp | Enables fair productivity comparison across plants of different sizes. |
| **Performance Ratio (PR)** | $\text{PR} = 100 \times \frac{E_{AC,\text{metered}}}{\text{DC MWp} \times \text{POA Irradiance (kWh/m}^2\text{)}}$ | % | **Gold-standard health metric**—measures plant efficiency independent of sunshine. |
| **Capacity Utilization Factor (CUF)** | $\text{CUF} = 100 \times \frac{E_{AC,\text{actual}}}{\text{DC kWp} \times \text{Hours in Period}}$ | % | Measures overall asset utilization against theoretical 24/7 nameplate output. |
| **Plant Availability (Time & Energy)** | $\text{Availability} = 100 \times \left(1 - \frac{\text{Unplanned Downtime}}{\text{Total Daylight Hours}}\right)$ *(excl. grid outages)* | % | Tracks O&M SLA compliance and operational uptime (target > 98.5%–99%). |
| **Expected vs. Actual Generation** | $\Delta\% = 100 \times \frac{E_{actual} - E_{expected}(POA, T_{mod})}{E_{expected}}$ | % / MWh | Instantly flags weather-normalized underperformance (e.g., −4.8% at Serra Azul). |
| **Forecasted Generation** | ML-predicted energy output for next 1–24 hours ($P_{50}$). | kW / MWh | Drives grid scheduling, BESS dispatch, and intraday trading. |
| **Grid Export & Curtailment** | Net MWh delivered at PCC vs. MWh curtailed by utility/SLDC setpoint. | MWh | Protects PR from unfair grid-curtailment penalties and supports compensation claims. |
| **Total Energy Losses** | Sum of Environmental, Electrical, Operational, and Grid losses ($\text{Theoretical} - \text{Metered}$). | MWh / % / € | Quantifies exact revenue leakage per category on the Loss Waterfall. |
| **Mean Plane-of-Array Irradiance (POA)** | Average solar radiation hitting panel tilt surface during period. | $\text{W/m}^2$ or $\text{kWh/m}^2$ | Primary weather input normalizing all yield and PR calculations. |
| **Average Module Temperature** | Mean back-of-module cell temperature during daylight. | °C | Explains thermal voltage drops and enables Temp-Corrected PR. |

### 9.2 Inverter-Level KPIs (Engineering & Diagnostics)

| KPI | Definition & Formula | Unit | Business Significance |
| :--- | :--- | :--- | :--- |
| **Inverter Conversion Efficiency** | $\eta_{inv} = 100 \times \frac{P_{AC,\text{out}}}{P_{DC,\text{in}}}$ | % | Detects internal power-stage aging or cooling degradation (target > 98%). |
| **Inverter Output Ratio (Peer Score)** | $\text{Ratio} = \frac{P_{AC,\text{actual}}}{P_{AC,\text{peer expected}}}$ | Ratio (0–1+) | Isolates partial faults (`INV-07` @ `0.722` vs. `INV-08` @ `0.963`) before a hard trip. |
| **Inverter Availability & Downtime** | % of daylight hours in `Running` state; merged outage hours (`assetDowntime`). | % / hrs | Pinpoints chronic underperforming units and prevents downtime double-counting. |
| **Clipping & Thermal Derate Loss** | MWh lost when $P_{AC}$ is capped by inverter rating or internal IGBT temperature. | MWh / hrs | Guides fan maintenance or BESS DC-coupling decisions. |

### 9.3 Equipment-Level KPIs (Field & Asset Management)

| KPI | Definition & Formula | Unit | Business Significance |
| :--- | :--- | :--- | :--- |
| **String Current Imbalance** | $\Delta I\% = 100 \times \frac{I_{\text{string}} - I_{\text{peer median}}}{I_{\text{peer median}}}$ | % | Pinpoints exact blown fuses, open MC4s, or shaded rows (`STR-A17` at −13.7%). |
| **Equipment Fault Rate (MTBF)** | Number of distinct faults per asset per month/year. | Faults / yr | Identifies "lemon" hardware batches for OEM warranty replacement. |
| **Mean Time To Repair (MTTR)** | Average hours from `Alarm Reported` (Stage 0) to `Restored` (Stage 4). | Hours | Measures O&M crew efficiency; target −40% reduction via VAR & offline KB. |
| **Asset Health Score & RUL** | Composite 0–100 score and estimated Remaining Useful Life. | Score / Months | Drives predictive maintenance and spare-parts pre-ordering. |
| **BESS Round-Trip Efficiency & SoH** | $\text{RTE} = \frac{\text{Discharged MWh}}{\text{Charged MWh}}$; Remaining capacity vs. nameplate (SoH). | % | Ensures battery arbitrage remains profitable after wear cost (€/MWh). |


---

## 10. Discovery Questions to Ask the Client

During requirement gathering, we use the following structured questionnaire. Questions marked **`[CRITICAL]`** are mandatory blockers that must be answered before finalizing the technical architecture and commercial proposal.

### 10.1 Plant Overview & Installed Capacity
1. **`[CRITICAL]` How many solar sites are in scope, and what is each site's DC capacity (MWp) and AC capacity (MVA)?** — *Why:* Sizes database capacity, edge gateways, and licensing. *Influence:* Determines portfolio vs. single-site deployment and DC/AC clipping thresholds.
2. **What is the commissioning date, expected remaining life, and any recent repowering history?** — *Why:* Sets baseline degradation expectations. *Influence:* Calibrates PR degradation models and OEM warranty timelines.
3. **Is a Battery Energy Storage System (BESS) installed or planned (MWh / MW)?** — *Why:* Determines if 1-min BMS/PCS polling and EMS dispatch are needed. *Influence:* Activates BESS monitoring and Battery Dispatch Simulator modules.

### 10.2 Solar Panel & Module Specifications
4. **Which PV module OEMs, exact models, nominal $P_{max}$, and bifacial/monofacial types are installed?** — *Why:* Defines temperature coefficients and expected power curves. *Influence:* Configures physics-based yield models and warranty tracking.
5. **What is the mounting type (fixed-tilt vs. single-axis tracker), tilt angle, and azimuth?** — *Why:* Determines irradiance transposition and tracker-stow monitoring. *Influence:* Enables tracker angle-deviation alerts and backtracking checks.

### 10.3 Inverter Details & Configurations
6. **`[CRITICAL]` Which inverter brands, exact models, and unit counts are installed per site?** — *Why:* Each OEM uses different register maps and fault codes. *Influence:* Determines which `H-AI Edge` protocol drivers and OEM fault dictionaries we deploy.
7. **How many MPPT channels per inverter, strings per MPPT, and modules per string are wired?** — *Why:* Defines the 5-level Asset Registry hierarchy. *Influence:* Configures peer-group matching and string-imbalance thresholds.

### 10.4 Electrical Infrastructure
8. **Are combiner boxes "smart" (with per-string current sensors) or "dumb" (fuses only)?** — *Why:* Determines whether string-level monitoring is available or only MPPT-level. *Influence:* Sets drilldown granularity in the Dashboard and hardware gap list.
9. **What are the transformer ratings, switchgear/relay models, and PCC interconnection voltage?** — *Why:* Defines substation telemetry tags and grid-code limits. *Influence:* Configures transformer thermal alarms and PCC compliance rules.

### 10.5 Existing SCADA / PLC Systems
10. **`[CRITICAL]` Is any Level 1 OEM SCADA, PPC, or PLC already installed, and who owns the OT network?** — *Why:* Determines whether we read from an existing SCADA/historian or poll devices directly. *Influence:* Dictates Edge Gateway placement and OT network integration effort.

### 10.6 Sensors & Monitoring Equipment
11. **`[CRITICAL]` What weather sensors (POA, GHI, module temp, ambient, wind, rain) and revenue meters are installed?** — *Why:* PR and weather-normalized analytics are impossible without POA and meter data. *Influence:* Identifies whether additional weather/meter hardware is needed in Phase 1.
12. **When were pyranometers and revenue meters last calibrated?** — *Why:* Uncalibrated sensors skew PR and billing reconciliation. *Influence:* Sets initial Data Quality drift baselines.

### 10.7 Available Communication Protocols
13. **`[CRITICAL]` Which protocols do field devices expose (Modbus TCP/RTU, SunSpec, OPC-UA, IEC 61850, DNP3, MQTT)?** — *Why:* Proprietary or closed protocols require custom adapters or OEM APIs. *Influence:* Directly impacts Phase 3 integration timeline and cost.

### 10.8 Historical Data Availability
14. **Do you have historical SCADA/inverter/meter exports (1–3+ years) in CSV, SQL, or OEM portals?** — *Why:* ML forecasting, RUL, and degradation models require historical training data. *Influence:* Determines whether AI models launch immediately or start in data-collection/transfer-learning mode.

### 10.9 Existing Data Storage Systems
15. **Is there a local SCADA historian or ERP/billing database we must integrate with or migrate from?** — *Why:* Avoids duplicating data or losing legacy records. *Influence:* Defines historical backfill scripts and ERP reconciliation connectors.

### 10.10 Network & Internet Connectivity
16. **`[CRITICAL]` What internet connectivity exists at each site (fiber, 4G/5G, satellite) and is there a DMZ firewall?** — *Why:* Remote solar parks often have unstable cellular links. *Influence:* Sizes the Edge Gateway's local store-and-forward buffer and cellular/VPN hardware.

### 10.11 Cloud vs. On-Premises Deployment Preferences
17. **`[CRITICAL]` Do corporate IT or national grid regulations mandate On-Premises hosting or specific Cloud regions?** — *Why:* Energy infrastructure often faces strict data-residency rules. *Influence:* Determines infrastructure architecture (Cloud SaaS vs. Client Private Data Center).

### 10.12 Dashboard Requirements
18. **Which user personas (Executives, O&M Engineers, Field Crews, External Contractors) will use the dashboard daily?** — *Why:* Tailors KPI views and mobile/offline requirements. *Influence:* Configures default landing pages, RBAC roles, and offline KB/VAR workflows.

### 10.13 Reporting Requirements
19. **What daily, weekly, or monthly reports are required by management, lenders, or utility off-takers?** — *Why:* Standardizes automated PDF/Excel templates. *Influence:* Defines Phase 5 report scheduler layouts and contractual PR/Availability formulas.

### 10.14 Alert & Notification Preferences
20. **What are your target SLA response times (e.g., P1 = 15 min) and preferred alert channels (Email, SMS, Push, Teams/Slack)?** — *Why:* Prevents alert fatigue while guaranteeing critical response. *Influence:* Configures escalation trees and night-suppression rules.

### 10.15 AI/ML Expectations
21. **Which AI capabilities are highest priority in Year 1 (e.g., silent fault detection, forecasting, soiling, drone CV, BESS dispatch)?** — *Why:* Aligns AI roadmap with immediate business pain. *Influence:* Sequences Phase 6 ML deliverables and shadow-mode validation criteria.

### 10.16 Maintenance & Operational Processes
22. **How are repairs, spare parts, warranties, and site gate passes currently managed (in-house vs. external O&M)?** — *Why:* Determines whether `H-AI Asset` (CMMS + Helpdesk + VAR + Gate Security) is deployed in full. *Influence:* Configures 6-stage CMMS workflows and external-crew tenant isolation.

### 10.17 Security & Access Management
23. **`[CRITICAL]` Which regulatory framework applies (e.g., NIS2/BSIG/EnWG in EU, or local equivalents), and what SSO Identity Provider (Azure AD/Okta) is used?** — *Why:* Drives compliance architecture and login security. *Influence:* Configures OIDC+PKCE, WebAuthn MFA, and pseudonymized partner feed policies.

### 10.18 Integration with Third-Party Systems
24. **Must the platform integrate with external ERP (SAP/Oracle), accounting, ticketing, or weather-forecast APIs?** — *Why:* Scopes external API connectors. *Influence:* Defines Phase 4/6 integration effort and security callback signing.

### 10.19 Project Budget & Implementation Timeline
25. **`[CRITICAL]` What is the target Go-Live date for the pilot site, and what is the Year-1 budget envelope?** — *Why:* Balances scope between MVP (Phases 1–5) and advanced AI/EMS (Phases 6–9). *Influence:* Locks the commercial phased rollout plan.

### 10.20 Future Scalability & Expansion Plans
26. **Are additional solar parks, BESS retrofits, or multi-GW portfolio acquisitions planned in the next 2–5 years?** — *Why:* Ensures database partitioning and licensing scale effortlessly. *Influence:* Sets multi-tenant architecture and onboarding templates.

---

## 11. Project Deliverables and Scope of Work

### 11.1 Deliverables by Workstream

| Workstream | Tangible Deliverables |
| :--- | :--- |
| **1. Hardware & IoT Integration** *(If Required)* | DIN-rail `H-AI Edge` Industrial Gateway(s) inside Telemetry DMZ; RS-485/Ethernet cabling specs; optional weather/string sensor recommendations. |
| **2. Data Acquisition & Integration** | Configured protocol adapters (Modbus TCP, SunSpec, OPC-UA, IEC 61850, DNP3); local store-and-forward buffer; OEM fault-code preservation mapping. |
| **3. Backend & Database** | Tenant-isolated PostgreSQL + Time-Series DB + S3 Object Store; Data Quality Engine; KPI & Loss Math Engine; REST/WebSocket APIs; OIDC+MFA auth. |
| **4. Software & Dashboard** | All 16 web/mobile dashboard modules (Portfolio, Site, 5-level Equipment, Weather, Energy, Performance, Health, 6-stage CMMS, Helpdesk, VAR, Spares, Security, Reports, RBAC). |
| **5. Analytics & Reporting** | Automated Daily/Weekly/Monthly PDF & Excel reports; PR, Specific Yield, CUF, Availability, and Loss Waterfall analytics. |
| **6. AI/ML Capabilities** | Data healing; peer-fault detection; €-ranked loss triage; generation/irradiance forecasting; soiling optimizer; predictive spares/RUL; Drone CV; BESS MILP advisor. |
| **7. Testing & Deployment** | Sensor-to-meter reconciliation audit; functional/load/UAT testing; 5 Cybersecurity Pilot Gates; production cloud/on-prem commissioning. |
| **8. Documentation & Training** | Solution Architecture Doc; Admin & O&M User Manuals; Offline Technician Knowledge Base (`KB-*`); role-based training workshops & video guides. |
| **9. Post-Deployment Support** | L2/L3 technical support SLA; security patching; ML model drift monitoring & seasonal retraining; portfolio site onboarding support. |

### 11.2 Phased Scope Boundaries (Initial vs. Future vs. Hardware-Dependent)

| Scope Tier | Included Features |
| :--- | :--- |
| **Included in Initial Implementation** *(MVP: Phases 1–5)* | • Read-only `H-AI Edge` gateway & >98% data coverage pipeline<br>• Core SCADA Dashboard (Portfolio, Site, Equipment, Weather, Energy, Performance)<br>• Rule-based Data Quality Gates (dedup, flatline, rollover, night suppression)<br>• 6-Stage CMMS, SLA timers, Helpdesk, Offline KB, VAR photo pinning, Spares, Gate Security<br>• Automated Daily/Monthly Reports & Email/SMS/Push Alerts |
| **Advanced Features for Future Phases** *(Phases 6–9)* | • ML Solar/Irradiance Forecasting & PR Prediction<br>• Multivariate Anomaly Detection, Inverter Fault Prediction & RUL Estimation<br>• Automated Root Cause Analysis (RAG Technician Assistant)<br>• 10-Year Financial DCF Modeling & ERP Ledger Reconciliation<br>• Multi-site portfolio scale-up & fail-closed external partner feeds |
| **Dependent on Additional Hardware or Data** | • **String-Level Monitoring:** Requires smart combiner boxes or multi-MPPT string inverters.<br>• **Drone Computer Vision:** Requires periodic RGB + Thermal drone flights.<br>• **BESS Dispatch Optimizer:** Requires on-site BESS with 1-min BMS/PCS telemetry.<br>• **Soiling Station & Tracker Analytics:** Requires physical soiling sensors / motorized trackers.<br>• **Deep ML Training (RUL/Degradation):** Requires ≥12–24 months of clean historical data. |

---

## 12. Challenges, Risks, and Dependencies

| Challenge / Risk | Impact if Unaddressed | Our Mitigation Strategy |
| :--- | :--- | :--- |
| **1. Incomplete Historical Data** | Delays supervised ML forecasting and long-term degradation modeling. | Launch immediately with physics-based models (`PVLib`) and peer-benchmarking (zero history needed), while accumulating clean data for ML retraining. |
| **2. Incompatible Equipment & Proprietary Protocols** | Cannot poll inverters or meters directly; forces manual CSV uploads. | Deploy multi-protocol `H-AI Edge` adapters (Modbus, SunSpec, OPC-UA, IEC 61850) or pull via OEM Level 1 SCADA/API while preserving original fault codes. |
| **3. Limited Sensor Availability (No POA / String Sensors)** | Unable to compute accurate PR or isolate single-string faults. | Use satellite-derived irradiance as interim fallback and MPPT-level peer comparison; flag exact hardware gaps in Phase 1 Discovery. |
| **4. Poor Data Quality & Inaccurate Measurements** | Frozen pyranometers, duplicate packets, or meter rollovers cause false alarms or hide losses. | Enforce automated Data Quality Gates *before* analytics; cross-check POA against satellite/peers; keep raw data immutable alongside healed series. |
| **5. Unstable Site Network Connectivity** | Telemetry gaps during cellular/fiber dropouts leave operators blind. | `H-AI Edge` buffers weeks of data locally (store-and-forward) and automatically backfills the cloud upon reconnection without duplicating records. |
| **6. Integration with Existing SCADA / PPC** | Risk of interfering with live plant grid-code control or voiding OEM warranties. | Enforce strict **read-only** outbound polling inside a Telemetry DMZ; keep PPC/EMS write paths completely isolated and site-authorized. |
| **7. Cybersecurity & Regulatory Compliance (NIS2 / GDPR)** | Exposure of critical energy infrastructure, cross-tenant leaks, or regulatory fines. | Enforce 6 hard security boundaries, OIDC+WebAuthn MFA, fail-closed `HMAC-SHA256` partner pseudonymization, and pass 5 Pilot Gates before scaling. |
| **8. Lack of Equipment-Level Monitoring (Modules)** | Individual cracked/hot panels stay hidden inside string averages. | Combine string/MPPT peer analytics with periodic Thermal+RGB Drone CV inspections pinned directly to the GIS Digital Twin. |

---

## Appendix A: Qualified Equipment & Supplier Reference

Our platform and asset registry are pre-aligned with industry-benchmark equipment and Tier-1 suppliers documented in the project qualification library (`aeconet_Solar_Park_Supplier_Library.csv` & `Questions HanuAI_selection...docx`):

* **5 Standardized Benchmark Inverters:** Sungrow `SG350HX` (350 kW string), SMA `Sunny Central UP` (up to 4,600 kVA central), Fronius `Tauro ECO 100-3-D` (100 kW), GoodWe `GW225K-HT / GW250K-HT` (225–250 kW), Huawei `SUN2000-330KTL-H1` (300 kW / 330 kVA).
* **8 Standard O&M Asset Groups:** `PV Field`, `Solar Inverters`, `Battery Storage`, `Battery Auxiliaries`, `Grid Connection`, `Monitoring & Controls`, `Weather & Performance`, `Inspection & Security`.
* **15 Candidate Tier-1 Suppliers (Pending Project Document Approval):**
  * *PV Modules (5):* JinkoSolar (`Tiger Neo 3.0`), LONGi (`Hi-MO 9`), Trinasolar (`Vertex N`), JA Solar (`DeepBlue 4.0 Pro`), Canadian Solar (`TOPBiHiKu7`).
  * *BESS Systems (5):* CATL (`TENER`), BYD (`MC Cube`), Sungrow (`PowerTitan 2.0`), Fluence (`Gridstack Pro`), Tesla Energy (`Megapack`).
  * *Solar DC & MV Cables (5):* Prysmian (`TECSUN H1Z2Z2-K`), Nexans (`NPE SUN`), LAPP (`ÖLFLEX SOLAR XLR-E`), HELUKABEL (`SOLARFLEX-X`), Top Cable (`TOPSOLAR PV / X-VOLT MV`).

---

## Appendix B: Glossary of Terms & Acronyms

| Term / Acronym | Full Meaning |
| :--- | :--- |
| **AC / DC** | Alternating Current / Direct Current |
| **BESS / BMS / PCS** | Battery Energy Storage System / Battery Management System / Power Conversion System |
| **CMMS** | Computerized Maintenance Management System |
| **CUF** | Capacity Utilization Factor |
| **CV** | Computer Vision |
| **DCF** | Discounted Cash Flow |
| **DGA** | Dissolved Gas Analysis (transformer oil health test) |
| **DMZ** | Demilitarized Zone (isolated network perimeter) |
| **DNP3 / IEC 61850 / OPC-UA** | Industrial substation & SCADA communication protocols |
| **DSO / SLDC** | Distribution System Operator / State Load Despatch Centre |
| **EMS** | Energy Management System |
| **ERP** | Enterprise Resource Planning |
| **GHI / POA** | Global Horizontal Irradiance / Plane-of-Array Irradiance |
| **GIS** | Geographic Information System |
| **HVAC** | Heating, Ventilation, and Air Conditioning |
| **IGBT** | Insulated-Gate Bipolar Transistor (inverter power switch) |
| **KB** | Knowledge Base (offline repair checklists) |
| **LID / PID** | Light-Induced Degradation / Potential-Induced Degradation |
| **MILP** | Mixed-Integer Linear Programming |
| **MPPT** | Maximum Power Point Tracker |
| **mTLS** | Mutual Transport Layer Security |
| **MTBF / MTTR** | Mean Time Between Failures / Mean Time To Repair |
| **NIS2 / BSIG / EnWG / GDPR** | European & German cybersecurity, energy, and data-privacy regulations |
| **O&M / OEM** | Operations & Maintenance / Original Equipment Manufacturer |
| **OIDC + PKCE** | OpenID Connect with Proof Key for Code Exchange (SSO standard) |
| **OT** | Operational Technology (plant field hardware) |
| **PCC / PPC** | Point of Common Coupling / Plant Power Controller |
| **PR** | Performance Ratio |
| **PV** | Photovoltaic |
| **RCA / RUL** | Root Cause Analysis / Remaining Useful Life |
| **RTE** | Round-Trip Efficiency |
| **SCADA / PLC / RTU** | Supervisory Control and Data Acquisition / Programmable Logic Controller / Remote Terminal Unit |
| **SLA** | Service Level Agreement |
| **SLD** | Single-Line Diagram |
| **SoC / SoH** | State of Charge / State of Health |
| **SPD** | Surge Protection Device |
| **STC** | Standard Test Conditions ($1000\text{ W/m}^2, 25^\circ\text{C}$) |
| **THD** | Total Harmonic Distortion |
| **VAR** *(Power / Tool)* | Volt-Ampere Reactive *(reactive power)* / Remote Visual Assistance *(photo-pinning tool)* |
| **VMS** | Video Management System |
