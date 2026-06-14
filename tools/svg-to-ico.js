/**
 * SVG → ICO converter using sharp for rendering.
 * Produces multi-resolution ICO for Windows desktop shortcuts.
 */
const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const svgPath = path.join(__dirname, '..', 'assets', '甜甜圈.svg');
const icoPath = path.join(__dirname, '..', 'assets', 'icon.ico');

const SIZES = [256, 128, 64, 48, 32, 16];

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

function pngChunk(type, data) {
  const typeData = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(typeData), 0);
  return Buffer.concat([len, typeData, crcBuf]);
}

function rawToPNG(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr.writeUInt8(8, 8);
  ihdr.writeUInt8(6, 9);  // RGBA
  ihdr.writeUInt8(0, 10);
  ihdr.writeUInt8(0, 11);
  ihdr.writeUInt8(0, 12);

  // Build raw scanlines (filter byte 0 + row data)
  const rows = [];
  for (let y = 0; y < height; y++) {
    const row = Buffer.alloc(1 + width * 4);
    row[0] = 0; // no filter
    rgba.copy(row, 1, y * width * 4, (y + 1) * width * 4);
    rows.push(row);
  }
  const raw = Buffer.concat(rows);
  const deflated = zlib.deflateSync(raw);

  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', deflated),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function buildICO(entries) {
  // Header
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);          // reserved
  header.writeUInt16LE(1, 2);          // type: ICO
  header.writeUInt16LE(entries.length, 4); // count

  // Directory entries
  let offset = 6 + 16 * entries.length;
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

  return Buffer.concat([header, ...dirBufs, ...dataBufs]);
}

(async () => {
  const svg = fs.readFileSync(svgPath);

  const entries = [];

  // First render at 256x256 — largest, use as reference
  let png256 = await sharp(svg).resize(256, 256).png().toBuffer();
  entries.push({ w: 256, h: 256, data: png256 });
  console.log(`  256x256 → ${png256.length} bytes`);

  // Derive smaller sizes from the 256px PNG with sharp for quality
  for (const s of SIZES.slice(1)) {
    const png = await sharp(png256).resize(s, s).png().toBuffer();
    entries.push({ w: s, h: s, data: png });
    console.log(`  ${s}x${s} → ${png.length} bytes`);
  }

  const ico = buildICO(entries);
  fs.writeFileSync(icoPath, ico);
  console.log(`\nICO saved: ${icoPath} (${ico.length} bytes)`);
})();
