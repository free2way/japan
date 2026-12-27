import { attachAuth } from './server/auth.mjs'
import { resolve } from 'node:path'
import { readFileSync } from 'node:fs'
import { checkAudio } from './scripts/check-audio.mjs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { levelData } from './scripts/catalog.mjs'

// Keep one source of truth for the dictionary, but ship one module per requested level.
function dictionaryChunks() {
  return {
    name: 'hiyori-dictionary',
    enforce: 'pre',
    resolveId(id) {
      const match = /^\.\/dictionary\.json\?(summary|level=N[2-5])$/.exec(id)
      if (match) return '\0hiyori/' + match[1] + '.js'
    },
    load(id) {
      const match = /^\0hiyori\/(summary|level=(N[2-5]))\.js$/.exec(id)
      if (!match) return
      this.addWatchFile(resolve('src/dictionary.json'))
      const data = JSON.parse(readFileSync('src/dictionary.json', 'utf8'))
      const level = match[2]
      const result = level
        ? { [level]: levelData(data, level) }
        : Object.fromEntries(
            Object.entries(data).map(([key, parts]) => [key, parts.map((part) => part.length)]),
          )
      return 'export default ' + JSON.stringify(result)
    },
  }
}
export default defineConfig({
  plugins: [
    { name: 'hiyori-accounts', configureServer: attachAuth, configurePreviewServer: attachAuth },
    dictionaryChunks(),
    react(),
    {
      name: 'check-audio',
      apply: 'build',
      buildStart() {
        checkAudio()
      },
    },
  ],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: 'react', test: /node_modules\/react/ }],
        },
      },
    },
  },
})
