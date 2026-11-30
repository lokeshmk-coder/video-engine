# OFFPAGE FILES 001 — How Electricity Reaches Your Home: research and claim check

Checked 2026-11-17 against the approved, locked script (`offpage/episodes/files/001-how-electricity-reaches-your-home/script.md`, sha256 `84440c20…14546`). The script is not changed by this check. Each claim is marked **Verified**, **Verified (note)** where a nuance is worth knowing, or **Problem**. No claim was marked Problem.

## Narrated claims

| # | Line | Claim | Status | Basis |
|---|---|---|---|---|
| 1 | L1 | Billions of people use electricity daily | Verified | *Tracking SDG7: The Energy Progress Report* (IEA, IRENA, UN, World Bank, WHO; 2025 edition): roughly nine in ten of the world's ~8 billion people have electricity access (fewer than 700 million without), so "billions" daily is safe. |
| 2 | L8 | Generation by burning fuels for heat, by water through turbines, by wind turning blades, and by solar panels converting sunlight directly into electricity | Verified | Standard engineering description (thermal steam/gas cycles, hydro turbines, wind turbines, photovoltaic effect). U.S. EIA, "Electricity explained: how electricity is generated". |
| 3 | L12 | Voltage is increased with transformers before long-distance transmission | Verified | Step-up transformers at power stations. U.S. EIA, "Electricity explained: delivery to consumers". |
| 4 | L14 | Same power at higher voltage means lower current; lower current reduces heat lost in lines | Verified | P = V·I, so for the same P a higher V gives a lower I; resistive line loss is I²R. The script's "generally" is appropriate (losses also depend on other factors). |
| 5 | L16 | Towers carry lines overland, underground cables through cities, submarine interconnectors link systems across water | Verified | Examples: NorNed (Norway–Netherlands, HVDC subsea), IFA (France–Great Britain). |
| 6 | L18 | The grid is an interconnected network linking generators, substations and demand centres | Verified | Standard definition (e.g. ENTSO-E, U.S. EIA). |
| 7 | L19–L20 | Substations reduce voltage near towns; distribution transformers reduce it further before buildings | Verified | U.S. EIA, "delivery to consumers". |
| 8 | L21 | Service connection, meter, panel, home wiring | Verified (note) | The order and equipment vary by country; the on-screen note says "SIMPLIFIED · ARRANGEMENTS VARY BY COUNTRY". |
| 9 | L26 | The grid must continuously balance supply and demand | Verified | ENTSO-E and NERC operating principles (frequency containment, balancing). |
| 10 | L27 | Frequency is a key signal in AC systems; many large grids run at a nominal 50 or 60 Hz | Verified | 50 Hz in India and Continental Europe; 60 Hz in North America (Japan uses both). The on-screen dial reading is labelled illustrative. |
| 11 | L28 | Control rooms monitor, coordinate generators, manage reserves, respond | Verified | Role of transmission system operators and load despatch centres. |
| 12 | L29 | Grid Controller of India operates the National Load Despatch Centre and five Regional Load Despatch Centres | Verified | Grid Controller of India Ltd (Grid-India), formerly POSOCO, renamed by the Ministry of Power in November 2022, operates NLDC and five RLDCs: Northern, Western, Southern, Eastern and North-Eastern. Sources: Wikipedia "Power System Operation Corporation"; Zee News, "Centre renames Power System Operation Corporation as Grid Controller of India" (Nov 2022); Grid-India, *Evolution and Institutional Building of Load Despatch Centres in India* (grid-india.in, 2022). Grid-India's own About page is JavaScript-rendered and could not be quoted automatically. **Before publication, confirm the wording on grid-india.in by hand.** |
| 13 | L33 | 28 April 2025: Spain and Portugal had a major blackout | Verified | ENTSO-E: "On 28 April 2025, at 12:33 CEST", continental Spain and Portugal experienced a total blackout; a small area of south-west France near the border was briefly affected. entsoe.eu/publications/blackout/28-april-2025-iberian-blackout/ |
| 14 | L34 | The final investigation by Europe's transmission-system operators found multiple interacting factors | Verified (note) | ENTSO-E Expert Panel, *Final Report on the Grid Incident in Spain and Portugal on 28 April 2025*, published 20 March 2026; press release: the blackout "resulted from a combination of many interacting factors". Note: ENTSO-E is the association of Europe's TSOs; the Expert Panel (49 members, set up 12 May 2025 under SO GL Art. 15(5)) also included representatives of ACER and national regulators. "By Europe's transmission-system operators" is a fair short form. |
| 15 | L35 | Oscillations, voltage-control problems, rapid reductions in generation and cascading generator disconnections all played a role | Verified | ENTSO-E final report factors: "oscillations", "gaps in voltage and reactive power control", "rapid output reductions and generator disconnections in Spain", leading to "fast voltage increases and cascading generation disconnections". |
| 16 | L37 | A chain of problems spreading through the system | Verified | As 15 (cascading disconnections). |
| 17 | L41 | Protection isolates faults; alternative routes; operators coordinate generation, reserves, restoration | Verified | Standard protection and operation practice (N-1 security, protection relays and breakers). |
| 18 | L42 | Black start: restarting with units able to start without an external electricity supply | Verified | ENTSO-E Network Code on Emergency and Restoration (Regulation (EU) 2017/2196) and NERC definitions of black-start capability. On screen: "E.G. HYDRO OR GAS UNITS WITH THEIR OWN START-UP SUPPLY". |

