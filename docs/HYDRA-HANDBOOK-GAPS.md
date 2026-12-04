# Hydra handbook — implementation gap audit
Reviewed against main 4a1ab117ff7b94f8e0b0376271db216f95883b55 on 4 December 2026. Static source review; not a live verification. Keep engineering findings out of player-facing chapters.

| Priority | Finding | Evidence / next acceptance check |
|---|---|---|
| P0 | Staff preview retains the actual staff session. Player Battle View can receive director-shaped records; the new movement permission check in the client can also permit actions in a staff preview if a response contains can_move. | LocalWorkspace.jsx, PlayerBattleView.jsx, encounters.js. Introduce a server-enforced preview scope and test a separate member session. |
| P1 | Player can_move is shaped from ownership, enable flag and active status, but pause and consent are checked only on write. | encounters.js. Return an eligibility-aware movement flag and actionable denial message; test pause/revocation. |
| P1 | SSE broadcasts generic invalidations to every authenticated connected client for successful encounter mutations, not only encounter participants; reconnect is in-memory and no event replay exists. | battle-live.js, useBattleLive.js. Scope subscriptions and test proxy streaming, reconnect, load and revoked sessions. |
| P2 | Undo/redo is local, not persisted; draw is straight-line annotation; overlay removal only removes last; telegraphs have no automatic damage, targeting, movement allowance or line-of-sight. | BattleMap.jsx, TacticalOverlay.jsx. Add selected overlay editing and explicit optional rules. |
| P2 | Supply receipt does not credit stock, pay funds or close trade contracts. | HYDRA-SUPPLY-PROCUREMENT.md. Link receipt to explicit inventory/treasury transactions with idempotency. |
| P2 | Faction proposal approval records a history event; agreements and proposals are not comprehensive trade/war automation. | faction-records.js, Factions.jsx. Define effect rules and approval boundaries before implementing. |
| P1 | Existing treasury UI exposes wage policy and wallets despite AGENTS.md's prohibition on reintroducing payroll/wallet systems; do not assume policy alignment. | Treasury.jsx, AGENTS.md. Review with owner before changing economic behavior. |
| P2 | Old system guides describe Imperium Noctis and retired world administration. | docs/System Guides, LocalWorkspace.jsx, server.js. Preserve historical guides but mark them non-current; use the Hydra handbook as the active index. |

## Release checks
- Use separate GM, linked player, unrelated member and staff preview sessions; verify hidden records, rejected movement, pause and revocation, private notes and role boundaries.
- Verify background URLs, token movement, reconnect and fallback behavior with actual MySQL and the deployed proxy.
- Check active navigation links and guide search at desktop and narrow widths; review all chapter descriptions whenever behavior changes.
- Test shipment receipt versus real stock and contract completion, faction approvals versus history, and XP uniqueness after event completion.
- Run root npm ci, npm test, npm run build; server npm ci and npm test. Do not claim live verification from static review.
