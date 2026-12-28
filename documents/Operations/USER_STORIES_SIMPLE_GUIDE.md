# Simple Guide & User Stories: Understanding the aeconet × HanuAI Energy Project

If you are new to solar farms and maintenance software, think of this entire project like **running a large solar power & battery factory** with a smart control room, a repair team, a security guard at the gate, a spare-parts shop, and strict privacy locks.

Right now, this folder is a **blueprint + working offline demo** (click-through screens, rules, vendor lists, and a privacy script) built before connecting real power plants.

---

## Part 1: What Is Every Thing? (Simple Definitions)

Here is every major piece in the project, explained in plain language: **what it is**, **how it is used**, and **why it exists**.

### 1. The Companies & Roles in the Project
- **aeconet (The Main Operations Platform)**
  - **What it is:** The main software system that manages the solar parks, repair teams, helpdesk, security, and equipment suppliers.
  - **Use:** Connects daily maintenance, site safety, support tickets, and vendor records in one place.
  - **Purpose:** Keeps the solar parks running smoothly and safely without losing track of repairs or approvals.
- **HanuAI (The Smart Analytics & AI Partner)**
  - **What it is:** The intelligent monitoring and forecasting side of the project.
  - **Use:** Watches solar power production, checks data quality, spots broken inverters early, and tests battery schedules.
  - **Purpose:** Helps operators catch lost energy quickly and make smarter financial and battery decisions.

---

### 2. The Physical Equipment on a Solar Park
*(Defined in `Questions HanuAI_selection CMMS components_Helpdesk_Cybersecurity.docx` and `aeconet_Solar_Park_Supplier_Library.csv`)*

- **PV Field (Solar Panels / Modules, Strings, Combiners, Cables)**
  - **What it is:** Rows of solar panels wired together in groups called **strings**, connected by heavy-duty solar cables.
  - **Use:** Captures sunlight and produces DC (direct current) electricity.
  - **Purpose:** This is the main power source of the farm. If one string gets dirty, shaded, or unplugged, power drops.
- **Solar Inverter (e.g., Sungrow SG350HX, SMA Sunny Central UP, Huawei, Fronius, GoodWe)**
  - **What it is:** An electronic box that converts DC power from solar panels into AC (alternating current) power that homes and the power grid can use.
  - **Use:** Sends clean electricity to the grid and reports faults/power readings every 5 minutes.
  - **Purpose:** Without working inverters, sunlight cannot become sellable electricity. The project tracks a common view for all brands while **keeping the exact brand fault code** for repairs and warranties.
- **MPPT (Maximum Power Point Tracker)**
  - **What it is:** Smart input channels inside an inverter that pull the maximum possible power from connected solar strings.
  - **Use:** If `MPPT 2` shows much lower current than `MPPT 1`, operators know a specific group of panels has a problem.
  - **Purpose:** Helps pinpoint *where* power is being lost without checking every panel on foot.
- **BESS (Battery Energy Storage System — Racks, Cells, BMS, PCS, HVAC)**
  - **What it is:** Giant shipping-container-sized batteries on site, controlled by a **BMS** (Battery Management System that watches health/temperature), a **PCS** (Power Conversion System that charges/discharges), and **HVAC** (air cooling).
  - **Use:** Stores cheap or extra midday solar energy and sells/uses it later during expensive evening hours.
  - **Purpose:** Prevents wasted solar power, earns extra money, and reduces peak grid charges.
- **Weather Station & POA Sensor (Plane of Array Irradiance)**
  - **What it is:** Sensors next to the panels measuring how strong the sunlight is (`POA`), panel temperature, air temperature, and wind.
  - **Use:** Tells you how much power the solar farm *should* have made given today's weather.
  - **Purpose:** Stops you from blaming an inverter when the real reason for low power was simply a cloudy day!
- **SCADA, Gateway (`LOG-01`, `GW-01`) & Revenue Meter (`MTR-01`)**
  - **What it is:** The plant's local nervous system (`SCADA`), the internet/data bridge (`Gateway`), and the official billing meter (`Revenue Meter`).
  - **Use:** Collects measurements every 1–15 minutes and tracks exact power sold to the grid.
  - **Purpose:** Ensures accurate billing and alerts staff if sensors freeze or stop sending data.

---

### 3. The 3 Software Tools (Interactive Prototypes)

- **Tool 1: Solar Operations Dashboard (`HanuAI_Solar_Operations_Dashboard.html`)**
  - **What it is:** The "Management & Engineering Control Room" screen.
  - **Use:** Shows total energy across 3 sample farms (Brazil, Kenya, Germany), checks data quality, compares inverters, simulates battery profits, compares 10-year financial choices (Hold vs. Sell vs. Upgrade PV vs. Add Battery), and lists AI recommendations.
  - **Purpose:** Gives managers and engineers one big picture of plant health, energy, and money—without letting AI make automatic changes without human approval.

