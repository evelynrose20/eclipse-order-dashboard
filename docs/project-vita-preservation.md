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
