# LendLoop

A neighbourhood tool-lending board. Neighbours list tools they will lend, ask to borrow each other's tools for a date range, and get notifications and overdue reminders sent by n8n.

Stack: Next.js 16 (App Router), Clerk for sign-in, Convex for data and backend logic, n8n for notifications and reminders, Tailwind CSS.

## Architecture

```mermaid
flowchart LR
  Browser <--> Next["Next.js (Clerk sign-in)"]
  Browser <--> Convex
  Convex -->|"signed POST to the loan-event webhook<br/>(CONVEX_TO_N8N_SECRET)"| Tunnel["cloudflared quick tunnel"]
  Tunnel --> N8N["n8n (local, Docker)"]
  N8N -->|"signed GET /overdue-loans and POST /reminders<br/>(N8N_TO_CONVEX_SECRET)"| Convex
```

- The browser talks to Convex directly for queries and mutations. Convex accepts the Clerk session token, which Clerk's Convex integration issues with the `convex` audience.
- Convex calls n8n through the cloudflared tunnel, because n8n runs on your machine. The tunnel only carries inbound calls to n8n.
- n8n calls Convex directly at the deployment's `.convex.site` address. Those calls are HTTP actions authenticated by signature, not by Clerk.
- The look and feel lives in [`design-system/`](design-system/README.md): design tokens as a Tailwind theme, plus the brand book for voice, dates, colour and type.

## Prerequisites

- Node.js 24 (the version this project was built with) and npm
- Docker with Compose v2
- A Clerk account and application
- A Convex account, or the `npx convex` login prompt on first run

## Setup

Follow these steps on a fresh clone.

1. Clone the repository and install dependencies.

   ```bash
   git clone <repository-url> lendloop
   cd lendloop
   npm ci
   ```

2. In Clerk, create an application with email sign-in. Activate the Convex integration at <https://dashboard.clerk.com/apps/setup/convex> and copy the Frontend API URL for `CLERK_JWT_ISSUER_DOMAIN`. Then open **Sessions**, and under **Customize session token** add these claims and save: `{"name": "{{user.full_name}}", "email": "{{user.primary_email_address}}"}`. Without the `email` claim, the first sign-in fails with `Email required`, because roles come from `ADMIN_EMAILS`. Copy the publishable and secret keys for `.env.local`.

3. Create `.env.local` in the project root for Next.js and add the Clerk keys:

   ```bash
   # .env.local
   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=<from Clerk>
   CLERK_SECRET_KEY=<from Clerk>
   ```

4. Generate the two shared secrets. Run the command twice and keep both values; you will paste each one into Convex and into an n8n credential.

   ```bash
   openssl rand -hex 32
   ```

5. Configure the Convex project. Choose a project in the eu-west-1 (Ireland) region. The CLI writes `CONVEX_DEPLOYMENT` and `NEXT_PUBLIC_CONVEX_URL` into `.env.local`.

   ```bash
   npx convex dev --configure
   ```

6. Set the Convex environment variables. `N8N_WEBHOOK_URL` gets a placeholder for now; step 9 replaces it with the tunnel URL. Replace the angle-bracket values before you run the commands.

   ```bash
   npx convex env set CLERK_JWT_ISSUER_DOMAIN "<Clerk Frontend API URL>"
   npx convex env set ADMIN_EMAILS "<your sign-in email>"
   npx convex env set N8N_WEBHOOK_URL "http://localhost:5678/webhook/lendloop/loan-event"
   npx convex env set N8N_TO_CONVEX_SECRET "<first secret from step 4>"
   npx convex env set CONVEX_TO_N8N_SECRET "<second secret from step 4>"
   ```

   The first push can fail until all five variables are set. That is expected; run step 7 again once they are in place.

7. Start Convex and leave it running in its own terminal. It pushes the functions and writes the generated types.

   ```bash
   npx convex dev
   ```

8. Copy the example file for Docker Compose and set the n8n encryption key. Generate the key with `openssl rand -hex 32`. Then start n8n and the tunnel.

   ```bash
   cp .env.example .env
   # edit .env and set N8N_ENCRYPTION_KEY
   docker compose up -d
   ```

