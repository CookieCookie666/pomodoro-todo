/**
 * Wrap a PNG file into an ICO container.
 * Windows Vista+ supports PNG-compressed icons natively.
 */
const fs = require('fs');
const path = require('path');

const pngPath = path.join(__dirname, '..', 'assets', 'example.png');
const icoPath = path.join(__dirname, '..', 'assets', 'icon.ico');

const png = fs.readFileSync(pngPath);

// Parse PNG header to get dimensions (IHDR chunk starts at offset 16)
const width = png.readUInt32BE(16);
const height = png.readUInt32BE(20);

console.log(`PNG dimensions: ${width}x${height}`);
console.log(`PNG size: ${png.length} bytes`);

// Clamp to 256 max (ICO uses 0 for 256)
const w = width >= 256 ? 0 : width;
const h = height >= 256 ? 0 : height;

const dataOffset = 6 + 16; // header + 1 entry

// ICO header
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0);      // reserved
header.writeUInt16LE(1, 2);      // type: ICO
header.writeUInt16LE(1, 4);      // count: 1

// Directory entry
const entry = Buffer.alloc(16);
entry.writeUInt8(w, 0);          // width
entry.writeUInt8(h, 1);          // height
entry.writeUInt8(0, 2);          // palette
entry.writeUInt8(0, 3);          // reserved
entry.writeUInt16LE(1, 4);       // color planes
entry.writeUInt16LE(32, 6);      // bpp
entry.writeUInt32LE(png.length, 8); // image size
entry.writeUInt32LE(dataOffset, 12); // offset

const ico = Buffer.concat([header, entry, png]);
fs.writeFileSync(icoPath, ico);
console.log(`ICO written: ${icoPath} (${ico.length} bytes)`);
