import subsetFont from 'subset-font'
import { readFileSync, writeFileSync, readdirSync, copyFileSync } from 'node:fs'
const text = Array.from(
  new Set(
    readdirSync('src')
      .filter((f) => /jsx?$/.test(f))
      .map((f) => readFileSync('src/' + f, 'utf8'))
      .join(''),
  ),
).join('')
for (const [lang, group, out, weight, chars] of [
  ['sc', 'chinese-simplified', 'title', 700, text.replace(/[^\u3400-\u9fff「」·，。！]/g, '')],
  [
    'jp',
    'japanese',
    'kana',
    500,
    Array.from({ length: 192 }, (_, i) => String.fromCharCode(0x3040 + i)).join('') +
      text.replace(/[^\u3400-\u9fff、。！？]/g, ''),
  ],
]) {
  const dir = 'node_modules/@fontsource/noto-serif-' + lang
  const font = readFileSync(
    dir + '/files/noto-serif-' + lang + '-' + group + '-' + weight + '-normal.woff2',
  )
  writeFileSync('public/' + out + '.woff2', await subsetFont(font, chars, { targetFormat: 'woff2' }))
  copyFileSync(dir + '/LICENSE', 'public/' + out + '-LICENSE.txt')
}
