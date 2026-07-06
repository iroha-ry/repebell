import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const sizes = [192, 512];
const teal = [47, 111, 115, 255];
const paper = [247, 251, 248, 255];

const crcTable = new Uint32Array(256).map((_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit += 1) {
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  }
  return value >>> 0;
});

function crc32(buffer) {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuffer = Buffer.from(type);
  const length = Buffer.alloc(4);
  const crc = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0);
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function setPixel(pixels, width, x, y, color) {
  const index = (y * width + x) * 4;
  pixels[index] = color[0];
  pixels[index + 1] = color[1];
  pixels[index + 2] = color[2];
  pixels[index + 3] = color[3];
}

function inRoundedRect(x, y, size, radius) {
  const nearLeft = x < radius;
  const nearRight = x >= size - radius;
  const nearTop = y < radius;
  const nearBottom = y >= size - radius;
  const cx = nearLeft ? radius : nearRight ? size - radius - 1 : x;
  const cy = nearTop ? radius : nearBottom ? size - radius - 1 : y;
  return (x - cx) ** 2 + (y - cy) ** 2 <= radius ** 2;
}

function drawIcon(size) {
  const pixels = Buffer.alloc(size * size * 4);
  const center = size / 2;
  const radius = size * 0.2;
  const innerRadius = size * 0.3;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      setPixel(pixels, size, x, y, inRoundedRect(x, y, size, radius) ? teal : [0, 0, 0, 0]);
    }
  }

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dx = x - center;
      const dy = y - center;
      if (dx * dx + dy * dy <= innerRadius * innerRadius) {
        setPixel(pixels, size, x, y, paper);
      }
    }
  }

  const bellTop = size * 0.35;
  const bellBottom = size * 0.66;
  const bellHalf = size * 0.2;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const dy = y - bellTop;
      const widthAtY = bellHalf * (0.55 + Math.max(0, y - bellTop) / (bellBottom - bellTop));
      const inBell = y >= bellTop && y <= bellBottom && Math.abs(x - center) <= widthAtY;
      const inBase =
        y >= bellBottom - size * 0.04 &&
        y <= bellBottom + size * 0.04 &&
        Math.abs(x - center) <= size * 0.28;
      const inClapper =
        (x - center) ** 2 + (y - size * 0.71) ** 2 <= (size * 0.045) ** 2;

      if (inBell || inBase || inClapper || (dy > -size * 0.04 && dy < size * 0.04 && Math.abs(x - center) < size * 0.06)) {
        setPixel(pixels, size, x, y, teal);
      }
    }
  }

  return pixels;
}

function png(size) {
  const pixels = drawIcon(size);
  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);

  for (let y = 0; y < size; y += 1) {
    raw[y * (stride + 1)] = 0;
    pixels.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }

  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 6;

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

for (const size of sizes) {
  writeFileSync(`public/icons/icon-${size}.png`, png(size));
}