9. Read the tunnel URL from the tunnel's log. It starts with `https://` and ends in `.trycloudflare.com`. Set `N8N_WEBHOOK_URL` to that URL plus `/webhook/lendloop/loan-event`.

   ```bash
   docker compose logs tunnel
   npx convex env set N8N_WEBHOOK_URL "<tunnel URL>/webhook/lendloop/loan-event"
   ```

   A new quick tunnel can take a few minutes before its address resolves; until then, notifications are retried and then recorded as "Notification failed". `curl -I <tunnel URL>` answers once it is live. If it still does not resolve after about five minutes, `docker compose restart tunnel` gives a new address: set `N8N_WEBHOOK_URL` again.

10. Open n8n at `http://localhost:5678` and create the owner account on first visit. Then create two Crypto credentials (type `crypto`). Put the secret in the **Hmac Secret** field and leave the other fields empty:

    | Credential name | Hmac Secret |
    |---|---|
    | `LendLoop n8n→Convex` | the value of `N8N_TO_CONVEX_SECRET` |
    | `LendLoop Convex→n8n` | the value of `CONVEX_TO_N8N_SECRET` |

11. Import the three workflows from the `n8n/` folder. The workflow IDs are fixed in the JSON, so the error workflow link survives the import.

    ```bash
    docker compose exec n8n n8n import:workflow --separate --input=/workflows
    ```

12. Check that each Crypto node uses its credential. When the credentials exist before the import (step 10 before step 11), n8n links them by name; otherwise select them here:

    | Workflow | Node | Credential |
    |---|---|---|
    | LendLoop overdue-reminders | Sign GET | `LendLoop n8n→Convex` |
    | LendLoop overdue-reminders | Sign POST | `LendLoop n8n→Convex` |
    | LendLoop request-notification | Signature HMAC | `LendLoop Convex→n8n` |

13. In the LendLoop overdue-reminders workflow, open the `config` node and set `convexSiteUrl` to your deployment's `.convex.site` address, for example `https://<deployment-name>.convex.site`.

14. Publish request-notification and overdue-reminders (n8n 3 calls activation "Publish"). n8n only serves the production webhook path (`/webhook/...`) while a workflow is published. The error workflow needs no publishing; n8n starts it when another workflow fails. The same can be done from a terminal: `docker compose exec n8n n8n publish:workflow --id=lendloopReqNotify01` and `--id=lendloopOverdue0001`.

15. Start the app in a second terminal and open `http://localhost:3000`.

    ```bash
    npm run dev
    ```

16. Run the tests.

    ```bash
    npm test
    ```

The tunnel URL changes every time the tunnel container starts. After any `docker compose up` or restart, run `docker compose logs tunnel` again and set `N8N_WEBHOOK_URL` as in step 9.

## Environment variables

Values are never stored in this repository. `.env` and `.env*.local` files are git-ignored.

| Name | Where it is set | What it is for |
|---|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | `.env.local` | Clerk publishable key used by the browser. |
| `CLERK_SECRET_KEY` | `.env.local` | Clerk secret key used on the server by `proxy.ts`. |
| `CONVEX_DEPLOYMENT` | `.env.local`, written by `npx convex dev --configure` | Selects the Convex deployment for the CLI. |
| `NEXT_PUBLIC_CONVEX_URL` | `.env.local`, written by `npx convex dev --configure` | The `.convex.cloud` address the browser connects to. |
| `NEXT_PUBLIC_CONVEX_SITE_URL` | `.env.example` only | The `.convex.site` address. Not referenced by this repo's code; the n8n `config` node holds this value instead. |
| `N8N_ENCRYPTION_KEY` | `.env`, read by Docker Compose | Encrypts n8n's stored credentials. Keep it; credentials cannot be read without it. |
| `CLERK_JWT_ISSUER_DOMAIN` | Convex (`npx convex env set`) | Issuer of the Clerk tokens. `convex/auth.config.ts` accepts tokens from this issuer for the `convex` audience. |
| `ADMIN_EMAILS` | Convex | Comma-separated addresses that get the admin role at sign-in. |
| `N8N_WEBHOOK_URL` | Convex | The request-notification webhook that `convex/notify.ts` posts to. |
| `N8N_TO_CONVEX_SECRET` | Convex, and the n8n credential `LendLoop n8n→Convex` | HMAC key for calls from n8n to Convex. |
| `CONVEX_TO_N8N_SECRET` | Convex, and the n8n credential `LendLoop Convex→n8n` | HMAC key for calls from Convex to n8n. |

