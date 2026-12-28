---
name: audit
description: Run a read-only SEO audit for a public site, single URL, supplied export, or local website checkout.
argument-hint: "<URL, export, or local site>"
---

Request: $ARGUMENTS

Read `${CLAUDE_PLUGIN_ROOT}/skills/workflow.md` (its packs are under `${CLAUDE_PLUGIN_ROOT}/../packs/`). Choose the whole-site, page, code, or export playbook
in the audit kit. For a full site audit, assess the three packs in order and account for each applicable check
individually. Start with the URL or checkout requested. Return findings with evidence, impact and a verification step,
then list checks that could not run and why. Keep the site and checkout read-only.
