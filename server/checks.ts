// The real checks. They only read the site: plain GET requests, no form, no sign-in, no AI model.
import { parse, type HTMLElement } from 'node-html-parser'
import { bingNumbers, bingSites, crawlMap, pageSpeed, type Call } from './services.ts'
import type { GetKey } from './keys.ts'
import type { CheckId, Condition, Level } from '../src/crew.ts'

export type Page = { url: string; status: number; html: string; headers: Headers; root: HTMLElement; ms: number }
export type Reporter = { step: (text: string) => Promise<void>; find: (level: Level, text: string) => Promise<void> }
export type Ask = string | undefined

const MAX_PAGES = 12
const MAX_LINKS = 30

/** Reads each address once and shares it, so eight agents don't download the same page eight times. */
export class Site {
  readonly origin: string
  requests = 0
  private pages = new Map<string, Promise<Page>>()
  private list?: Promise<{ url: string | null; pages: string[] }>
  private signal: AbortSignal
  private load: typeof fetch
  readonly key: GetKey
  /** For the outside services: stops with the run. */
  readonly call: Call = (url, init, seconds = 60) => this.load(url, { ...init, signal: AbortSignal.any([this.signal, AbortSignal.timeout(seconds * 1000)]) })
  constructor(url: string, signal: AbortSignal, load: typeof fetch = fetch, key: GetKey = () => undefined) {
    this.key = key
    this.signal = signal
    this.load = load
    this.origin = new URL(url).origin
  }
  get home() { return this.page('/') }

  /** `copy`: a fresh parse of the same download, for a reader that takes parts out. */
  async page(path: string, copy = false): Promise<Page> {
    const page = await this.shared(path)
    return copy ? { ...page, root: parse(page.html) } : page
  }
  private shared(path: string): Promise<Page> {
    const url = new URL(path, this.origin).href
    let page = this.pages.get(url)
    if (!page) { page = this.read(url); this.pages.set(url, page) }
    return page
  }
  private async read(url: string): Promise<Page> {
    const started = Date.now()
    this.requests++
    const res = await this.load(url, {
      signal: AbortSignal.any([this.signal, AbortSignal.timeout(15_000)]),
      headers: { 'user-agent': 'SiteCrew/0.1' },
    })
    const html = (await res.text()).slice(0, 3_000_000)
    return { url: res.url || url, status: res.status, html, headers: res.headers, root: parse(html), ms: Date.now() - started }
  }
  async redirect(url: string) {
    this.requests++
    const res = await this.load(url, { redirect: 'manual', signal: AbortSignal.any([this.signal, AbortSignal.timeout(10_000)]) })
    return { status: res.status, to: res.headers.get('location') }
  }
  sitemap() { return (this.list ??= this.findSitemap()) }
  private async findSitemap() {
    const robots = await this.page('/robots.txt')
    const named = robots.status === 200 ? /^\s*sitemap:\s*(\S+)/im.exec(robots.html)?.[1] : undefined
    const url = named && sameHost(named, this.origin) ? named : new URL('/sitemap.xml', this.origin).href
    const file = await this.page(url)
    if (file.status !== 200 || !/<(urlset|sitemapindex)/i.test(file.html)) return { url: null, pages: [] }
    let locs = locations(file.html)
    if (/<sitemapindex/i.test(file.html)) {
      const parts = await Promise.all(locs.filter((l) => sameHost(l, this.origin)).slice(0, 5).map((l) => this.page(l)))
      locs = parts.flatMap((p) => locations(p.html))
    }
    return { url, pages: [...new Set(locs)].filter((l) => sameHost(l, this.origin)) }
  }
  /** The pages to look at closely: from the sitemap, else from the links on the home page. */
  async mainPages() {
    const { pages } = await this.sitemap()
    const found = pages.length ? pages : links((await this.home).root, this.origin)
    return [...new Set([`${this.origin}/`, ...found])].slice(0, MAX_PAGES)
  }
}

/** Commands that make no sense for a site are left out by code, before they cost anything. */
export const CONDITIONS: Record<Condition, { test: (site: Site) => Promise<boolean>; no: string }> = {
  articles: { test: async (site) => (await articles(site)).size > 0, no: 'The site has no articles yet' },
  shop: { test: async (site) => { const { html, root } = await site.home; return /"@type"\s*:\s*"(Product|Offer|Store|OnlineStore)"/.test(html) && links(root, site.origin).some((l) => /cart|shop|store|products?\b/i.test(path(l))) }, no: 'This is not a shop' },
  local: { test: async (site) => /"@type"\s*:\s*"(LocalBusiness|Restaurant|Store|Dentist|Hotel|\w+Business)"|"PostalAddress"/.test((await site.home).html), no: 'This is not a local business' },
  app: { test: async (site) => /apps\.apple\.com|play\.google\.com\/store/.test((await site.home).html), no: 'There is no app in a store' },
}
async function articles(site: Site) {
  const blog = await site.page('/blog/')
  if (blog.status !== 200) return new Set<string>()
  const known = [...(await site.sitemap()).pages, ...links(blog.root, site.origin)].map(path)
  return new Set(known.filter((p) => {
    const parts = p.split('/').filter(Boolean)
    return parts[0] === 'blog' && parts.length > 1 && !SECTION.test(parts.at(-1)!)
  }))
}

