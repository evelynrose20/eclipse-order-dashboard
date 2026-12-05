---
tags: [industry, workshop, construction, guide]
---
# Industry, project sites, production and FC Workshop

**UI:** World Administration → Industry & Projects; facility attachment/editor, templates and construction projects; separate FC Workshop pages.

A **mapped industrial location** (farm, mine, factory etc.) and a **facility** attached to it are related but not identical. Templates determine what a facility can produce and what its inputs, byproducts, workers, environmental protection and operational costs are. An industrial facility may exist before its mapped location is usable; a destroyed or abandoned map state can block production.

**Production cycle:** a facility needs a valid location, supported faction control, available input stock, sufficient workforce, local utilities/fuel and—where configured—a working settlement grid. Output is recorded in its facility's **City Builder stock**, not automatically granted to the FC Workshop. Facilities can have site-specific material reservations, and transport to other facilities/warehouses is a separate accounted step.

**Construction and restoration:** starting a project creates a durable requirement rather than instantly upgrading. Materials must come from the project's specified supply ledger; funded work advances with its appropriate cycle. A completed industrial restoration can move a destroyed/abandoned associated settlement toward **Rebuilding**, but does not automatically complete every other building or set the whole settlement Secure.

**Separate stock pools:**
- **World Industry facility stock:** real goods physically recorded at a farm/factory/depot.
- **Warehouse stock:** goods that actually arrived at a warehouse.
- **FC Workshop shared stock:** player crafting materials, subject to reservation and transfer rules.
- **Civilian inventory:** settlement provisions counted for resident needs.
- **Project commitments:** ingredients already debited/reserved for a specific job.

If the picker shows both FC and City Builder item catalogs, that does **not** merge their inventories.

**FC Workshop:** crafts from defined recipes, character inventory and shared/reserved stock. Construction & Restoration's separate long-form campaign projects can consume materials over stages; don't assume they are the same as automatic industry rebuilding.

**Code:** `IndustrySitesPanel.jsx`, `IndustryTemplateEditor.jsx`, `ConstructionProjects.jsx`, `Workshop.jsx`, `world-industry.js`, `world-industry-engine.js`, `construction.js`, `crafting.js`. Existing design references: [[P3-INDUSTRY]], [[01-SETTLEMENT-REBUILDING]].


### Doman expedition routes

Eighteen additional Doman-inspired gathering routes unlock at combat levels 1–20 and existing crafting profession levels 1–16. The expedition register shows both requirements, supports danger and availability filters, search and six routes per page. Regional materials feed twenty Doman refinement recipes and five basic training-component recipes. Danger increases encounter probability; regional encounters are selected from each route's own scenario pool. Combat level improves attack and evasion up to a five-point bonus. Existing expedition limit and shared stores remain unchanged. Staff can edit a zone's profession requirement. Regional site names and materials are Hydra RP additions, not a canonical location catalogue.


Doman expeditions include fifteen seeded regional encounters: six additional peaceful conversations or discoveries, four additional combat encounters, and the original five regional scenes. Peaceful encounters resolve with a short narrative and a small reward of the chosen gathering material. Combat uses the existing encounter rules. The expedition scenario editor has been retired; historical scenario records remain intact. The separate scripted Encounter Studio for custom story campaigns is unchanged.
