# SEO Crew

Read [CONTRIBUTING.md](CONTRIBUTING.md) first: where things are, and the rules.

- Start: `npm run dev`, then http://localhost:4321. Before calling work done: `npm run typecheck && npm test`.
- `src/crew.ts` is the one list of agents and events. The server (`server/`) and the screen (`src/`) both read it.
- The checks only read a site (GET). Never show progress on screen that did not really happen.

## Working on a website in Claude Code

Use the [SEO Crew CLI or slash commands](README.md#claude-code-cli-and-plugin) from the target website checkout. The local plugin selects the appropriate playbooks from the three packs. The dashboard runs its existing audit and reporting workflow.

## Building an agent
We follow OpenAI's [practical guide to building agents](https://openai.com/business/guides-and-resources/a-practical-guide-to-building-ai-agents/). What that means here:

1. **Is a model needed?** Facts are checked by plain code (`server/checks.ts`). A model is only for judging or writing.
2. **Best model first.** Start with Opus, score it with `npm run eval -- <site>`, and only then try a smaller one: `npm run eval -- <site> claude-sonnet-5-6`. Results: `evals/`.
   An eval uses the person's Claude account: ask first.
3. **Tools** get a line in `server/tools.ts` with a risk. The model only reads. An action runs in our code after a yes. High risk is not built.
4. **Instructions** come from `instructions()` in `server/think.ts`: numbered steps, and what to do when something is unusual. Use our own documents and the skill packs as the source.
5. **One controller:** `server/run.ts` gives out the work. Agents never start each other. Add a new agent only when an existing one can't do the job well.
6. **Guardrails, in and out** (`server/guards.ts`): take out private details and orders, then check the result against rules. A new kind of mistake becomes a new rule with a test.
7. **Limits:** one correction, two failed tries, then a person decides. Every run has a time and step limit.
8. **A person says yes** before Opus starts and before anything is saved.
