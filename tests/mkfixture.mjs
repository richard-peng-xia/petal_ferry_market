// Regenerate a bot-played save fixture with the CURRENT encoder: node tests/mkfixture.mjs [minutes] [name]
import { build } from 'esbuild'
import fs from 'node:fs'
const P = await import('./pace.mjs')
const [{ text }] = (await build({ stdin: { contents: "export * from './src/save';", resolveDir: process.cwd() }, bundle: true, platform: 'node', format: 'esm', write: false, logLevel: 'silent' })).outputFiles
const S = await import('data:text/javascript;base64,' + Buffer.from(text).toString('base64'))
const minutes = +(process.argv[2] || 45), name = process.argv[3] || 'bot' + minutes
const { s } = P.run(minutes)
console.log('region', s.region, 'cash', Math.round(s.cash), 'open', s.open.length, 'hired', Object.keys(s.hired).length, 'mach', Object.keys(s.mach).join(','), 'valid', S.valid(s))
fs.mkdirSync('tests/fixtures', { recursive: true })
fs.writeFileSync('tests/fixtures/' + name + '.txt', S.encode(s) + '\n')
console.log('wrote tests/fixtures/' + name + '.txt')
