import { passages } from '../src/passages.js'
import { execFileSync as run } from 'node:child_process'
import { unlinkSync, statSync } from 'node:fs'
for (const c of Object.values(passages).flat()) {
  const tmp = '/tmp/hiyori-story-' + process.pid + '.aiff'
  run('say', ['-v', 'Kyoko', '-r', String(140 + (5 - Number(c.sound[1])) * 14), '-o', tmp, c.j])
  if (statSync(tmp).size < 8000) throw new Error(c.sound)
  run('ffmpeg', [
    '-loglevel',
    'error',
    '-y',
    '-i',
    tmp,
    '-af',
    'adelay=80,apad=pad_dur=0.14,dynaudnorm=f=50:g=3:m=5:b=1',
    '-b:a',
    '72k',
    'public/audio/' + c.sound + '.mp3',
  ])
  unlinkSync(tmp)
}
