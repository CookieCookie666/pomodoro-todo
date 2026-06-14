/**
 * Kawaii Tomato Icon Generator — 可爱漫画风番茄图标
 * Pure pixel drawing, outputs 256x256 RGBA pixel array → multi-res ICO
 */

const fs = require('fs');
const path = require('path');

const SIZE = 256;
const pixels = Buffer.alloc(SIZE * SIZE * 4, 0);

function setPix(x, y, r, g, b, a = 255) {
  if (x < 0 || x >= SIZE || y < 0 || y >= SIZE) return;
  const off = ((y * SIZE) + x) * 4;
  pixels[off] = b;      // B
  pixels[off + 1] = g;  // G
  pixels[off + 2] = r;  // R
  pixels[off + 3] = a;  // A
}

function getPix(x, y) {
  if (x < 0 || x >= SIZE || y < 0 || y >= SIZE) return [0, 0, 0, 0];
  const off = ((y * SIZE) + x) * 4;
  return [pixels[off + 2], pixels[off + 1], pixels[off], pixels[off + 3]];
}

// --- Color palette ---
const BG   = [26, 26, 46];        // dark bg
const RED  = [255, 77, 77];       // bright tomato red
const RED_D = [200, 40, 40];      // dark red (shadow/bottom)
const RED_L = [255, 120, 100];    // light red (highlight)
const GREEN = [100, 210, 110];    // leaf green
const GREEN_D = [60, 160, 70];    // dark leaf
const WHITE = [255, 255, 255];
const BLACK = [30, 18, 18];
const PINK = [255, 150, 160];     // blush
const BROWN = [120, 80, 50];      // stem
const ORANGE = [255, 160, 60];    // highlight sparkle
const YELLOW = [255, 220, 100];   // cute shine

// --- Utility: blend pixel ---
function blend(x, y, color, alpha = 1) {
  const orig = getPix(x, y);
  const a = Math.min(1, Math.max(0, alpha));
  const r = Math.round(orig[0] * (1 - a) + color[0] * a);
  const g = Math.round(orig[1] * (1 - a) + color[1] * a);
  const b = Math.round(orig[2] * (1 - a) + color[2] * a);
  const na = Math.max(orig[3], Math.round(a * 255));
  setPix(x, y, r, g, b, na);
}

// --- Antialiased circle ---
function aaCircle(cx, cy, r, color) {
  for (let y = Math.floor(cy - r - 2); y <= Math.ceil(cy + r + 2); y++) {
    for (let x = Math.floor(cx - r - 2); x <= Math.ceil(cx + r + 2); x++) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= r - 1) {
        blend(x, y, color, 1);
      } else if (dist <= r + 1) {
        blend(x, y, color, r + 1 - dist);
      }
    }
  }
}

// --- Antialiased ellipse ---
function aaEllipse(cx, cy, rx, ry, color) {
  for (let y = Math.floor(cy - ry - 2); y <= Math.ceil(cy + ry + 2); y++) {
    for (let x = Math.floor(cx - rx - 2); x <= Math.ceil(cx + rx + 2); x++) {
      const dx = (x - cx) / rx;
      const dy = (y - cy) / ry;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= 0.93) {
        blend(x, y, color, 1);
      } else if (dist <= 1.07) {
        blend(x, y, color, (1.07 - dist) / 0.14);
      }
    }
  }
}

// ==================== DRAW ====================

// 1. Background — rounded rect (soft dark)
for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    setPix(x, y, BG[0], BG[1], BG[2], 255);
  }
}
// Soft gradient on bg
for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    const dx = x - SIZE / 2;
    const dy = y - SIZE / 2;
    const d = Math.sqrt(dx * dx + dy * dy) / (SIZE / 2);
    const br = 1 - d * 0.15;
    setPix(x, y, Math.round(BG[0] * br), Math.round(BG[1] * br), Math.round(BG[2] * br), 255);
  }
}

// 2. Tomato body — big round circle with slight squash
// Make it slightly wider than tall for cute chibi look
const bodyCx = SIZE / 2;
const bodyCy = SIZE / 2 + 15;
const bodyRx = 100;
const bodyRy = 95;

aaEllipse(bodyCx, bodyCy, bodyRx, bodyRy, RED);

// 3. Bottom shadow — darker arc at bottom of tomato
for (let y = bodyCy + 20; y < bodyCy + bodyRy; y++) {
  for (let x = bodyCx - bodyRx; x < bodyCx + bodyRx; x++) {
    const dx = (x - bodyCx) / bodyRx;
    const dy = (y - bodyCy) / bodyRy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist <= 1.00 && dist >= 0.7) {
      const t = (dist - 0.7) / 0.3;
      blend(x, y, RED_D, t * 0.6);
    }
  }
}

