# Updating the Discord OAuth fork

This integration includes `linkcraftstudio/feedlog` through
`5c1f9a89373a85930ffb0bf5ce8ce3f1794cbe7c` (2026-12-22).
All Docker stages pin the Node 24 slim image by digest. Build for the
deployment architecture because the fork uses sharp to convert images.

## Compatibility

- Keep `DISCORD_CLIENT_ID` and `DISCORD_CLIENT_SECRET`; the callback remains
  `<BETTER_AUTH_URL>/api/auth/callback/discord`. With only Discord configured,
  email login remains disabled unless explicitly enabled. As with upstream's
  Google/GitHub providers, subsequent sign-ins preserve in-app profile edits.
- With no organization language settings, the default is Japanese. The
  portal uses the language cookie and browser preferences first. The upstream
  URL scheme uses unprefixed routes for English and `/ja` for Japanese.
- Manage reusable invitation links at `/dashboard/members`. Suspended
  members cannot receive new assignments. Accounts referenced by Inbox
  messages or mentions must retain their history and cannot be deleted.
- Reusable invitation URLs, assignees, status/assignee comment history, cancelled
  status, email hiding, email-free feedback/comment notifications, and PNG/JPEG/WebP
  plus MP4 attachments are retained. Upstream's status picker replaces the old
  closed-items checkbox; cancelled remains available alongside upstream statuses.
- Upstream replaces the old widget message API with Agent conversations. Old
  widget clients receive its `410 upgrade_required` response and must reload.
  Historical MP4 HTML remains playable; the new editor uses its source-preserving
  mode for that HTML instead of discarding it.
- Upstream application scheduling configuration is included. Docker uses local
  Node timers, restores pending deliveries from PostgreSQL on startup, and runs
  recovery checks every five minutes. Cloudflare Workers and Vercel have their
  own cron/queue settings; these are unused by the Docker deployment and no
  external infrastructure is provisioned by this PR.

## Existing data and deployment

Do not replace this fork with the official upstream image: it lacks the fork's
custom code. Build the reviewed commit for the deployment host's architecture.
No image is published by this change.

Before deployment, retain the existing Compose/project identity, environment,
secrets, host port mapping, reverse proxy configuration, PostgreSQL volume,
and `/app/.data` uploads volume (or the existing S3 bucket configuration).
Back up PostgreSQL and uploads and record the currently deployed image digest.
Do not rotate `BETTER_AUTH_SECRET` or recreate volumes as part of this update.

The migration journal retains the fork's existing first eleven entries and
appends upstream migrations. The two upstream migrations whose timestamps
predate the fork's last migration receive later timestamps so Drizzle actually
executes them. Original SQL remains unchanged. The latest generated schema snapshot also
includes the existing fork tables/columns, preventing future generation from
trying to recreate them. This journal is for upgrading
this fork, not an unrelated database already migrated with upstream's journal.

Test the reviewed build against a restored copy first. After approval, recreate
only the application service using the existing configuration (for example,
`docker compose up -d --no-deps app` in the existing project after updating its
image reference). Startup runs migrations automatically. Do not use
`docker compose down -v`. Check `/health`, sign-in, existing posts, invitations,
assignees, and image/video uploads. A rollback after migrations may require the
pre-update database backup as well as the previous application image.

Local verification uses OrbStack, disposable PostgreSQL/pgvector data, fake OAuth
credentials, and no production access. Generating the Discord authorization URL
and handling a cancelled callback do not prove real Discord login/token exchange;
verify that flow separately with a test account after deployment approval.

## Verification

Use a disposable database for the integration tests. The Docker build,
migration tests, Discord redirect and cancellation, invite links, assignment
history, status changes, MP4 range requests, board filters, MCP and localized
SEO checks were exercised locally. The production build does not run the
separate Vue TypeScript check.
