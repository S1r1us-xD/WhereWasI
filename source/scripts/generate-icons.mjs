import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

// Generates the open-source WhereWasI? book + silk bookmark emblem icons (PNG + ICO)
const iconsDir = path.resolve("src-tauri/icons");
fs.mkdirSync(iconsDir, { recursive: true });

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, "ascii");
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([len, combined, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", idat),
    pngChunk("IEND", Buffer.alloc(0)),
  ]);
}

function blendPixel(buf, size, x, y, r, g, b, a) {
  if (x < 0 || y < 0 || x >= size || y >= size || a <= 0) return;
  const idx = (y * size + x) * 4;
  const srcA = Math.min(1, Math.max(0, a));
  const dstA = buf[idx + 3] / 255;
  const outA = srcA + dstA * (1 - srcA);
  if (outA <= 0) return;
  buf[idx] = Math.round((r * srcA + buf[idx] * dstA * (1 - srcA)) / outA);
  buf[idx + 1] = Math.round((g * srcA + buf[idx + 1] * dstA * (1 - srcA)) / outA);
  buf[idx + 2] = Math.round((b * srcA + buf[idx + 2] * dstA * (1 - srcA)) / outA);
  buf[idx + 3] = Math.round(outA * 255);
}

function renderWhereWasIIcon(size) {
  const buf = Buffer.alloc(size * size * 4);
  const cx = size / 2;
  const cy = size / 2;
  const corner = size * 0.24;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = x + 0.5;
      const ny = y + 0.5;
      const dx = Math.max(0, Math.abs(nx - cx) - (cx - corner - size * 0.04));
      const dy = Math.max(0, Math.abs(ny - cy) - (cy - corner - size * 0.04));
      const dist = Math.hypot(dx, dy);
      const maskA = Math.max(0, Math.min(1, corner - dist + 0.8));
      if (maskA <= 0) continue;

      const u = (nx - cx) / (size * 0.5);
      const v = (ny - cy) / (size * 0.5);

      // Deep gothic obsidian + crimson velvet glow
      const glow = Math.exp(-((u * u) + ((v + 0.08) * (v + 0.08))) * 2.1);
      let r = 15 + glow * 90;
      let g = 10 + glow * 14;
      let b = 12 + glow * 16;

      // Silver-pearl inner border
      const ringDist = Math.abs(dist - (corner - size * 0.055));
      if (ringDist < size * 0.022 && dist < corner - size * 0.01) {
        const ba = Math.max(0, 1 - ringDist / (size * 0.022)) * 0.72;
        r = r * (1 - ba) + 222 * ba;
        g = g * (1 - ba) + 220 * ba;
        b = b * (1 - ba) + 225 * ba;
      }

      blendPixel(buf, size, x, y, r, g, b, maskA);

      // Open book pages in moonlit pearl (#DEDCE1)
      const by = v - 0.14;
      if (Math.abs(u) < 0.62 && by > -0.32 && by < 0.34) {
        const spineDip = Math.cos(Math.min(Math.PI / 2, Math.abs(u) * 2.5)) * 0.09;
        const topEdge = -0.25 + spineDip * 0.85;
        const botEdge = 0.25 + spineDip * 0.85;
        if (by > topEdge && by < botEdge) {
          const shade = Math.abs(u) < 0.06 ? 0.74 + Math.abs(u) * 4.2 : 1.0;
          blendPixel(buf, size, x, y, 226 * shade, 224 * shade, 230 * shade, 0.96);
        } else if (by >= botEdge && by < botEdge + 0.075 && Math.abs(u) < 0.65) {
          blendPixel(buf, size, x, y, 108, 20, 21, 0.98);
        }
      }

      // Bold crimson bookmark ribbon hanging from the open book
      if (u > 0.12 && u < 0.3 && by > -0.22 && by < 0.44) {
        const notch = Math.abs(u - 0.21) * 0.95;
        if (by < 0.41 - notch) {
          blendPixel(buf, size, x, y, 168, 36, 40, 0.99);
        }
      }

      // Floating glowing silver compass/bookmark pin spark above book
      const pinDist = Math.hypot(u, v + 0.38);
      if (pinDist < 0.26) {
        const halo = Math.pow(1 - pinDist / 0.26, 2) * 0.42;
        blendPixel(buf, size, x, y, 222, 220, 225, halo);
      }
      const dDiamond = Math.abs(u) + Math.abs(v + 0.38);
      if (dDiamond < 0.14) {
        const da = Math.max(0, Math.min(1, (0.14 - dDiamond) * 16));
        blendPixel(buf, size, x, y, 235, 232, 240, da * 0.98);
      }
    }
  }
  return encodePNG(size, size, buf);
}

function encodeICO(pngBuffers, sizes) {
  const count = pngBuffers.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(count, 4);

  const entries = [];
  let offset = 6 + count * 16;
  for (let i = 0; i < count; i++) {
    const entry = Buffer.alloc(16);
    const sz = sizes[i];
    entry[0] = sz >= 256 ? 0 : sz;
    entry[1] = sz >= 256 ? 0 : sz;
    entry[2] = 0;
    entry[3] = 0;
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(pngBuffers[i].length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += pngBuffers[i].length;
    entries.push(entry);
  }
  return Buffer.concat([header, ...entries, ...pngBuffers]);
}

const p32 = renderWhereWasIIcon(32);
const p64 = renderWhereWasIIcon(64);
const p128 = renderWhereWasIIcon(128);
const p256 = renderWhereWasIIcon(256);

fs.writeFileSync(path.join(iconsDir, "32x32.png"), p32);
fs.writeFileSync(path.join(iconsDir, "128x128.png"), p128);
fs.writeFileSync(path.join(iconsDir, "128x128@2x.png"), p256);
fs.writeFileSync(path.join(iconsDir, "icon.png"), p256);
fs.writeFileSync(path.join(iconsDir, "icon.ico"), encodeICO([p32, p64, p128, p256], [32, 64, 128, 256]));
console.log("Generated WhereWasI? open-source icons in src-tauri/icons/");
