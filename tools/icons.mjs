// Ascending 4-step ZUS relief ladder icon in pine green (#2b5544) on warm paper (#f5f3ec).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function inRoundRect(x, y, rx, ry, rw, rh, rad) {
  if (x < rx || x > rx + rw || y < ry || y > ry + rh) return false;
  const cx = x < rx + rad ? rx + rad : x > rx + rw - rad ? rx + rw - rad : x;
  const cy = y < ry + rad ? ry + rad : y > ry + rh - rad ? ry + rh - rad : y;
  return (x - cx) ** 2 + (y - cy) ** 2 <= rad ** 2;
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const pad = n * 0.19;
  const usable = n - pad * 2;
  const gap = usable * 0.06;
  const barW = (usable - gap * 3) / 4;
  const rad = Math.max(1.5, n * 0.02);
  const heights = [0.24, 0.45, 0.70, 0.96];
  const baseY = n - pad;

  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      let fg = false;
      for (let i = 0; i < 4; i++) {
        const bx = pad + i * (barW + gap);
        const bh = usable * heights[i];
        const by = baseY - bh;
        if (inRoundRect(x + 0.5, y + 0.5, bx, by, barW, bh, rad)) {
          fg = true;
          break;
        }
      }
      data.writeUIntBE(fg ? 0xf5f3ec : 0x2b5544, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
