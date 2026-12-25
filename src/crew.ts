import type { KeyName } from './keys.ts'
import type { Use } from '../server/opus.ts'
import type { Plan } from './plan.ts'
import type { Report } from './report.ts'

// The crew: 8 lead agents, and under them one subagent for every command of the three packs.
// The server and the screen both read this list. Order here is the order they work in.
export type LeadId = 'scout' | 'tess' | 'abby' | 'quill' | 'atlas' | 'penny' | 'pix' | 'dot'
export type Pack = 'seo' | 'marketing' | 'blog' | 'own'
export type CheckId = 'crawl' | 'sitemap' | 'tags' | 'schema' | 'images' | 'blog' | 'faq' | 'price' | 'speed' | 'bing' | 'map'
export type Condition = 'articles' | 'shop' | 'local' | 'app'
export type AgentState = 'asleep' | 'working' | 'asking' | 'done' | 'later' | 'failed'
export type Level = 'ok' | 'warn' | 'missing'
export type Answer = 'build' | 'later' | 'skip' | 'keep' | 'drop'
export type Choice = { answer: Answer; label: string }
export type Finding = { level: Level; text: string }
export type Made = { use: Use; problems: string[] } & ({ kind: 'plan'; plan: Plan } | { kind: 'report'; report: Report })

export type Head = 'box' | 'round' | 'wide' | 'tall'
export type Lead = { id: LeadId; name: string; word: string; job: string; head: Head; helmet: string }
export type Command = {
  id: string
  pack: Pack
  name: string
  job: string
  lead: LeadId
  /** code: a free check. opus: thinks with Claude, through your own Claude Code. off: can't run here, `off` says why. */
  how: 'code' | 'opus' | 'off'
  check?: CheckId
  when?: Condition
  off?: string
  /** A free check that needs a key first. */
  key?: KeyName
}

export const PACKS: Record<Pack, { label: string; helmet: string; repo?: string }> = {
  seo: { label: 'SEO', helmet: '#ff6a13', repo: 'AgriciDaniel/claude-seo' },
  marketing: { label: 'Marketing', helmet: '#2f7de1', repo: 'coreyhaines31/marketingskills' },
  blog: { label: 'Blog', helmet: '#f4f5f7', repo: 'AgriciDaniel/claude-blog' },
  own: { label: 'Site crew', helmet: '#ffd21f' },
}

export const LEADS: Lead[] = [
  { id: 'scout', name: 'Scout', word: 'BASICS', job: 'Can Google reach and read the site?', head: 'round', helmet: '#ff6a13' },
  { id: 'tess', name: 'Tess', word: 'PAGES', job: 'Titles, text, pictures, data', head: 'wide', helmet: '#f4f5f7' },
  { id: 'abby', name: 'Abby', word: 'SEARCH', job: 'Found on Google and in AI answers', head: 'box', helmet: '#2f7de1' },
  { id: 'quill', name: 'Quill', word: 'BLOG', job: 'What, why and how articles', head: 'tall', helmet: '#ff6a13' },
  { id: 'atlas', name: 'Atlas', word: 'RIVALS', job: 'Alternatives, versus, positioning', head: 'wide', helmet: '#2f7de1' },
  { id: 'penny', name: 'Penny', word: 'OFFER', job: 'Price, pop-ups, sign-up, referral', head: 'round', helmet: '#f4f5f7' },
  { id: 'pix', name: 'Pix', word: 'LAUNCH', job: 'Getting the word out', head: 'tall', helmet: '#2f7de1' },
  { id: 'dot', name: 'Dot', word: 'NUMBERS', job: 'What works and what does not', head: 'box', helmet: '#ff6a13' },
]

type Extra = { check: CheckId; key?: KeyName } | { when: Condition } | { off: string }
type Row = [id: string, job: string, extra?: Extra]
const KEY = 'Needs a paid account or key'
const VISITS = 'Needs visitor statistics, and none are connected'
const team = (lead: LeadId, rows: Row[]): Command[] => rows.map(([id, job, extra = {}]) => {
  const [pack, name] = id.split(':') as [Pack, string]
  return { id, pack, name, job, lead, how: 'check' in extra ? 'code' : 'off' in extra ? 'off' : 'opus', ...extra }
})

