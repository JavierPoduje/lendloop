# LendLoop spec

A neighbourhood tool-lending board. Neighbours list tools they're willing to lend, ask to borrow each other's tools for a date range, and get notifications and reminders sent by n8n.

**Tagline:** "Borrow what you need. Lend what you don't."

This is the full scope. Anything not listed here is out of scope.

## Stack (fixed)

- Next.js 16 (App Router), TypeScript, Tailwind. Already set up.
- Clerk for auth. Already set up (`proxy.ts`, `<ClerkProvider>`).
- Convex for data and backend logic. Already set up and connected to Clerk (`convex/auth.config.ts`, `components/ConvexClientProvider.tsx`).
- n8n, self-hosted with Docker for local development.

Read `AGENTS.md` and the Convex skills in `.agents/skills/` before writing code. Next.js 16 and Convex both have newer APIs than most training data.

## Data model (Convex)

### `users`
| field | type | notes |
|---|---|---|
| `clerkId` | string | `identity.subject`. Unique index `by_clerkId`. |
| `name` | string | Display name from Clerk. |
| `email` | string | From Clerk. Used only for notifications. |
| `role` | `"admin" \| "user"` | Default `"user"`. |
| `trustedLender` | boolean | Default `false`. Only admins can change it. |

- Create or update the row with a `users.store` mutation that the client calls once after sign-in (the standard Convex + Clerk "store user" pattern). No Clerk webhook.
- **Admin bootstrap:** a declared Convex env var `ADMIN_EMAILS` (comma-separated). `users.store` sets `role: "admin"` when the email is in that list. Roles never come from the client.

### `tools`
| field | type | notes |
|---|---|---|
| `ownerId` | `Id<"users">` | Index `by_owner`. |
| `name` | string | Required, trimmed, max 80 chars. |
| `category` | union | `"power_tools" \| "hand_tools" \| "garden" \| "kitchen" \| "camping" \| "cleaning" \| "other"`. Index `by_category`. |
| `condition` | union | `"new" \| "good" \| "fair" \| "worn"` |
| `description` | string | Max 500 chars. |

### `loans` (a borrow request and what happens to it)
| field | type | notes |
|---|---|---|
| `toolId` | `Id<"tools">` | Index `by_tool`. |
| `ownerId` | `Id<"users">` | Copied from the tool when the request is created. Index `by_owner`. |
| `borrowerId` | `Id<"users">` | Index `by_borrower`. |
| `startDate` | string | ISO date `YYYY-MM-DD`. |
| `endDate` | string | ISO date. Must be on or after `startDate`, and `startDate` can't be in the past. |
| `status` | union | `"requested" \| "approved" \| "declined" \| "cancelled" \| "returned"`. Index `by_status_endDate` on `["status", "endDate"]`. |

Status transitions (anything else is rejected):
- `requested` → `approved` or `declined`: tool owner only.
- `requested` → `cancelled`: borrower only.
- `approved` → `returned`: tool owner only. (The owner confirms they got it back.)

Rules:
- A user can't request their own tool.
- Approving a request is rejected if it overlaps an already-approved loan for the same tool.
- **Overdue** = `status === "approved"` and `endDate` < today (UTC).

### `reminders` (write-backs from the overdue workflow)
| field | type | notes |
|---|---|---|
| `loanId` | `Id<"loans">` | |
| `date` | string | ISO date the reminder is for. |
| `status` | `"sent" \| "failed"` | |
| `idempotencyKey` | string | `${loanId}:${date}`. Index `by_idempotencyKey`. |

### `automationEvents` (activity shown on each loan; this is the bonus)
| field | type | notes |
|---|---|---|
| `loanId` | `Id<"loans">` | Index `by_loan`. |
| `kind` | `"request_notification" \| "overdue_reminder"` | |
| `status` | `"sent" \| "failed"` | |
| `at` | number | `Date.now()` |

## Access control (enforced in Convex, not only in the UI)

Write two helpers in `convex/lib/auth.ts` and use them in **every** public query and mutation:
- `requireUser(ctx)`: reads `ctx.auth.getUserIdentity()`, looks up the `users` row by `clerkId`, and throws if either is missing.
- `requireAdmin(ctx)`: `requireUser`, then throws unless `role === "admin"`.

| Action | Who |
|---|---|
| See available tools (public page): name and category only | Anyone, signed out included |
| See all tools with availability, filter by category | Signed-in users |
| Create a tool | Signed-in users |
| Edit or delete a tool | Its owner |
| Remove any tool | Admin |
| Request to borrow | Signed-in users, not on their own tool |
| Approve, decline, mark returned | The tool's owner |
| Cancel a request | Its borrower |
| See a loan | Its borrower, its owner, or an admin |
| See all loans | Admin |
| Mark or unmark "Trusted Lender" | Admin |

- The public query returns `{ _id, name, category }` only, built field by field. Never spread the document, so owner details can't leak.
- Deleting a tool that has `requested` or `approved` loans is rejected. Admin removal also cancels its open requests.
- Validate every argument with Convex validators (`v.*`).

## Pages

Keep the layout simple: a top nav with the logo text, links to the views and Clerk's `<UserButton />`. Tailwind only, no component library.

