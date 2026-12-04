# Hydra Helper — honeypot

Optional, disabled unless DISCORD_HONEYPOT_CHANNEL_ID is set in server/.env.

1. Create a dedicated empty Discord text channel with a clear warning in its name/topic. Do not reuse a conversation or event channel. Members must be able to send messages for the trap to work.
2. Copy its channel ID into DISCORD_HONEYPOT_CHANNEL_ID=YOUR_CHANNEL_ID.
3. Give Hydra Helper View Channel, Send Messages, Read Message History, Embed Links, Manage Messages in that channel and Ban Members at server level. Keep the bot role above target roles.
4. Restart the event bot. It validates channel/server and permissions, posts one warning embed and cleans historical messages, including messages older than 14 days individually. This is destructive: use only a dedicated channel whose messages may be deleted.
5. New messages in the designated channel trigger deletion and a ban for bannable member accounts, including human accounts. Owner, Administrator and Manage Server accounts are exempt from banning, but their messages are removed. Webhook/system messages are deleted without attempting user bans. Messages posted while offline are cleaned but never used for retroactive bans.

The embed tracks unique accounts successfully banned by this system, not verified bots. It edits the same message and restores it if deleted. The count persists in honeypot.json in the existing EventBot local state directory. Back this file up. An unbanned account that posts again can be banned again without double-counting. Changing guild/channel requires archiving the old state file. To disable enforcement, remove the environment variable and restart. Existing bans must be reviewed or reversed manually in Discord.

GuildMessages gateway intent is enabled only when configured; no privileged Message Content intent is required. Existing event and ticket workflows remain unchanged.

Check startup logs, then test in a dedicated test server using a consenting non-staff test account. Never test with a real member account unintentionally. Confirm old history is deleted without banning authors, warning survives, one successful ban increments the count, and the count survives restarts. Discord role hierarchy and missing permissions can prevent actions. No database migration.
