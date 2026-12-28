## What

<!-- What this PR changes, in two or three sentences a reviewer can read in 30 seconds. -->

## Why

<!-- The problem or goal behind it. Link the issue or spec section if there is one. -->

## How

<!-- The approach and the decisions a reviewer might question: alternatives you rejected and why, trade-offs, anything that deviates from docs/spec.md. -->

## Risk

<!-- What could break and for whom. Delete the lines that don't apply. -->

- Access control: <!-- which rows of the access table this touches, and the test that covers each -->
- Data: <!-- schema or index changes, and whether existing rows still fit -->
- Automation: <!-- n8n workflow, payload or signature changes; whether the exported JSON was re-checked for secrets -->
- Config: <!-- new or renamed env vars, and where they are documented -->

## Testing

- [ ] `npm test`
- [ ] `npx tsc --noEmit`
- [ ] `npm run lint`
- [ ] `npm run build`
- [ ] Checked by hand: <!-- what you clicked through, as which user -->

## Follow-ups

<!-- Anything deliberately left out of this PR, or "None". -->
