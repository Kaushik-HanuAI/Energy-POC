# aeconet × HanuAI Energy Project — Complete Walkthrough & Real-Life Guide

This document explains every component inside `/Users/hanuai/Documents/Energy/InitialDocumentation`, how the pieces connect as one unified **Solar PV + Battery Energy Storage System (BESS)** operations platform, and how everything works in practice through concrete, real-life scenarios.

---

## 1. Big Picture: What Is This Project?

The **aeconet × HanuAI** project is an initial architecture, compliance, vendor-qualification, and interactive prototype package for operating utility-scale **Solar PV and Battery Storage (BESS)** plants.

It combines **four pillars** that are usually scattered across disconnected tools:
1. **Asset Intelligence & Analytics** (`HanuAI_Solar_Operations_Dashboard.html`) — Portfolio KPIs, inverter/string/BESS diagnostics, data quality contracts, battery dispatch simulation, financial DCF modeling, and a phased AI Toolbox.
2. **CMMS, Alarms & Physical Site Security** (`aeconet_CMMS_Alarm_and_Site_Security.html`) — Alarm-to-repair lifecycle, SLA & downtime tracking, perimeter/camera incident management, and gate/zone access passes.
3. **Helpdesk, Technician App, VAR & Spares** (`aeconet_Helpdesk_Service_Tool.html`) — Omnichannel ticketing, AI-assisted troubleshooting against a knowledge library, Remote Visual Assistance (VAR) with pinned photos, and spare-parts/warranty management.
4. **Equipment Standards, Supplier Library & Cybersecurity** (`Questions HanuAI_selection CMMS components_Helpdesk_Cybersecurity.docx`, `aeconet_Solar_Park_Supplier_Library.csv`, `aeconet_HanuAI_Cybersecurity_Package.docx`, `hanuai_pseudonymized_feed.py`) — Standardized inverter/asset models, qualified PV/BESS/cable vendors, EU/German regulatory security controls (NIS2/BSIG/EnWG/GDPR), and an executable fail-closed data pseudonymization transformer.

### Ecosystem Map

```text
[Solar Park OT Layer: Inverters, Strings, BESS BMS/PCS, Weather, Revenue Meters, Cameras, Gate]
        │  (Outbound Read-Only Telemetry Gateway + DMZ)
        ▼
[aeconet Core Platform: Tenant-Isolated Operational Store + CMMS + Helpdesk + Security Desk]
   ├──► Internal Views: Operations Dashboard, Alarm/Security Boards, Helpdesk & VAR, Finance/ERP
   └──► External Partner Gateway (Fail-Closed Pseudonymized Feed: hanuai_pseudonymized_feed.py)
           ├──► HanuAI / Innential AI (redacted telemetry bands, approved manuals)
           ├──► Synaedge / Security Desk (site-scoped zone alerts, time-limited evidence links)
           └──► OEMs & External Service Crews (assigned work orders + gate passes only)
```

---

## 2. Inventory of All 7 Files & Key Observations

