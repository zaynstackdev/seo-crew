<div align="center">

# SEO Crew: an open source AI SEO agent for Claude Code

**120 AI subagents check your website, one by one, and ask you before anything happens.**<br>
Watch them work as swinging 3D badges, on your own computer.

[![Tests](https://github.com/zaynstackdev/seo-crew/actions/workflows/ci.yml/badge.svg)](https://github.com/zaynstackdev/seo-crew/actions/workflows/ci.yml)
[![MIT licence](https://img.shields.io/badge/licence-MIT-ffd21f)](LICENSE)
[![Runs on your computer](https://img.shields.io/badge/runs-on%20your%20computer-1b3f91)](#what-leaves-your-computer)

<img src="media/crew.gif" width="760" alt="The crew at work: badges turn yellow while they check a site and orange when they need an answer">

</div>

**SEO Crew is a free, open source AI SEO agent for your own computer.** You type a website, and its 120 subagents check SEO, content,
AI search, pricing and launch. Eight checks are plain code and need no account. The rest think with Claude, through your own Claude Code
or API key. It plans and reports. It never changes your site.

Eight little robots in hard hats lead the teams. A badge turns **yellow** while its agent works, **white** when it's done, and **orange**
when it needs you. Nothing is faked for the show: every line on screen is a step that really happened.

[Try it](#try-it) · [How it works](#how-does-seo-crew-work) · [Claude for SEO](#how-to-use-claude-for-seo-with-seo-crew) ·
[Compare](#seo-crew-compared-with-other-seo-tools) · [FAQ](#frequently-asked-questions)

## Try it

You need [Node.js 24](https://nodejs.org) or newer and git.

```bash
git clone https://github.com/zaynstackdev/seo-crew.git
cd seo-crew
npm install
npm start
```

That's it. The first start fetches the skills and opens the app. **Eight checks are free and need no account at all.**

For the thinking agents, install [Claude Code](https://claude.com/claude-code) and sign in. The crew starts your own copy of it
in the background. No Claude plan? Run `npm run keys` and add an Anthropic API key instead of signing in.

## Claude Code CLI and plugin

The local plugin uses the same three packs as the dashboard: claude-seo, marketingskills for the
website, and claude-blog. The site audit kit supplies focused audits and fix plans. If the packs are
missing, follow [setup](#try-it) from this checkout first.

Run from the website checkout you want Claude to work in. On this Mac, `seo-agent` is on the shell path.
On another machine, use the absolute path to this checkout's `bin/seo-agent`.

```shell
seo-agent
seo-agent ask "What is the right canonical for these paginated pages?"
seo-agent audit "https://example.com"
seo-agent fix "Plan fixes for duplicate titles on the product pages"
seo-agent implement "Update the product title template to use the product name and brand"
```

The first three named commands start in Claude's read-only plan mode. `implement` applies an explicitly
requested change locally with normal Claude Code permissions. The audit target can be a URL, a local
site checkout, or a data export. Use the target project's checks to verify an implementation.

To load the same plugin directly in Claude Code, run
`claude --plugin-dir=/absolute/path/to/SeoAgent/claude-plugin` from the target checkout. Then use
`/seo-crew:ask`, `/seo-crew:audit`, `/seo-crew:fix` or `/seo-crew:implement` in the session.
Keep the local plugin directory alongside the checkout's `packs/`.
[Claude Code plugins](https://code.claude.com/docs/en/plugins/overview)

## What does SEO Crew do?

| | |
|---|---|
| <img src="media/asks.jpg" alt="An orange box asks: The site is hidden from Google. Open it to search?"> | **It asks first.** When something is missing, the crew stops and waits: add it to your list, later, or skip. |
| <img src="media/team.jpg" alt="Fourteen badges of the offer team hang on three rails"> | **Every leader has a team.** Pick one agent, a whole team, or everything. Pull a badge to swing it, click it to read the back. |
| <img src="media/report.jpg" alt="A report with a verdict, a list of things to do and what was found"> | **You get work you can use.** A verdict, a short to-do list with the words to use, and what it could not check. |

That last picture is real. We ran the crew on our own site, and it told us that our main button was a dead end for almost every
visitor. It was right, so we changed it.

## Which SEO checks are in it?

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

## How does SEO Crew work?

1. **You type a website and tick the agents you want:** one, a whole team, or everything.
2. **Code checks read the site.** They look at robots.txt, the sitemap, titles, structured data, pictures and more, on up to 12 main pages.
3. **You say yes, then Claude starts.** Each thinking agent follows one skill, reads the site's public text, and may search the web.
4. **Code checks Claude's answer.** Sources that never came up in its search, made-up search numbers and ranking promises are sent back.
5. **You decide.** Keep a report and it is saved as a file on your computer. Drop it and it's gone.

## How to use Claude for SEO with SEO Crew

1. Install [Claude Code](https://claude.com/claude-code). Sign in with your Claude plan, or run `npm run keys` to use an Anthropic API key.
2. Run `npm start` and type your website.
3. Run the eight free checks first. They cost nothing.
4. Pick one team, for example **Abby** for Google and AI answers, and press start.
5. Read the to-do list, change your site, and run the same agents again.

## How does it keep the AI honest?

- **Code decides, Claude thinks.** Which agent runs, in what order and when to stop is plain code, the same every time.
- **Read only.** Claude can search and open web pages. It can't touch your files, run commands or change a website.
- **Checked before you see it.** Outside pages must really have come up in its search. Made-up search numbers, ranking promises and
  hype are refused. It gets one chance to correct itself, and then you see what is still wrong.
- **Your allowance is safe.** Only what you tick runs, and after every 10 Claude jobs the crew asks if it should go on.
- **Two yeses.** One before Claude starts, one before anything is saved.

It follows OpenAI's [practical guide to building agents](https://openai.com/business/guides-and-resources/a-practical-guide-to-building-ai-agents/).

## What leaves your computer?

The app runs on `localhost` and has no server of ours, no account and no tracking. It opens the website you type. Thinking agents
send that site's public text to Claude, with email addresses and phone numbers taken out. With a key, the site's address goes to
Google, Bing or Firecrawl. Keys stay in `.env.local`, readable only by you, and never reach Claude, the screen or an error message.

## Good to know

- One Claude job takes about a minute and reads roughly 40,000 to 60,000 tokens from your plan or key.
- It finds and plans. It doesn't change your site yet.
- This is a first version. All free checks are tested, but only a few of the 95 thinking agents have been tried on real sites. If
  one gives you nonsense, [tell us](https://github.com/zaynstackdev/seo-crew/issues): that is the most useful thing you can do.
- Tried on macOS. Linux should work. Windows is untested.

## SEO Crew compared with other SEO tools

Pick by the job. These tools overlap less than it looks, and two of them can sit side by side.

| | SEO Crew | [Claude SEO](https://github.com/AgriciDaniel/claude-seo) | [OpenSEO](https://github.com/every-app/open-seo) | [Screaming Frog](https://www.screamingfrog.co.uk/seo-spider/) | [Ahrefs](https://ahrefs.com/pricing) |
|---|---|---|---|---|---|
| **What it is** | A local app with 120 AI subagents | A plugin inside Claude Code | An SEO suite you can host | A desktop crawler | An online SEO suite |
| **Best for** | Watching and approving each step, from SEO to launch | A full SEO audit in the terminal | Keywords, rank tracking, backlinks | Crawling large sites | Backlink and keyword data |
| **Price** | Free, MIT | Free, MIT | Free, MIT, or $10 a month hosted | Free to 500 URLs, then £199 a year | Free for your own site, plans from $29 a month |
| **What you bring** | Nothing for 8 checks, then Claude | Claude Code | A DataForSEO key, if you host it | Nothing | An account |
| **Search volumes and backlinks** | No volumes. Bing links with a free key | With extensions | Yes | No | Yes |

Read on each project's own pages on 25 December 2026, Screaming Frog's price through a search result. Prices change, so check before you buy.
We have not tested the others side by side. Something wrong? [Tell us](https://github.com/zaynstackdev/seo-crew/issues).

**In short:** want one deep audit in the terminal? Take Claude SEO: many of our agents follow its skills. Need search volumes or
backlinks? Take OpenSEO or Ahrefs. Have thousands of pages? Take Screaming Frog. Want to see every step, say yes or no, and go from SEO to
pricing and launch in one place? That's SEO Crew.

## Make it yours

| Command | What it does |
|---|---|
| `npm start` | Opens the crew at http://localhost:4321 |
| `npm run keys` | Adds keys: hidden while you paste, tested, then saved |
| `npm run setup` | Fetches the skills again |
| `npm test` | Runs the tests. They never call Claude |
| `npm run eval -- yoursite.com` | Scores the article planner, to compare models |

Every agent is one line in [`src/crew.ts`](src/crew.ts). Want a new one? Read [CONTRIBUTING.md](CONTRIBUTING.md).

## Frequently asked questions

### Can Claude do SEO for my website?

Yes, a good part of it. Claude can read your pages, judge the text, plan articles, compare rivals and write titles. It can't see your
rankings or real search volumes by itself, and it can't promise a position on Google. SEO Crew gives Claude one job at a time and
checks each answer before you see it.

### Is SEO Crew free?

Yes. SEO Crew is free and open source under the MIT licence, and eight checks need no account. The thinking agents use your own Claude plan
or Anthropic API key. Three more checks need a key from Google PageSpeed, Bing or Firecrawl. All three have a free plan.

### What does one AI SEO agent cost to run?

One Claude job reads roughly 40,000 to 60,000 tokens and takes about a minute. On a Claude plan, that counts towards your plan's limits. With an
API key, reading alone is about $0.16 to $0.24 at the Claude Opus 5.6 list price of $4 per million tokens (December 2026). The answer and web
searches come on top.

### Do I need Claude Code?

Not for the eight free checks. For the 95 thinking agents you need Claude Code, signed in or with an Anthropic API key. SEO Crew starts
your own copy of it in the background, so there is no extra account with us.

### Does it help my site show up in ChatGPT and Google's AI answers?

It checks what you control: whether pages can be read, whether they answer real questions clearly, and whether facts have sources. Nobody
can promise a mention in an AI answer. Google says that
[optimising for its AI search is still SEO](https://developers.google.com/search/docs/appearance/ai-features), with no special markup to add.

### Will it change my website or publish anything?

No. SEO Crew only reads public pages. Claude gets two tools, web search and opening web pages. It can't touch your files, run commands or
sign in anywhere. Reports are saved on your computer, and only after you say yes.

### Is SEO Crew a Claude SEO skill?

No, it's an app that runs skills. It fetches three open source packs with 117 commands, claude-seo, claude-blog and marketingskills, and gives
each command its own agent, badge and check. You can also use those packs directly in Claude Code, without SEO Crew.

### Does it work on Windows and Linux?

It's built and tried on macOS. Linux should work, and its tests run there on every change. Windows is untested. You need Node.js 24 or
newer and git.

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
