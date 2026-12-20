/**
 * Makes the website's logo files from the agency's master logo (brand/LA-logo.png)
 * and the tab icon (brand/tab-icon.png: the sun without lettering, transparent background):
 *
 *   public/brand/logo.png              logo cropped to its edges (header, footer, admin login)
 *   public/brand/logo-small.png        small copy for the admin's side menu
 *   public/favicon.ico                 browser tab icon (16, 32 and 48 px inside one file)
 *   public/brand/icon-192.png          bigger tab icon / Android
 *   public/brand/apple-touch-icon.png  iPhone home-screen icon (sun on white: iOS shows transparency as black)
 *   public/brand/og-default.png        picture shown when a page without photos is shared (1200 × 630)
 *
 *   npm run build:brand
 *
 * Run it again when the agency sends a new version of the logo or icon (replace the file in brand/ first).
 */
import fs from 'node:fs'
import path from 'node:path'
import sharp, { type Sharp } from 'sharp'

const ROOT = process.cwd()
const SOURCE = path.join(ROOT, 'brand', 'LA-logo.png')
const TAB_ICON = path.join(ROOT, 'brand', 'tab-icon.png')
const OUT = path.join(ROOT, 'public', 'brand')
const WHITE = { r: 255, g: 255, b: 255, alpha: 1 }
const CLEAR = { r: 0, g: 0, b: 0, alpha: 0 }

/** Box around everything that isn't transparent. Ignores a thin frame at the edges (the export has a 1 px line there). */
async function contentBox(file: string, frame = 4) {
  const { data, info } = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
  const { width: w, height: h } = info
  let left = w, top = h, right = 0, bottom = 0
  for (let y = frame; y < h - frame; y++) {
    for (let x = frame; x < w - frame; x++) {
      if (data[(y * w + x) * 4 + 3] > 8) {
        if (x < left) left = x
        if (x > right) right = x
        if (y < top) top = y
        if (y > bottom) bottom = y
      }
    }
  }
  if (right < left) throw new Error(`${file} looks empty (fully transparent)`)
  return { left, top, width: right - left + 1, height: bottom - top + 1 }
}

/** Logo fitted into a square (or any box) with a margin, on a transparent or coloured background. */
function fitted(logo: Buffer, width: number, height: number, margin: number, background = CLEAR) {
  return sharp(logo)
    .resize(width - 2 * margin, height - 2 * margin, { fit: 'contain', background: CLEAR })
    .extend({ top: margin, bottom: margin, left: margin, right: margin, background: CLEAR })
    .flatten(background.alpha === 1 ? { background } : false)
    .png({ compressionLevel: 9 })
}

/** .ico file holding PNG images (supported by every current browser). */
function ico(images: { size: number; png: Buffer }[]) {
  const header = Buffer.alloc(6)
  header.writeUInt16LE(0, 0) // reserved
  header.writeUInt16LE(1, 2) // 1 = icon
  header.writeUInt16LE(images.length, 4)
  let offset = 6 + 16 * images.length
  const entries = images.map(({ size, png }) => {
    const e = Buffer.alloc(16)
    e.writeUInt8(size >= 256 ? 0 : size, 0)
    e.writeUInt8(size >= 256 ? 0 : size, 1)
    e.writeUInt8(0, 2) // no palette
    e.writeUInt8(0, 3)
    e.writeUInt16LE(1, 4) // colour planes
    e.writeUInt16LE(32, 6) // bits per pixel
    e.writeUInt32LE(png.length, 8)
    e.writeUInt32LE(offset, 12)
    offset += png.length
    return e
  })
  return Buffer.concat([header, ...entries, ...images.map((i) => i.png)])
}

async function main() {
  if (!fs.existsSync(SOURCE)) throw new Error(`Put the master logo at ${path.relative(ROOT, SOURCE)}`)
  fs.mkdirSync(OUT, { recursive: true })

  const box = await contentBox(SOURCE)
  const logo = await sharp(SOURCE).extract(box).png().toBuffer()
  console.log(`Logo content: ${box.width} × ${box.height} px (cropped from the master at ${box.left},${box.top})`)

  const write = async (file: string, img: Sharp) => {
    const info = await img.toFile(file)
    console.log(`  ${path.relative(ROOT, file)}  ${info.width} × ${info.height}  ${(info.size / 1024).toFixed(0)} KB`)
  }

  // Website logo: 480 px tall is enough for a ~120 px logo on 4× screens; Next.js makes smaller copies on demand.
  await write(path.join(OUT, 'logo.png'), sharp(logo).resize({ height: 480 }).png({ compressionLevel: 9 }))
  await write(path.join(OUT, 'logo-small.png'), sharp(logo).resize({ height: 96 }).png({ compressionLevel: 9 }))

  // Tab icons: the sun from brand/tab-icon.png cropped to its edges (no lettering, so it stays clear at 16 px).
  // Without that file, the whole logo is used instead.
  const tabIcon = fs.existsSync(TAB_ICON)
  const sun = tabIcon ? await sharp(TAB_ICON).extract(await contentBox(TAB_ICON)).png().toBuffer() : logo
  const square = (size: number, background = CLEAR) =>
    fitted(sun, size, size, size >= 180 ? Math.round(size * 0.1) : 0, background)
  console.log(`Tab icons from ${tabIcon ? path.relative(ROOT, TAB_ICON) : 'the logo'}`)
  const icons = await Promise.all([16, 32, 48].map(async (size) => ({ size, png: await square(size).toBuffer() })))
  fs.writeFileSync(path.join(ROOT, 'public', 'favicon.ico'), ico(icons))
  console.log(`  public/favicon.ico  16 + 32 + 48 px`)
  await write(path.join(OUT, 'icon-192.png'), square(192))
  await write(path.join(OUT, 'apple-touch-icon.png'), square(180, WHITE))

  // Share picture: logo centred on white.
  await write(path.join(OUT, 'og-default.png'), fitted(logo, 1200, 630, 90, WHITE))
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