- **Tool 2: CMMS Alarm & Site Security (`aeconet_CMMS_Alarm_and_Site_Security.html`)**
  - **What it is:** The "Fix-It & Guard Desk" system (CMMS = Computerized Maintenance Management System).
  - **Use:** Tracks equipment breakdowns from the moment an alarm rings until a site operator confirms it is fixed, measures SLA response times and downtime hours, manages perimeter radar/camera alerts, and approves/checks in visitors & repair crews at the gate.
  - **Purpose:** Makes sure no alarm is forgotten, downtime and repair costs are measured accurately, and only authorized people enter dangerous zones (like battery rooms).

- **Tool 3: Helpdesk & Service Tool (`aeconet_Helpdesk_Service_Tool.html`)**
  - **What it is:** The "Support & Field Technician Toolkit."
  - **Use:** Collects support requests from App, Web, and Phone calls; gives technicians an AI helper to look up troubleshooting steps; stores downloadable repair guides (**Knowledge Library**); lets office staff drop a red pin on a photo to show a technician which part to fix (**VAR**); and lets staff reserve spare parts or check warranty expiry.
  - **Purpose:** Helps technicians fix the right part faster on their first visit, even when working offline in remote solar fields.

---

### 4. Governance, Suppliers & Cybersecurity

- **Supplier Library (`aeconet_Solar_Park_Supplier_Library.csv`)**
  - **What it is:** A master spreadsheet of 15 pre-selected vendors (5 solar panel makers, 5 battery makers, 5 cable makers).
  - **Use:** Lists exact product models, Tier-1 recognition links, and the exact safety/test documents needed before approving them (currently all marked `Pending`).
  - **Purpose:** Guarantees only certified, safe, and traceable hardware goes into solar parks.

- **Cybersecurity Package (`aeconet_HanuAI_Cybersecurity_Package.docx`)**
  - **What it is:** The digital security & legal rulebook (built for EU/German energy laws: **NIS2, BSIG, EnWG, GDPR**).
  - **Use:** Sets strict walls between the internet and plant controls, forces MFA logins, blocks Client A from ever seeing Client B's data, sets emergency reporting clocks (**1 hour** supplier notice, **24h / 72h / 1 month** regulator reports), and defines **5 safety gates** before going live.
  - **Purpose:** Prevents hackers from shutting down power plants or stealing sensitive customer/video data, and keeps the company legally compliant.

- **Pseudonymized Feed Script (`hanuai_pseudonymized_feed.py`)**
  - **What it is:** A Python security filter that cleans data before sending it to external partners (like an AI support partner).
  - **Use:** Strips out real customer names, farm names, exact GPS/serial numbers, and exact kW numbers; checks a valid permission grant (`VerifiedGrant`); waits for a finished 15-minute window; replaces IDs with secret scrambled tokens (`HMAC-SHA256`); and outputs only safe general levels like `"normal"` or `"low"`. If anything unexpected appears, it **blocks the message completely** (fail-closed).
  - **Purpose:** Lets external AI tools help diagnose problems *without* ever knowing which real customer or solar farm the data belongs to.

---

## Part 2: User Stories to Understand How Everything Works

Below are simple **User Stories** (`As a [who], I want [what], so that [why]`) with real everyday examples for every role in the project.

---

### Role 1: Portfolio / Plant Manager
*(Uses: `HanuAI_Solar_Operations_Dashboard.html`)*

1. **Checking if a solar park is underperforming**
   - **Story:** *As a Portfolio Manager, I want to compare actual electricity produced against the weather-adjusted forecast across all my solar parks, so that I can immediately spot which park is losing money.*
   - **Example:** I open the Portfolio view and see **Serra Azul Solar (32 MWp, Brazil)** is **-4.8% below forecast** (`4,380 MWh` vs `4,600 MWh`), while Ridgeview (Kenya) is `+1.7%`. I click Serra Azul to investigate.

2. **Deciding whether to keep, sell, upgrade, or add batteries to a park**
   - **Story:** *As a Portfolio Manager, I want to compare 10-year financial projections for holding, selling, upgrading panels, or adding a battery at a site, so that I make data-backed investment decisions.*
   - **Example:** **Havel Solar (Germany)** currently has **0 MWh of battery storage**. In the **Finance & ERP** and **Battery Dispatch** tabs, I test adding a 4 MW / 12 MWh battery to see if storing cheap midday power and selling during peak hours pays back the installation cost.

---

### Role 2: Operations & Data Engineer
*(Uses: `HanuAI_Solar_Operations_Dashboard.html`)*