| File | Type | Role in the Project |
| :--- | :--- | :--- |
| [HanuAI_Solar_Operations_Dashboard.html](file:///Users/hanuai/Documents/Energy/InitialDocumentation/HanuAI_Solar_Operations_Dashboard.html) | Interactive Prototype | 8-module executive & engineering dashboard (Portfolio, Project, Equipment, Energy & Data, Service/CMMS, Battery Dispatch, Finance/ERP, AI Toolbox). |
| [aeconet_CMMS_Alarm_and_Site_Security.html](file:///Users/hanuai/Documents/Energy/InitialDocumentation/aeconet_CMMS_Alarm_and_Site_Security.html) | Interactive Prototype | Role-based CMMS board for equipment alarm lifecycles, SLA/downtime/cost tracking, perimeter security incidents, and gate/zone access passes. |
| [aeconet_Helpdesk_Service_Tool.html](file:///Users/hanuai/Documents/Energy/InitialDocumentation/aeconet_Helpdesk_Service_Tool.html) | Interactive Prototype | Omnichannel Helpdesk (App/Web/Phone), keyword-matched AI technician assistant, offline Knowledge Library, VAR photo-pinning handoff, and parts/warranty desk. |
| [Questions HanuAI_selection CMMS components_Helpdesk_Cybersecurity.docx](file:///Users/hanuai/Documents/Energy/InitialDocumentation/Questions%20HanuAI_selection%20CMMS%20components_Helpdesk_Cybersecurity.docx) | Architecture Spec | Benchmark selection of 5 inverters, 8 O&M equipment groups, and design summary of Helpdesk/VAR/Spares capabilities. |
| [aeconet_Solar_Park_Supplier_Library.csv](file:///Users/hanuai/Documents/Energy/InitialDocumentation/aeconet_Solar_Park_Supplier_Library.csv) | Procurement Catalog | 15 candidate suppliers across PV Modules (5), Battery Storage (5), and Solar Park Cables (5), with Tier-1/IEC links and document checklists (all currently `Pending`). |
| [aeconet_HanuAI_Cybersecurity_Package.docx](file:///Users/hanuai/Documents/Energy/InitialDocumentation/aeconet_HanuAI_Cybersecurity_Package.docx) | Security & Compliance Spec | NIS2/BSIG/EnWG/GDPR governance, 6 security boundaries, OT isolation, pseudonymization rules, CERT 24h/72h/1m reporting, and 5 pilot release gates. |
| [hanuai_pseudonymized_feed.py](file:///Users/hanuai/Documents/Energy/InitialDocumentation/hanuai_pseudonymized_feed.py) | Reference Code (Python 3.10+) | Fail-closed reference transformer turning raw 15-min telemetry into banded, HMAC-tokenized partner payloads, plus synthetic self-tests. |

---

## 3. Detailed Observations Point by Point

### Point A: Asset Intelligence & Operations Dashboard
From [HanuAI_Solar_Operations_Dashboard.html](file:///Users/hanuai/Documents/Energy/InitialDocumentation/HanuAI_Solar_Operations_Dashboard.html):

1. **Sample Portfolio (74 MWp across 3 regions)**
   - **Serra Azul Solar (Brazil)**: 32 MWp, 12 MWh BESS, 4,380 MWh metered vs. 4,600 MWh forecast (**-4.8%** underperformance), 98.1% availability, 98.7% data coverage, €63/MWh market price.
   - **Ridgeview Solar (Kenya)**: 24 MWp, 8 MWh BESS, 3,590 MWh vs. 3,530 MWh forecast (**+1.7%**), 99.1% availability, 99.4% data coverage, €71/MWh.
   - **Havel Solar (Germany)**: 18 MWp, **0 MWh BESS** (retrofit candidate), 1,790 MWh vs. 1,860 MWh forecast (**-3.8%**), 97.8% availability, 97.2% data coverage, €77/MWh.
2. **Performance Ratio (PR) & Specific Yield**
   - $\text{PR} = 100 \times \frac{\text{Metered MWh}}{\text{DC MWp} \times \text{POA kWh/m}^2}$ and $\text{Specific Yield} = \frac{\text{Metered kWh}}{\text{DC kWp}}$.
   - Explicit rule: Never rank or blame a site without checking **irradiance (POA), temperature, curtailment, and sensor health** first.
3. **Granular 5-Level Equipment Hierarchy**
   - `Site (AC Revenue Meter)` → `PV Block (Inverter / MPPT / String)` → `PV Component (Module / Cell)` → `BESS (Container / Rack / Cell)` → `Network (Gateway / Weather Logger)`.
   - Importantly, the UI distinguishes **instrumented** channels (e.g., Inverter AC/DC at 5-min, BMS at 1-min) from **inspection-only** items (e.g., individual PV module `MOD-A17` or PV cell `PV-C12` where power is estimated or visually inspected, not metered).
4. **6-Channel Pilot Data Contract & Quality Gates**
   - **Revenue meter** (15 min), **Inverters** (5 min), **Strings** (5 min), **Weather** (5 min), **Battery BMS/PCS** (1 min), **CMMS & ERP** (event/settlement).
   - Quality checks run *before* analytics: flatline/time-skew checks on POA sensors, deduplication on gateway logger `LOG-01` timestamps, counter-rollover balance on meters, and suppressing night-time string imbalance alerts.
5. **Advisory Battery Dispatch Simulator**
   - Models 3 modes over 24 hours: **Peak shaving**, **PV energy shifting**, and **Trading cycle**.
   - Inputs include Capacity (MWh), Power (MW), Round-trip efficiency (%), Opening SoC (%), Reserve floor (%), Grid connection limit (MW), Off-peak/Peak prices (€/MWh), Battery wear cost (€/MWh discharged), and Peak demand value (€/MW-day).
   - Enforces a **"Before approval"** check: flags any hour breaching the grid limit and leaves excess closing SoC uncredited so models cannot "cheat" by draining or hoarding energy.
6. **Finance & ERP Options Comparison**
   - Compares 10-year Present Value across **Hold & operate**, **Sell asset**, **Upgrade PV**, and **Add storage**, plus a reconciliation mapping between ERP cost centers, meter settlements, CMMS work orders, and valuation quotes.
7. **Phased AI Toolbox (No Blind Automation)**
   - **Phase 1 (First pilot)**: *Data quality*, *Asset performance*, *Portfolio decisions*.
   - **Phase 2 (Pilot extension)**: *Service and spares*.
   - **Phase 3 (Advisory)**: *Battery use* (shadow mode first).
   - **Phase 4 (ERP)**: *Commercial decisions*.
   - Mandatory governance loop: `Validate data → Generate a finding → Review options → Approve an action (human) → Measure result`.

---

### Point B: CMMS — Alarm Management & Site Security
From [aeconet_CMMS_Alarm_and_Site_Security.html](file:///Users/hanuai/Documents/Energy/InitialDocumentation/aeconet_CMMS_Alarm_and_Site_Security.html):

1. **Strict Role-Gated Alarm State Machine (6 Stages)**
   - `Reported (0)` → **Helpdesk** acknowledges & opens `HD-*` case → `Acknowledged (1)` → **Helpdesk** dispatches `WO-*` work order (`Own` or `External service crew`) → `Dispatched (2)` → **Assigned Crew** starts work → `Repair in progress (3)` → **Assigned Crew** records restoration (stops downtime clock) → `Restored (4)` → **Site operator** verifies & closes → `Verified closed (5)`.
2. **SLA Targets & Anti-Double-Counting Downtime Math**
   - Acknowledgement SLA targets: **P1 Critical = 15 min**, **P2 Degraded = 60 min**, **P3 Routine = 240 min**.
   - If two alarms cause outages on the same asset at overlapping times, `assetDowntime()` merges the intervals so downtime isn't double-counted.
   - **Work cost** ($\text{labor hours} \times \text{rate} + \text{parts} + \text{travel}$) is strictly separated from **Lost energy** ($\text{outage hours} \times \text{affected kW} / 1000$ in MWh).
3. **Strict Tenant/Crew Visibility Isolation**
   - When switched to `External service crew`, the board hides all alarms, assets, security incidents, and gate passes *except* work orders and passes explicitly assigned to that external crew.
4. **Physical Site Security & Cross-Board Technical Bridge**
   - Tracks perimeter radar (`RAD-02`), cameras (`CAM-04`, `CAM-01`, `VMS-01`), and gate controllers (`GATE-01`) through `Detected → Triaged → Responding → Closed`.
   - If a camera or gate fails (e.g., `CAM-04` heartbeat missing), the **Security desk** can click **"Send fault to Helpdesk"**, automatically spawning a linked technical alarm (`AL-*`) in the CMMS queue without exposing sensitive video feeds to maintenance staff.
5. **Gate & Zone Access Control (`AC-*`)**
   - Lifecycle: `Requested → Approved → On site → Checked out` (plus `Revoked`, `Expired`, `On site · overstay`).
   - Requires a named holder, sponsor, work-order/visit reference, UTC validity window, and mandatory `Main gate` authorization plus specific work zones (e.g., `BESS compound`).
   - Logging a checkpoint entry in an unauthorized zone or expired window automatically denies entry and generates a `Medium` security incident (`Zone access denied`).

---

### Point C: Helpdesk, Technician App, VAR & Spares
From [aeconet_Helpdesk_Service_Tool.html](file:///Users/hanuai/Documents/Energy/InitialDocumentation/aeconet_Helpdesk_Service_Tool.html):

1. **Unified Omnichannel Intake**
   - **App**, **Web**, and **Telephone callback** (with native `tel:` dialer links) all enter the single `HD-*` staff queue (`New → Acknowledged → Assigned → In progress → Waiting for parts → Resolved → Verified closed`).
2. **AI Service Assistant (Deterministic + Human Fallback)**
   - Technician selects an asset (e.g., `INV-07` Sungrow SG350HX), enters a fault code/symptom, and gets ranked checklists from the local **Knowledge Library** (`KB-101` to `KB-105`), filtered strictly by equipment model.
   - If no reliable match exists, it directs the technician to escalate to Helpdesk staff with unit labels and status screenshots.
3. **Knowledge Library**
   - Searchable by equipment, fault, or revision (`Rev. 1.0–1.2`), with one-click `.txt` download for offline field work where cell signal is poor.
4. **VAR (Remote Visual Assistance)**
   - Helps remote staff guide field crews without live video infrastructure: upload an equipment photo (JPG/PNG/WebP under 2 MB), check the explicit **sharing consent** box, click directly on the photo to drop a **red coordinate pin** `(x%, y%)` on the exact faulty part, and export a self-contained `.json` handoff package (`format: "aeconet-var-1"`).
   - The field technician imports that `.json` file on their own offline copy of the app, sees the pinned image and notes, and clicks **Acknowledge in field**.
5. **Spare Parts Catalog & Installed-Part Warranty Lookup**
   - Tracks warehouse location, live remaining stock (subtracting local `Reservation` requests), dispatch time (1–3 days), and OEM replenishment lead time (up to 15–25 business days for backordered items like `SMA-FAN-C12`).
   - Verifies an installed part's serial number (e.g., `DEMO-FAN-007` on `INV-07`) against its recorded expiry (`2027-10-31`) and drafts a pre-filled **Warranty Review Case** into Helpdesk.

---

### Point D: Standardized Equipment & Supplier Qualification Library
From [Questions HanuAI_selection CMMS components_Helpdesk_Cybersecurity.docx](file:///Users/hanuai/Documents/Energy/InitialDocumentation/Questions%20HanuAI_selection%20CMMS%20components_Helpdesk_Cybersecurity.docx) and [aeconet_Solar_Park_Supplier_Library.csv](file:///Users/hanuai/Documents/Energy/InitialDocumentation/aeconet_Solar_Park_Supplier_Library.csv):

1. **Inverter Standardization Rule**
   - Benchmarks 5 inverters: **Sungrow SG350HX** (350 kW string), **SMA Sunny Central UP** (up to 4,600 kVA central), **Fronius Tauro ECO 100-3-D** (100 kW commercial string), **GoodWe HT 1500 V / GW225K-HT / GW250K-HT** (225–250 kW string), and **Huawei SUN2000-330KTL-H1** (300 kW / 330 kVA string).
   - **Golden Rule**: Normalize telemetry into one common CMMS view, **but always preserve the original OEM fault code** alongside the normalized alarm so OEM warranty claims and diagnostics never lose fidelity.
2. **8 Standard O&M Asset Groups**
   - `PV field`, `Solar inverters`, `Battery storage`, `Battery auxiliaries` (HVAC, coolant, UPS, fire/gas), `Grid connection` (transformers, switchgear, revenue meters), `Monitoring & controls` (SCADA, PPC, EMS, fiber), `Weather & performance`, and `Inspection & security` (drones, perimeter, gates).
3. **15 Candidate Suppliers (All `Pending` Approval as of `2026-12-07`)**
   - **PV Modules (5 — S&P Global Tier 1 2026)**: JinkoSolar (*Tiger Neo 3.0*), LONGi (*Hi-MO 9*), Trinasolar (*Vertex N TSM-NEG21C.20*), JA Solar (*DeepBlue 4.0 Pro*), Canadian Solar (*TOPBiHiKu7*). Must collect: regional datasheet, manual, exact-model IEC certs, warranty/degradation curve, factory & BOM traceability.
   - **BESS (5 — S&P Global Energy Tier 1 2026)**: CATL (*TENER*), BYD (*MC Cube*), Sungrow (*PowerTitan 2.0*), Fluence (*Gridstack Pro*), Tesla Energy (*Megapack*). Must collect: cell/BMS/PCS/EMS scope, telemetry point list & protocol, throughput limits, fire & safety docs for exact configuration.
   - **Cables (5 — aeconet IEC 62930 candidates)**: Prysmian (*TECSUN H1Z2Z2-K*), Nexans (*NPE SUN H1Z2Z2-K*), LAPP (*ÖLFLEX SOLAR XLR-E*), HELUKABEL (*SOLARFLEX-X H1Z2Z2-K*), Top Cable (*TOPSOLAR PV H1Z2Z2-K* + *X-VOLT MV*). Must collect: exact SKU test certs, cross-section/voltage, direct burial suitability, connector compatibility, drum traceability, utility MV approval.

---

### Point E: Cybersecurity, Regulatory Compliance & Pseudonymized Feed
From [aeconet_HanuAI_Cybersecurity_Package.docx](file:///Users/hanuai/Documents/Energy/InitialDocumentation/aeconet_HanuAI_Cybersecurity_Package.docx) and [hanuai_pseudonymized_feed.py](file:///Users/hanuai/Documents/Energy/InitialDocumentation/hanuai_pseudonymized_feed.py):

1. **Regulatory Scope (EU & Germany Baseline)**
   - **NIS2** (Arts. 20–23 & Annex I energy/managed services), **BSIG** (§§ 28–38: § 30 risk measures, § 32 reporting, § 33 3-month BSI registration), **EnWG** (§§ 5c–5e, § 5d Bundesnetzagentur catalog), **EU 2024/2690**, **GDPR** (Art. 4(5) pseudonymization, Recital 26, Arts. 33–34 breach notice), **NIST SP 800-82 Rev. 3**, **OWASP ASVS/MASVS**.
2. **6 Hard Boundaries**
   - **Web/Mobile**: SSO + phishing-resistant MFA, OIDC+PKCE, OS secret storage, encrypted expiring offline packs, remote kill/wipe, zero embedded API secrets.
   - **Tenant Isolation**: Every DB query, cache key, vector/RAG index, attachment, queue, webhook, and restore job is scoped by verified tenant & project membership.
   - **Plant OT & Gateways**: Read-only outbound telemetry gateway by default inside a Telemetry DMZ; PPC/EMS write commands kept completely separate and authorized site-by-site. Loss of cloud must leave local plant safety & protection 100% functional.
   - **External Apps**: Per-partner workload identities, signed callbacks, replay protection, rate limits, emergency kill switch.
   - **Cameras & VAR**: Isolated VMS zone, short-lived case-scoped links, EXIF/metadata stripped before export.
   - **AI & Knowledge**: Permission-aware retrieval; all external docs/messages/tool outputs treated as **untrusted input**; human approval mandatory for field dispatch, control commands, warranty claims, and financial postings.
3. **4-Tier Data Minimization & Python Reference Implementation**
   - `hanuai_pseudonymized_feed.py` implements the **External Support Feed** contract with **fail-closed** enforcement:
     - **VerifiedGrant**: Must come from the auth service (never the request body), checked against `expires_at` and `allowed_items`/`allowed_metrics`.
     - **Strict 7-Field Allowlist**: Only `client_id`, `project_id`, `item_id`, `time_bucket_utc`, `metric`, `value_band`, `quality`. Any extra field (e.g., `name`, GPS, serial number, free text) raises `FeedPolicyError`.
     - **Coarsening**: Exact timestamps are rejected; only *completed* 15-minute UTC buckets pass. Raw numbers (e.g., `"32.5 MW"`) are rejected; only categorical bands (`zero`, `low`, `normal`, `high` / `down`, `degraded`, `available`) pass.
     - **Context-Bound HMAC-SHA256 Tokens**: `client_token`, `project_token`, and `item_token` are 20-byte URL-safe base64 HMAC digests bound to `(environment, recipient_id, purpose, grant_id, client, project, key_version, epoch)`. Rotating the epoch, key version, or changing the recipient produces completely different, unlinkable tokens.
4. **Incident Response & 5 Pilot Gates**
   - **Supplier notice**: Contractual target of **1 hour** for critical suspected incidents.
   - **Regulator clocks**: **24 hours** early warning → **72 hours** incident notification (plus parallel GDPR Art. 33 72h check) → **1 month** final/progress report.
   - **5 Pilot Gates before scaling**: (1) Scope & design → (2) Synthetic isolation/token tests → (3) Live revocation & outage drills → (4) Out-of-hours cross-tenant/supplier compromise exercise → (5) Limited production (1 read-only client/project).

---

## 4. Real-Life End-to-End Walkthrough Example

To see how all 7 files work together in the real world, follow one realistic Tuesday morning at **Serra Azul Solar (32 MWp PV + 12 MWh BESS)**.

### Step 1: Detecting an Anomaly (Asset Intelligence Dashboard)
- **09:15 UTC**: The Operations Manager opens [HanuAI_Solar_Operations_Dashboard.html](file:///Users/hanuai/Documents/Energy/InitialDocumentation/HanuAI_Solar_Operations_Dashboard.html) and sees **Serra Azul Solar** is **-4.8% below forecast** (`4,380 MWh` vs `4,600 MWh`).
- Instead of guessing, she checks the **AI Toolbox → Data Quality** and **Energy & Data → Weather**:
  - Gateway `LOG-01` had 12 duplicate timestamps (automatically deduplicated), and `POA-01` irradiance coverage is `98.7%` — so the weather data is valid, not a sensor glitch.
- She drills into **Equipment → Inverter → `INV-07` (Sungrow SG350HX)** and **PV String → `STR-A17`**:
  - `INV-07` shows an output ratio of `0.722` (peaking below its `336 kW` matched peer) with the note **"MPPT 2 current imbalance"**.
  - String `STR-A17` on MPPT 2 measures **10.7 A** vs. **12.4 A** on its matched peer (**-13.7%**).

### Step 2: Pseudonymized Telemetry Goes to an External AI Partner (`hanuai_pseudonymized_feed.py`)
- Meanwhile, the platform streams telemetry to an external analytics/AI partner (e.g., **Innential** or **HanuAI** partner service).
- Because of the **Cybersecurity Package**, the platform **never** sends `"Serra Azul Solar"`, `"INV-07"`, `"335 kW"`, or `"10.7 A"` directly.
- Instead, `hanuai_pseudonymized_feed.py` checks the partner's active `VerifiedGrant`, waits until the `09:00–09:15 UTC` 15-minute bucket is complete, replaces `"Serra Azul"` / `"INV-07"` with context-scoped HMAC tokens, and emits only:
  ```json
  {
    "schema_version": 1,
    "client_token": "k9X2...",
    "project_token": "mP4q...",
    "item_token": "vR8n...",
    "time_bucket_utc": "2026-12-08T09:00:00Z",
    "metric": "generation",
    "value_band": "low",
    "quality": "validated",
    "key_version": "prod-key-v4"
  }
  ```
- If someone accidentally tries to include `name: "Serra Azul"` or `value_band: "285.1 kW"`, the script throws `FeedPolicyError` and blocks the payload completely (**fail-closed**).

### Step 3: Alarm Intake, SLA Clock & Dispatch (CMMS Board)
- **09:20 UTC**: SCADA sends alarm **`AL-1001` ("Inverter stopped producing" — P1 Critical)** for `INV-07` into [aeconet_CMMS_Alarm_and_Site_Security.html](file:///Users/hanuai/Documents/Energy/InitialDocumentation/aeconet_CMMS_Alarm_and_Site_Security.html).
- A **15-minute SLA clock** starts immediately (because it is `P1`).
- **Helpdesk** clicks **"Acknowledge + open Helpdesk case"** → creates **`HD-1001`** within 4 minutes (**SLA: Within target**).
- Helpdesk dispatches **`WO-1001`** to an **External service crew** (a Sungrow-certified regional contractor).
- **Isolation in action**: When the external contractor logs into their CMMS view, they see *only* `AL-1001` / `WO-1001` for `INV-07` — they cannot see `BESS-03` alarms, site security cameras, or other clients' sites.

### Step 4: AI Troubleshooting, VAR Photo Handoff & Spare Parts (Helpdesk Tool)
- Before driving to the site, the field technician opens [aeconet_Helpdesk_Service_Tool.html](file:///Users/hanuai/Documents/Energy/InitialDocumentation/aeconet_Helpdesk_Service_Tool.html):
  1. **Technician App**: Selects `INV-07 (SG350HX)`, enters `"Inverter alarm and tripping"`, and immediately gets **`KB-101` ("Inverter alarm intake and event evidence", Rev 1.2)** and downloads the `.txt` checklist for offline use.
  2. **Spare Parts & Warranty**: Checks `SG-FAN-K07` (Inverter cooling fan kit) — **3 available** in the EU service depot (1–2 business day dispatch). Enters the installed serial `DEMO-FAN-007` and confirms it is **Within sample term** (expires `2027-10-31`), preparing a draft warranty review case.
  3. **VAR Remote Visual Assistance**: Helpdesk staff uploads an authorized inspection photo of the inverter cabinet, checks the sharing consent box, **clicks directly on the failing fan connector** to place a red pin `(x: 62%, y: 41%)`, and exports `aeconet_VAR-1001_field_handoff.json`. The field technician imports it on their tablet and clicks **Acknowledge in field**.

### Step 5: Site Access Control & Physical Security (CMMS Security Board)
- Because an external crew is coming to **PV block A**, **Helpdesk** clicks **"Request crew site access"** right from `AL-1001`.
- **Security desk** approves pass **`AC-1001`** valid from `10:00` to `15:00 UTC` restricted strictly to `Main gate` and `PV block A`.
- At `10:12 UTC`, the technician arrives; Security desk confirms identity and clicks **Record gate check-in**.
- If the technician accidentally tries to enter **`BESS compound`** (not on their pass), the checkpoint check records **Denied** and automatically opens security incident **`SE-1004` ("Zone access denied")** for review.
- Meanwhile, if North Fence camera `CAM-04` drops its heartbeat (`SE-1002`), Security desk clicks **"Send fault to Helpdesk"** so SCADA/IT fixes the camera—while raw CCTV video remains locked inside the VMS zone.

### Step 6: Repair, Verification, Costing & Battery Optimization
- **11:40 UTC**: On site, the external crew clicks **Start work**, replaces the component, records the repair evidence, and clicks **Record restoration** — stopping the outage downtime clock (e.g., `2.3 h` downtime, `0.48 MWh` lost energy) and logging labor, parts, and travel costs (`€395.00`).
- **11:55 UTC**: The **Site operator** inspects SCADA telemetry, confirms `INV-07` matches peer `INV-08`, and clicks **Verify and close** (`Stage 5`).
- Later that afternoon, the operator uses the **Battery Dispatch** tab on `HanuAI_Solar_Operations_Dashboard.html` to simulate **Peak shaving** on the 12 MWh BESS for the `17:00–21:00` high-tariff window (`€110/MWh`), verifying that grid exports/imports stay below the `24.96 MW` connection limit before approving the schedule.

---

## 5. Practical Gaps & Production Readiness Checklist

Because the files in `InitialDocumentation` are **standalone prototypes and baseline specifications**, moving from this stage to production requires bridging these key items explicitly noted across the documents:

1. **Prototype vs. Production Persistence**: All 3 HTML tools store data in browser `localStorage` with synthetic seed data; production requires the unified SSO/OIDC+PKCE backend, tenant-isolated database, and authoritative asset registry.
2. **Supplier Qualification**: All 15 suppliers in `aeconet_Solar_Park_Supplier_Library.csv` currently have `project_approval_status = Pending`; regional datasheets, IEC certs, BMS/PCS telemetry point lists, and MV utility approvals still need to be collected and signed off.
3. **Entity & Regulatory Sign-off**: Legal entity mapping under **NIS2 / BSIG § 33 (3-month registration) / EnWG § 5d** and the **5 Pilot Gates** (synthetic cross-tenant tests, live revocation, out-of-hours incident drill, and 1-project read-only launch) must be completed before live telemetry flows.
4. **Live Telemetry & OT Gateways**: Deploy outbound read-only site gateways inside a Telemetry DMZ, enforce KMS/HSM key management for `hanuai_pseudonymized_feed.py`, and keep PPC/EMS write paths isolated per site.
