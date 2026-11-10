const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// CRC32 table
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    if (c & 1) {
      c = 0xedb88320 ^ (c >>> 1);
    } else {
      c = c >>> 1;
    }
  }
  crcTable[n] = c;
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = crcTable[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const len = data.length;
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(len, 0);

  const body = Buffer.concat([typeBuf, data]);
  const crc = crc32(body);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc, 0);

  return Buffer.concat([lenBuf, body, crcBuf]);
}

function createPng(width, height, drawFn) {
  const pngHeader = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

  // IHDR
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // 8 bits per channel
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0; // Deflate compression
  ihdr[11] = 0; // Filter
  ihdr[12] = 0; // No interlace
  const ihdrChunk = makeChunk('IHDR', ihdr);

  // Scanlines: width * 4 bytes + 1 filter byte per line
  const rawData = Buffer.alloc(height * (1 + width * 4));
  let offset = 0;

  for (let y = 0; y < height; y++) {
    rawData[offset++] = 0; // Filter: None
    for (let x = 0; x < width; x++) {
      const [r, g, b, a] = drawFn(x, y, width, height);
      rawData[offset++] = r;
      rawData[offset++] = g;
      rawData[offset++] = b;
      rawData[offset++] = a;
    }
  }

  const compressed = zlib.deflateSync(rawData, { level: 9 });
  const idatChunk = makeChunk('IDAT', compressed);
  const iendChunk = makeChunk('IEND', Buffer.alloc(0));

  return Buffer.concat([pngHeader, ihdrChunk, idatChunk, iendChunk]);
}

// Draw function for Crewcash Icon (Indigo rounded badge with "C" / "₹" split motif)
function drawCrewcashIcon(x, y, width, height, isMaskable = false) {
  const cx = width / 2;
  const cy = height / 2;
  const dx = x - cx;
  const dy = y - cy;
  const dist = Math.sqrt(dx * dx + dy * dy);

  // Background corner rounding
  const radius = width * 0.22;
  const rx = Math.abs(x - cx);
  const ry = Math.abs(y - cy);
  const halfW = width / 2;
  const halfH = height / 2;

  let inBadge = false;
  if (isMaskable) {
    inBadge = true; // Full bleed for maskable icons
  } else {
    // Squircle test
    const qx = rx - (halfW - radius);
    const qy = ry - (halfH - radius);
    if (qx <= 0 || qy <= 0) {
      inBadge = true;
    } else if (qx * qx + qy * qy <= radius * radius) {
      inBadge = true;
    }
  }

  if (!inBadge) {
    return [0, 0, 0, 0]; // Transparent outside squircle
  }

  // Base background gradient: #4f46e5 (79, 70, 229) to #312e81 (49, 46, 129)
  const gradT = (y / height);
  let r = Math.round(79 * (1 - gradT) + 49 * gradT);
  let g = Math.round(70 * (1 - gradT) + 46 * gradT);
  let b = Math.round(229 * (1 - gradT) + 129 * gradT);
  let a = 255;

  // Outer decorative circle
  const ringRadius = width * 0.32;
  const ringDist = Math.abs(dist - ringRadius);
  if (ringDist <= width * 0.012) {
    // Soft white glow ring
    r = Math.min(255, r + 90);
    g = Math.min(255, g + 90);
    b = Math.min(255, b + 90);
  }

  // Accent emerald circles (Left & Right indicators)
  const leftDotX = cx - width * 0.23;
  const rightDotX = cx + width * 0.23;
  const dotRadius = width * 0.052;

  const leftDist = Math.sqrt((x - leftDotX) ** 2 + dy ** 2);
  const rightDist = Math.sqrt((x - rightDotX) ** 2 + dy ** 2);

  if (leftDist <= dotRadius || rightDist <= dotRadius) {
    // Emerald green (#10b981: 16, 185, 129)
    return [16, 185, 129, 255];
  }

  // Central symbol: stylized "C" and split lines
  // Central white currency/letter motif
  const scale = width / 512;
  const nx = (x - cx) / scale;
  const ny = (y - cy) / scale;

  // Top horizontal bar: y in [-86, -62], x in [-50, 45]
  if (ny >= -86 && ny <= -64 && nx >= -48 && nx <= 48) {
    return [255, 255, 255, 255];
  }
  // Second horizontal bar: y in [-50, -28], x in [-48, 48]
  if (ny >= -50 && ny <= -28 && nx >= -48 && nx <= 48) {
    return [255, 255, 255, 255];
  }
  // Vertical stem: x in [-48, -26], y in [-86, 75]
  if (nx >= -48 && nx <= -26 && ny >= -86 && ny <= 75) {
    return [255, 255, 255, 255];
  }
  // Arc right for Rupee top curve: center at (0, -42), radius ~35, angle from -90 to +90
  const arcDx = nx - 0;
  const arcDy = ny - (-42);
  const arcDist = Math.sqrt(arcDx * arcDx + arcDy * arcDy);
  if (arcDist >= 26 && arcDist <= 46 && nx >= -5) {
    return [255, 255, 255, 255];
  }
  // Diagonal leg: ny = nx + 10 approximately, for ny in [0, 75], nx in [-10, 55]
  const diagDiff = Math.abs((ny - 5) - 1.25 * nx);
  if (diagDiff <= 13 && ny >= -5 && ny <= 75 && nx >= -5 && nx <= 55) {
    return [255, 255, 255, 255];
  }

  return [r, g, b, a];
}

// Generate icons
const publicDir = path.resolve(__dirname, '..', 'public');
if (!fs.existsSync(publicDir)) {
  fs.mkdirSync(publicDir, { recursive: true });
}

console.log('Generating PWA icons...');

const icon192 = createPng(192, 192, (x, y, w, h) => drawCrewcashIcon(x, y, w, h, false));
fs.writeFileSync(path.join(publicDir, 'icon-192.png'), icon192);
console.log('Generated icon-192.png');

const icon512 = createPng(512, 512, (x, y, w, h) => drawCrewcashIcon(x, y, w, h, false));
fs.writeFileSync(path.join(publicDir, 'icon-512.png'), icon512);
console.log('Generated icon-512.png');

const iconMaskable = createPng(512, 512, (x, y, w, h) => drawCrewcashIcon(x, y, w, h, true));
fs.writeFileSync(path.join(publicDir, 'icon-maskable-512.png'), iconMaskable);
console.log('Generated icon-maskable-512.png');

const appleTouchIcon = createPng(180, 180, (x, y, w, h) => drawCrewcashIcon(x, y, w, h, false));
fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), appleTouchIcon);
console.log('Generated apple-touch-icon.png');

console.log('All icons generated successfully!');
