import sharp from 'sharp'
const sheet = sharp(process.argv[2])
const { width, height } = await sheet.metadata()
for (let i = 0; i < 6; i++) {
  await sheet
    .clone()
    .extract({
      left: (i % 2) * Math.floor(width / 2) + 3,
      top: Math.floor(i / 2) * Math.floor(height / 3) + 4,
      width: Math.floor(width / 2) - 6,
      height: Math.floor(height / 3) - 8,
    })
    .webp({ quality: 85 })
    .toFile('public/scene' + (i + 6) + '.webp')
}
