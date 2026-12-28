# Solar Operations & AI Platform Proposal (Building From Scratch)

**Client Situation:** The client currently has **no monitoring dashboard and no centralized maintenance software**—only physical solar hardware on site (panels, inverters, weather sensors, electricity meters, and optionally batteries), with repairs tracked manually via phone calls, WhatsApp, or spreadsheets.

**What We Propose:** Build their entire **Solar + Battery Operations, Maintenance, and AI Intelligence Platform from scratch**—taking them from raw field sensors all the way to clean daily dashboards, early AI fault detection, step-by-step repair tracking, and smart financial planning.

---

## 1. The Starting Problem (When There Is No Dashboard)

Without a unified dashboard, a solar farm operates in the dark and silently loses **10–25% of annual energy output**:
* **Invisible Partial Faults:** Nobody notices a half-working inverter or a blown string fuse until the monthly electricity bill arrives weeks later.
* **No Single Source of Truth:** Different inverter brands, weather sensors, and utility meters speak different languages; managers spend hours stitching spreadsheets together.
* **Maintenance Chaos:** Faults are handled over phone calls; issues get forgotten, spare parts run out unexpectedly, and crews drive out twice because they didn't know which part broke.

> **Real-Life Example:**  
> On a 32 MWp solar farm (*Serra Azul Solar*), one solar string (`STR-A17`) loses 14% of its current and one inverter (`INV-07`) slows down at noon because of heat. With **no dashboard**, nothing looks broken at the gate—until month-end billing shows **4,380 MWh instead of 4,600 MWh (-€13,860 lost in a single month)** with zero clue which of the hundreds of strings caused it.

---

## 2. What We Build From Scratch (4 Simple Layers)

Think of building from zero like **setting up a modern kitchen**: first you check the ingredients, then you organize the tools, then you manage the team, and *finally* you use smart AI helpers.

### Layer 1: Connect the Physical Plant (`H-AI Edge` — Getting Clean Data Out Safely)
* **What it is:** A **one-way, read-only gateway box** (`LOG-01` / `GW-01`) placed inside a secure network zone (DMZ) on the farm.
* **How it works:** It reads data safely from inverters (Sungrow, SMA, Fronius, GoodWe, Huawei), string sensors, weather stations (`POA` sunlight, panel temperature, wind), billing meters (`MTR-01`), and batteries (`BMS`/`PCS`)—without letting anyone on the internet control or shut down the plant.
* **Standard Speeds:** Every `1 min` (Batteries), `5 min` (Inverters, Strings, Weather), `15 min` (Billing Meter), and `Instant` (Alarms).
* **Golden Rule:** Every brand is shown in one clean layout, **while always keeping the manufacturer's exact original fault code** so warranty claims are never rejected.

### Layer 2: The Core Operations Dashboard (Built From Zero)
* **Portfolio Overview:** Shows total farm size (`MWp`), actual vs. expected electricity (`MWh`), plant health score (`PR` — Performance Ratio), uptime (`%`), and side-by-side site comparisons.
* **5-Level Drilldown:** Click from `Whole Site → Inverter / MPPT → String → Panel / Cell → Battery Rack / Cell` to find the exact broken part.
* **Grid & Power Quality (`PPC / PCC`):** Tracks Active Power (`P`, useful electricity sold), Reactive Power (`Q`, circulating power that heats cables), Apparent Power (`S`), and Power Factor (`cos φ`) at the utility connection point (`PCC`) so the plant avoids utility penalties and cable overheating.

### Layer 3: Built-In Maintenance, Helpdesk & Site Security (`H-AI Asset`)
Since the client also has no maintenance software, we build the entire repair workflow directly into the platform:
* **6-Stage Alarm Rule (No More Forgotten Faults):**  
  `0. Reported → 1. Acknowledged → 2. Dispatched → 3. Repair in Progress → 4. Restored → 5. Verified Closed`.  
  *(Clicking "Acknowledge" does **not** close an issue—a Site Operator must check live neighbor output at Stage 5 to prove power actually came back.)*
* **SLA Timers & True Cost Tracking:** Starts response countdowns (`P1 Critical = 15 min`, `P2 Degraded = 60 min`, `P3 Routine = 240 min`), merges overlapping outage clocks so downtime isn't double-counted, and tracks repair cost (`labor + parts + travel`) separately from lost electricity (`MWh`).
* **Helpdesk + Offline Guides + Photo Pinning (`VAR`) + Gate Security:**
  * App, Web, and Phone support requests land in one queue.
  * Technicians download step-by-step repair guides (`KB-*`) to work even where mobile signal is zero.
  * Office engineers can drop a **red pin** on a photo (`VAR`) to show a field technician the exact broken fan or cable.
  * Spare parts track warehouse stock and warranty expiry, while Security Desk issues time- and zone-limited gate passes (`AC-*`) for outside contractors.