// 4. Highlight on top-left — shiny spot
aaEllipse(bodyCx - 38, bodyCy - 42, 22, 16, RED_L);
// Secondary smaller highlight
aaEllipse(bodyCx - 52, bodyCy - 52, 10, 7, [255, 180, 150]);

// Star sparkle
function drawSparkle(cx, cy, size, color) {
  for (let y = cy - size; y <= cy + size; y++) {
    for (let x = cx - size; x <= cx + size; x++) {
      const dx = Math.abs(x - cx);
      const dy = Math.abs(y - cy);
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist <= size * 0.35) {
        blend(x, y, color, 1);
      } else if (dist <= size * 0.5) {
        blend(x, y, color, (size * 0.5 - dist) / (size * 0.15));
      }
    }
  }
  // Cross shape
  for (let i = -size; i <= size; i++) {
    const v = 1 - Math.abs(i) / size;
    blend(cx + i, cy, color, v * 0.9);
    blend(cx, cy + i, color, v * 0.9);
  }
  // Diagonal
  for (let i = -Math.floor(size * 0.6); i <= Math.ceil(size * 0.6); i++) {
    const v = 1 - Math.abs(i) / (size * 0.6);
    blend(cx + i, cy + i, color, v * 0.5);
    blend(cx + i, cy - i, color, v * 0.5);
  }
}

drawSparkle(bodyCx - 60, bodyCy - 60, 14, YELLOW);

// 5. Eyes — big manga eyes!
// Left eye white
const eyeLY = bodyCy - 10;
const eyeLX = bodyCx - 32;
const eyeRY = bodyCy - 10;
const eyeRX = bodyCx + 32;

// Eye whites (big ovals)
aaEllipse(eyeLX, eyeLY, 22, 26, WHITE);
aaEllipse(eyeRX, eyeRY, 22, 26, WHITE);

// Iris (big dark circles)
aaCircle(eyeLX, eyeLY + 4, 15, [50, 30, 25]);
aaCircle(eyeRX, eyeRY + 4, 15, [50, 30, 25]);

// Pupil (darker center)
aaCircle(eyeLX, eyeLY + 4, 10, BLACK);
aaCircle(eyeRX, eyeRY + 4, 10, BLACK);

// Eye shine / catchlight
aaCircle(eyeLX - 5, eyeLY - 6, 6, WHITE);
aaCircle(eyeRX - 5, eyeRY - 6, 6, WHITE);
// Tiny secondary shine
aaCircle(eyeLX + 6, eyeLY - 2, 3, WHITE);
aaCircle(eyeRX + 6, eyeRY - 2, 3, WHITE);

// Eyelashes (top arc — thicker line above each eye)
for (let y = eyeLY - 28; y <= eyeLY - 18; y++) {
  const relY = (y - (eyeLY - 23)) / 5;
  for (let x = eyeLX - 18; x <= eyeLX + 18; x++) {
    const relX = (x - eyeLX) / 18;
    const shape = relX * relX + relY * relY * 4;
    if (shape <= 1.0 && shape >= 0.7 && y < eyeLY - 17) {
      blend(x, y, BLACK, 0.9);
    }
  }
  for (let x = eyeRX - 18; x <= eyeRX + 18; x++) {
    const relX = (x - eyeRX) / 18;
    const shape = relX * relX + relY * relY * 4;
    if (shape <= 1.0 && shape >= 0.7 && y < eyeRY - 17) {
      blend(x, y, BLACK, 0.9);
    }
  }
}

// 6. Blush — cute pink cheeks
aaEllipse(eyeLX - 30, bodyCy - 2, 16, 10, PINK);
aaEllipse(eyeRX + 30, bodyCy - 2, 16, 10, PINK);

// 7. Mouth — cute small smile
// Small curved smile
for (let x = bodyCx - 12; x <= bodyCx + 12; x++) {
  const relX = (x - bodyCx) / 12;
  const yOff = relX * relX * 10 - 2; // parabolic smile
  const mouthY = bodyCy + 22;
  for (let dy = -3; dy <= 3; dy++) {
    const mouthShape = (dy / 3) * (dy / 3) + relX * relX;
    if (mouthShape <= 0.8 && dy > yOff - 1) {
      const a = 1 - Math.abs(dy - yOff) / 3;
      blend(x, mouthY + dy, [60, 20, 15], Math.min(1, Math.max(0, a)));
    }
  }
}

