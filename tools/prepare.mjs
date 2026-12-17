import fs from 'node:fs'
const input = fs
  .readFileSync('src/zh-Hans.csv', 'utf8')
  .replace(/^\uFEFF/, '')
  .trim()
  .split(/\r?\n/)
const dictionary = {}
for (const line of input.slice(1)) {
  const fields = line
    .match(/(?:"(?:[^"]|"")*"|[^,]+)/g)
    .map((x) => x.replace(/^"|"$/g, '').replace(/""/g, '"'))
  const [key, en, cn] = fields
  const fieldsIn = (s) => JSON.stringify((s.match(/\{\w+\}/g) || []).sort())
  if (
    fields.length !== 3 ||
    !cn ||
    Object.hasOwn(dictionary, key) ||
    fieldsIn(en) !== fieldsIn(cn) ||
    /[a-z]/i.test(cn.replace(/\{\w+\}/g, ''))
  )
    throw Error(line)
  dictionary[key] = cn
}
const write = (p, v) => fs.writeFileSync(p, JSON.stringify(v, null, 2))
write('src/text.json', dictionary)
// Build stamp: shown in Settings and polled from the server to offer "new version" reloads.
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'))
const stamp = { version: pkg.version, built: new Date().toISOString().slice(0, 16).replace('T', ' ') }
write('src/version.json', stamp)
write('public/version.json', stamp)
const name = dictionary['app.title']
write('public/manifest.webmanifest', {
  name,
  short_name: name,
  lang: 'zh-Hans',
  id: './',
  scope: './',
  start_url: './',
  display: 'standalone',
  orientation: 'landscape',
  theme_color: '#236650',
  background_color: '#d6edbd',
  icons: [192, 512].map((n) => ({ src: './icon-' + n + '.png', sizes: n + 'x' + n, type: 'image/png' })),
})
fs.writeFileSync(
  'index.html',
  fs.readFileSync('tools/page.html', 'utf8').replace(/%([\w.]+)%/g, (_, k) => dictionary[k]),
)