### Layer 4: Smart AI & ML Engine (`H-AI Intelligence`, `EMS` & `Digital Twin`)
Once Layers 1–3 are running cleanly, AI/ML goes to work across **4 practical phases**—always keeping humans in control of final approvals.

---

## 3. Problems Solved Through AI & ML (Plain-Language Breakdown + Examples)

### Phase 1 — Launch Foundation (Clean Data & Catching Silent Losses)

#### 1) AI Data Quality & Sensor Healing *(Cleaning Dirty Numbers Before Calculating)*
* **Quick Terms:**
  * `POA-01` = The small sunlight sensor next to the panels measuring how strong the sun is.
  * `LOG-01` = The internet box packing and sending 5-minute sensor readings to the cloud.
  * `PR` (Performance Ratio) = $\frac{\text{Electricity Actually Made}}{\text{Sunlight Read by POA-01}}$.
* **The 5 Real-Life Sensor Problems:**
  1. **Frozen Sensors:** A sensor gets stuck repeating `"700 W/m² sunlight"` at 8:00 PM at night, making the dashboard think panels stopped working in bright sun.
  2. **Drifting `POA-01` (The "Fake-Healthy" Trap):** Dust covers `POA-01`, so real sun is `1,000` but it reports `800`. If dirty panels only make `720 kW` (real health = `72%`, bad!), `720 / 800` makes `PR` look like **90% (great!)**—hiding an 18% revenue loss.
  3. **Duplicate Packets:** Poor farm internet makes `LOG-01` send the same `"12:00 PM — 50 kWh"` reading twice, inflating totals.
  4. **Counter Rollover:** A meter hits `99,999` and resets to `00,005`; naive subtraction gives `-99,994 kWh`.
  5. **Grid Curtailment Confusion:** The utility grid asks the farm to hold back 30% power for an hour. Without checking the grid signal, a dumb system blames the panels for breaking.
* **AI/ML Solution:** Checks 5-minute cadence and meter rollovers, deletes duplicate packets (`deduplication`), cross-checks `POA-01` against backup weather/satellite data and nearby inverters, separates grid-ordered curtailment from faults, and flags/estimates gaps **while keeping original raw numbers untouched** like original receipts.
* **Real-Life Example:**  
  `LOG-01` sends 12 duplicate packets during a spotty cellular afternoon, and dust causes `POA-01` to read 8% low. Instead of showing fake-high `PR` or firing false night alarms, the Data Quality engine deletes the 12 duplicates, flags `POA-01` as `Suspect`, and prevents engineers from chasing fake problems.

#### 2) Peer-Based Fault & String Imbalance Detection *(Spotting Half-Broken Units)*
* **The Problem:** Most energy is lost not from total blackouts, but from units running at 70–85% power (dust, shading, one blown string fuse, or a failing cooling fan slowing the inverter down at noon). Basic meters show "Running" and stay silent.
* **AI/ML Solution:** Predicts how much AC power each inverter *should* produce based on today's sunlight (`POA`), temperature, and model type—then compares it side-by-side against **identical neighboring units ("matched peers")**.
* **Real-Life Example:**  
  Inverter `INV-07` stays online all day, so no blackout alarm rings. However, our peer model notices `INV-07` is running at a `0.722` output ratio while identical neighbor `INV-08` right next to it runs at `0.963`. Drilling down, it pinpoints string `STR-A17` on `MPPT 2` carrying **10.7 A instead of 12.4 A (-13.7%)**—giving the crew the exact string to fix.

#### 3) Revenue-Ranked Loss Analytics (`Portfolio Triage` — Fixing the Biggest Money Leaks First)
* **The Problem:** Small O&M teams wake up to 15 alerts and often fix the easiest or loudest alert first instead of the one costing the most money.
* **AI/ML Solution:** Runs every fault through a simple value formula: `Loss → Probable Cause → Recoverable MWh → € Financial Impact → Recommended Action`, sorting the to-do list by **money saved per hour**.
* **Real-Life Example:**  
  At 09:00 AM, two alerts appear: `AL-1003` (a minor gateway communication gap losing `0 MWh`) and `AL-1001` (`INV-07` stopped producing `210 kW` during peak sun). Instead of treating both as normal tickets, AI puts `INV-07` at **#1 Priority** because every hour of delay loses real cash.

---

### Phase 2 — Operational Automation & Field Efficiency

#### 4) Drone Computer Vision + GIS Digital Twin *(Finding Invisible Panel Hotspots)*
* **The Problem:** Individual solar panels (`MOD-A17`) and cells (`PV-C12`) don't have individual power meters—cracked glass, burnt solder joints, and tall weeds shading bottom rows stay hidden inside string averages.
* **AI/ML Solution:** Thermal and RGB drone photos are scanned by Computer Vision and pinned onto a site map:  
  `Drone Image → AI Defect Classification → GIS Map Pin → Linked Inverter/String → Estimated MWh Loss → CMMS Ticket`.
