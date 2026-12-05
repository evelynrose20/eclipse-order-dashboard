# Project VITA I — Eternal Preservation

**Hydra · RNA — Research & Alchemy**  
**Classification:** Household research / biological preservation  
**Result:** A certified blueprint for sealed preservation tanks that can hold both chamber fluids without spoilage.

## Research premise

Both biological sample types ordinarily expire 72 hours after collection, even after they reach Household Workshop stores. VITA I tests whether a sealed vessel with moonstone resonance and alchemical stabilization can stop deterioration in a protected environment. This is supernatural worldbuilding, not a real biological preservation method.

## Three research phases

| Phase | Minimum time | Required material contributions | RNA objectives |
| --- | --- | --- | --- |
| I — Biological baseline | 0 days | 1 upper-fluid unit, 1 secondary-fluid unit | Analyze fresh samples; document spoilage; demonstrate an experimental medium |
| II — Sealed vessel prototype | 1 day | 2 moonstone fragments, 2 veiled essences | Design vessel; study resonance and stabilizers; complete a prototype integrity test |
| III — House certification | 1 day | 3 iron ingots | Document procedures; witness a long-term storage trial; submit to RNA approval |

RNA starts the research using **RNA → Project VITA → Begin Project VITA I**, which creates a normal RNA project. Research members supply materials in the VITA panel and perform phase objectives in the RNA project dossier. Rolled objectives can fail and require another attempt the following day. Time, recorded objectives, **and** material contributions are required to advance.

The final research dossier goes through the existing RNA reviewer approval process. After approval, certification is permanent even if the project record is archived.

## Construction after certification

Each tank costs:
- **8 iron ingots**
- **4 moonstone fragments**
- **3 veiled essences**

Every completed tank has **25.0 fluid units of capacity**, shared between both material types. Construct additional tanks to expand capacity; they are not free or unlimited.

Construction is Domina-admin-only. RNA researchers can operate the tank transfers after certification.

## Storage mechanics

- **Sources:** Fresh fluid from either chamber reservoir, a chamber batch tank, or unexpired shared Workshop stock.
- **Original 72-hour clock:** Unchanged until the sample is sealed. Expired fluid cannot be preserved.
- **Sealed tanks:** Contents have **no expiry**, even if stored for years. Inventory is persisted per tank and by material; compatible fractions are combined.
- **Withdrawal:** Releases whole units into ordinary Workshop storage, with a **new 72-hour deadline** from withdrawal. Sealed content is not automatically added to craftable stock.
- **Tracking:** Every research contribution, tank construction, preservation transfer and withdrawal is recorded. Existing Workshop quantity, expiry, and ledger checks remain authoritative.

## RP hooks

1. The first pair of samples yields inconsistent decay readings; researchers must decide whether sample handling or supernatural contamination is responsible.
2. The prototype vessel seals successfully but loses stability during the resonance trial. RNA must document a fix.
3. The final witnessing session includes a competing interpretation of the results before the research can be approved.

These events are suggestions. Actual research progress is managed by the RNA project system, not automatically awarded by the narrative.

## Deployment

Pull `main`, run `npm run setup:local` to apply migrations `196_vita_fluid_spoilage.sql`, `197_vita_preservation_tanks.sql`, and `198_vita_research_materials.sql`, restart the API, and rebuild the frontend.

## VITA II — Expanded Preservation

This second RNA project is **seeded automatically** into the research registry, using the existing RNA project workflow and its approvals. Research materials are contributed in the VITA tab and consumed from shared Workshop inventory. RNA must also complete its objectives and minimum durations.

| Phase | Duration | Material contributions | RP focus |
| --- | --- | --- | --- |
| I — Reinforcement schematics | 0 days | 3 iron ingots, 2 moonstone fragments | Evaluate the original 25-unit vessel and design its structure |
| II — Alchemical capacity trial | 1 day | 3 veiled essences, 4 iron ingots | Reinforcement, resonance, and capacity tests |
| III — Certified expansion module | 1 day | 3 moonstone fragments, 2 veiled essences | Demonstrate expanded storage and certify the design |

After RNA approval, Domina administrators can purchase +25-unit expansion modules for each existing tank. Each module costs **5 iron ingots, 3 moonstone fragments, and 2 veiled essences**. Four upgrades are available per tank:

| Upgrade level | Tank capacity |
| --- | ---: |
| 0 | 25.0 units |
| 1 | 50.0 units |
| 2 | 75.0 units |
| 3 | 100.0 units |
| 4 | 125.0 units |

These modules increase capacity only. They do not change spoilage behavior, which remains stopped entirely while a sample is properly sealed.

## VITA III — Chamber Optimization

