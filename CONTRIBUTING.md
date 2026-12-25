# Helping the crew

Thank you! Small fixes are welcome as a pull request. For something bigger, open an issue first.

```bash
npm install && npm run setup
npm run dev         # http://localhost:4321
npm run typecheck && npm test
```

## Where things are

| Place | What |
|---|---|
| `src/crew.ts` | The one list of leaders and subagents. The server and the screen both read it |
| `server/checks.ts` | The free checks, plain code |
| `server/skill.ts` | Runs a subagent by its skill file |
| `server/guards.ts` | What may go in to Claude, and the rules its answer must pass |
| `server/run.ts` | The one controller: order, questions, limits |
| `src/scene/` | The 3D wall: straps, badges, robots |

## Rules

1. **Is a model needed?** If plain code can check it, write a check.
2. **Never show progress that didn't happen.** Every line on screen comes from a real step.
3. **Claude only reads.** Anything that writes runs in our code, after a yes. Every tool has a risk in `server/tools.ts`.
4. **A new kind of mistake becomes a new rule** in `server/guards.ts`, with a test.
5. **Tests never call Claude or an outside service.** They bring their own stand-ins.
6. Words on screen are plain English that a shop owner understands.

Found a security problem? Please write to hello@zaynstack.com instead of opening an issue.
