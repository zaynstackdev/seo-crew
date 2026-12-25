// npm run keys: asks for each key without showing it, tests it, and only then saves it in .env.local.
import { KEYS, KEY_NAMES, type KeyName } from '../src/keys.ts'
import { keyFrom, saveKey } from './keys.ts'
import { ServiceError, TEST_KEY } from './services.ts'

const { stdin, stdout } = process
if (!stdin.isTTY) { console.log('Run this in a terminal of your own, so the key stays hidden: npm run keys'); process.exit(1) }

/** Reads one line and prints a dot for each letter. */
function hidden(question: string) {
  return new Promise<string>((done) => {
    stdout.write(question)
    let text = ''
    stdin.setRawMode(true); stdin.resume(); stdin.setEncoding('utf8')
    const on = (part: string) => {
      // A paste can arrive wrapped in control codes.
      for (const ch of part.replace(/\u001b\[20[01]~/g, '')) {
        if (ch === '\u0003') { stdin.setRawMode(false); stdout.write('\nStopped. Nothing more was saved.\n'); process.exit(1) }
        if (ch === '\r' || ch === '\n') { stdin.off('data', on); stdin.setRawMode(false); stdin.pause(); stdout.write('\n'); return done(text.trim()) }
        if (ch === '\u007f') { if (text) { text = text.slice(0, -1); stdout.write('\b \b') } }
        else if (ch > ' ') { text += ch; stdout.write('•') }
      }
    }
    stdin.on('data', on)
  })
}
const test = async (name: KeyName, key: string) => {
  try { return { ok: true, text: await TEST_KEY[name](key) } }
  catch (err) { return { ok: false, text: err instanceof ServiceError ? err.message : 'Something went wrong while testing.' } }
}

console.log('\nPaste each key and press Enter. It is not shown. Press Enter alone to skip.\n')
const saved = keyFrom()
for (const name of KEY_NAMES) {
  const { label, where } = KEYS[name]
  console.log(`${label}${saved(name) ? ' (already saved, paste a new one to replace it)' : ''}\n  Find it: ${where}`)
  for (;;) {
    const key = await hidden('  Key: ')
    if (!key) { console.log('  Skipped.\n'); break }
    stdout.write('  Testing...')
    const { ok, text } = await test(name, key)
    console.log(`\r  ${ok ? '✓' : '✕'} ${text}          `)
    if (!ok) { console.log('  Not saved. Paste it again, or press Enter to skip.'); continue }
    try { await saveKey(name, key); console.log('  Saved.\n'); break } catch (err) { console.log(`  ${(err as Error).message}`) }
  }
}
console.log('Done. The crew uses the new keys right away, no restart needed.\n')