This additional seeded RNA research project replaces the old staff-adjusted production enhancement selectors. It does **not** automate character permissions or change the chamber's stimulation meter.

| Phase | Duration | Material contributions | RP focus |
| --- | --- | --- | --- |
| I — Baseline output survey | 0 days | 1 unit of each chamber fluid | Measure voluntary baseline output and identify calibration losses |
| II — Equipment calibration trial | 1 day | 4 wild herbs, 3 veiled essences | Build and test a fictional equipment-calibration prototype |
| III — Opt-in upgrade certification | 1 day | 3 moonstone fragments, 5 iron ingots | Approve calibration safeguards and installation procedures |

After RNA certification, the administrator can purchase **one tier at a time** for a participating character and a selected assembly, at a cost of **2 iron ingots, 2 moonstone fragments, and 2 veiled essences per tier**. The previous production tiers, up to tier 4, are retained for existing characters, but no longer directly editable.

The player's **Allow chamber seating** permission remains separate and fully revocable. If that permission is turned off, the character cannot receive additional equipment upgrades. Existing daily capacity and anatomy availability rules still apply, and an unavailable assembly cannot produce output.

The two new projects are created by the Project VITA page when an authorized RNA member first visits it. Their default owners are the currently active Domina account if present, otherwise the seeding researcher. The owner can use the existing RNA collaboration tools to assign team members.

**Deploy migration:** `199_vita_expansion_research.sql`, via `npm run setup:local` after the previous Project VITA migrations.

## VITA IV — Biological Fractionation

The following refinement features remain **invisible and inaccessible before RNA certifies VITA IV**. A direct API request to the locked laboratory is rejected. Only the research dossier exists before unlocking.

**Research phases and consumed materials:**

| Phase | Duration | Contributed materials | RP requirements |
| --- | --- | --- | --- |
| I — Sample composition | 0 days | 2 upper fluid, 3 wild herbs | Sample identities, observations, composition study |
| II — Apparatus construction | 1 day | 5 iron ingots, 3 moonstone fragments, 2 veiled essences | Blueprint design, separation simulation, preliminary trial |
| III — RNA validation | 1 day | 2 upper fluid, 3 veiled essences | Controlled output demonstration and certified procedure |

After certification, Domina can construct the **Refinement Apparatus** from 10 iron ingots, 6 moonstone fragments, and 5 veiled essences. Each of three apparatus upgrades costs 5 iron ingots, 3 moonstone fragments, and 3 veiled essences, reducing processing duration by 15 percentage points per level (minimum 30 seconds). It does not increase character collection allowances.

**Upper recipes:** Nutrient Separation, Protein Isolation, Immune Concentration, Oligosaccharide Drying. Each recipe consumes 4–5 input units and a reagent, and yields one or two material types.

## VITA V — Reproductive Biochemistry

This is a separate seeded RNA project, required to unlock the specialist secondary-fluid refinement recipes.

| Phase | Duration | Contributed materials | RP requirements |
| --- | --- | --- | --- |
| I — Sample classification | 0 days | 2 secondary fluid, 3 wild herbs | Classification, source documentation and sample privacy |
| II — Separate processing lines | 1 day | 4 moonstone, 3 veiled essences | Parallel processing tests, strict category separation |
| III — Specialist validation | 1 day | 2 secondary fluid, 4 iron ingots | Certification of special outputs and labeling |

**Cervicovaginal-category recipes:** Mucin Isolation, Organic Acid Separation, Cellular Sample Isolation, Protective Protein Recovery.

**Seminal-category recipes:** Saccharide Isolation, Enzyme Isolation, Mineral Reduction, Genetic Sample Isolation.

Secondary-fluid lots tagged `mixed`, `other`, or `unclassified` are **not eligible** for the specialized category recipes. The source classification is carried from the original collection through batch transfer, preserved storage, and Workshop lots.

## Laboratory workflow

1. Enter RNA → Refinement Lab **after VITA IV is approved**. The tab and API are locked before approval.
2. Construct the apparatus from Workshop resources, then choose an unlocked recipe.
3. Select a **fresh compatible** source: live chamber reservoir, fresh batch, VITA-preserved lot or a classified Workshop lot.
4. The backend deducts the actual sample and reagent **once**, inside a database transaction, and starts a timed processing job.
5. The frontend illustrates the active process with smooth source draining, animated liquid pipes, rising output vessels, or falling dry particles. This visual progress represents the running job and does not credit stock early.
6. When the job's completion time is reached, the API resolves it transactionally and places the products into distinct output tanks. The job cannot complete twice.
7. Transfer the resulting **whole output units** into Household Workshop inventory when needed. Crafting consumes the transferred stock as normal.

