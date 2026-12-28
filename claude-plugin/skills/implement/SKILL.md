---
name: implement
description: Apply a specifically requested website SEO fix to the local project and verify the actual changes.
argument-hint: "<approved change and checkout, if different from current>"
---

Request: $ARGUMENTS

Read `${CLAUDE_PLUGIN_ROOT}/skills/workflow.md` (its packs are under `${CLAUDE_PLUGIN_ROOT}/../packs/`) and the target's project instructions. Identify the local
checkout and edits authorized by the user. When a request leaves material scope unclear, establish that scope first.
Inspect current code and preserve unrelated work. Apply the smallest change that addresses the confirmed finding,
then run the target's relevant checks and inspect the changed output. Report what changed, what passed and any checks
left open. Keep the result local unless a separate release is authorized.
