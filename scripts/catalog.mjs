import { kata } from '../src/course.js'

// Only use a reading at the same edge of the word as the target kanji.
export function kanjiExample(words, j, reading) {
  const sound = kata(reading)
  return words.find(([word, kana]) => {
    const spoken = kata(kana)
    if (word === j) return spoken === sound
    return (
      (word.startsWith(j) && spoken.startsWith(sound) && spoken.length > sound.length) ||
      (word.endsWith(j) && spoken.endsWith(sound) && spoken.length > sound.length)
    )
  })
}

export function levelData(dictionary, level) {
  const [vocab, kanji, grammar] = dictionary[level]
  const words = Object.values(dictionary).flatMap(([v]) => v)
  return [vocab, kanji.map((row) => [...row, kanjiExample(words, row[0], row[1])]), grammar]
}