The Refinement Lab handles one processing job at a time. Input material types, material quantities, reagent stock, and research unlocks are validated on the server. Sources that have spoiled, have insufficient stock or carry an incompatible classification are rejected.

## Seeded downstream Workshop recipes

- **VITA Culture Medium:** 2 Nutrient Fraction + 1 Oligosaccharide Powder + 2 Wild Herbs
- **VITA Preservation Gel:** 2 Protein Concentrate + 1 Mucin Concentrate + 1 Veiled Essence
- **VITA Infirmary Serum:** 1 Immune Fraction + 1 Protective Protein Fraction + 1 Moonstone
- **VITA Botanical Reagent:** 1 Organic Acid Fraction + 1 Saccharide Fraction + 1 Duskbloom
- **VITA Research Vials:** 1 Cellular Sample + 1 Iron Ingot
- **VITA Compatibility Kit:** 1 Genetic Sample + 1 Enzyme Fraction + 1 Moonstone

The Workshop only shows and allows recipes/materials after the required research branch is certified. VITA IV makes the initial upper-branch materials and Culture Medium available; VITA V exposes the specialist lower-branch ingredients and the recipes that use them.

**Migration:** `200_vita_refinement_lab.sql`. Run `npm run setup:local` and restart the API and frontend. Production ratios and biological benefits are **fictional game mechanics**, not real extraction guidance.

## VITA VI — Applied Alchemy (seeded; requires RNA approval)

This branch expands VITA's component fractions into fictional medicines, medical supplies, horticulture, and faction trade. Its items and services remain **hidden until the required research certifications**. No real-world clinical efficacy is implied.

| Research phase | Workshop contribution | RP objective |
| --- | --- | --- |
| I — Ingredient studies | 2 Nutrient Fractions, 1 Immune Fraction, 3 Wild Herbs | Study stability, document possible fictional adverse effects, select formulations |
| II — Controlled formulation trials | 2 Protein Concentrates, 2 Oligosaccharide Powders, 3 Moonstone | Record alchemical trial results, packaging, and sample quality |
| III — Commercial authorization | 2 VITA Culture Medium, 3 Veiled Essence, 4 Iron Ingots | Approve traceability, market labeling, and buyer disclosure |

The normal RNA project workflow, minimum chapter durations, dice investigations, contributions, and final approval still apply. Completing VITA VI enables the extended Workshop recipes, treatment items, and **completed-product** trade contracts. VITA V remains necessary for specialist recipes derived from the secondary sample branches.

### Seeded Workshop crafting tree

**Experimental medicines:** VITA Restorative Tonic (Nutrient Fraction, Protein Concentrate, Wild Herbs); VITA Nutrient Draught (Nutrient Fraction, Oligosaccharide Powder, Culture Medium); VITA Dermal Dressing (Mucin Concentrate, Protein Concentrate, Silverleaf); VITA Protective Serum (Immune Fraction, Protective Protein Fraction, Moonstone); VITA Regeneration Balm (Protein Concentrate, Enzyme Fraction, Veiled Essence).

**Research and Garden supplies:** VITA Quarantine Vials (Preservation Gel, residue, Iron); VITA Garden Culture (Oligosaccharide, nutrient fraction, Duskbloom); VITA Root Treatment (Reclaimed Medium, Organic Acid, Silverleaf); VITA Bio-Catalyst (Mineral Fraction, enzyme, Moonstone).

**Recycling:** Each processing job also produces one Inert Biological Residue. Three residue plus two Wild Herbs can become two units of Reclaimed Culture Medium. Residue cannot be sold as a medical treatment.

All outputs are added as **seeded Workshop recipes** with real ingredient costs and the existing Alchemy Laboratory and character crafting quality mechanics. Material supply never comes from the seed automatically.

### Refinery grades and materials

Refinement batches earn **Normal, Fine, Superior or Exceptional** material grades. The three purchased refinery levels improve the chance of better output. The laboratory tracks grade-by-grade stocks and lets RNA transfer a specified grade to Workshop, where the existing quality inventory ledger persists it. Existing completed stock is initially classified Normal during migration.

### Garden integration

After VITA VI is certified, the Garden panel exposes the following real stock-consuming treatments:

| VITA product | Growth gain | Health gain |
| --- | ---: | ---: |
| Reclaimed Culture Medium | up to +3 | up to +3 |
| VITA Garden Culture | up to +8 | up to +5 |
| VITA Root Treatment | up to +4 | up to +10 |

One treatment per planted bed per UTC day, recorded in a durable database table. Gains cannot exceed 100%. A character must meet the existing Workshop participation requirements. Ordinary daily tending remains independent.

### Sales and morally grey RP

