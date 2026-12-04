# HYDRA recruitment tickets

This draft adds recruitment to the existing Discord event bot and the sovereign dashboard. It is not deployed.

## Setup
Back up MySQL first and run the existing setup:local migration command. Restart the API and event bot with the same server/.env database settings. In Ticket Management > Settings configure the Tickets and Trial category IDs, welcome channel, recruitment staff role, trial/member roles and application panel channel. Save and publish the panel. The bot needs Manage Channels, Manage Roles, View Channel, Send Messages, Read Message History and Embed Links, and its role must be above roles it assigns. Configure private categories; Discord administrators can bypass channel restrictions. Inform applicants about logging before they submit.

## Verification before merge
Use a staging guild and test database. Test both six-question forms, duplicate applications, category movement with unchanged overwrites, start/extend and restart during a trial, due notifications, final acceptance and transcript persistence before channel deletion. Verify unauthorized API access and Discord button access. Check the UI alongside existing pages at desktop and mobile widths. Run root npm ci, npm test, npm run build, and server npm ci and npm test. Do not deploy until these pass.

## Scope and limitations
This draft supports recruitment only. Sovereign-only dashboard, one recruitment staff role, two application types, a single panel, editable question lists, trial duration, welcome text, channel movement and JSON transcripts. Discord extensions currently add seven days. Transcript attachment URLs may expire; messages are captured at closure, not continuously. Private support tickets, configurable general ticket panels, claim/participants, reopening, decline workflows, retention controls, full role-specific templates and durable multi-stage form drafts are not implemented. Network failures during Discord side effects can leave partial state; nonce protection is time-limited. Live tests and recovery improvements are required before deployment.
