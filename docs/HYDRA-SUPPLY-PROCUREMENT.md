# Supply & Procurement

The household supply register replaces the active freight navigation with a manual, roleplay-oriented shipment workflow. Managers can arrange caravan, airship, courier or collection shipments without mapped routes, fuel or vehicle lots. Planned shipments must be dispatched before they can be received; receipt is permitted after the expected arrival time. Held shipments may resume or be cancelled. History is retained. Workshop supplies and supplier names are available in separate tabs.

Receipt records an RP shipment's arrival only. It does not create inventory, debit treasury funds or complete trade contracts. Use the existing authorized Workshop and Trade workflows for actual inventory movements. RNA petitions, treasury approval, inventory-linked cargo and storage capacity remain future integrations.

## Deployment
Back up the local MySQL database; run npm run setup:local to apply additive migration 153; restart the API and deploy the frontend together. Existing freight records and tables are not changed. The old freight and NPC trade automation within the server settlement tick is disabled by default. To resume it explicitly, set LEGACY_WORLD_FREIGHT_ENABLED=true in the private API environment and restart. Pending legacy freight may require staff review before reactivation. Existing settlement, industry and residential ticks remain unchanged pending the wider World Administration review. The old world-admin endpoints and code are retained; this is not a server-wide lockout of all legacy operations.

## Validation
Run frontend npm ci && npm test && npm run build and server npm ci && npm test. Verify migration on a configured test DB and check admin/non-admin access, valid transitions, receipt time, error handling, and responsive modal. Review in-flight historical shipments and legacy links before deployment. No destructive rollback: redeploy the previous code and preserve the new shipment tables if reverting.