Finished VITA medicines, research kits and botanical compounds become eligible for **existing Commerce → faction trade contracts** only when VITA VI (plus VITA V for specialist goods) is certified. Auto-demand is generated from actual trade-enabled NPC factions already present in the world; no fictional faction is automatically invented and no inventory or gil is conjured. Buyers offer small shipment contracts priced in gil, and completed deliveries use the existing revenue, front-sharing, reputation and trade ledger logic.

Raw biological samples, unprocessed fluids, genetic samples, powders, and residue are **not sellable VITA goods**. The seller can operate from a moral-grey household, but the contracts identify goods as experimental rather than promising real-world medical results.

**Deploy migrations 201–203:** run `npm run setup:local`, restart the API, and rebuild the React frontend. Research records are seeded automatically when an authorized member opens Extraction Chamber → VITA Research. Buyer demand appears after authorization, as the regular merchant exchange runs or when Commerce is visited.

## Project VITA VII — Controlled Production

Hydra's seven-chapter research chronicle now includes **Controlled Production**. This is a full-scale, research-gated manufacturing extension built on the established RNA, Workshop, refinery quality and Commerce systems. **VITA VI must be approved before the VITA VII research dossier can be started.** The Manufacturing tab remains hidden until VITA VII is approved. Specialist dermal, botanical and serum production also requires VITA V.

| Research phase | Research materials | Roleplay objectives |
| --- | --- | --- |
| I — Production architecture | 2 Protein Concentrate, 2 Culture Medium, 3 Iron Ingots | Design component, formulation, and filling workflows |
| II — Inspection protocols | 2 Immune Fraction, 3 Moonstone, 2 Veiled Essence | Develop QC and rejected-stock management |
| III — Commercial validation | 1 Restorative Tonic, 2 Quarantine Vials, 4 Iron Ingots | Witness a fully packaged test batch and authorize trade |

### Production lines (each is an actual crafting sequence)

The new **Extraction Chamber → Manufacturing** tab has a five-stage visual board: **Components → Formulation → Filling → Packaging → Inspection**. Players choose a crafting character and can perform individual component crafts from the production line. All crafts use the existing Workshop inventory and its character eligibility, profession, research, station, and quality checks; crafting materials are never minted by opening the view.

- **Premium Tonic Consignment:** prepare Serum Base + Nutrient Matrix + Sealed Vials → Tonic Blend → Filled Tonic → Packed Tonic → inspect to release Certified Tonic Consignment.
- **Protective Dressing Consignment:** prepare Barrier Substrate + Serum Base + Dressing Wrap → Dermal Blend → Filled Dressing → Packed Dressing → inspect to release Certified Dressing Consignment.
- **Botanical Consignment:** prepare Root Matrix + Nutrient Matrix + Cultivation Canister → Garden Blend → Filled Garden Batch → Packed Garden Batch → inspect to release Certified Garden Consignment.
- **Specialist Serum Consignment:** prepare Serum Base + Sealed Vials → Serum Blend → Filled Serum → Packed Serum → inspect to release Certified Serum Consignment.

Twenty-one distinct crafting recipes support these lines, including two shared production-supply crafts: Assay Reagent and Rejected Packaging Recovery. Reusing intermediate components across branches provides ongoing reasons to request raw material gathering and stage-specific teamwork.

### Quality inspection and sale eligibility

Quality inspection is a distinct authenticated action, not a decorative button. The player chooses a **character they own**, one available packed material grade, and 1–20 units. The server locks and consumes the chosen packed stock and one Assay Reagent per unit. A fictional chance determined by its crafting quality (Normal 76%, Fine 85%, Superior 92%, Exceptional 97%, Masterwork 100%) decides the entire inspected lot.

- Approved lots become **certified premium goods**, preserving their crafting grade in shared Workshop stock. They may enter established Commerce faction sale contracts after research approval.
- Failed lots become **Rejected Stock**, with a real inspection record. Three rejects and Wild Herbs may be reclaimed into low-grade Garden medium using a Workshop recipe.
- Packed-but-uninspected goods, unfinished blends, empty vials, raw fluids and genetic samples do **not** become sellable premium consignments.
- The inspection history records the inspector, original grade, number of units, result and released amount.
- All inputs and outputs are applied inside a database transaction, preventing repeated credits on refreshes or API retry failures.

The four premium consignments are fictional alchemical goods for RP and do not imply real medication efficacy or pharmaceutical manufacturing practices. Sale prices and buyers remain generated by Hydra's existing Commerce contracts and legitimate trade-enabled NPC factions.

### Deployment

Run `npm run setup:local` to apply `205_vita_controlled_production.sql`, restart the API, rebuild frontend, and refresh the dashboard. No inventory is preloaded; seeding creates projects, recipes, output catalog entries, and quality-control definitions only.
