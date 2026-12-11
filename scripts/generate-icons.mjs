/* Generates the NebulaTab PNG icon set with no image dependencies. */
import { deflateSync } from "node:zlib";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(__dirname, "../public/icons");
mkdirSync(outDir, { recursive: true });

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typeBuffer = Buffer.from(type, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])));
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function lerp(a, b, t) {
  return Math.round(a + (b - a) * t);
}

function drawIcon(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const radius = size * 0.24;
  const center = size / 2;
  const orbitRx = size * 0.36;
  const orbitRy = size * 0.17;
  const angle = (-32 * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);

  const inRoundedRect = (x, y) => {
    const dx = Math.max(radius - x, 0, x - (size - radius));
    const dy = Math.max(radius - y, 0, y - (size - radius));
    return Math.hypot(dx, dy) <= radius;
  };

  for (let y = 0; y < size; y += 1) {
    const row = y * (size * 4 + 1);
    raw[row] = 0;
    for (let x = 0; x < size; x += 1) {
      const index = row + 1 + x * 4;
      if (!inRoundedRect(x + 0.5, y + 0.5)) {
        raw.writeUInt32BE(0, index);
        continue;
      }
      const t = (x / size) * 0.45 + (y / size) * 0.55;
      let r = lerp(139, 56, t);
      let g = lerp(92, 189, t);
      let b = lerp(246, 248, t);

      // Orbit ring
      const px = x + 0.5 - center;
      const py = y + 0.5 - center;
      const ox = px * cos - py * sin;
      const oy = px * sin + py * cos;
      const ring = Math.hypot(ox / orbitRx, oy / orbitRy);
      const ringThickness = 1.6 / size;
      if (Math.abs(ring - 1) < ringThickness) {
        r = 255;
        g = 255;
        b = 255;
      }

      // Core planet
      const core = Math.hypot(px, py) / size;
      if (core < 0.115) {
        const shade = 1 - Math.min(0.35, core * 2);
        r = Math.round(255 * shade);
        g = Math.round(255 * shade);
        b = Math.round(255 * shade);
      }

      // Small trailing moon
      const mx = px - size * 0.31;
      const my = py + size * 0.23;
      if (Math.hypot(mx, my) < size * 0.055) {
        r = 255;
        g = 255;
        b = 255;
      }

      raw[index] = r;
      raw[index + 1] = g;
      raw[index + 2] = b;
      raw[index + 3] = 255;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    signature,
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

for (const size of [16, 32, 48, 128, 512]) {
  const target = size === 512 ? resolve(outDir, "icon512.png") : resolve(outDir, `icon${size}.png`);
  writeFileSync(target, drawIcon(size));
  console.log(`icon ${size}px written`);
}