// 8. Leaf hat — cute green leaf on top
const leafY = bodyCy - bodyRy + 10;

// Left leaf lobe
aaEllipse(bodyCx - 12, leafY - 5, 18, 22, GREEN);
// Right leaf lobe
aaEllipse(bodyCx + 12, leafY - 5, 18, 22, GREEN);

// Leaf center vein
for (let y = leafY - 20; y <= leafY + 10; y++) {
  const t = (y - (leafY - 20)) / 30;
  const xOff = (t - 0.5) * 10;
  for (let dx = -2; dx <= 2; dx++) {
    blend(bodyCx + dx, y, GREEN_D, 0.5);
  }
}

// Leaf highlight
aaEllipse(bodyCx - 16, leafY - 10, 6, 8, [150, 240, 140]);

// 9. Stem — little brown stem on top
for (let y = leafY - 25; y <= leafY - 5; y++) {
  const t = (y - (leafY - 25)) / 20;
  const w = 3 + t;
  for (let x = bodyCx - Math.ceil(w); x <= bodyCx + Math.ceil(w); x++) {
    const dx = (x - bodyCx) / w;
    if (dx * dx <= 1) {
      blend(x, y, BROWN, 0.9);
    }
  }
}
// Stem tip
aaCircle(bodyCx, leafY - 26, 4, BROWN);

// 10. Arms — tiny cute arms on sides (optional, makes it kawaii)
// Left arm
const armLY = bodyCy + 10;
for (let x = bodyCx - bodyRx - 5; x <= bodyCx - bodyRx + 25; x++) {
  for (let y = armLY - 8; y <= armLY + 8; y++) {
    const dx = (x - (bodyCx - bodyRx + 10)) / 15;
    const dy = (y - armLY) / 8;
    if (dx * dx + dy * dy <= 1) {
      blend(x, y, RED, 1);
    }
  }
}
// Left hand/paw
aaCircle(bodyCx - bodyRx - 2, armLY, 10, RED);
aaCircle(bodyCx - bodyRx - 2, armLY, 8, RED_L);

// Right arm
for (let x = bodyCx + bodyRx - 25; x <= bodyCx + bodyRx + 5; x++) {
  for (let y = armLY - 8; y <= armLY + 8; y++) {
    const dx = (x - (bodyCx + bodyRx - 10)) / 15;
    const dy = (y - armLY) / 8;
    if (dx * dx + dy * dy <= 1) {
      blend(x, y, RED, 1);
    }
  }
}
aaCircle(bodyCx + bodyRx + 2, armLY, 10, RED);
aaCircle(bodyCx + bodyRx + 2, armLY, 8, RED_L);

// ==================== OUTPUT ====================

// Convert RGBA raw pixels to PNG data URI via minimal PNG encoder
// We'll use the PNG format: IHDR + IDAT + IEND

function crc32(buf) {
  let c;
  const table = [];
  for (let n = 0; n < 256; n++) {
    c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[n] = c;
  }
  c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    c = table[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  }
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function chunk(type, data) {
  const typeData = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(typeData), 0);
  return Buffer.concat([len, typeData, crcBuf]);
}

// PNG signature
const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

// IHDR
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(SIZE, 0);    // width
ihdr.writeUInt32BE(SIZE, 4);    // height
ihdr.writeUInt8(8, 8);          // bit depth
ihdr.writeUInt8(6, 9);          // color type: RGBA
ihdr.writeUInt8(0, 10);         // compression
ihdr.writeUInt8(0, 11);         // filter
ihdr.writeUInt8(0, 12);         // interlace

// IDAT — raw pixel data with zlib
const zlib = require('zlib');

// Build raw scanlines (filter byte 0 + RGBA row)
const rawRows = [];
for (let y = 0; y < SIZE; y++) {
  const row = Buffer.alloc(1 + SIZE * 4);
  row[0] = 0; // filter: none
  pixels.copy(row, 1, y * SIZE * 4, (y + 1) * SIZE * 4);
  rawRows.push(row);
}
const raw = Buffer.concat(rawRows);
const compressed = zlib.deflateSync(raw);

// Assemble PNG
const png = Buffer.concat([
  signature,
  chunk('IHDR', ihdr),
  chunk('IDAT', compressed),
  chunk('IEND', Buffer.alloc(0)),
]);

// Save PNG
const pngPath = path.join(__dirname, '..', 'assets', 'icon-kawaii.png');
fs.writeFileSync(pngPath, png);
console.log(`PNG saved: ${pngPath} (${png.length} bytes, ${SIZE}x${SIZE})`);

