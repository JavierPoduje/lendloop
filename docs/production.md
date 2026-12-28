# Production notes

This is what I would change before LendLoop serves real neighbours. The app runs locally today; these items are the gap.

## Host n8n behind a stable domain

The local setup exposes n8n through a cloudflared quick tunnel, and the tunnel URL changes on every start. Each change needs a new `N8N_WEBHOOK_URL` in Convex, and a missed update means loan notifications fail silently until someone notices. A hosted n8n on a fixed domain with TLS removes that step and gives the webhook a URL that does not move. The n8n instance should also run with a backup of its volume and a restart policy, since it holds the signed workflows and the credentials.

## Rotate the shared secrets

`N8N_TO_CONVEX_SECRET` and `CONVEX_TO_N8N_SECRET` are the only things that stop a stranger from posting fake loan events or reading the overdue list. They should be rotated on a schedule and whenever someone with access leaves. Rotation means generating a new value and setting it in Convex and in the matching n8n credential. Each direction accepts one value at a time, so the two sides must change together. A notification sent between the two changes fails its signature check and is recorded as failed.

## Replace the mock email step with a real provider

Both n8n workflows send their messages through Code nodes that only log to the console (`Send notification (mock)` and `Send reminder (mock)`). Real sending needs an email provider node or API call, with its own credential, a sender domain with SPF and DKIM set up, and a bounce handler. The payloads already carry the first name, address and dates the email needs, so only the sending step changes.

## Rate-limit requests

Nothing limits how often a signed-in user can call `loans.request` or create tools. A user who loops on the request button fills the loan table and sends one notification per call. A per-user limit in the mutation, or a Convex rate limiter component, stops that. The limit should also cap the number of open requests per borrower.

## Observability

Failures now show up in three places: the `automationEvents` table, the Convex function logs, and the n8n execution history. In production, Convex log streams should go to the team's log store, and an error tracker such as Sentry should capture exceptions from the Next.js app. Someone should get an alert when an `automationEvents` row has status `failed`, since that row is the only record that a notification never arrived.

## Back up and rehearse a restore

Convex data needs a regular export, and the export should be restored into a scratch deployment at least once to prove it works. The n8n volume and `.env` values also need a backup, because losing `N8N_ENCRYPTION_KEY` makes the stored credentials unreadable. The restore drill should check that the loans, reminders and users counts match before and after.

## Use a Clerk production instance

The local setup uses Clerk's development instance, whose keys and domains are for testing. A production instance has its own publishable key, secret key, Frontend API URL, Convex integration and session token claims, and the Convex `CLERK_JWT_ISSUER_DOMAIN` must point at it. Production sign-in also needs the app's real domain set in Clerk, or the redirects and session cookies fail.

## Run CI

No CI runs yet. A pipeline should run `npm ci`, `npx tsc --noEmit`, `npm run lint`, `npm test` and `npm run build` on every pull request, so a broken type or failing access test cannot reach `main`. Convex tests already run without a deployment, so the pipeline needs no secrets to run them.
