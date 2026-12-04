# Hydra Dashboard — Mandatory UI/UX Design Rules

**Status:** Required for all future frontend work  
**Applies to:** The authenticated Hydra dashboard, including World Administration, Industry & Projects, maps, diplomacy, settlement management, military systems, economy, crafting, and staff tools.  
**Reference implementation:** `src/imperial-theme.css`, `src/world-administration.css`, `src/world-industry.css`, `src/portal-controls.css`, `src/order-navigation.css`.  
**Anti-reference:** The original `src/military-installations.css` purple-panel treatment is **not** a visual precedent.  
**Design direction:** An immersive **Hydra Doman vampire-house gothic interface** that is polished, readable, responsive, and rooted in aristocratic family heraldry, shadowed stone, candlelight, and restrained gold. Functional strategy tools remain dense and usable without looking like Garlean military administration.

> **Primary rule:** New functionality must look native to the EXISTING dashboard. Match the surrounding section before designing any new components. No independent visual rebrands.

## 1. What the site should feel like

- A coherent dark **black, deep red, charcoal and warm ivory** family command interface, with restrained **red**, **restrained antique gold**, and pale neutral accents; use existing design tokens and local styles.
- A vampire-house record room and private noble estate. Dense strategic tools can retain their utility, but their visual language must evoke gothic archives, ancestral heraldry, pointed arches, dark wood, stone and candlelight; **not** Garlean industrial command, generic SaaS analytics, or a purple fantasy RPG.
- Elegant but functional: data-rich, purposeful, grounded in the existing map and simulation. Show real states, inventories, ownership, capabilities, production, and consequences.
- Real UI text for Order personnel or players. No developer notes, schema names, migration messages, architectural explanations, “fictional” disclaimers, or implementation commentary visible on gameplay screens.
- Visual continuity is more important than making an isolated new panel “beautiful” on its own.

## 2. Colors and themes — mandatory

Use the shared Hydra theme in `src/imperial-theme.css` (historical filename retained for compatibility), not new arbitrary palettes. Hydra values to follow:

| Purpose | Existing reference |
|---|---|
| Main page / application background | `#080808`, `#111012`, `#090909` |
| World Administration panel background | `#171214`, `#211316`, `#100e0f` |
| Input / inset surfaces | `#0e0c0d`, `#211316` |
| Borders / dividers | `#563137`, `#60313a`, `#69343d` |
| Primary text | `#f0e5dc`, `#d5c9c9` |
| Muted labels | `#b6a4ad`, `#b9a8ad` |
| Brass / gold emphasis | `#c6a16a`, `#dfc4a5`, `#f0e7e1` |
| Imperial scarlet / danger | `#a52535`, `#b72c3e`, `#d34150` |
| Operational / success state | existing muted green (`#a9dfc3`) |

Rules:
1. **No neon purple or violet page/panel palette** for new work; black and red are Hydra's primary colors; gold is a limited accent. The purple Military Installations panel was a visual regression.
2. Keep sidebar, page headings, tabs, panels, forms, badges, overlays, and buttons within one coherent visual system.
3. Accent colors have meaning: brass for active/selected/important; scarlet for critical/danger/destructive actions; green for functioning/ready; amber for damaged/rebuilding; muted gray for unavailable.
4. Avoid neon colors, candy gradients, bright card fills, glassmorphism, giant shadows, glow-heavy effects, and decorative noise.
5. **Do not invent local CSS color tokens** when existing `--imperial-*`, `--wa-*`, or `--eo-ui-*` variables already express the intent. Where current styles are literal colors, match their established palette before extracting shared variables.
6. Do not touch the distinct public-site theme simply to style a dashboard section.

## 3. Shape, typography, and scale

- Use **compact gothic folio geometry**: square or slightly softened corners, typically **2–6 px** in the existing authenticated UI. Do not introduce unrelated 13–16 px rounded cards, pill-heavy designs, or oversized curved banners.
- Use the shared font stack: `--imperial-heading` (Cormorant Garamond), `--imperial-display` (Cinzel), and `--imperial-ui` (IBM Plex Sans). Historical variable names are kept for compatibility. Inherit from the current section where possible.
- Hierarchy: major section heading ~22–28 px; panel heading ~15–20 px; normal UI text ~12–14 px; labels and supporting metadata ~10–12 px. Preserve readability and responsive scaling, rather than forcing fixed sizes everywhere.
- Uppercase + tracked labels are reserved for small household register headings or status metadata, **not every sentence**.
- Buttons, tabs, inputs, tables and selectors should have consistent height, padding, border weight, hover, focus and disabled states.
- Use the existing Font Awesome icon system already in the dashboard. Prefer relevant icons; do not use emoji as application icons.
- Avoid gratuitous full-width hero sections: only one compact section heading when the parent page already provides a header.

## 4. Layout and density

