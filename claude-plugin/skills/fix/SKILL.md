---
name: fix
description: Turn website SEO findings into a prioritized, verifiable fix plan for the selected project.
argument-hint: "<finding or requested change>"
---

Request: $ARGUMENTS

Read `${CLAUDE_PLUGIN_ROOT}/skills/workflow.md` (its packs are under `${CLAUDE_PLUGIN_ROOT}/../packs/`) and the audit kit's `seo-fix-plan/SKILL.md`. Confirm each
finding against the page or project before proposing a fix. Give the location, change, expected outcome and verification
for each item. Return the plan without editing. An explicit implementation request uses `seo-crew:implement`.