export const COMMANDS: Command[] = [
  ...team('scout', [
    ['seo:technical', 'Can Google reach the site?', { check: 'crawl' }],
    ['seo:sitemap', 'Does every listed page open?', { check: 'sitemap' }],
    ['seo:audit', 'The whole site, area by area'],
    ['marketing:seo-audit', 'What holds the site back in search'],
    ['marketing:site-architecture', 'Pages, menus and links between them'],
    ['seo:agentic', 'Can AI agents use the site?'],
    ['seo:hreflang', 'Language tags'],
    ['seo:local', 'Search for a local business', { when: 'local' }],
    ['seo:maps', 'Map listings', { when: 'local' }],
    ['blog:multilingual', 'Articles in more languages', { when: 'articles' }],
    ['blog:translate', 'Translate an article', { when: 'articles' }],
    ['blog:localize', 'Fit an article to a country', { when: 'articles' }],
    ['blog:locale-audit', 'Check all language versions', { when: 'articles' }],
    ['seo:shopify', 'Read a Shopify store', { off: 'Needs admin access to a Shopify store' }],
    ['seo:firecrawl', 'Pages the sitemap forgot', { check: 'map', key: 'firecrawl' }],
    ['seo:setup', "Install the pack's own tool", { off: "Only for the pack's own tool, not needed here" }],
    ['seo:doctor', "Check the pack's own tool", { off: "Only for the pack's own tool, not needed here" }],
  ]),
  ...team('tess', [
    ['seo:page', 'Titles, descriptions, headings', { check: 'tags' }],
    ['seo:schema', 'Structured data', { check: 'schema' }],
    ['seo:images', 'Pictures and their descriptions', { check: 'images' }],
    ['seo:content', 'Is the text useful and trusted?'],
    ['seo:sxo', 'Does the page fit the search?'],
    ['marketing:copywriting', 'Better words for the main pages'],
    ['marketing:copy-editing', 'Clean up the words there now'],
    ['marketing:cro', 'More visitors who act'],
    ['marketing:schema', 'Which structured data to add'],
    ['marketing:image', 'Which pictures the site needs'],
    ['seo:programmatic', 'Many pages from one pattern'],
    ['marketing:programmatic-seo', 'Is a page pattern worth it?'],
    ['seo:ecommerce', 'Shop pages', { when: 'shop' }],
    ['blog:schema', 'Structured data for articles', { when: 'articles' }],
    ['blog:seo-check', 'Last check of an article', { when: 'articles' }],
    ['seo:image-gen', 'Make pictures with AI', { off: KEY }],
  ]),
  ...team('abby', [
    ['own:faq', 'Questions and answers', { check: 'faq' }],
    ['seo:geo', 'Seen in AI answers'],
    ['marketing:ai-seo', 'Named by ChatGPT and others'],
    ['seo:cluster', 'Group searches into pages'],
    ['seo:plan', 'The search plan'],
    ['marketing:content-strategy', 'What to publish and why'],
    ['seo:flow', 'Find, use, improve, win'],
    ['blog:flow', 'The same steps for articles'],
    ['seo:backlinks', 'Who links to the site'],
    ['marketing:link-building', 'How to earn links'],
    ['marketing:directory-submissions', 'Where to list the site'],
    ['marketing:free-tools', 'A free tool that brings people'],
    ['marketing:aso', 'App store search', { when: 'app' }],
    ['blog:geo', 'Articles in AI answers', { when: 'articles' }],
    ['blog:cannibalization', 'Pages that compete', { when: 'articles' }],
  ]),
  ...team('quill', [
    ['own:blog', 'Is there a blog, with articles?', { check: 'blog' }],
    ['blog:strategy', 'What the blog is for'],
    ['blog:cluster', 'Groups of articles'],
    ['blog:brief', 'Plan the first article'],
    ['seo:content-brief', 'A brief for one search'],
    ['blog:outline', 'Headings for an article'],
    ['blog:calendar', 'What to write when'],
    ['blog:taxonomy', 'Sections and tags'],
    ['blog:style', 'Learn the way you write'],
    ['blog:analyze', 'Score an article', { when: 'articles' }],
    ['blog:audit', 'Health of all articles', { when: 'articles' }],
    ['blog:factcheck', 'Check numbers and sources', { when: 'articles' }],
    ['blog:rewrite', 'Improve an old article', { when: 'articles' }],
    ['blog:update', 'Refresh old facts', { when: 'articles' }],
    ['seo:publish', 'Check before publishing', { when: 'articles' }],
    ['blog:write', 'Write an article', { off: 'Needs real search numbers first. Plan it with "blog brief"' }],
  ]),
  ...team('atlas', [
    ['marketing:product-marketing', 'Who it is for, what we say'],
    ['marketing:customer-research', 'What buyers complain about'],
    ['marketing:competitor-profiling', 'Who the rivals are'],
    ['marketing:competitors', 'Alternative and versus pages'],
    ['seo:competitor-pages', 'Comparison pages for search'],
    ['marketing:reverse-engineer-marketing', 'How a rival gets customers'],
    ['blog:discourse', 'What people say right now'],
    ['blog:brand', 'The brand in words'],
    ['blog:persona', 'The voice of the writer'],
    ['marketing:marketing-psychology', 'Why people say yes'],
    ['marketing:marketing-ideas', 'Ideas that fit this site'],
    ['marketing:marketing-council', 'Advice from many angles'],
    ['marketing:marketing-plan', 'One plan, in order'],
    ['marketing:marketing-loops', 'What to repeat every week'],
  ]),
  ...team('penny', [
    ['own:price', 'Can visitors see what it costs?', { check: 'price' }],
    ['marketing:pricing', 'What to charge'],
    ['marketing:offers', 'An offer people want'],
    ['marketing:popups', 'Pop-ups and banners'],
    ['marketing:signup', 'An easy sign-up'],
    ['marketing:onboarding', 'The first minutes'],
    ['marketing:paywalls', 'When to ask for money'],
    ['marketing:lead-magnets', 'Something free for an email'],
    ['marketing:referrals', 'Customers who bring customers'],
    ['marketing:churn-prevention', 'Keep customers'],
    ['marketing:sales-enablement', 'Answers to doubts'],
    ['marketing:prospecting', 'Who to talk to first'],
    ['marketing:cold-email', 'Mail to people who fit'],
    ['marketing:revops', 'From interest to sale'],
  ]),
  ...team('pix', [
    ['marketing:launch', 'The launch, step by step'],
    ['marketing:social', 'Posts for social media'],
    ['marketing:emails', 'Emails that help'],
    ['marketing:video', 'A short video'],
    ['marketing:public-relations', 'A story for the press'],
    ['marketing:community-marketing', 'Where your people talk'],
    ['marketing:co-marketing', 'Partners to work with'],
    ['marketing:influencer-marketing', 'People others listen to'],
    ['marketing:events', 'Events worth it'],
    ['marketing:ads', 'Paid ads'],
    ['marketing:ad-creative', 'Pictures and words for ads'],
    ['marketing:sms', 'Text messages'],
    ['blog:repurpose', 'Turn an article into posts', { when: 'articles' }],
    ['blog:image', 'Pictures for articles', { off: KEY }],
    ['blog:audio', 'Articles read aloud', { off: KEY }],
  ]),
  ...team('dot', [
    ['marketing:analytics', 'What to measure'],
    ['marketing:conversion-tracking', 'Count what matters'],
    ['marketing:attribution', 'Where customers come from'],
    ['marketing:ab-testing', 'Test two versions'],
    ['seo:google', 'Speed and quality on a phone', { check: 'speed', key: 'google' }],
    ['blog:google', 'Google data for articles', { off: 'Needs Search Console, not connected yet' }],
    ['seo:bing', 'Seen and linked on Bing', { check: 'bing', key: 'bing' }],
    ['blog:decay', 'Articles that lose readers', { off: 'Needs two Search Console exports' }],
    ['seo:drift', 'What changed since last time', { off: 'Needs a saved copy of the site, not built yet' }],
    ['seo:matomo', 'Matomo statistics', { off: VISITS }],
    ['seo:posthog', 'PostHog statistics', { off: VISITS }],
    ['seo:dataforseo', 'Live search data', { off: KEY }],
    ['blog:notebooklm', 'Ask your own sources', { off: 'Needs a Google notebook' }],
  ]),
]
export const COMMAND = new Map(COMMANDS.map((c) => [c.id, c]))

export type CrewEvent =
  | { type: 'start'; url: string; agents: string[] }
  | { type: 'state'; id: string; state: AgentState }
  | { type: 'step'; id: string; text: string }
  | { type: 'finding'; id: string; level: Level; text: string }
  | { type: 'answered'; id: string; answer: Answer }
  | { type: 'ask'; id: string; question: string; choices: Choice[] }
  | { type: 'made'; id: string; made: Made }
  | { type: 'kept'; id: string; file: string }
  | { type: 'end'; stopped: boolean }
