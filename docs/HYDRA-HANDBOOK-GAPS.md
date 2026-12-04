# Hydra handbook — implementation gap audit
Reviewed against main 4a1ab117ff7b94f8e0b0376271db216f95883b55 on 4 December 2026. Static source review; not a live verification. Keep engineering findings out of player-facing chapters.

| Priority | Finding | Evidence / next acceptance check |
|---|---|---|
| P0 | Staff preview retains the actual staff session. Player Battle View can receive director-shaped records; the new movement permission check in the client can also permit actions in a staff preview if a response contains can_move. | LocalWorkspace.jsx, PlayerBattleView.jsx, encounters.js. Introduce a server-enforced preview scope and test a separate member session. |
| P0 | Fog filters token records but the underlying map image is still transmitted; the owned-token exception bypasses concealment. Prior observed data cannot be recalled. | battle-map-access.js. If full visual secrecy is required, deliver redacted image tiles and define ownership exceptions explicitly. |
| P1 | Hidden combatants are removed from the member roster, while turn_index remains an index into the full roster. Member-facing initiative must use a stable active-combatant identifier or a redacted placeholder. | encounters.js, battle-map-access.js. Test a hidden combatant before the active one. |
| P1 | Player can_move is shaped from ownership, enable flag and active status, but pause and consent are checked only on write. | encounters.js. Return an eligibility-aware movement flag and actionable denial message; test pause/revocation. |
| P1 | Map switching locks the encounter row but the independent token movement endpoint does not share that transaction lock. | battle-map-library.js, encounters.js. Serialize switching and movement or require a map revision. |
| P1 | Saved maps are append-only snapshots, not named live rooms; repeated switching adds duplicate Previous battlefield records. No rename, delete, overwrite or template ownership controls are exposed. | battle-map-library.js, BattleMap.jsx. Add lifecycle controls and stable active-map identity. |
| P1 | Templates omit positions but copy tactical token metadata and private overlays. Global staff template list is not creator-scoped. | battle-map-library.js. Strip encounter-specific token metadata and define sharing/ownership policy. |
| P1 | Uploaded images are base64 in the encounter record and copied into map snapshots; list refresh can repeatedly transfer them. | migration 177, encounters.js, battle-map-library.js. Store deduplicated image assets, use authorized URLs and test proxy limits. |
| P1 | SSE broadcasts generic invalidations to every authenticated connected client for successful encounter mutations, not only encounter participants; reconnect is in-memory and no event replay exists. | battle-live.js, useBattleLive.js. Scope subscriptions and test proxy streaming, reconnect, load and revoked sessions. |
| P2 | Undo/redo is local, not persisted; draw is straight-line annotation; overlay removal only removes last; telegraphs have no automatic damage, targeting, movement allowance or line-of-sight. | BattleMap.jsx, TacticalOverlay.jsx. Add selected overlay editing and explicit optional rules. |
| P2 | Supply receipt does not credit stock, pay funds or close trade contracts. | HYDRA-SUPPLY-PROCUREMENT.md. Link receipt to explicit inventory/treasury transactions with idempotency. |
| P2 | Faction proposal approval records a history event; agreements and proposals are not comprehensive trade/war automation. | faction-records.js, Factions.jsx. Define effect rules and approval boundaries before implementing. |
| P1 | Existing treasury UI exposes wage policy and wallets despite AGENTS.md's prohibition on reintroducing payroll/wallet systems; do not assume policy alignment. | Treasury.jsx, AGENTS.md. Review with owner before changing economic behavior. |
| P2 | Old system guides describe Imperium Noctis and retired world administration. | docs/System Guides, LocalWorkspace.jsx, server.js. Preserve historical guides but mark them non-current; use the Hydra handbook as the active index. |

## Release checks
- Use separate GM, linked player, unrelated member and staff preview sessions; verify hidden records, rejected movement, pause and revocation, private notes and role boundaries.
- Verify saved map switches, image upload and restoration, token movement, template reuse, reconnect and fallback behavior with actual MySQL and the deployed proxy.
- Check active navigation links and guide search at desktop and narrow widths; review all chapter descriptions whenever behavior changes.
- Test shipment receipt versus real stock and contract completion, faction approvals versus history, and XP uniqueness after event completion.
- Run root npm ci, npm test, npm run build; server npm ci and npm test. Do not claim live verification from static review.
