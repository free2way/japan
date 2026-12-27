import sharp from 'sharp'
const dir = process.argv[2]
await sharp(dir + '/exec-e4e00116-502c-44f8-bc13-41ed9f74300d.png')
  .webp({ quality: 89 })
  .toFile('public/fuji.webp')
for (let i = 0; i < 6; i++) {
  await sharp(dir + '/exec-b04531c5-751b-4dfd-88a5-048dab189c0c.png')
    .extract({ left: (i % 2) * 768 + 3, top: Math.floor(i / 2) * 341 + 4, width: 762, height: 333 })
    .webp({ quality: 85 })
    .toFile('public/scene' + i + '.webp')
}