3. **Checking data quality before blaming hardware**
   - **Story:** *As an Operations Engineer, I want the system to automatically check for frozen weather sensors, duplicate logger timestamps, and night-time false alarms first, so that I don't send technicians out for fake problems.*
   - **Example:** Gateway `LOG-01` sent 12 duplicate timestamps. The **Data Quality** check cleans duplicates and confirms the sunlight sensor (`POA-01`) has 98.7% valid readings. Now I know the -4.8% drop at Serra Azul is a **real equipment issue**, not a bad sensor.

4. **Drilling down from site → inverter → string**
   - **Story:** *As an Operations Engineer, I want to compare an inverter and its solar strings against identical neighboring units, so that I can isolate the exact failing part.*
   - **Example:** In the **Equipment** tab, `INV-07` (Sungrow SG350HX) is performing much worse than identical peer `INV-08`, and its string `STR-A17` on MPPT 2 is at **10.7 A** instead of **12.4 A** (-13.7%). I know the problem is specifically on `INV-07` / `STR-A17`.

5. **Testing a battery schedule safely in "advisory mode"**
   - **Story:** *As an Operations Engineer, I want to simulate battery charging/discharging against grid connection limits and battery wear costs before approving it, so that the battery never violates grid rules or wears out faster than the profit it makes.*
   - **Example:** I run the **Peak Shaving** simulation. The tool warns me if any hour exceeds the site's grid export/import limit and ensures I review the numbers before an operator approves any real control action.

---

### Role 3: Helpdesk Staff
*(Uses: `aeconet_Helpdesk_Service_Tool.html` & `aeconet_CMMS_Alarm_and_Site_Security.html`)*

6. **Receiving support requests from anywhere in one queue**
   - **Story:** *As Helpdesk Staff, I want App tickets, Web forms, and Telephone callback requests to land in one single queue, so that no technician or customer request gets lost.*
   - **Example:** A field partner calls about a gateway offline and a technician submits an App ticket for `INV-07`. Both appear cleanly in the shared `HD-*` queue with priority tags (`P1`, `P2`, `P3`).

7. **Meeting SLA deadlines and dispatching the right crew**
   - **Story:** *As Helpdesk Staff, I want clear SLA timers for each alarm priority and a structured dispatch form to assign work orders, so that critical outages get fixed fast.*
   - **Example:** Alarm `AL-1001` (`INV-07` stopped producing, `P1 · Critical`) has a **15-minute** acknowledgement target. I acknowledge it in 4 minutes (opening `HD-1001`) and dispatch work order `WO-1001` to an **External service crew**.

8. **Guiding a field technician visually using VAR (Remote Visual Assistance)**
   - **Story:** *As Helpdesk Staff, I want to upload an equipment photo, click to pin the exact faulty component, and export a small handoff file for the technician, so that the technician fixes the exact right part without confusion.*
   - **Example:** I upload a photo of `INV-07`'s cabinet, check the sharing permission box, click right on the broken cooling fan connector to place a **red pin**, add a note, and export `aeconet_VAR-1001_field_handoff.json`.

---

### Role 4: Field Technician / External Service Crew
*(Uses: `aeconet_Helpdesk_Service_Tool.html` & `aeconet_CMMS_Alarm_and_Site_Security.html`)*

9. **Getting quick troubleshooting steps & offline guides**
   - **Story:** *As a Field Technician, I want to pick the equipment model, type the symptom, and download the matching step-by-step repair file, so that I still have instructions even when there is no mobile signal at the solar park.*
   - **Example:** I select `INV-07` (`SG350HX`), type `"Inverter alarm and tripping"`, get checklist **`KB-101` (Rev 1.2)**, and download the `.txt` guide onto my tablet before driving out.

10. **Checking spare parts availability & warranty before driving**
    - **Story:** *As a Field Technician, I want to check if a replacement part is in stock and whether the broken part is still under warranty, so that I bring the right part and don't pay for something covered by the manufacturer.*
    - **Example:** In **Parts & Warranty**, I see `SG-FAN-K07` (Inverter cooling fan kit) has **3 in stock** at the EU depot (1–2 day dispatch). I type the installed serial `DEMO-FAN-007` and see it is **Within sample term** (expires `2027-10-31`), so I click **"Create warranty review case"**.

11. **Seeing only my assigned work (Privacy & Isolation)**
    - **Story:** *As an External Service Crew member, I want to see only the work orders and gate passes assigned to my company, so that I have what I need without seeing other customers' sites or unrelated alarms.*
    - **Example:** When I switch to the **External service crew** view in the CMMS, I only see `WO-1002` for `BESS-03` and my gate pass `AC-1001`—everything else is hidden.

12. **Logging repair start, costs, and restoration**
    - **Story:** *As a Service Crew member, I want to click "Start work", enter my labor/parts/travel costs, and record when power is restored, so that the outage clock stops accurately and billing is tracked.*
    - **Example:** Once I replace the fan on `INV-07` and it produces power again, I click **Record restoration** with my repair notes. The downtime clock stops immediately.

