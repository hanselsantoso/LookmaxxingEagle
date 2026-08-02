// scripts/png.mjs
//
// Minimal PNG writer. PNG is IHDR + IDAT (zlib-deflated scanlines, each
// prefixed with a filter byte) + IEND, and Node ships zlib -- so an encoder is
// ~40 lines and saves adding an image dependency to a booth app.
//
// RGBA8, no interlacing, filter type 0 (None) on every scanline. Pixel art
// compresses well enough that smarter filtering would not pay for itself.
import { deflateSync } from 'node:zlib';

const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

/**
 * A mutable RGBA canvas with just the primitives pixel art needs.
 * Coordinates are integers; there is no anti-aliasing anywhere, by design
 * (guideline-01: pixel grid, no blur).
 */
export class Canvas {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.data = Buffer.alloc(width * height * 4); // transparent
  }

  /** `color` is '#rrggbb' or '#rrggbbaa'. Out-of-bounds writes are ignored. */
  set(x, y, color) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    const i = (y * this.width + x) * 4;
    this.data[i] = parseInt(color.slice(1, 3), 16);
    this.data[i + 1] = parseInt(color.slice(3, 5), 16);
    this.data[i + 2] = parseInt(color.slice(5, 7), 16);
    this.data[i + 3] = color.length >= 9 ? parseInt(color.slice(7, 9), 16) : 255;
  }

  rect(x, y, w, h, color) {
    for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) this.set(x + dx, y + dy, color);
  }

  /** Hollow rectangle, 1px stroke. */
  outline(x, y, w, h, color) {
    for (let dx = 0; dx < w; dx++) {
      this.set(x + dx, y, color);
      this.set(x + dx, y + h - 1, color);
    }
    for (let dy = 0; dy < h; dy++) {
      this.set(x, y + dy, color);
      this.set(x + w - 1, y + dy, color);
    }
  }

  /** Blit another canvas at an offset, skipping fully transparent pixels. */
  blit(src, ox, oy) {
    for (let y = 0; y < src.height; y++) {
      for (let x = 0; x < src.width; x++) {
        const i = (y * src.width + x) * 4;
        if (src.data[i + 3] === 0) continue;
        const j = ((oy + y) * this.width + (ox + x)) * 4;
        if (oy + y < 0 || oy + y >= this.height || ox + x < 0 || ox + x >= this.width) continue;
        src.data.copy(this.data, j, i, i + 4);
      }
    }
  }

  toPNG() {
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(this.width, 0);
    ihdr.writeUInt32BE(this.height, 4);
    ihdr[8] = 8; // bit depth
    ihdr[9] = 6; // colour type: RGBA
    // 10-12: compression 0, filter 0, interlace 0 -- already zeroed.

    const stride = this.width * 4;
    const raw = Buffer.alloc((stride + 1) * this.height);
    for (let y = 0; y < this.height; y++) {
      raw[y * (stride + 1)] = 0; // filter: None
      this.data.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
    }

    return Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      chunk('IHDR', ihdr),
      chunk('IDAT', deflateSync(raw, { level: 9 })),
      chunk('IEND', Buffer.alloc(0)),
    ]);
  }
}

/** Lay frames out left-to-right in one strip -- the layout the loader expects. */
export function strip(frames) {
  const out = new Canvas(frames[0].width * frames.length, frames[0].height);
  frames.forEach((f, i) => out.blit(f, i * f.width, 0));
  return out;
}
