/**
 * Wonderful Teritip — ISO/IEC 18004 Standard QR Code Generator (Pure Vanilla JS)
 * Generates genuinely scannable QR Codes (Byte mode, ECC Level M, Auto Version 1-6)
 * without external CDN dependencies or fake random patterns.
 */
(function (global) {
  'use strict';

  // GF(256) exp/log tables with primitive polynomial 0x11d
  const EXP_TABLE = new Array(256);
  const LOG_TABLE = new Array(256);
  for (let i = 0; i < 8; i++) EXP_TABLE[i] = 1 << i;
  for (let i = 8; i < 256; i++) {
    EXP_TABLE[i] = EXP_TABLE[i - 4] ^ EXP_TABLE[i - 5] ^ EXP_TABLE[i - 6] ^ EXP_TABLE[i - 8];
  }
  for (let i = 0; i < 255; i++) LOG_TABLE[EXP_TABLE[i]] = i;

  function glog(n) {
    if (n < 1) throw new Error('glog(' + n + ')');
    return LOG_TABLE[n];
  }
  function gexp(n) {
    while (n < 0) n += 255;
    while (n >= 256) n -= 255;
    return EXP_TABLE[n];
  }

  function polyMultiply(p1, p2) {
    const res = new Array(p1.length + p2.length - 1).fill(0);
    for (let i = 0; i < p1.length; i++) {
      for (let j = 0; j < p2.length; j++) {
        if (p1[i] !== 0 && p2[j] !== 0) {
          res[i + j] ^= gexp(glog(p1[i]) + glog(p2[j]));
        }
      }
    }
    return res;
  }

  function polyMod(dividend, divisor) {
    const result = dividend.slice();
    while (result.length >= divisor.length) {
      const lead = result[0];
      if (lead !== 0) {
        const factor = glog(lead);
        for (let i = 0; i < divisor.length; i++) {
          result[i] ^= gexp(glog(divisor[i]) + factor);
        }
      }
      result.shift();
    }
    return result;
  }

  function rsGeneratorPoly(ecCount) {
    let poly = [1];
    for (let i = 0; i < ecCount; i++) {
      poly = polyMultiply(poly, [1, gexp(i)]);
    }
    return poly;
  }

  // Version specs for ECC Level M (versions 1..8)
  // [totalCodewords, ecCodewordsPerBlock, [[blockCount, dataCodewords], ...], alignmentPositions]
  const VERSION_M = {
    1: [26, 10, [[1, 16]], []],
    2: [44, 16, [[1, 28]], [6, 18]],
    3: [70, 26, [[1, 44]], [6, 22]],
    4: [100, 18, [[2, 32]], [6, 26]],
    5: [134, 24, [[2, 43]], [6, 30]],
    6: [172, 16, [[4, 27]], [6, 34]],
    7: [196, 18, [[4, 31]], [6, 22, 38]],
    8: [242, 22, [[2, 38], [2, 39]], [6, 24, 42]],
  };

  function utf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') {
      return Array.from(new TextEncoder().encode(str));
    }
    const bytes = [];
    for (let i = 0; i < str.length; i++) {
      const c = str.charCodeAt(i);
      if (c < 0x80) bytes.push(c);
      else if (c < 0x800) bytes.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else bytes.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
    return bytes;
  }

  function chooseVersion(byteLen) {
    for (let v = 1; v <= 8; v++) {
      const spec = VERSION_M[v];
      const totalData = spec[2].reduce((sum, blk) => sum + blk[0] * blk[1], 0);
      // 4 bits mode + 8 bits length + byteLen * 8 bits
      if (totalData * 8 >= 4 + 8 + byteLen * 8) {
        return v;
      }
    }
    return 8;
  }

  function buildCodewords(bytes, version) {
    const spec = VERSION_M[version];
    const ecPerBlock = spec[1];
    const blocksDef = spec[2];
    const totalDataCodewords = blocksDef.reduce((s, b) => s + b[0] * b[1], 0);

    const bits = [];
    function pushBits(val, len) {
      for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    }

    // Mode: Byte (0100)
    pushBits(0b0100, 4);
    // Character count (8 bits for versions 1-9)
    pushBits(bytes.length, 8);
    // Data bytes
    for (let i = 0; i < bytes.length; i++) pushBits(bytes[i], 8);

    // Terminator (up to 4 zeros)
    const maxBits = totalDataCodewords * 8;
    const term = Math.min(4, maxBits - bits.length);
    for (let i = 0; i < term; i++) bits.push(0);

    // Byte boundary pad
    while (bits.length % 8 !== 0) bits.push(0);

    // Convert to bytes
    const data = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      data.push(b);
    }

    // Pad bytes 0xEC, 0x11
    const padBytes = [0xec, 0x11];
    let pIdx = 0;
    while (data.length < totalDataCodewords) {
      data.push(padBytes[pIdx % 2]);
      pIdx++;
    }

    // Split into blocks & compute Reed-Solomon EC codewords
    const gen = rsGeneratorPoly(ecPerBlock);
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    for (const [count, dcLen] of blocksDef) {
      for (let i = 0; i < count; i++) {
        const dBlock = data.slice(offset, offset + dcLen);
        offset += dcLen;
        const padded = dBlock.concat(new Array(ecPerBlock).fill(0));
        const ec = polyMod(padded, gen);
        while (ec.length < ecPerBlock) ec.unshift(0);
        dataBlocks.push(dBlock);
        ecBlocks.push(ec);
      }
    }

    // Interleave data codewords, then EC codewords
    const finalCW = [];
    const maxDc = Math.max(...dataBlocks.map((b) => b.length));
    for (let i = 0; i < maxDc; i++) {
      for (const blk of dataBlocks) {
        if (i < blk.length) finalCW.push(blk[i]);
      }
    }
    for (let i = 0; i < ecPerBlock; i++) {
      for (const blk of ecBlocks) {
        finalCW.push(blk[i]);
      }
    }
    return finalCW;
  }

  function bchFormatBits(mask) {
    // ECC level M = 00 (2 bits), mask = 3 bits
    const data = (0b00 << 3) | mask;
    let rem = data << 10;
    const poly = 0b10100110111;
    for (let i = 4; i >= 0; i--) {
      if ((rem >>> (i + 10)) & 1) rem ^= poly << i;
    }
    return ((data << 10) | rem) ^ 0b101010000010010;
  }

  function bchVersionBits(version) {
    let rem = version << 12;
    const poly = 0b1111100100101;
    for (let i = 5; i >= 0; i--) {
      if ((rem >>> (i + 12)) & 1) rem ^= poly << i;
    }
    return (version << 12) | rem;
  }

  function maskFn(mask, r, c) {
    switch (mask) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      case 7: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return false;
    }
  }

  function evaluatePenalty(mat) {
    const n = mat.length;
    let penalty = 0;
    // Rule 1: runs of 5+
    for (let r = 0; r < n; r++) {
      let run = 1;
      for (let c = 1; c < n; c++) {
        if (mat[r][c] === mat[r][c - 1]) {
          run++;
          if (run === 5) penalty += 3;
          else if (run > 5) penalty += 1;
        } else run = 1;
      }
    }
    for (let c = 0; c < n; c++) {
      let run = 1;
      for (let r = 1; r < n; r++) {
        if (mat[r][c] === mat[r - 1][c]) {
          run++;
          if (run === 5) penalty += 3;
          else if (run > 5) penalty += 1;
        } else run = 1;
      }
    }
    // Rule 2: 2x2 blocks
    for (let r = 0; r < n - 1; r++) {
      for (let c = 0; c < n - 1; c++) {
        const v = mat[r][c];
        if (v === mat[r][c + 1] && v === mat[r + 1][c] && v === mat[r + 1][c + 1]) penalty += 3;
      }
    }
    // Rule 4: balance
    let dark = 0;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (mat[r][c]) dark++;
    const pct = (dark * 100) / (n * n);
    penalty += Math.floor(Math.abs(pct - 50) / 5) * 10;
    return penalty;
  }

  function createMatrix(text) {
    const bytes = utf8Bytes(String(text || 'WONDERFUL-TERITIP'));
    const version = chooseVersion(bytes.length);
    const size = version * 4 + 17;
    const codewords = buildCodewords(bytes, version);

    const isFunction = Array.from({ length: size }, () => Array(size).fill(false));
    const base = Array.from({ length: size }, () => Array(size).fill(false));

    function setFn(r, c, val) {
      if (r >= 0 && r < size && c >= 0 && c < size) {
        base[r][c] = !!val;
        isFunction[r][c] = true;
      }
    }

    // Finder patterns + separators
    function placeFinder(r0, c0) {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const rr = r0 + r;
          const cc = c0 + c;
          if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
          const inBox = r >= 0 && r <= 6 && c >= 0 && c <= 6;
          const border = r === 0 || r === 6 || c === 0 || c === 6;
          const center = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          setFn(rr, cc, inBox && (border || center));
        }
      }
    }
    placeFinder(0, 0);
    placeFinder(0, size - 7);
    placeFinder(size - 7, 0);

    // Alignment patterns
    const alignPos = VERSION_M[version][3];
    for (const r0 of alignPos) {
      for (const c0 of alignPos) {
        if (isFunction[r0][c0]) continue;
        for (let r = -2; r <= 2; r++) {
          for (let c = -2; c <= 2; c++) {
            const d = Math.max(Math.abs(r), Math.abs(c));
            setFn(r0 + r, c0 + c, d !== 1);
          }
        }
      }
    }

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      if (!isFunction[6][i]) setFn(6, i, i % 2 === 0);
      if (!isFunction[i][6]) setFn(i, 6, i % 2 === 0);
    }

    // Dark module & reserve format areas
    setFn(size - 8, 8, true);
    for (let i = 0; i < 9; i++) {
      if (!isFunction[8][i]) setFn(8, i, false);
      if (!isFunction[i][8]) setFn(i, 8, false);
    }
    for (let i = 0; i < 8; i++) {
      if (!isFunction[8][size - 1 - i]) setFn(8, size - 1 - i, false);
      if (!isFunction[size - 1 - i][8]) setFn(size - 1 - i, 8, false);
    }

    // Version info for v >= 7
    if (version >= 7) {
      const vBits = bchVersionBits(version);
      for (let i = 0; i < 18; i++) {
        const bit = ((vBits >>> i) & 1) === 1;
        const r = Math.floor(i / 3);
        const c = size - 11 + (i % 3);
        setFn(r, c, bit);
        setFn(c, r, bit);
      }
    }

    // Place data bits in zigzag
    const dataBits = [];
    for (const cw of codewords) {
      for (let i = 7; i >= 0; i--) dataBits.push(((cw >>> i) & 1) === 1);
    }
    let bitIdx = 0;
    let upward = true;
    for (let col = size - 1; col >= 1; col -= 2) {
      if (col === 6) col--;
      for (let step = 0; step < size; step++) {
        const row = upward ? size - 1 - step : step;
        for (let dx = 0; dx < 2; dx++) {
          const c = col - dx;
          if (!isFunction[row][c]) {
            base[row][c] = bitIdx < dataBits.length ? dataBits[bitIdx++] : false;
          }
        }
      }
      upward = !upward;
    }

    // Try all 8 masks, pick lowest penalty
    let bestMat = null;
    let bestScore = Infinity;
    for (let m = 0; m < 8; m++) {
      const cand = base.map((row) => row.slice());
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (!isFunction[r][c] && maskFn(m, r, c)) {
            cand[r][c] = !cand[r][c];
          }
        }
      }
      // Write format info bits
      const fmt = bchFormatBits(m);
      for (let i = 0; i < 6; i++) cand[8][i] = ((fmt >>> (14 - i)) & 1) === 1;
      cand[8][7] = ((fmt >>> 8) & 1) === 1;
      cand[8][8] = ((fmt >>> 7) & 1) === 1;
      cand[7][8] = ((fmt >>> 6) & 1) === 1;
      for (let i = 0; i < 6; i++) cand[5 - i][8] = ((fmt >>> (5 - i)) & 1) === 1;

      for (let i = 0; i < 8; i++) cand[8][size - 1 - i] = ((fmt >>> i) & 1) === 1;
      for (let i = 0; i < 7; i++) cand[size - 1 - i][8] = ((fmt >>> (14 - i)) & 1) === 1;

      const score = evaluatePenalty(cand);
      if (score < bestScore) {
        bestScore = score;
        bestMat = cand;
      }
    }

    return bestMat;
  }

  function renderQRSVG(text, pixelSize = 136, darkColor = '#0D355E') {
    const matrix = createMatrix(text);
    const n = matrix.length;
    const quiet = 3;
    const total = n + quiet * 2;
    let paths = '';
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (matrix[r][c]) {
          paths += `M${c + quiet},${r + quiet}h1v1h-1z`;
        }
      }
    }
    const safeLabel = String(text || '')
      .replace(/&/g, '&amp;')
      .replace(/"/g, '&quot;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${pixelSize}" height="${pixelSize}" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges" role="img" aria-label="QR Code standar ${safeLabel}" class="qr-svg">
      <rect width="${total}" height="${total}" fill="#FFFFFF"/>
      <path d="${paths}" fill="${darkColor}"/>
    </svg>`;
  }

  global.TeritipQR = {
    createMatrix,
    renderSVG: renderQRSVG,
  };
})(window);