## On-screen labels added in production (not narrated)

| Label | Basis |
|---|---|
| "TENS OF kV" (generator) → "HUNDREDS OF kV" (transmission) | Typical generator terminal voltages are about 10–30 kV; transmission is typically 110–765 kV (India: 220, 400, 765 kV). Labelled "TYPICAL ORDERS OF MAGNITUDE · VALUES VARY BY COUNTRY AND GRID". |
| "POWER = VOLTAGE × CURRENT", "HEAT LOSS ∝ CURRENT² × RESISTANCE" | Basic circuit physics; labelled "SIMPLIFIED". |
| "28 APRIL 2025 · 12:33 CEST" | ENTSO-E (above). |
| ENTSO-E report card: "FINAL REPORT", "Grid incident in Spain and Portugal on 28 April 2025", "PUBLISHED 20 MARCH 2026" | ENTSO-E blackout page and press release of 20 March 2026. The card is a drawn illustration, not a reproduction of the report cover. |
| Five regions: NORTHERN, WESTERN, SOUTHERN, EASTERN, NORTH-EASTERN around NLDC | Grid-India (above). Drawn as a schematic, not a map, so no borders are depicted. |
| "50 Hz IN INDIA AND EUROPE, 60 Hz IN NORTH AMERICA" | Standard. |
| Iberia map: cities switching off; Toulouse and south-west France staying lit | ENTSO-E: total blackout in continental Spain and Portugal; rest of Europe without significant disturbance. Map: Natural Earth 1:110m land (public domain), via world-atlas 2.0.2. City dots are approximate positions, illustrative. |

## Visual honesty notes

- The demand curve, frequency reading, network graphs, cascade and black-start sequences are **illustrative** and labelled so.
- No licensed footage of a real grid control room was available; the control room is a drawn illustration, labelled "ILLUSTRATION".
- Footage is generic stock (Pexels) and does not depict the specific places or events named in the narration (for example, no footage claims to show Spain on 28 April 2025).

## Sources

- ENTSO-E, 28 April 2025 Iberian blackout page (last updated 20 March 2026): https://www.entsoe.eu/publications/blackout/28-april-2025-iberian-blackout/
- ENTSO-E press release, 20 March 2026, "ENTSO-E Publishes Expert Panel Final Report on 28 April 2025 Blackout in Spain and Portugal": https://www.entsoe.eu/news/2026/03/20/entso-e-publishes-expert-panel-final-report-on-28-april-2025-blackout-in-spain-and-portugal/
- Coverage of the final report: pv magazine (23 Mar 2026) https://www.pv-magazine.com/2026/03/23/entso-e-report-finds-systemic-failures-behind-2025-iberian-blackout/ ; GO15 https://www.go15.org/2026/03/23/entso-e-releases-expert-panels-final-report-on-the-28-april-2025-iberian-incident/
- Grid-India / POSOCO: https://en.wikipedia.org/wiki/Power_System_Operation_Corporation ; https://zeenews.india.com/companies/centre-renames-power-system-operation-corporation-as-grid-controller-of-india-2535512.html ; https://grid-india.in/wp-content/uploads/2022/07/Evolution_and_Institutional_Building_of_Load_Despatch_Centres_in_India.pdf
- U.S. EIA, "Electricity explained": https://www.eia.gov/energyexplained/electricity/
- Regulation (EU) 2017/2196 (Emergency and Restoration network code): https://eur-lex.europa.eu/eli/reg/2017/2196/oj
- IEA et al., *Tracking SDG7* (2025): https://trackingsdg7.esmap.org/
