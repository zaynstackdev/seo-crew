// Services that work with a key of your own. Names and links only: no key ever comes to the screen.
export type KeyName = 'claude' | 'google' | 'bing' | 'firecrawl'
export const KEYS: Record<KeyName, { label: string; env: string; where: string }> = {
  claude: { label: 'Anthropic API (only if you don\'t use a Claude plan)', env: 'ANTHROPIC_API_KEY', where: 'https://platform.claude.com/settings/keys' },
  google: { label: 'Google PageSpeed', env: 'GOOGLE_API_KEY', where: 'https://console.cloud.google.com/apis/credentials (switch on the PageSpeed Insights API first)' },
  bing: { label: 'Bing Webmaster Tools', env: 'BING_WEBMASTER_API_KEY', where: 'https://www.bing.com/webmasters (Settings, API access)' },
  firecrawl: { label: 'Firecrawl', env: 'FIRECRAWL_API_KEY', where: 'https://www.firecrawl.dev/app/api-keys' },
}
export const KEY_NAMES = Object.keys(KEYS) as KeyName[]
