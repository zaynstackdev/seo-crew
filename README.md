<div align="center">

# Site Crew

**120 AI subagents check your website, one by one, and ask you before anything happens.**<br>
Watch them work as swinging 3D badges, on your own computer.

[![Tests](https://github.com/zaynstackdev/site-crew/actions/workflows/ci.yml/badge.svg)](https://github.com/zaynstackdev/site-crew/actions/workflows/ci.yml)
[![MIT licence](https://img.shields.io/badge/licence-MIT-ffd21f)](LICENSE)
[![Runs on your computer](https://img.shields.io/badge/runs-on%20your%20computer-1b3f91)](#what-leaves-your-computer)

<img src="media/crew.gif" width="760" alt="The crew at work: badges turn yellow while they check a site and orange when they need an answer">

</div>

You type a website. Eight little robots in hard hats send out their teams. A badge turns **yellow** while its agent works,
**white** when it's done, and **orange** when it needs you. Nothing is faked for the show: every line on screen is a step that
really happened.

## Try it

You need [Node.js 24](https://nodejs.org) or newer and git.

```bash
git clone https://github.com/zaynstackdev/site-crew.git
cd site-crew
npm install
npm start
```

That's it. The first start fetches the skills and opens the app. **Eight checks are free and need no account at all.**

For the thinking agents, install [Claude Code](https://claude.com/claude-code) and sign in. The crew starts your own copy of it
in the background. No Claude plan? Run `npm run keys` and add an Anthropic API key instead.

## What it does

| | |
|---|---|
| <img src="media/asks.jpg" alt="An orange box asks: The site is hidden from Google. Open it to search?"> | **It asks first.** When something is missing, the crew stops and waits: add it to your list, later, or skip. |
| <img src="media/team.jpg" alt="Fourteen badges of the offer team hang on three rails"> | **Every leader has a team.** Pick one agent, a whole team, or everything. Pull a badge to swing it, click it to read the back. |
| <img src="media/report.jpg" alt="A report with a verdict, a list of things to do and what was found"> | **You get work you can use.** A verdict, a short to-do list with the words to use, and what it could not check. |

That last picture is real. We ran the crew on our own site, and it told us that our main button was a dead end for almost every
visitor. It was right, so we changed it.

## Meet the crew

| Leader | Looks after | Subagents |
|---|---|---|
| **Scout** | Basics: can Google reach and read the site | 17 |
| **Tess** | Pages: titles, text, pictures, structured data | 16 |
| **Abby** | Search: Google and AI answers | 15 |
| **Quill** | Blog: what, why and how articles | 16 |
| **Atlas** | Rivals: alternatives, versus, positioning | 14 |
| **Penny** | Offer: price, pop-ups, sign-up, referral | 14 |
| **Pix** | Launch: social, email, press, ads | 15 |
| **Dot** | Numbers: speed, Bing, what to measure | 13 |

**11 are plain code** and cost nothing (three want a free key: Google PageSpeed, Bing, Firecrawl). **95 think with Claude**, each
following its own skill. **14 can't run yet** and tell you why. 19 are for a shop, a local business, an app or a blog with
articles, and stay hidden until you switch them on.

## How it keeps the AI honest

- **Code decides, Claude thinks.** Which agent runs, in what order and when to stop is plain code, the same every time.
- **Read only.** Claude can search and open web pages. It can't touch your files, run commands or change a website.
- **Checked before you see it.** Outside pages must really have come up in its search. Made-up search numbers, ranking promises and
  hype are refused. It gets one chance to correct itself, and then you see what is still wrong.
- **Your allowance is safe.** Only what you tick runs, and after every 10 Claude jobs the crew asks if it should go on.
- **Two yeses.** One before Claude starts, one before anything is saved.

It follows OpenAI's [practical guide to building agents](https://openai.com/business/guides-and-resources/a-practical-guide-to-building-ai-agents/).

## What leaves your computer

The app runs on `localhost` and has no server of ours, no account and no tracking. It opens the website you type. Thinking agents
send that site's public text to Claude, with email addresses and phone numbers taken out. With a key, the site's address goes to
Google, Bing or Firecrawl. Keys stay in `.env.local`, readable only by you, and never reach Claude, the screen or an error message.

## Good to know

- One Claude job takes about a minute and reads roughly 40,000 to 60,000 tokens from your plan or key.
- It finds and plans. It doesn't change your site yet.
- This is a first version. All free checks are tested, but only a few of the 95 thinking agents have been tried on real sites. If
  one gives you nonsense, [tell us](https://github.com/zaynstackdev/site-crew/issues): that is the most useful thing you can do.
- Tried on macOS. Linux should work. Windows is untested.

## Make it yours

| Command | What it does |
|---|---|
| `npm start` | Opens the crew at http://localhost:4321 |
| `npm run keys` | Adds keys: hidden while you paste, tested, then saved |
| `npm run setup` | Fetches the skills again |
| `npm test` | Runs the tests. They never call Claude |
| `npm run eval -- yoursite.com` | Scores the article planner, to compare models |

Every agent is one line in [`src/crew.ts`](src/crew.ts). Want a new one? Read [CONTRIBUTING.md](CONTRIBUTING.md).

## Standing on their shoulders

The 117 commands come from three wonderful skill packs. They are fetched from their own homes, not copied here. Please star them too:

- [claude-seo](https://github.com/AgriciDaniel/claude-seo) and [claude-blog](https://github.com/AgriciDaniel/claude-blog) by Agrici Daniel (MIT)
- [marketingskills](https://github.com/coreyhaines31/marketingskills) by Corey Haines (MIT)

The badges are drawn with [three.js](https://threejs.org) and [React Three Fiber](https://github.com/pmndrs/react-three-fiber).

---

<div align="center">

Made by [ZaynStack](https://zaynstack.com), a small independent app studio. **If the crew found something on your site, a star helps
others find the crew.**

MIT licence. Not affiliated with Anthropic, Google, Microsoft, Firecrawl or OpenAI.

</div>