1. **Do not stack a second dashboard inside a dashboard.** If World Administration already has a page header, KPI row and navigation tabs, a sub-panel should begin with its working controls/content—not repeat a giant hero, another broad KPI strip, and another oversized title.
2. Prefer compact, meaningful panes with immediate interaction. The user should see actual gameplay/management content above the fold.
3. Avoid oversized empty space. Empty states should be **one concise, in-context panel** with one useful primary action, not a large empty center plus a separate empty sidebar.
4. Use established World Administration layouts: `.wa-panel`, `.wa-industry-workspace`, `.wa-industry-layout`, `.wa-industry-directory`, `.wa-industry-detail`, `.wa-industry-blockhead`, and related patterns where applicable.
5. Use tables / dense status rows for repeated entities, rather than one tall card per data point. Use columns for truly related values only.
6. Provide search, filters, meaningful status indicators, and sorting when the list is large; don't force endless scrolling.
7. Make a selected location or entity visually obvious, with its current state, owning/controlling faction, actionable resources, and next available actions.
8. Avoid long-page workflows. Use **modal dialogs / command windows** for editing a settlement, installation, route, blueprint, or detailed entity; don't replace a working popup with a giant inline form.
9. Preserve visible map relationships. Military installations, farms, factories, settlements, rail lines, roads, ports and zones should reuse existing map objects and location data rather than create duplicate “map placement” flows.
10. Desktop is the primary strategy-workspace context. On narrower screens, adapt responsively without truncating critical data or making controls unusable.

## 5. Interface interaction rules

- **Overview → select → detail → action** is the preferred interaction. Use compact directories / tables and a detailed pane or modal.
- Editing uses a clearly titled dialog with a Close/Cancel action, validated inputs, a single obvious Save/Confirm action, and an error shown near the operation. Modals must be keyboard-accessible, focus-managed, and not block scroll recovery.
- Prefer local tabs to enormous vertical pages; do not create multiple redundant views/toggles of information the page already shows together.
- Don't require the user to re-enter map objects, existing settlements, or equipment that are already registered elsewhere.
- Disabled actions must explain prerequisites to the user in plain, in-world language.
- A state transition should change meaningful domain state, not merely flip a decorative label. Use the server as the source of truth and persist progress.
- Confirmation is for destructive/irreversible actions; avoid repetitive confirmation dialogs for routine navigation.
- Preserve histories, archived records, previous achievements, and restoration options. No destructive data migration merely to simplify UI.

### Mandatory shared item and inventory picker

- Use `src/MaterialPicker.jsx` whenever users choose materials, resources, cargo, inventory goods, equipment items or item-catalog entries. Do not replace it with native dropdowns, raw ID fields, or new independently implemented item pickers.
- Pass existing catalogue records through `options` (including names, categories, quantities and descriptions where available), and use the component's `value`, `onChange`, `ariaLabel`, `disabled`, and `required` props. Preserve duplicate-item restrictions and other eligibility constraints.
- This applies equally to player screens, staff administration, commission requirements, crafting recipes, warehouses, logistics, research, and nested editing dialogs. Verify search, category filters, stock display, selection, keyboard focus, and opening/closing inside another modal.
- For other searchable entity fields, reuse the existing `SearchPicker` when appropriate. Native selects remain suitable for short fixed enums, such as status or difficulty, not item catalogues.

## 6. Game systems must feel connected

- A facility or installation is part of the **same world**, with actual map location, controlling faction, conditions, troops/resources, supply routes, and other existing systems.
- Data such as magitek and construction supplies should come from the already-established industry inventories, equipment lots, and simulation—not free-form duplicated quantities.
- Site damage, repair, construction, workforce, heat, power, logistics and ammo should have coherent prerequisites and effects. Don't make a new “set anything to 999999” staff shortcut that bypasses simulation.
- NPC-owned systems should follow the same world constraints. Autonomous NPC progression cannot silently create unlimited goods, structures, workers, or equipment.
- Newly added mechanics must respect user-defined historical/FFXIV lore where those names and relationships are already established.
- No new game subsystem should feel like a disconnected settings console or expose debugging/migration information to players.

## 7. Copywriting / player-facing text

**Use where systems require it:** “Military Installations,” “Garrison,” “Structural Integrity,” “Rebuilding,” “Operational,” “Supply Depot.” For household-level pages use “Household,” “Record,” “Registry,” “Council,” and “Estate.” Keep legitimate in-world settlement and military data names where they belong.  
**Avoid:** “Turn crafting into a living storyline,” “legacy records retained,” “the Windows API requires migration,” “project materials are committed explicitly,” or other technical meta-commentary in visible gameplay screens.

- Keep introductions to **one brief in-world sentence**, or omit them when the title and controls are self-explanatory.
- Labels should tell the player what a control changes. Do not tell them how the underlying React, API, or database architecture works.
- State clear consequence and requirement: “12 shells available,” “Depot lacks ammunition,” “Repairs require iron and workers,” “Castrum disabled.”
- Technical diagnostics belong in logs or a deliberate admin diagnostics area, **not regular UI**.

