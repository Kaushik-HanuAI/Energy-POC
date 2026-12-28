# aeconet | Electrolyser Operations Dashboard — Simple Guide & Solar Relationship

This document explains [aeconet_Electrolyser_Operations_Dashboard.html](file:///Users/hanuai/Documents/Energy/aeconet_Electrolyser_Operations_Dashboard.html) in plain language—what it is, every screen and feature inside it, and **whether and how it is related to the Solar project**.

---

## 1. Is This File Related to Solar or Not?

**Short Answer: YES — it is the "sister dashboard" in the exact same `aeconet × HanuAI` Green Energy ecosystem, specifically connected to the Solar & Battery plant as its power consumer (Green Hydrogen production).**

Think of the relationship like a **power source + factory**:
* **Solar Operations Dashboard** ([HanuAI_Solar_Operations_Dashboard.html](file:///Users/hanuai/Documents/Energy/InitialDocumentation/HanuAI_Solar_Operations_Dashboard.html)) = **Makes & stores clean electricity** (Solar PV panels + Batteries).
* **Electrolyser Operations Dashboard** ([aeconet_Electrolyser_Operations_Dashboard.html](file:///Users/hanuai/Documents/Energy/aeconet_Electrolyser_Operations_Dashboard.html)) = **Uses that electricity + purified water to produce Green Hydrogen (`H₂`) gas**.

### 4 Direct Connections to the Solar Project Inside the Code
1. **Dedicated `"Solar & Battery"` Tab (`energy` view):**
   - Displays **Solar PV output**, **Battery power & SoC**, **Grid exchange**, **Electrolyser demand**, and **Unallocated balance**.
   - In the built-in snapshot (`siteId: "H2-DEMO-01"`, schema `hanuai.energy-snapshot.v1`), the power supply adds up cleanly to feed the electrolyser:
     $$\text{Solar } (0.62\text{ MW}) + \text{Battery Discharge } (0.15\text{ MW}) + \text{Grid Import } (0.23\text{ MW}) = 1.00\text{ MW} = \text{Electrolyser AC Demand}$$
2. **JSON Data Exchange with the Solar Board:**
   - Includes **Download import example** (`HanuAI_Solar_Battery_Snapshot_Example.json`), **Import a Solar/Battery snapshot (.json)**, and **Export combined snapshot** (`HanuAI_Combined_Energy_Snapshot.json`) to match Solar/Battery supply against Hydrogen demand at a shared UTC timestamp.
3. **Direct Links to the Solar, CMMS & Helpdesk Tools:**
   - Links directly to `Solar Operations Dashboard`, `aeconet CMMS`, and `aeconet Helpdesk`.
4. **Identical `aeconet × HanuAI` Platform Design:**
   - Uses the same safety rule (read-only monitoring; physical plant shutdowns and controls stay outside the browser in local PLC/SIS hardware), the same **Acknowledge → Work Order → Crew Repair → Operator Verify** CMMS workflow, the same **AI Toolbox** philosophy (deterministic rules, human approval required), and the same **Helpdesk + Spare Parts** workflow.

### What Is Different From the Solar Dashboard?
Instead of monitoring **PV modules, strings, and solar inverters**, this dashboard monitors a **Hydrogen (`H₂`) Electrolyser Train** (`H₂ Demo Site · Container A · Train 01`)—covering water purification, rectifier power, electrolysis stack health, gas-liquid separation, gas drying/purification, compression/storage, valves, and hydrogen safety sensors.

---

## 2. What Is an Electrolyser? (Plain-English Explanation)

An **electrolyser** is a machine that splits **ultra-pure water (`H₂O`)** into **Hydrogen gas (`H₂`)** and **Oxygen (`O₂`)** using electricity:

$$\text{Electricity (from Solar / Battery / Grid)} + \text{Deionized Water} \longrightarrow \text{Hydrogen Gas (H}_2\text{)} + \text{Oxygen (O}_2\text{)}$$

In this prototype, the plant (`Train 01`, packaged in `HZA / HZB / HZC / HZJ` equipment blocks) takes **1.00 MW** of AC power (`850 kW` DC to the stack) and produces **18.0 kg/h of pure Hydrogen gas (`99.998%`)**.

---

## 3. Top Controls (Always Available)

1. **Review Level (`#role`):** Changes the summary perspective on the Overview screen without changing underlying plant data:
   - **Control room:** Live shift watchlist (outlet H₂ purity, header pressure, storage kg, unacknowledged alarms).
   - **Engineering:** Stack DC energy (`kWh/kg`), cell voltage spread (`mV`), AC-to-DC conversion/auxiliary losses (`kW`), and stack runtime (`h`).
   - **Management:** 24-hour production (`382 kg`), 24-hour AC use (`21.9 MWh`), 30-day availability (`98.4%`), and open work orders.
2. **Scenario Simulator (`#scenario`):** Lets you test 5 real-world situations (see Section 6 below).

---

## 4. All 7 Dashboard Sections Explained

| Tab | What It Is | What You Can Do There |
| :--- | :--- | :--- |
| **1. Overview** | The main shift & executive summary | View 6 KPIs (H₂ output `kg/h`, Plant load `MW AC`, Specific energy `kWh/kg`, Efficiency `% LHV`, Availability `%`, Active alarms), click any process stage, inspect 7h Shift / 24h Day trend chart, and jump to Alarms or AI findings. |
| **2. Process & controls** | Deep-dive into all 8 plant subsystems | Inspect every simulated sensor tag (`FIT`, `AIT`, `LIT`, `PT`, `TT`, `VC`, `EM`, `MFT`), switch flow units (`Nm³/h` vs `Ncm³/min`), request **Valve reviews** (`VR-*`), and mirror **Safety indications** (`ESD-01`, `GD-01`, `FAS-01`). |
| **3. Alarms & CMMS** | Maintenance & alarm workflow | Filter alarms (`All / Active / Unacknowledged`), acknowledge alarms, verify closed alarms after conditions return to normal, draft and progress Work Orders (`WO-001` through `Draft → Assigned → In progress → Completed → Verified`), track scheduled service intervals, and inspect workflow audit history. |
| **4. Solar & Battery** | Bridge to the Solar/Battery plant | Compare Solar PV + Battery + Grid supply against Electrolyser AC demand at a shared UTC timestamp; import/export `.json` energy snapshots. |
| **5. AI Toolbox** | Rule-based diagnostics & Knowledge Library | Read deterministic AI findings on **Stack efficiency**, **Gas quality & data confidence**, and **Water & balance of plant**; search 8 Knowledge Guides (`KB-01` to `KB-08`); view 5 embedded product/PEM stack reference photos; access `ISO 22734-1` and `NIST SP 800-82 Rev. 3` standards. |
| **6. Helpdesk** | Support case intake & handoff | Draft support cases (`HD-001`) linked to an asset, alarm, and channel (`App / Web / Telephone`), queue/resolve cases locally, and export JSON handoff files (`hanuai.helpdesk-case.v1`). |
| **7. Spare parts** | Parts stock, reservations & requisitions | Check stock for 7 key spares (`P-101` to `P-602`), reserve/release units locally, review warranty/fitment status, and draft purchase requisitions (`PR-001`). |

---

## 5. The 8 Plant Subsystems Inside "Process & controls"

The electrolyser is modeled step-by-step from water entering to hydrogen stored:

1. **Water treatment (`water`):** Cleans raw water (`280 L/h`, `360 µS/cm`) into ultra-pure Deionized (DI) water (`210 L/h`, `0.19 µS/cm`) stored in the DI tank (`73%`). Dirty water damages stack cells fast.
2. **Electrical & cooling (`power`):** Tracks Site AC meter (`EM-001: 1000 kW`), Rectifier DC output (`EM-005: 850 kW`, `2852 A`, `298 V`), Power Factor (`0.98`), and cooling loop (`31 °C`, `16.5 m³/h`).
3. **HZA · Electrolyser stack (`stack`):** The core unit splitting water. Tracks inlet/outlet temps (`51 °C → 59 °C`), H₂/O₂ pressures (`24.8 / 24.6 bar(g)`), mean cell voltage (`1.86 V/cell`), cell voltage spread (`28 mV`), stack H₂ flow (`18.5 kg/h`), and runtime (`2,180 h`).
4. **HZB · Gas–liquid separation (`separation`):** Separates water droplets from the generated H₂ (`99.930% vol`, `480 ppmv O₂`) and monitors safety crossover (`0.06% H₂ in O₂`).
5. **HZC · Gas purification (`gas`):** Dries and purifies H₂ to fuel-cell/industrial grade (`99.998% vol` purity, `5 ppmv` residual O₂, `-64 °C` pressure dew point, `18.0 kg/h` product flow / `200.3 Nm³/h`).
6. **Compression & storage (`storage`):** Compresses H₂ (`149.2 bar(g)`) into storage tanks (`144.2 bar(g)`, `232 kg` stored) and meters outgoing dispatch (`10.2 kg/h`).
7. **Valve supervision (`valves`):** Compares PLC command echo vs. physical feedback on `XV-101`, `PCV-502`, `XV-603`, `XV-604` (e.g., `46%` command vs `45%` feedback) and lets reviewers log `VR-*` valve checks.
8. **Safety indications (`safety`):** Read-only mirror of Emergency Shutdown (`ESD-01`), H₂ gas detectors (`GD-01`), Fire panel (`FAS-01`), Cabinet fan (`FAN-01`), and Pressure relief (`PRD-01`).

---

## 6. How Efficiency & Fault Scenarios Work (5 Built-In Scenarios)

The dashboard computes plant efficiency using the U.S. DOE Hydrogen Lower Heating Value (**LHV = 33.3 kWh/kg**):
* **Plant Specific Energy** = $\frac{\text{Site AC kW}}{\text{Product H}_2\text{ kg/h}}$ (Lower `kWh/kg` is better)
* **Plant Energy Efficiency** = $100 \times \frac{33.3 \times \text{kg/h}}{\text{Site AC kW}}$

| Scenario | Triggered Alarm | What Changes in Telemetry | Real-Life Meaning |
| :--- | :--- | :--- | :--- |
| **1. Baseline** | `A-011` (Advisory: Rectifier cooling inspection) | `1,000 kW` AC → `18.0 kg/h` H₂ (**55.56 kWh/kg**, **59.9% LHV**), Purity `99.998%`, DI `0.19 µS/cm`, Spread `28 mV`. | Healthy baseline operation. |
| **2. Purification drift** | `A-201` (High: Purifier outlet quality deviation) | Purity drops to `99.970%`, residual O₂ jumps `5 → 170 ppmv`, dew point worsens `-64 → -43 °C`, H₂ drops to `17.2 kg/h`. | Dryer/purifier isn't removing oxygen or moisture properly; product gas may fail quality spec. |
| **3. Water quality drift** | `A-104` (Medium: DI conductivity drift) | DI water conductivity spikes `0.19 → 1.23 µS/cm`; feed flow drops `210 → 187 L/h`. | Polishing resin/water treatment is degrading; must be serviced before it fouls the stack. |
| **4. Stack efficiency drift** | `A-318` (Medium: Stack specific energy deviation) | Power rises `1,000 → 1,050 kW` AC (`850 → 900 kW` DC), yet output drops `18 → 17 kg/h` (**61.76 kWh/kg**, **53.9% LHV**); cell voltage jumps `1.86 → 1.99 V/cell`; cell spread jumps `28 → 69 mV`. | Classic stack degradation: burning *more* electricity to make *less* hydrogen, with uneven cells. |
| **5. Analyzer data loss** | `A-206` (High: Outlet analyzer telemetry unavailable) | `AIT-503`, `AIT-504`, `AIT-505`, `FIT-506` become `null` (`Unavailable`, frozen at `12:41 UTC`). | Blind spot on gas quality—looks like a comms/instrument drop, so operator escalates immediately. |

---

## 7. Real-Life Example: Solar + Battery + Electrolyser Working Together

Imagine a hybrid site (`H2-DEMO-01`) at **13:00 UTC**:
1. **Energy Check (`Solar & Battery` tab):** The solar park is generating **0.62 MW**, the battery is discharging **0.15 MW** (`64% SoC`), and the grid supplies the remaining **0.23 MW** so the electrolyser runs smoothly at **1.00 MW** (`0.00 MW` unallocated balance).
2. **Fault Appears (`Stack efficiency drift` scenario):** The electrolyser starts pulling **1.05 MW** but H₂ output drops to **17 kg/h**, and cell voltage spread jumps from `28 mV` to `69 mV`. Alarm **`A-318`** fires.
3. **Engineering & AI Review:** Switching to **Engineering** role shows DC energy degraded from `45.95` to `51.43 kWh/kg`. In **AI Toolbox**, the deterministic rule recommends a matched-load comparison and checking `KB-01`.
4. **CMMS & Spares:** Staff acknowledge `A-318`, draft work order **`WO-001`**, reserve **`P-301` (Cell voltage monitoring harness)** in **Spare parts**, or export a Helpdesk case **`HD-001`** to inspect the stack.
5. **Verified Closure:** Only after the crew completes the inspection and an independent reviewer verifies restored performance does `WO-001` move to **Verified**.
