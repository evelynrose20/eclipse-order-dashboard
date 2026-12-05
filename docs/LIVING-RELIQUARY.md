# Living Reliquary — implementation specification

Hydra is a Doman vampire household. Following an approved RP event, staff may reveal an unknown living organism in the estate basement. Its organic seat and tendrils are already present; their purpose is unknown. Tendrils are physical structures, not teleportation magic. Keep procedure depiction abstract and non-graphic.

## Progression
Use the active Windows API and RNAWorkspace rather than the legacy portal. Existing RNA projects support phases, objectives, journals and final review. Link unlocks to approved research records and completed construction projects, not project names or client flags. Before staff reveals discovery, expose no player-facing entry or future content. Reveal only the current stage through both API and navigation.

| Stage | Prerequisites | Outcome |
| --- | --- | --- |
| Discovery | Staff records completed RP event | Unknown Organism investigation |
| Containment | Discovery | Excavation, protective chamber, reinforced entrance and wards |
| Observation | Containment | Observation station, reservoir, research workstation |
| Investigation | Observation | Aetheric analysis, sanguine response, tendril behaviour and crystalline growth |
| Cultivation | Approved investigation | Consensual abstract specimen incubation records |
| Recovery | Approved cultivation and recovery station | Raw crystalline materials |
| Refinement | Approved crystallogenesis | Shared refinement recipes and inventory |
| Forge | Approved crystalline infusion and metallurgy | Equipment commissions, crafting and ownership |

Construction consumes existing inventory through established project workflows. Component upgrades improve protection, storage and research capability. Do not seed completed projects or expose future descriptions in public API payloads.

## Records and content
Keep stable internal identifiers separate from editable display names, descriptions, research findings, construction text, gemstone lore and equipment properties. Provide authorized staff with general-purpose plain-text editing, validation, revision audit and safe rendering. Do not let wording override authorization, consent, prerequisites or inventory rules.

Participant records require explicit linked-account opt-in, withdrawal and privacy. Track abstract specimen batches and maturity without anatomical or restraint simulation. Preserve history. Use server-owned transactions for resource consumption and output delivery; retries must not duplicate output.

## Equipment
Gemstones are custom RP materials with written magical properties. Examples: Infernal Garnet (flame manifestation), Glacial Sapphire (ice), Umbral Onyx (shadow), Guardian Diamond (barriers), Sanguine Ruby (restorative magic), Whispering Pearl (communication). Equipment retains its individual identity, materials, creator, owner and written powers. No combat simulator, damage bonuses, charge counters or activation controls. Normal RP consent and combat rules govern emotes.

## Acceptance gates
Reuse RNAWorkspace, shared MaterialPicker, existing modal patterns and gothic theme. Server-side permissions and spoiler filtering must cover direct routes and mutations. Test undiscovered and partially unlocked states, unauthorized access, withdrawal, duplicate inventory transactions and editable text. Run root and server tests/build, real MySQL integration and screenshot review before merge. This document is a design specification only; no runtime feature or migration is included.
