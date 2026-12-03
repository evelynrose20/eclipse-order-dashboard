# Household Affairs — phase one

Replaces the active Governance tab with a six-tab household workspace. Existing Council/Senate tables and endpoints are retained for compatibility; historical data is not deleted.

- Inner Court: appointed eligible characters; one advisory ballot per account per petition.
- Branches: founding branch labels (RNA — Research & Alchemy, and The Thorn — Wardens & Protection), shared with the homepage via src/hydraBranches.js, plus persistent leadership-created branch records.
- Petitions: member submission, private discussion, advisory ballots, recorded leadership decisions and withdrawal.
- Appointments: character-backed configurable offices and court appointments; archiving ends the appointment without deleting it.
- Decrees: persistent published records, archival.
- House Charter: persistent new revisions, prior versions retained.

Authorization: existing authenticated approved sessions; existing domina role alone may publish records or decide another person's petition. This does not establish the two sovereigns' account mappings or introduce new site permissions. Court appointments allow access to non-sensitive petitions and advisory voting only. Dispute and clearance petitions are restricted to applicant and authorized leadership. No automatic treasury transfer, license approval, clearance change, or project creation is performed by approving a petition.

## Deployment

Back up MySQL, run existing setup:local to apply additive migration 139, verify both new record and supporting tables, and restart API before deploying the matching frontend. No changes to old governance records. Rollback: deploy prior frontend and API; retain new tables and their records. Run full frontend/server tests and live integration/permission checks before deployment.

## Outstanding follow-up

Configure named sovereign account mapping and one-versus-two approval policy, actual founding branch management and membership, branch proposal conversion, approval queue integration for existing businesses, treasury/projects/research/diplomacy integrations, reviewer assignment, decree scheduling and visibility, historical governance read-only archive UI, and a reviewed initial charter. No claim these are implemented in this first phase. Existing governance endpoints are still accessible under their original authorization; full retirement needs a dependency audit. The two sovereign placeholders are not assigned characters. 