The n8n `config` node also holds `convexSiteUrl`. It is not an environment variable.

## Security and data minimisation

### Where access checks live

Every public Convex query and mutation calls `requireUser` or `requireAdmin` from `convex/lib/auth.ts` before it reads or writes data. The UI hides controls, but the checks in Convex decide what a caller can do. Loan actions check the caller first: anyone who is not the loan's owner or borrower gets `Not authorized`, whether or not the loan exists. There are three documented exceptions to `requireUser`:

- `users.me` returns `null` before the signed-in user has a row, so the navigation can render.
- `tools.publicList` returns only `_id`, `name` and `category`, for anyone, including signed-out visitors. It lists the tools available today: a tool out on loan is left out rather than flagged, so availability never becomes a fourth field.
- `users.store` creates the caller's row, so it reads the Clerk identity directly instead of an existing row. It takes no arguments: the role comes from `ADMIN_EMAILS` on the server, never from the client.

Loan guards (the overlap check on approve and the open-loan checks on delete) read loans through the `by_tool` index on `[toolId, status]`, so they see only `requested` or `approved` loans and old history can never hide an open loan. An approved loan keeps its tool out until it is marked returned, so an overdue loan still shows "On loan" and blocks overlapping approvals through today.

The access table below lists each rule from `docs/spec.md` and the tests that cover it. The test names match the `it(...)` titles in `convex/*.test.ts`.

| Action | Who may do it | Convex function | Test |
|---|---|---|---|
| See available tools (public page): name and category only | Anyone | `tools.publicList` | `publicList returns exactly _id, name and category` |
| See all tools with availability, filter by category | Signed-in users | `tools.list` | `list throws when signed out` |
| Create a tool | Signed-in users | `tools.create` | `create throws when signed out`; `name of 81 characters throws` |
| Edit a tool | Its owner | `tools.update` | `non-owner update throws and leaves the tool unchanged`; `owner update succeeds` |
| Delete a tool | Its owner | `tools.remove` | `non-owner remove throws`; `remove throws while a loan is requested` |
| Remove any tool | Admin | `admin.removeTool` | `non-admin cannot call allLoans, removeTool or setTrustedLender`; `cancels a requested loan, notifies the owner and deletes the tool`; `rejects removal while a loan is approved` |
| Request to borrow | Signed-in users, not on their own tool | `loans.request` | `throws when signed out`; `rejects requesting your own tool` |
| Approve, decline, mark returned | The tool's owner | `loans.approve`, `loans.decline`, `loans.markReturned` | `borrower cannot approve`; `stranger cannot approve, decline or mark returned`; `overlapping approval is rejected`; `requested to returned is rejected`; `declined to approved is rejected` |
| Cancel a request | Its borrower | `loans.cancel` | `owner and stranger cannot cancel` |
| See a loan | Its borrower, its owner, or an admin | `automationEvents.byLoan`; `loans.myRequests` and `loans.incoming` return only the caller's rows | `returns the newest events to the borrower, owner and admin`; `rejects a stranger` |
| See all loans | Admin | `admin.allLoans` | `admin lists loans with names and overdue flags` |
| Mark or unmark "Trusted Lender" | Admin | `admin.setTrustedLender` | `admin sets the trusted lender flag` |

Admin removal cancels the tool's requested loans, sends a `cancelled` event to each owner, and deletes the tool. It is rejected while any loan on the tool is approved, because an approved loan can only move to `returned`, not to `cancelled`.

