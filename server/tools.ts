// Every tool an agent can use, with its risk. Low runs by itself. Medium needs a yes. High is not built, so no agent has it.
export type Risk = 'low' | 'medium' | 'high'
type Tool = { kind: 'data' | 'action'; risk: Risk; why: string }

export const TOOLS = {
  WebSearch: { kind: 'data', risk: 'low', why: 'Only reads search results.' },
  WebFetch: { kind: 'data', risk: 'low', why: 'Only reads a public page.' },
  pageSpeed: { kind: 'data', risk: 'low', why: 'Google tests a public page. Called by our code, not by the model.' },
  bing: { kind: 'data', risk: 'low', why: 'Reads numbers from your Bing account. Called by our code.' },
  firecrawl: { kind: 'data', risk: 'low', why: 'Lists public pages, uses a little of the free credits. Called by our code.' },
  saveFile: { kind: 'action', risk: 'medium', why: 'Writes one new file on this computer. Easy to delete.' },
  changeSite: { kind: 'action', risk: 'high', why: 'Changes a website. Not built.' },
} satisfies Record<string, Tool>
export type ToolName = keyof typeof TOOLS

/** What the model itself may call: reading, never acting. Actions stay in our code, behind a yes. */
export const MODEL_TOOLS: ToolName[] = ['WebSearch', 'WebFetch']

export function allow(tool: ToolName, saidYes: boolean) {
  const { risk } = TOOLS[tool]
  if (risk === 'high' || (risk === 'medium' && !saidYes)) throw new Error(`${tool} is not allowed here (risk: ${risk}).`)
}