// Now create multi-resolution ICO wrapping this PNG
const outPath = path.join(__dirname, '..', 'assets', 'icon.ico');
createICO(png, SIZE, outPath);

// ==================== ICO CREATION ====================

function createICO(pngData, size, icoPath) {
  const sizes = [256, 128, 64, 48, 32, 16];

  // We'll create resized PNGs by writing a simpler approach:
  // Use the 256x256 PNG as-is for the 256 entry, then create
  // resampled versions with a simple box-filter resize.

  function resizePixels(srcBuf, srcW, srcH, dstW, dstH) {
    const dst = Buffer.alloc(dstW * dstH * 4);
    for (let dy = 0; dy < dstH; dy++) {
      for (let dx = 0; dx < dstW; dx++) {
        // Map destination pixel to source region
        const sx1 = (dx / dstW) * srcW;
        const sy1 = (dy / dstH) * srcH;
        const sx2 = ((dx + 1) / dstW) * srcW;
        const sy2 = ((dy + 1) / dstH) * srcH;

        let sr = 0, sg = 0, sb = 0, sa = 0, count = 0;
        for (let sy = Math.floor(sy1); sy < Math.ceil(sy2); sy++) {
          const rowWeight = Math.min(sy + 1, sy2) - Math.max(sy, sy1);
          for (let sx = Math.floor(sx1); sx < Math.ceil(sx2); sx++) {
            const colWeight = Math.min(sx + 1, sx2) - Math.max(sx, sx1);
            const w = rowWeight * colWeight;
            const si = (sy * srcW + sx) * 4;
            sr += srcBuf[si + 2] * w;
            sg += srcBuf[si + 1] * w;
            sb += srcBuf[si] * w;
            sa += srcBuf[si + 3] * w;
            count += w;
          }
        }
        const di = (dy * dstW + dx) * 4;
        dst[di] = Math.round(sb / count);
        dst[di + 1] = Math.round(sg / count);
        dst[di + 2] = Math.round(sr / count);
        dst[di + 3] = Math.round(sa / count);
      }
    }
    return dst;
  }

  function pixelsToPNG(buf, w, h) {
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(w, 0);
    ihdr.writeUInt32BE(h, 4);
    ihdr.writeUInt8(8, 8);
    ihdr.writeUInt8(6, 9);
    ihdr.writeUInt8(0, 10);
    ihdr.writeUInt8(0, 11);
    ihdr.writeUInt8(0, 12);

    const rawRows = [];
    for (let y = 0; y < h; y++) {
      const row = Buffer.alloc(1 + w * 4);
      row[0] = 0;
      buf.copy(row, 1, y * w * 4, (y + 1) * w * 4);
      rawRows.push(row);
    }
    const raw = Buffer.concat(rawRows);
    const compressed = zlib.deflateSync(raw);

    return Buffer.concat([
      signature,
      chunk('IHDR', ihdr),
      chunk('IDAT', compressed),
      chunk('IEND', Buffer.alloc(0)),
    ]);
  }

  // Create PNGs for each size
  const entries = [];
  for (const s of sizes) {
    if (s === SIZE) {
      entries.push({ w: s, h: s, data: pngData });
    } else {
      const resized = resizePixels(pixels, SIZE, SIZE, s, s);
      const png = pixelsToPNG(resized, s, s);
      entries.push({ w: s, h: s, data: png });
    }
    console.log(`  Resized: ${s}x${s} (${entries[entries.length - 1].data.length} bytes)`);
  }

  // ICO header
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(entries.length, 4);

  // Directory entries + data
  const dirSize = 16;
  let offset = 6 + dirSize * entries.length;
  const dirBufs = [];
  const dataBufs = [];

  for (const e of entries) {
    const de = Buffer.alloc(16);
    de.writeUInt8(e.w >= 256 ? 0 : e.w, 0);
    de.writeUInt8(e.h >= 256 ? 0 : e.h, 1);
    de.writeUInt8(0, 2);
    de.writeUInt8(0, 3);
    de.writeUInt16LE(1, 4);
    de.writeUInt16LE(32, 6);
    de.writeUInt32LE(e.data.length, 8);
    de.writeUInt32LE(offset, 12);
    dirBufs.push(de);
    dataBufs.push(e.data);
    offset += e.data.length;
  }

  const ico = Buffer.concat([header, ...dirBufs, ...dataBufs]);
  fs.writeFileSync(icoPath, ico);
  console.log(`\nICO saved: ${icoPath} (${ico.length} bytes)`);
  console.log('Done! Kawaii tomato icon ready.');
}
