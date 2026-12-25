// Reads keys from .env.local each time one is needed. They never go into process.env, so no other program we start
// (Claude Code included) can inherit them, and a new key works without a restart.
import { readFileSync } from 'node:fs'
import { chmod, rename, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { parseEnv } from 'node:util'
import { KEYS, KEY_NAMES, type KeyName } from '../src/keys.ts'

export type GetKey = (name: KeyName) => string | undefined
const FILE = join(import.meta.dirname, '..', '.env.local')
const read = (file: string) => { try { return readFileSync(file, 'utf8') } catch { return '' } }

export const keyFrom = (file = FILE): GetKey => (name) => parseEnv(read(file))[KEYS[name].env]?.trim() || undefined
export const whichKeys = (get: GetKey) => Object.fromEntries(KEY_NAMES.map((k) => [k, !!get(k)])) as Record<KeyName, boolean>

/** Puts one key in the file, keeps every other line, and lets only this user read it. */
export async function saveKey(name: KeyName, value: string, file = FILE) {
  if (!/^[\w.~+/=-]{8,400}$/.test(value)) throw new Error('That does not look like a key.')
  const { env } = KEYS[name]
  const lines = read(file).split('\n').filter((l) => l.trim() && !new RegExp(`^\\s*(export\\s+)?${env}\\s*=`).test(l))
  await writeFile(`${file}.new`, [...lines, `${env}=${value}`, ''].join('\n'), { mode: 0o600 })
  await chmod(`${file}.new`, 0o600)
  await rename(`${file}.new`, file)
}
