// Generates PNG app icons (192 & 512) without any image dependency.
// Draws a dark rounded-corner tile, a stylized "c", and an accent dot —
// matching favicon.svg. Uses only Node's built-in zlib to encode the PNG.
import { deflateSync } from 'node:zlib'
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const OUT_DIR = resolve(__dirname, '../public/icons')
mkdirSync(OUT_DIR, { recursive: true })

// --- tiny PNG encoder (RGBA, no filtering) ---
function crc32(buf) {
  let c = ~0
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i]
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1))
  }
  return ~c >>> 0
}
function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length, 0)
  const typeBuf = Buffer.from(type, 'ascii')
  const body = Buffer.concat([typeBuf, data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body), 0)
  return Buffer.concat([len, body, crc])
}
function encodePng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // RGBA
  const stride = width * 4
  const raw = Buffer.alloc((stride + 1) * height)
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0 // filter: none
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, y * stride + stride)
  }
  const idat = deflateSync(raw)
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

// --- drawing helpers ---
function lerp(a, b, t) {
  return Math.round(a + (b - a) * t)
}
function draw(size) {
  const buf = Buffer.alloc(size * size * 4)
  const radius = size * 0.22
  const cx = size / 2
  const cy = size / 2

  const set = (x, y, r, g, b, a = 255) => {
    const i = (y * size + x) * 4
    buf[i] = r
    buf[i + 1] = g
    buf[i + 2] = b
    buf[i + 3] = a
  }
  const inRounded = (x, y) => {
    const rx = Math.min(x, size - 1 - x)
    const ry = Math.min(y, size - 1 - y)
    if (rx >= radius || ry >= radius) return true
    const dx = radius - rx
    const dy = radius - ry
    return dx * dx + dy * dy <= radius * radius
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!inRounded(x, y)) {
        set(x, y, 0, 0, 0, 0) // transparent outside tile
        continue
      }
      // diagonal gradient background #0f172a -> #1e293b
      const t = (x + y) / (2 * size)
      set(x, y, lerp(15, 30, t), lerp(23, 41, t), lerp(42, 59, t))
    }
  }

  // stylized "c": an arc (thick ring open on the right)
  const ringR = size * 0.26
  const ringW = size * 0.085
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - cx
      const dy = y - cy * 0.95
      const dist = Math.sqrt(dx * dx + dy * dy)
      const ang = Math.atan2(dy, dx) // -PI..PI
      const onRing = Math.abs(dist - ringR) <= ringW / 2
      const openRight = ang > -0.9 && ang < 0.9 // gap facing right
      if (onRing && !openRight && inRounded(x, y)) {
        set(x, y, 226, 232, 240) // #e2e8f0
      }
    }
  }

  // accent dot bottom-right, gradient #38bdf8 -> #818cf8
  const dotR = size * 0.1
  const dcx = size * 0.72
  const dcy = size * 0.72
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - dcx
      const dy = y - dcy
      if (dx * dx + dy * dy <= dotR * dotR && inRounded(x, y)) {
        const t = (x - (dcx - dotR)) / (2 * dotR)
        set(x, y, lerp(56, 129, t), lerp(189, 140, t), lerp(248, 248, t))
      }
    }
  }

  return buf
}

for (const size of [192, 512]) {
  const png = encodePng(size, size, draw(size))
  writeFileSync(resolve(OUT_DIR, `icon-${size}.png`), png)
  console.log(`wrote icons/icon-${size}.png (${png.length} bytes)`)
}