- **`/` (public):** name, tagline and a read-only list of available tools (name and category) from the public query. A "Sign in to lend or borrow" button using Clerk's `<SignInButton>`. Signed-in users see a "Browse tools" link instead.
- **`/tools`:** every tool with an availability badge ("Available" or "On loan until …"), a category filter, and a "Request to borrow" form (date range) on tools that aren't yours. A "Trusted Lender" badge next to trusted owners.
- **`/my-listings`:** your tools, with add, edit and delete.
- **`/my-requests`:** loans where you're the borrower, with status, a cancel button while `requested`, and an overdue label.
- **`/incoming`:** requests on your tools, with approve, decline and mark returned.
- **`/admin`** (admins only; the Convex queries enforce it, and the page also hides itself): all loans, remove any listing, toggle Trusted Lender.
- **Each loan** shows its recent automation activity, e.g. "Reminder sent 2 days ago" or "Owner notified 5 min ago".

Protect `/tools`, `/my-listings`, `/my-requests`, `/incoming` and `/admin` with `createRouteMatcher` in `proxy.ts`. This is on top of the Convex checks, not a replacement for them.

## n8n integration

### Shared secrets (env vars only)
- `N8N_WEBHOOK_URL`: the n8n webhook URL that Convex calls.
- `N8N_TO_CONVEX_SECRET`: for requests from n8n to Convex.
- `CONVEX_TO_N8N_SECRET`: for requests from Convex to n8n.

On Convex, set them with `npx convex env set` and declare them in `convex/convex.config.ts`. In n8n, store them as **n8n credentials**. They must never appear in code, in `.env.example` values, or in exported workflow JSON.

### Signing (both directions)
- Headers: `X-LendLoop-Timestamp` (unix seconds) and `X-LendLoop-Signature` = hex HMAC-SHA256 of `${timestamp}.${rawBody}`. For GETs, `rawBody` is the request path including its query.
- The receiver recomputes the signature, compares it in constant time, and rejects a timestamp more than 5 minutes old (replay protection).
- In Convex HTTP actions, use the Web Crypto API (`crypto.subtle`).

### Workflow 1: request notification
1. When a loan is created or its status changes, the mutation calls `ctx.scheduler.runAfter(0, internal.notify.sendLoanEvent, { loanId })`. Never call the network from a mutation.
2. The internal action loads only what the notification needs: event type, tool name, recipient's first name and email, dates and status. It POSTs that to `N8N_WEBHOOK_URL`, signed.
3. In n8n: Webhook → verify signature (Code node, secret from credentials) → reject if invalid → "send" the notification. A logged mock is fine; use a Set or Code node that logs it. Recipient: the owner for a new request; the borrower for approved, declined or returned.
4. Convex records an `automationEvents` row with `sent` on a 2xx, and `failed` after retries are exhausted.

### Workflow 2: overdue reminders
1. Schedule trigger, daily.
2. Signed `GET {CONVEX_SITE_URL}/overdue-loans` (a Convex HTTP action). It verifies the signature and returns `[{ loanId, toolName, borrowerFirstName, borrowerEmail, endDate }]`. Nothing else.
3. For each loan, send the reminder (a logged mock is fine).
4. Signed `POST {CONVEX_SITE_URL}/reminders` with `{ loanId, date, status }`. Convex upserts by `idempotencyKey = loanId:date`, so a retry never creates a duplicate reminder or event, and it also writes an `automationEvents` row.

### Failures
- Retry on HTTP nodes (3 tries, with backoff).
- An **error workflow** (Error Trigger) attached to both workflows that logs the failed workflow, node and error, so nothing fails silently.
- On the Convex side, `sendLoanEvent` retries up to 3 times with backoff (re-scheduling itself), then records `failed`.

### Files
- `docker-compose.yml`: n8n, with `N8N_ENCRYPTION_KEY` read from env.
- `n8n/request-notification.json`, `n8n/overdue-reminders.json`, `n8n/error-workflow.json`: exported workflows. **Before committing, grep them for any secret value.**

## Tests

Use `convex-test` with Vitest (see `.agents/skills/convex-test`). At minimum:
- A user can't edit, delete or approve on someone else's tool.
- A non-admin can't call any admin function.
- The public query never returns owner fields.
- Invalid status transitions are rejected.
- Approving an overlapping request is rejected.
- `/reminders` with the same `loanId:date` twice creates one row.
- A request with a bad or expired signature is rejected.

## Deliverables

- [ ] The app source in this repo.
- [ ] The exported n8n workflows in `n8n/`.
- [ ] `README.md` with:
  - local setup: Clerk, Convex and n8n (`docker compose up`), step by step
  - every env var, with what it's for (no values), plus a `.env.example`
  - an architecture overview: a short diagram of browser ↔ Convex ↔ n8n
  - security and data-minimisation decisions: where access checks live, what each payload contains and why, HMAC and replay protection, idempotency, where secrets live, and that data is stored in Convex's EU region (Ireland)
- [ ] `docs/production.md`: what I'd change to run this in production.

## Definition of done

- `npm run build`, `npx tsc --noEmit` and the tests pass.
- Starting from a fresh clone, the README alone is enough to get everything running.
- Every row of the access-control table has a Convex check, and every check has a test or is covered by one.
- There are no secrets in git (`git log -p | grep` for each secret's prefix returns nothing).