const sameHost = (url: string, origin: string) => { try { return new URL(url).host === new URL(origin).host } catch { return false } }
const locations = (xml: string) => [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => m[1].replaceAll('&amp;', '&'))
export const links = (root: HTMLElement, origin: string) => [...new Set(root.querySelectorAll('a[href]').flatMap((a) => {
  try {
    const u = new URL(a.getAttribute('href') ?? '', origin)
    return u.origin === origin ? [u.origin + u.pathname] : []
  } catch { return [] }
}))]
const path = (url: string) => new URL(url).pathname
const n = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`
const hidden = (p: Page) => /noindex/i.test(p.headers.get('x-robots-tag') ?? '') || p.root.querySelectorAll('meta[name=robots]').some((m) => /noindex/i.test(m.getAttribute('content') ?? ''))
const SECTION = /^(how-to|why|compare|what-is|trending|category|tag|author|page)$/i

type Check = (site: Site, r: Reporter) => Promise<Ask>

export const CHECKS: Record<CheckId, Check> = {
  async crawl(site, r) {
    await r.step('Opening the home page')
    const home = await site.home
    await r.find(home.status === 200 ? 'ok' : 'missing', `Home page answers ${home.status} in ${home.ms} ms`)
    if (site.origin.startsWith('https:')) {
      await r.step('Trying the address without https')
      try {
        const plain = await site.redirect(site.origin.replace('https:', 'http:') + '/')
        const good = plain.status >= 300 && plain.status < 400 && plain.to?.startsWith('https:')
        await r.find(good ? 'ok' : 'warn', good ? 'http moves to https' : 'http does not move to https')
      } catch { await r.find('warn', 'The http address does not answer') }
    } else await r.find('warn', 'The site is not on https')
    await r.step('Reading robots.txt')
    const robots = await site.page('/robots.txt')
    await r.find(robots.status === 200 ? 'ok' : 'warn', robots.status === 200 ? 'robots.txt is there' : 'No robots.txt')
    await r.step('Looking for a "keep out" sign for Google')
    if (hidden(home)) {
      await r.find('missing', 'Google is told not to show this site')
      return 'The site is hidden from Google. Open it to search?'
    }
    await r.find('ok', 'Google may show this site')
    return home.status === 200 ? undefined : 'The home page has a problem. Fix it first?'
  },

  async sitemap(site, r) {
    await r.step('Looking for the sitemap')
    const map = await site.sitemap()
    if (!map.url) { await r.find('missing', 'No sitemap found'); return 'There is no sitemap. Make one?' }
    await r.find('ok', `Sitemap lists ${n(map.pages.length, 'page')}`)
    const bad: string[] = []
    for (const url of map.pages.slice(0, MAX_LINKS)) {
      await r.step(`Opening ${path(url)}`)
      const page = await site.page(url)
      if (page.status !== 200) bad.push(`${path(url)} answers ${page.status}`)
    }
    const looked = Math.min(map.pages.length, MAX_LINKS)
    if (!bad.length) { await r.find('ok', `${n(looked, 'page')} opened, all fine`); return }
    for (const text of bad.slice(0, 4)) await r.find('missing', text)
    return `${n(bad.length, 'listed page does', 'listed pages do')} not open. Fix?`
  },

  async tags(site, r) {
    let problems = 0
    const titles = new Map<string, string>()
    const pages = await site.mainPages()
    for (const url of pages) {
      await r.step(`Reading the title of ${path(url)}`)
      const { root, status } = await site.page(url)
      if (status !== 200) continue
      const say = async (text: string) => { problems++; await r.find('warn', `${path(url)}: ${text}`) }
      const title = root.querySelector('title')?.text.trim() ?? ''
      const about = root.querySelector('meta[name=description]')?.getAttribute('content')?.trim() ?? ''
      const h1 = root.querySelectorAll('h1').length
      if (!title) await say('no title')
      else if (title.length > 65) await say(`title has ${title.length} letters, Google may cut it`)
      if (title && titles.has(title)) await say(`same title as ${titles.get(title)}`)
      titles.set(title, path(url))
      if (!about) await say('no description')
      else if (about.length > 165) await say(`description has ${about.length} letters`)
      if (h1 !== 1) await say(`${n(h1, 'main heading')}, should be 1`)
      if (!root.querySelector('link[rel=canonical]')) await say('no canonical address')
    }
    if (!problems) { await r.find('ok', `${n(pages.length, 'page')} read, all tidy`); return }
    return `${n(problems, 'title or heading problem')}. Fix?`
  },

  async schema(site, r) {
    const types = new Set<string>()
    let broken = 0, bare = 0
    const pages = await site.mainPages()
    for (const url of pages) {
      await r.step(`Reading structured data on ${path(url)}`)
      const { root } = await site.page(url)
      const blocks = root.querySelectorAll('script[type="application/ld+json"]')
      if (!blocks.length) bare++
      for (const b of blocks) try { collectTypes(JSON.parse(b.innerHTML), types) } catch { broken++ }
    }
    if (types.size) await r.find('ok', `Found ${[...types].slice(0, 6).join(', ')}`)
    if (broken) await r.find('missing', `${n(broken, 'block')} can't be read`)
    if (bare) await r.find(types.size ? 'warn' : 'missing', `${n(bare, 'page')} without structured data`)
    if (broken) return 'Some structured data is broken. Fix?'
    if (!types.size) return 'There is no structured data. Add it?'
  },

  async images(site, r) {
    let total = 0, noAlt = 0, noSize = 0
    for (const url of await site.mainPages()) {
      await r.step(`Counting pictures on ${path(url)}`)
      for (const img of (await site.page(url)).root.querySelectorAll('img')) {
        total++
        if (img.getAttribute('alt') === undefined) noAlt++
        if (!(img.getAttribute('width') && img.getAttribute('height')) && !/aspect|width/.test(img.getAttribute('style') ?? '')) noSize++
      }
    }
    await r.find('ok', total ? `${n(total, 'picture')} found` : 'No picture files, nothing to describe')
    if (noAlt) await r.find('missing', `${noAlt} without a description`)
    if (noSize) await r.find('warn', `${noSize} without a fixed size, the page may jump`)
    await r.step('Looking for the picture shown when the link is shared')
    const share = (await site.home).root.querySelector('meta[property="og:image"]')?.getAttribute('content')
    await r.find(share ? 'ok' : 'missing', share ? 'Share picture is set' : 'No share picture')
    if (noAlt) return `${n(noAlt, 'picture has', 'pictures have')} no description. Write them?`
    if (!share) return 'There is no share picture. Make one?'
  },

  async blog(site, r) {
    await r.step('Looking for a blog')
    const blog = await site.page('/blog/')
    if (blog.status !== 200) { await r.find('missing', 'No blog section'); return 'There is no blog. Build one?' }
    await r.find('ok', 'The blog section is there')
    await r.step('Counting articles')
    const { size } = await articles(site)
    if (size) { await r.find('ok', `${n(size, 'article')} found`); return }
    await r.find('missing', 'No articles yet')
    return 'The blog is empty. Research the first article?'
  },

  async faq(site, r) {
    await r.step('Looking for questions on the home page')
    const { root } = await site.home
    const asked = new Set(root.querySelectorAll('h2,h3,h4,summary,dt,button').map((e) => e.text.replace(/\s+/g, ' ').trim()).filter((t) => t.endsWith('?') && t.length < 160))
    if (asked.size >= 3) {
      await r.find('ok', `${asked.size} questions answered on the home page`)
      for (const q of [...asked].slice(0, 3)) await r.step(`Read: ${q}`)
      return
    }
    await r.step('Looking for a separate FAQ page')
    const page = await site.page('/faq/')
    if (page.status === 200) { await r.find('ok', 'There is a FAQ page'); return }
    await r.find('missing', asked.size ? `Only ${n(asked.size, 'question')} on the home page` : 'No questions and answers')
    return 'Visitors find no answers. Write a FAQ?'
  },

  async price(site, r) {
    await r.step('Looking for a link to prices')
    const { root } = await site.home
    const link = links(root, site.origin).find((l) => /pric|plans/i.test(path(l)))
    const page = await site.page(link ?? '/pricing/')
    if (page.status === 200) { await r.find('ok', `Prices are at ${path(page.url)}`); return }
    await r.find('missing', link ? `${path(link)} answers ${page.status}` : 'No price page')
    return 'Visitors can\'t see what it costs. Plan a price page?'
  },

  async speed(site, r) {
    await r.step('Google is testing the home page as on a phone, this can take a minute')
    const s = await pageSpeed(`${site.origin}/`, site.key('google')!, site.call)
    await r.find(grade(s.speed), `Speed ${s.speed} of 100`)
    if (s.paint) await r.find((s.paintMs ?? 0) <= 2500 ? 'ok' : (s.paintMs ?? 0) <= 4000 ? 'warn' : 'missing', `Main content shows after ${s.paint}`)
    if (s.shift !== undefined) await r.find(s.shift <= 0.1 ? 'ok' : 'warn', s.shift <= 0.1 ? 'The page does not jump while loading' : 'The page jumps while loading')
    await r.find(grade(s.access), `Easy to use for everyone: ${s.access} of 100`)
    await r.find(grade(s.practice), `Good practice: ${s.practice} of 100`)
    await r.find(grade(s.seo), `Search basics: ${s.seo} of 100${s.seo < 90 && hidden(await site.home) ? ', because the site is hidden from Google' : ''}`)
    for (const title of s.slow) await r.find('warn', `Google suggests: ${title}`)
    if (s.speed < 90) return `The page is slower than it could be (${s.speed} of 100). Fix?`
    if (s.access < 90) return `Some people will find the page hard to use (${s.access} of 100). Fix?`
  },

  async bing(site, r) {
    await r.step('Asking Bing which sites it knows')
    const mine = (await bingSites(site.key('bing')!, site.call)).find((s) => sameHost(s.address, site.origin))
    if (!mine) {
      await r.find('missing', 'This site is not in your Bing account')
      if (hidden(await site.home)) { await r.find('warn', 'It is still hidden from search, so Bing can wait'); return }
      return 'Bing does not know this site. Add it?'
    }
    await r.find(mine.verified ? 'ok' : 'warn', mine.verified ? 'Bing knows this site' : 'Bing has the site, but it is not verified')
    if (!mine.verified) return 'The site is not verified at Bing. Do it?'
    await r.step('Reading searches and links')
    const n = await bingNumbers(mine.address, site.key('bing')!, site.call)
    await r.find(n.shown ? 'ok' : 'warn', n.shown ? `Shown ${n.shown} times on Bing, ${n.clicks} clicks` : 'Not shown on Bing yet')
    if (n.top.length) await r.find('ok', `Top searches: ${n.top.join(', ')}`)
    await r.find(n.linked ? 'ok' : 'warn', n.linked ? `${n.linked}${n.more ? ' or more' : ''} pages have links from other sites` : 'Bing knows no links from other sites')
  },

  async map(site, r) {
    await r.step('Firecrawl is following the links of the site')
    const found = [...new Set((await crawlMap(site.origin, site.key('firecrawl')!, site.call)).filter((u) => sameHost(u, site.origin)).map(pageName))]
    if (!found.length) {
      await r.find('warn', hidden(await site.home) ? 'Firecrawl found nothing. That can happen while a site is hidden from search' : 'Firecrawl found no pages')
      return
    }
    await r.find('ok', `${n(found.length, 'page')} found by following links`)
    const map = await site.sitemap()
    if (!map.url) return
    const listed = new Set(map.pages.map(pageName))
    const maybe = found.filter((u) => !listed.has(u) && !/\/(login|sign-?in|sign-?up|dashboard|admin|account|api|cdn-cgi)(\/|$)/i.test(u) && !/\.(xml|txt|md|json|png|jpe?g|svg|webp|ico|css|js|pdf)$/i.test(u))
    // An old address that leads to a listed page, a dead one or a hidden one is not a forgotten page.
    const forgotten: string[] = []
    for (const u of maybe.slice(0, MAX_LINKS)) {
      await r.step(`Opening ${u.slice(u.indexOf('/'))}`)
      const page = await site.page(u.slice(u.indexOf('/')))
      const end = pageName(page.url)
      if (page.status === 200 && !hidden(page) && sameHost(page.url, site.origin) && !listed.has(end) && !forgotten.includes(end)) forgotten.push(end)
    }
    if (!forgotten.length) { await r.find('ok', 'No page is missing from the sitemap'); return }
    for (const u of forgotten.slice(0, 5)) await r.find('warn', `Not in the sitemap: ${u.slice(u.indexOf('/'))}`)
    return `${n(forgotten.length, 'page is', 'pages are')} missing from the sitemap. Add?`
  },
}

const grade = (score: number): Level => score >= 90 ? 'ok' : score >= 50 ? 'warn' : 'missing'
const pageName = (url: string) => { try { const u = new URL(url); return u.host.replace(/^www\./, '') + (u.pathname.replace(/\/+$/, '') || '/') } catch { return '' } }

function collectTypes(node: unknown, into: Set<string>) {
  if (Array.isArray(node)) { for (const x of node) collectTypes(x, into); return }
  if (!node || typeof node !== 'object') return
  const o = node as Record<string, unknown>
  for (const t of [o['@type']].flat()) if (typeof t === 'string') into.add(t)
  if (o['@graph']) collectTypes(o['@graph'], into)
}