* **Real-Life Example:**  
  A thermal drone flight spots panel `MOD-A17` glowing at **46 °C vs. 42 °C** on surrounding panels. AI automatically drops a pin on the exact row/table on the digital map, links it to `STR-A17`, and creates a ready-to-dispatch repair ticket—saving days of workers walking rows in the sun.

#### 5) Smart Cleaning, Predictive Spares & AI Technician Assistant
* **The Problem:** Cleaning on a fixed 30-day calendar wastes money if heavy rain is forecast tomorrow (or loses yield if a dust storm hits early); long spare-part shipping times keep inverters broken for weeks; technicians waste trips without the right manual or part.
* **AI/ML Solution:**
  * **Smart Cleaning:** Compares the € value of dust-lost electricity against cleaning crew cost and upcoming rain forecasts.
  * **Early Spares Alerts:** Watches repeat warnings and operating hours against warehouse stock and delivery lead times.
  * **AI Technician Assistant + VAR:** Matches equipment model + fault code to offline repair checklists (`KB-101`–`KB-105`) and office-pinned photos (`VAR`).
* **Real-Life Example:**  
  Inverter `INV-12` logs repeat cooling fan warnings, and replacement fan `SMA-FAN-C12` has **0 stock** with a **15–25 business day** OEM delivery time. Instead of waiting for the fan to burn out completely in midsummer, the system alerts procurement early to order the spare, and sends the technician out with `KB-102` + a VAR photo pin—fixing it on the **first visit**.

---

### Phase 3 — Advisory Energy Management (Solar + Battery / Hydrogen)

#### 6) Battery Dispatch & Grid Optimization (`H-AI EMS`)
* **The Problem:** Without smart planning, batteries sit idle, wear out prematurely on low-profit cycles, or accidentally break utility grid export/import limits.
* **AI/ML Solution:** Forecasts tomorrow's sunlight, site load, and electricity prices to simulate **Peak Shaving**, **PV Energy Shifting**, and **Trading Cycles**—factoring in battery efficiency (`88%`), battery wear cost (`€13/MWh`), reserve limits (`15%`), and grid connection limits (`PCC`).
* **Real-Life Example:**  
  At *Serra Azul* (12 MWh battery), midday solar is cheap while evening grid prices jump from **€45/MWh to €110/MWh** (`17:00–21:00`). The AI advisor tests the schedule, confirms **zero grid-limit breaches** and net profit after `€13/MWh` wear, and presents the plan for a human operator to approve before charging/discharging.

---

### Phase 4 — Executive & Financial Intelligence

#### 7) 10-Year Valuation & ERP Reconciliation
* **The Problem:** Plant owners struggle to connect daily maintenance costs and panel aging to 10-year investment decisions.
* **AI/ML Solution:** Links official billing meters, actual CMMS repair costs (labor + parts + travel), and accounting ledgers (`ERP`) into 10-year financial comparisons (**Hold & Operate vs. Sell vs. Upgrade PV vs. Add Storage**).
* **Real-Life Example:**  
  At *Havel Solar* (18 MWp, Germany, currently **0 MWh battery**), output is `-3.8%` below forecast. Management opens **Finance & ERP**, plugs in real site OPEX and local power prices, and compares upgrading panels (`+4%` yield) against adding a **4 MW / 12 MWh battery** before spending millions.

---

## 4. Built-In Security & Low-Risk Launch Plan (From Day One)

Because we are building from scratch, we bake safety, privacy, and trust into the foundation:
1. **Plant Safety Stays Local:** Read-only gateways pull data *out*; grid controls (`PPC`) and safety shutdowns stay isolated inside the plant. Even if internet drops, the solar farm keeps producing safely.
2. **Humans Stay in Charge:** AI follows a strict rule: `Clean Data → Find Issue → Show Options → Human Approves → Measure Result`. AI never sends a crew, opens a breaker, or posts an invoice on its own.
3. **Privacy-Locked Partner Feeds:** When external AI or OEM partners help analyze faults, [hanuai_pseudonymized_feed.py](file:///Users/hanuai/Documents/Energy/InitialDocumentation/hanuai_pseudonymized_feed.py) strips farm names, GPS, and exact MW numbers—sending only rotated tokens and coarse bands (`"normal"`, `"low"`) on completed 15-minute windows, blocking anything unauthorized automatically (**fail-closed**).
4. **Start Small With 5 Safety Gates:** Launch on **1 read-only pilot site first**—passing 5 checks (OT boundaries, cross-client isolation tests, token revocation & offline drills, incident response drill, and 1-site verification) before expanding to every farm.