The access table's "Cancel a request" row has no test for the borrower's success path. The named test checks that the owner and a stranger are refused.

### Why signatures use a Crypto node

n8n Code nodes cannot read credentials, and `$env` is blocked (`N8N_BLOCK_ENV_ACCESS_IN_NODE=true` in `docker-compose.yml`). So each signed webhook works in two parts. A Crypto node computes the HMAC with the secret stored in the credential. A Code node then compares that value with the header in constant time and checks the timestamp window. The Code node never sees the secret.

### Payloads and why each field is there

Convex sends the loan-event payload to n8n. It is a flat object with fixed key order:

`event`, `toolName`, `recipientFirstName`, `recipientEmail`, `startDate`, `endDate`, `status`

The recipient is the owner for `requested` and `cancelled` events, and the borrower for the others. The payload leaves out IDs, Clerk IDs and the other party's details. n8n needs the first name and address to contact the recipient, the tool name and dates to say what the loan is, and the status to say what changed.

The overdue GET returns five keys per loan: `loanId`, `toolName`, `borrowerFirstName`, `borrowerEmail` and `endDate`. The test `returns only overdue approved loans with exactly five keys` covers this shape. The reminder POST sends `loanId`, `date` and `status`.

### HMAC and replay protection

- Signature: hex HMAC-SHA256 of `${timestamp}.${rawBody}`, sent in the headers `X-LendLoop-Timestamp` and `X-LendLoop-Signature`. For the GET request the signed body is the path and query.
- Window: a request is accepted only if its timestamp is within 5 minutes (300 seconds) of the receiver's clock. Convex checks this in `convex/lib/hmac.ts`; n8n checks it in the `Verify signature` Code node.
- Comparison: constant time on both sides.
- Replay: within the 5-minute window a captured request could be sent again. The reminder endpoint is idempotent, so a replayed POST does not create a second reminder (see below). The loan-event webhook is not idempotent on the n8n side. Nothing else limits replays.

### Idempotency

Each reminder has the key `${loanId}:${date}`. `POST /reminders` looks the key up and either creates a `reminders` row and an `automationEvents` row, or updates the existing reminder's status. Convex runs each mutation as a single transaction, so two identical POSTs cannot both insert. The test `accepts the same loanId and date twice with one reminder and one event` covers this.

### Retries

- Convex retries a failed loan-event POST to n8n after 2 s, 8 s and 32 s. After the fourth failed attempt it records a `failed` event in `automationEvents`.
- n8n's HTTP nodes in the overdue workflow make up to 3 tries (2 retries), 2000 ms apart. This deviates from the spec, which asks for backoff: n8n's node retry setting (`retryOnFail`, `maxTries`, `waitBetweenTries`) only waits a fixed time. The job runs daily and `POST /reminders` is idempotent, so a missed run is repaired by the next one.
- `GET /overdue-loans` returns at most 500 loans per run. Past that, only the 500 with the oldest end dates are reminded; paginate before the library grows that large.

### Where secrets live

| Secret | Stored in |
|---|---|
| Clerk secret key | `.env.local` (git-ignored) |
| `N8N_ENCRYPTION_KEY` | `.env` (git-ignored) |
| `N8N_TO_CONVEX_SECRET`, `CONVEX_TO_N8N_SECRET` | Convex environment variables, and n8n credentials (encrypted with `N8N_ENCRYPTION_KEY`) |

Nothing in this repository contains a secret value.

### Data location

The Convex deployment is in the eu-west-1 region (Ireland), so the application data is stored in the EU.

## Production

See `docs/production.md` for what to change before running LendLoop beyond a local setup.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Starts the Next.js dev server on port 3000. |
| `npm run build` | Builds the app. |
| `npx tsc --noEmit` | Type-checks the project. |
| `npm run lint` | Runs ESLint. |
| `npm test` | Runs the Convex function, UI and design-token tests with Vitest. |
| `npm run tokens` | Regenerates `design-system/tokens.css` from `design-system/tokens.json`. |
| `npx convex dev` | Pushes Convex functions and keeps them in sync. |
