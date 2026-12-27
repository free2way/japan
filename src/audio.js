// Avoid composed/decomposed filename mismatches when publishing from macOS.
export function audioFile(text) {
  const key = text.normalize('NFC')
  const name =
    key === key.normalize('NFD')
      ? key
      : 'u-' + Array.from(key, (ch) => ch.codePointAt(0).toString(16)).join('-')
  return name + '.mp3'
}
export const audioURL = (key, voices = {}) =>
  voices[key] ? '/voice/' + voices[key] + '.mp3' : '/audio/' + encodeURIComponent(audioFile(key))