---

### Role 5: Site Operator
*(Uses: `aeconet_CMMS_Alarm_and_Site_Security.html`)*

13. **Double-checking repairs before closing an alarm**
    - **Story:** *As a Site Operator, I want to verify that the equipment is genuinely working properly after a crew finishes repairs before closing the alarm, so that broken equipment isn't marked "fixed" prematurely.*
    - **Example:** After the crew records restoration on `INV-07`, the alarm moves to `Restored`. I check the live readings, confirm output matches neighboring inverters, and click **Verify and close**.

---

### Role 6: Site Security Desk
*(Uses: `aeconet_CMMS_Alarm_and_Site_Security.html`)*

14. **Controlling who enters the solar park and which zones they enter**
    - **Story:** *As a Security Desk officer, I want to approve time-limited passes for specific zones (like `Main gate` + `PV block A`) and log arrivals, checkpoints, and exits, so that unauthorized people stay out of high-voltage and battery areas.*
    - **Example:** Helpdesk requests pass `AC-1001` for an external battery technician. I approve it for `BESS compound` between `10:00–14:00 UTC`. If that technician later tries to enter `Control room`, the checkpoint check marks it **Denied** and automatically creates a security incident (`SE-*`) for review.

15. **Reporting broken security cameras without leaking CCTV video**
    - **Story:** *As a Security Desk officer, I want to send a technical fault ticket to Helpdesk when a fence camera goes offline without giving maintenance staff access to security video feeds, so that cameras get repaired fast while keeping surveillance private.*
    - **Example:** North fence camera `CAM-04` loses its heartbeat (`SE-1002`). I click **"Send fault to Helpdesk"**, which creates a linked technical alarm in the CMMS queue, while live camera footage stays locked inside the security video system.

---

### Role 7: Procurement, Cybersecurity & Compliance Lead
*(Uses: `aeconet_Solar_Park_Supplier_Library.csv`, `aeconet_HanuAI_Cybersecurity_Package.docx`, `hanuai_pseudonymized_feed.py`)*

16. **Qualifying hardware suppliers with proper safety & test papers**
    - **Story:** *As a Procurement Lead, I want a standardized checklist of datasheets, IEC certificates, fire-safety documents, and factory traceability for every panel, battery, and cable vendor, so that no unverified equipment enters a project.*
    - **Example:** Before buying **CATL TENER** batteries or **Prysmian** DC cables from the Supplier Library, I keep their status as `Pending` until all listed safety, BMS telemetry, and IEC documents are collected and verified.

17. **Sharing telemetry with AI partners without leaking real customer identities**
    - **Story:** *As a Cybersecurity Lead, I want external partner feeds to strip names, raw power numbers, and exact timestamps—replacing them with scrambled, expiring, purpose-specific tokens—so that even if a partner is breached, attackers cannot identify the client or plant.*
    - **Example:** Using `hanuai_pseudonymized_feed.py`, when an AI partner asks for `INV-07`'s output, it only receives scrambled tokens (`client_token`, `project_token`, `item_token`), a 15-minute bucket (`2026-12-08T09:00:00Z`), and a rough band (`"normal"` instead of `"32.5 MW"`). If any unauthorized field like `name` or raw MW appears, the script blocks the entire event (`FeedPolicyError`).

18. **Keeping the power plant safe if the cloud goes down & passing 5 launch gates**
    - **Story:** *As a Cybersecurity Lead, I want plant protection systems to keep working locally if internet/cloud connections fail, and I want 5 mandatory security tests passed before full launch, so that we comply with EU/German laws (NIS2, BSIG, EnWG, GDPR).*
    - **Example:** Before going live on a real solar farm, the team passes all **5 Pilot Gates**: (1) signed architecture & OT boundaries, (2) synthetic tests proving Client A cannot see Client B, (3) live token revocation & offline resilience tests, (4) an out-of-hours cyber incident drill meeting **24h / 72h** regulator timelines, and (5) launching on just **one read-only project** first.

---

## Part 3: One-Minute Summary (How It All Connects)

1. **Sensors & Inverters** send data out through a one-way **Security Gateway**.
2. **HanuAI Dashboard** checks data quality and spots which inverter/string is losing energy (or simulates battery schedules).
3. **Pseudonymized Feed** strips real names/numbers before letting any external AI partner look at telemetry.
4. **CMMS** turns an equipment failure into a timed **Alarm + Work Order**, isolates what external crews can see, and **Security Desk** issues time- & zone-limited gate passes.
5. **Helpdesk & VAR** gives the technician offline repair checklists, a pinned photo showing the exact part, and reserves warranty-covered spare parts.
6. **Site Operator** verifies the repair actually restored power before closing the ticket.
