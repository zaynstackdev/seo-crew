// The three outside services. All calls only read. An error never carries the address or the key.
export type Call = (url: string, init?: RequestInit, seconds?: number) => Promise<Response>
export class ServiceError extends Error {}

const plain: Call = (url, init, seconds = 60) => fetch(url, { ...init, signal: AbortSignal.timeout(seconds * 1000) })

async function json(service: string, call: Call, url: string, init: RequestInit, seconds = 60): Promise<any> {
  let res: Response
  try { res = await call(url, init, seconds) } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') throw err
    throw new ServiceError(`${service} did not answer in time.`)
  }
  const data: any = await res.json().catch(() => undefined)
  if (res.ok && data) return data
  const said = JSON.stringify(data ?? '')
  if (res.status === 401 || /InvalidApiKey|API key not valid|API_KEY_INVALID/i.test(said)) throw new ServiceError(`${service} says the key is wrong.`)
  if (/SERVICE_DISABLED|has not been used in project|API_KEY_SERVICE_BLOCKED|are blocked/i.test(said)) throw new ServiceError(`${service}: the key works, but the PageSpeed Insights API is not switched on for it.`)
  if (res.status === 402) throw new ServiceError(`${service}: no credits left.`)
  if (res.status === 429) throw new ServiceError(`${service}: too many requests, try again later.`)
  throw new ServiceError(`${service} answered with an error (${res.status}).`)
}

export type Speed = { speed: number; access: number; practice: number; seo: number; paint?: string; paintMs?: number; shift?: number; slow: string[] }
export async function pageSpeed(page: string, key: string, call: Call = plain): Promise<Speed> {
  const url = new URL('https://pagespeedonline.googleapis.com/pagespeedonline/v5/runPagespeed')
  url.searchParams.set('url', page)
  url.searchParams.set('strategy', 'mobile')
  for (const c of ['PERFORMANCE', 'ACCESSIBILITY', 'BEST_PRACTICES', 'SEO']) url.searchParams.append('category', c)
  const { lighthouseResult: r } = await json('Google PageSpeed', call, url.href, { headers: { 'x-goog-api-key': key } }, 120)
  if (!r?.categories) throw new ServiceError('Google PageSpeed gave no result for this page.')
  const score = (id: string) => Math.round((r.categories[id]?.score ?? 0) * 100)
  const slow = (r.categories.performance?.auditRefs ?? []).map((a: any) => r.audits?.[a.id]).filter((a: any) => a?.score != null && a.score < 0.9 && a.details?.type === 'opportunity')
  return {
    speed: score('performance'), access: score('accessibility'), practice: score('best-practices'), seo: score('seo'),
    paint: r.audits?.['largest-contentful-paint']?.displayValue, paintMs: r.audits?.['largest-contentful-paint']?.numericValue, shift: r.audits?.['cumulative-layout-shift']?.numericValue,
    slow: slow.map((a: any) => String(a.title)).slice(0, 3),
  }
}

const bing = (method: string, key: string, call: Call, more: Record<string, string> = {}) => {
  // Bing only takes the key in the address, so this address must never be shown or logged.
  const url = new URL(`https://ssl.bing.com/webmaster/api.svc/json/${method}`)
  for (const [k, v] of Object.entries({ ...more, apikey: key })) url.searchParams.set(k, v)
  return json('Bing', call, url.href, {}).then((d) => d.d ?? d)
}
export type BingSite = { address: string; verified: boolean }
export async function bingSites(key: string, call: Call = plain): Promise<BingSite[]> {
  const list = await bing('GetUserSites', key, call)
  return (Array.isArray(list) ? list : []).map((s: any) => ({ address: String(s.Url ?? ''), verified: !!s.IsVerified }))
}
export async function bingNumbers(address: string, key: string, call: Call = plain) {
  const [stats, links] = await Promise.all([bing('GetQueryStats', key, call, { siteUrl: address }), bing('GetLinkCounts', key, call, { siteUrl: address, page: '0' })])
  const rows: any[] = Array.isArray(stats) ? stats : []
  const sum = (k: string) => rows.reduce((n, r) => n + (Number(r[k]) || 0), 0)
  const byQuery = new Map<string, number>()
  for (const r of rows) byQuery.set(String(r.Query), (byQuery.get(String(r.Query)) ?? 0) + (Number(r.Impressions) || 0))
  return { shown: sum('Impressions'), clicks: sum('Clicks'), top: [...byQuery].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([q]) => q), linked: Array.isArray(links?.Links) ? links.Links.length : 0, more: Number(links?.TotalPages) > 1 }
}

const crawl = (path: string, key: string, call: Call, body?: object) => json('Firecrawl', call, `https://api.firecrawl.dev/v2/${path}`, { method: body ? 'POST' : 'GET', headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' }, ...(body && { body: JSON.stringify(body) }) })
export async function crawlCredits(key: string, call: Call = plain): Promise<number> { return Number((await crawl('team/credit-usage', key, call)).data?.remainingCredits ?? 0) }
/** Finds the pages of a site by following links, not by reading the sitemap. */
export async function crawlMap(site: string, key: string, call: Call = plain): Promise<string[]> {
  const { links } = await crawl('map', key, call, { url: site, sitemap: 'skip', includeSubdomains: false, limit: 500 })
  return (Array.isArray(links) ? links : []).map((l: any) => String(l?.url ?? l))
}

/** One small free call per service, to see at once if a key works. The words are safe to show. */
export const TEST_KEY = {
  claude: async (key: string) => { await json('Anthropic', plain, 'https://api.anthropic.com/v1/models?limit=1', { headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01' } }, 20); return 'works' },
  google: async (key: string) => { const s = await pageSpeed('https://example.com/', key); return `works, example.com has speed ${s.speed}` },
  bing: async (key: string) => { const s = await bingSites(key); return `works, ${s.length} site${s.length === 1 ? '' : 's'} in your account` },
  firecrawl: async (key: string) => `works, ${await crawlCredits(key)} credits left`,
}