## 8. What was wrong with the Military Installations screenshot (2026-11-09)

The panel visually diverged from the parent Industry & Projects page at the time:

- A **purple/lavender-black theme** replaced the surrounding steel-blue/charcoal imperial palette.
- Very rounded 13–16 px card corners conflicted with the existing 2–6 px geometry.
- The already-visible Industry heading and four overview cards were followed by **another giant hero and four mostly duplicate metric cards**.
- A large empty center, an isolated miniature sidebar, and duplicated “Establish installation” buttons wasted screen space.
- The UI looked like a separate application dropped into a tab rather than a polished part of World Administration.

**Correct direction:** Keep the existing page frame and tab bar. Make the Military Installations tab a compact native black-and-oxblood gothic workspace with a small action toolbar, a practical location list, meaningful installation detail/status, and modal-based creation/editing. Show its operational substance instead of another dashboard heading.

## 9. Implementation acceptance criteria — EVERY frontend PR

Before committing or merging a new screen:

- [ ] Read the CSS/components immediately surrounding the feature and identify its native design patterns.
- [ ] Confirm colors, typography, icon style, corner radius, spacing, form controls, and tabs match existing World Administration / dashboard styles.
- [ ] All material, cargo and inventory item selections use the shared MaterialPicker, including nested dialogs; no native item dropdowns or raw item IDs.
- [ ] No isolated purple/fantasy/modern-SaaS rebrand; no giant duplicate hero or KPI block.
- [ ] The first desktop viewport shows useful working content, not excessive decoration or empty states.
- [ ] Empty, populated, loading, error, selected, damaged, and archived/rebuilding states are all coherent.
- [ ] Entity editing is in a compact, accessible popup where appropriate; no needless long-page editing.
- [ ] All inputs are validated, actions have usable errors, buttons work, and no transient render errors occur.
- [ ] Data is sourced from the existing map, inventories, equipment, and progression systems where applicable.
- [ ] Responsive desktop/tablet/mobile checks are completed; keyboard focus and text contrast remain legible.
- [ ] No developer-facing descriptions, migration notes, debug copy, placeholder mechanics, or invented values on gameplay pages.
- [ ] Run repository tests/build, review screenshots **next to surrounding established pages**, and fix visual inconsistencies before calling a feature complete.
- [ ] Do not delete data or discard an existing feature unrelated to the requested change.

## 10. Mandatory workflow for AI and contributors

1. **Inspect first:** Read `AGENTS.md`, this file, the target JSX/CSS, its parent page, adjacent pages, and theme definitions.
2. **Reuse first:** Prefer established components and CSS patterns. Create a new stylesheet only when necessary; it must extend the existing theme.
3. **Compare:** Check the new screen beside its parent and neighboring tabs using screenshots at desktop width and a narrower viewport.
4. **Test:** Build, run UI tests, test server permissions and state changes. Fix failures before claiming success.
5. **Preserve:** Do not roll back unrelated working features, reset live records, or delete archived state.
6. **Review:** The visual standard is a required acceptance gate. A working API is not enough if the UI looks out of place.

**When existing code conflicts with this document, follow the shared Hydra gothic design in `src/hydra-dashboard-gothic.css` and the public homepage's established typography and framing. Preserve semantic map and simulation colors while removing legacy steel-blue imperial chrome.**

## Public identity (December 2026)

Hydra is a vampire household secluded in the mountains of **Doma**, not an imperial reconstruction in New Cassia. Membership does not require joining the vampire bloodline. Public hierarchy describes **001–010 household clearances**, with **010 belonging to two sovereigns**, and **two founding branches**, with future player-proposed branches subject to available room and approval. Thrall stages and potential bloodline induction are separate in-character paths and are never substitutes for explicit out-of-character consent or server-side access controls. The Goblet estate address, if displayed, is identified as an in-game meeting place rather than the Doman in-character residence. Public pages must not introduce Garlean fortress motifs, industrial steel-blue cards, clipped command-polygon borders, or legacy New Cassia copy.

## Authenticated dashboard shared theme (December 2026)

The authoritative active-portal presentation is `src/hydra-dashboard-gothic.css`, imported after the historical theme by `LocalWorkspace.jsx` and `LocalAccounts.jsx`. Match the homepage's Cormorant Garamond and Cinzel typography, black/oxblood layers, restrained antique gold and engraved folio framing. Use this shared treatment before adding feature-specific styles. Do not reintroduce military propaganda posters, steel-blue administration cards, generic uppercase command headings or old Imperium Noctis/New Cassia copy in **generic site chrome**. Existing historical records, map geography, world simulation identifiers, military asset labels, tactical terrain and semantic status colors remain data, and should not be globally recolored or renamed by a theme change. Keep modal keyboard and functional workflows intact.
