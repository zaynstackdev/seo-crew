import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import type { CrewEvent } from '../src/crew.ts'
import { keyFrom, saveKey, whichKeys } from './keys.ts'
import { cleanEnv } from './opus.ts'
import { Run } from './run.ts'
import { ServiceError, bingSites, crawlMap, pageSpeed } from './services.ts'

const SECRET = 'test-key-1234567890'
const html = '<html><head><meta name="robots" content="noindex"></head><body><a href="/">x</a></body></html>'
const audits = { 'largest-contentful-paint': { displayValue: '3.1 s', numericValue: 3100 }, 'cumulative-layout-shift': { numericValue: 0 }, big: { score: 0.4, title: 'Make pictures smaller', details: { type: 'opportunity' } } }
const speed = { lighthouseResult: { categories: { performance: { score: 0.62, auditRefs: [{ id: 'big' }] }, accessibility: { score: 1 }, 'best-practices': { score: 1 }, seo: { score: 0.69 } }, audits } }
const asked: { url: string; headers: Headers }[] = []
function web(services: Record<string, unknown>): typeof fetch {
  return (async (input: string | URL, init?: RequestInit) => {
    const u = new URL(String(input))
    asked.push({ url: u.href, headers: new Headers(init?.headers) })
    for (const [part, data] of Object.entries(services)) if (u.href.includes(part)) return data instanceof Response ? data.clone() : Response.json(data)
    if (u.pathname === '/sitemap.xml') return new Response('<urlset><url><loc>https://a.test/</loc></url></urlset>')
    if (u.pathname === '/prices') return new Response('<h1>Prices</h1>')
    if (u.pathname === '/old') { const r = new Response('<h1>Home</h1>'); Object.defineProperty(r, 'url', { value: 'https://a.test/' }); return r }
    return u.pathname === '/' ? new Response(html) : new Response('no', { status: 404 })
  }) as typeof fetch
}
async function go(id: string, services: Record<string, unknown>, key: string | undefined = SECRET) {
  const run = new Run('https://a.test', [id], 0, { load: web(services), key: () => key })
  run.listen((e) => { if (e.type === 'ask') queueMicrotask(() => run.answer(e.id, 'later')) })
  await run.finished
  assert.doesNotMatch(JSON.stringify(run.events), new RegExp(SECRET))
  const of = <T extends CrewEvent['type']>(type: T) => run.events.filter((e): e is Extract<CrewEvent, { type: T }> => e.type === type)
  return { found: of('finding').map((e) => e.text), ask: of('ask')[0]?.question, state: of('state').at(-1)?.state, answered: of('answered').length }
}

test('Google: scores in plain words, the key only in a header', async () => {
  asked.length = 0
  const r = await go('seo:google', { pagespeedonline: speed })
  assert.ok(r.found.includes('Speed 62 of 100'))
  assert.ok(r.found.includes('Main content shows after 3.1 s'))
  assert.ok(r.found.includes('Search basics: 69 of 100, because the site is hidden from Google'))
  assert.ok(r.found.includes('Google suggests: Make pictures smaller'))
  assert.match(r.ask!, /slower than it could be/)
  assert.equal(r.answered, 1)
  const call = asked.find((a) => a.url.includes('pagespeed'))!
  assert.equal(call.headers.get('x-goog-api-key'), SECRET)
  assert.doesNotMatch(call.url, new RegExp(SECRET))
})

test('Bing: an unknown hidden site can wait, a known one shows its numbers', async () => {
  const unknown = await go('seo:bing', { GetUserSites: { d: [{ Url: 'https://other.test/', IsVerified: true }] } })
  assert.ok(unknown.found.includes('It is still hidden from search, so Bing can wait'))
  assert.equal(unknown.ask, undefined)
  const known = await go('seo:bing', {
    GetUserSites: { d: [{ Url: 'https://a.test/', IsVerified: true }] },
    GetQueryStats: { d: [{ Query: 'x', Impressions: 5, Clicks: 1 }, { Query: 'y', Impressions: 9, Clicks: 0 }, { Query: 'x', Impressions: 6, Clicks: 1 }] },
    GetLinkCounts: { d: { Links: [{ Url: 'https://a.test/', Count: 3 }], TotalPages: 1 } },
  })
  assert.ok(known.found.includes('Shown 20 times on Bing, 2 clicks'))
  assert.ok(known.found.includes('Top searches: x, y'))
})

test('Firecrawl: pages the sitemap forgot, without sign-in pages and files', async () => {
  const r = await go('seo:firecrawl', { firecrawl: { links: [{ url: 'https://a.test/' }, { url: 'https://a.test/prices/' }, { url: 'https://a.test/old/' }, { url: 'https://a.test/dead/' }, { url: 'https://a.test/login/' }, { url: 'https://a.test/robots.txt' }, { url: 'https://b.test/z' }] } })
  assert.ok(r.found.includes('Not in the sitemap: /prices'))
  // The old address leads to a listed page and the dead one does not open: neither is reported.
  assert.match(r.ask!, /^1 page is missing/)
})

test('Firecrawl: nothing found on a hidden site is explained', async () => {
  assert.deepEqual((await go('seo:firecrawl', { firecrawl: { links: [] } })).found, ['Firecrawl found nothing. That can happen while a site is hidden from search'])
})

test('no key: nothing is called. A wrong key or a down service is said in plain words', async () => {
  asked.length = 0
  assert.deepEqual((await go('seo:google', {}, '')).found, ['Not now: the Google PageSpeed key is missing'])
  assert.equal(asked.length, 0)
  const wrong = await go('seo:bing', { bing: new Response('{"ErrorCode":3,"Message":"ERROR!!! InvalidApiKey"}', { status: 400 }) })
  assert.deepEqual([wrong.found, wrong.state], [['Bing says the key is wrong.'], 'failed'])
  assert.deepEqual((await go('seo:firecrawl', { firecrawl: new Response('{}', { status: 402 }) })).found, ['Firecrawl: no credits left.'])
})

test('an error never shows the key, not even when the network fails', async () => {
  const down = async () => { throw new TypeError(`fetch failed ${SECRET}`) }
  for (const call of [() => bingSites(SECRET, down), () => pageSpeed('https://a.test', SECRET, down), () => crawlMap('https://a.test', SECRET, down)])
    await assert.rejects(call, (e: Error) => e instanceof ServiceError && !JSON.stringify([e.message, e.stack, e.cause]).includes(SECRET))
})

test('saving keys: one line each, other lines stay, only this user can read the file', async () => {
  const file = join(mkdtempSync(join(tmpdir(), 'keys-')), '.env.local')
  writeFileSync(file, 'OTHER=1\nGOOGLE_API_KEY=old-old-old\n')
  await saveKey('google', SECRET, file)
  await saveKey('bing', 'bing-key-123', file)
  assert.equal(readFileSync(file, 'utf8'), `OTHER=1\nGOOGLE_API_KEY=${SECRET}\nBING_WEBMASTER_API_KEY=bing-key-123\n`)
  assert.equal(statSync(file).mode & 0o777, 0o600)
  assert.equal(keyFrom(file)('google'), SECRET)
  assert.deepEqual(whichKeys(keyFrom(file)), { claude: false, google: true, bing: true, firecrawl: false })
  await assert.rejects(saveKey('google', 'two words\nEVIL=1', file))
  assert.deepEqual(Object.keys(cleanEnv({ GOOGLE_API_KEY: 'x', MY_SECRET: 'x', HOME: '/h' })).sort(), ['HOME', 'PATH'])
})
