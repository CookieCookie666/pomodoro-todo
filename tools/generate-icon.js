/**
 * Minimal ICO generator — creates a 32x32 tomato-timer icon.
 *
 * ICO file layout:
 *   [ICO Header 6B] [Directory Entry 16B] [BMP InfoHeader 40B] [RGBA pixels 4096B] [AND mask 128B]
 */

const fs = require('fs');
const path = require('path');

const SIZE = 32;
const OUTPUT = path.join(__dirname, '..', 'assets', 'icon.ico');

// --- Palette ---
const BG   = [0x1a, 0x1a, 0x2e, 0xff]; // dark background
const RED  = [0xe7, 0x4c, 0x3c, 0xff]; // tomato red
const RED_D = [0xc0, 0x39, 0x2b, 0xff]; // dark red (shadow)
const GREEN = [0x2e, 0xcc, 0x71, 0xff]; // leaf green
const GREEN_D = [0x27, 0xae, 0x60, 0xff]; // dark green
const WHITE_T = [0xff, 0xff, 0xff, 0x4d]; // semi-transparent highlight

const pixels = Buffer.alloc(SIZE * SIZE * 4);

function setPixel(x, y, color) {
  if (x < 0 || x >= SIZE || y < 0 || y >= SIZE) return;
  const off = ((y * SIZE) + x) * 4;
  pixels[off] = color[2];     // B
  pixels[off + 1] = color[1]; // G
  pixels[off + 2] = color[0]; // R
  pixels[off + 3] = color[3]; // A
}

// Fill background
for (let y = 0; y < SIZE; y++)
  for (let x = 0; x < SIZE; x++)
    setPixel(x, y, BG);

// Draw tomato body (circle)
const cx = 15, cy = 18, r = 12;
for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    const dx = x - cx, dy = y - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist <= r) {
      // Main tomato body with slight gradient
      const t = dist / r;
      const color = [
        Math.round(RED[0] * (1 - t * 0.3)),
        Math.round(RED[1] * (1 - t * 0.3)),
        Math.round(RED[2] * (1 - t * 0.3)),
        255,
      ];
      setPixel(x, y, color);
    }
  }
}

// Draw a subtle shadow / bottom curve
for (let y = 22; y < SIZE; y++) {
  for (let x = 5; x < 25; x++) {
    const dx = x - cx, dy = y - cy;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist > r - 1 && dist <= r + 1) {
      setPixel(x, y, RED_D);
    }
  }
}

// Draw leaf (small triangle/ellipse on top)
const leafBaseX = 10, leafBaseY = 8;
for (let y = 3; y <= 9; y++) {
  const wy = (y - 3) / 6;
  const halfW = Math.round(3 + (1 - wy) * 4);
  const cyL = leafBaseY + Math.round(wy * 4);
  for (let x = cx - halfW; x <= cx + halfW; x++) {
    const lx = x - cx;
    const ly = y - cy;
    const ldist = Math.sqrt(lx * lx + ly * ly);
    if (ldist > r - 1 && y <= 9) {
      const leafColor = x <= cx ? GREEN : GREEN_D;
      setPixel(x, y, leafColor);
    }
  }
}

// Actually let me draw a better leaf shape
for (let y = 2; y <= 9; y++) {
  for (let x = cx - 5; x <= cx + 5; x++) {
    const dx2 = x - cx;
    const dy2 = y - (cy - r + 2);
    const relX = Math.abs(dx2) / 5;
    const relY = (y - 2) / 7;
    // Simple leaf shape: ellipse
    const leafDist = (relX * relX) / 0.5 + ((relY - 0.5) * (relY - 0.5)) / 0.5;
    if (leafDist <= 1.1 && y <= 10) {
      const color = x <= cx ? GREEN : GREEN_D;
      setPixel(x, y, color);
    }
  }
}

// Highlight / shine
for (let y = 10; y < 16; y++) {
  for (let x = 7; x < 13; x++) {
    const dx = x - (cx - 4), dy = y - (cy - 4);
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist <= 3) {
      setPixel(x, y, WHITE_T);
    }
  }
}

// --- Build ICO ---
const AND_WIDTH = ((SIZE + 31) / 32) | 0;
const AND_SIZE = AND_WIDTH * 4 * SIZE;
const BMP_SIZE = 40 + (SIZE * SIZE * 4);
const IMG_SIZE = BMP_SIZE + AND_SIZE;
const ICO_HEADER_SIZE = 6;
const DIR_ENTRY_SIZE = 16;
const DATA_OFFSET = ICO_HEADER_SIZE + DIR_ENTRY_SIZE;

// ICO file header
const header = Buffer.alloc(ICO_HEADER_SIZE);
header.writeUInt16LE(0, 0);      // reserved
header.writeUInt16LE(1, 2);      // type: ICO
header.writeUInt16LE(1, 4);      // count: 1 image

// Directory entry
const entry = Buffer.alloc(DIR_ENTRY_SIZE);
entry.writeUInt8(SIZE, 0);       // width
entry.writeUInt8(SIZE, 1);       // height
entry.writeUInt8(0, 2);          // color palette count
entry.writeUInt8(0, 3);          // reserved
entry.writeUInt16LE(1, 4);       // color planes
entry.writeUInt16LE(32, 6);      // bits per pixel
entry.writeUInt32LE(IMG_SIZE, 8); // image size
entry.writeUInt32LE(DATA_OFFSET, 12); // image offset

// BMP info header (BITMAPINFOHEADER, 40 bytes, bottom-up)
const bmpHeader = Buffer.alloc(40);
bmpHeader.writeUInt32LE(40, 0);        // header size
bmpHeader.writeInt32LE(SIZE, 4);       // width
bmpHeader.writeInt32LE(SIZE * 2, 8);   // height (×2 for ICO: image + mask)
bmpHeader.writeUInt16LE(1, 12);        // planes
bmpHeader.writeUInt16LE(32, 14);       // bpp
bmpHeader.writeUInt32LE(0, 16);        // compression: BI_RGB
bmpHeader.writeUInt32LE(SIZE * SIZE * 4, 20); // image size
bmpHeader.writeInt32LE(0, 24);         // x pixels per meter
bmpHeader.writeInt32LE(0, 28);         // y pixels per meter
bmpHeader.writeUInt32LE(0, 32);        // colors used
bmpHeader.writeUInt32LE(0, 36);        // important colors

// AND mask (all zeros = fully opaque)
const andMask = Buffer.alloc(AND_SIZE);

// Write file
const chunks = [header, entry, bmpHeader, pixels, andMask];
const totalLen = chunks.reduce((s, c) => s + c.length, 0);
const ico = Buffer.concat(chunks, totalLen);

fs.writeFileSync(OUTPUT, ico);
console.log(`Icon created: ${OUTPUT} (${ico.length} bytes)`);
